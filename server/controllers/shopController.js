const Shop = require('../models/Shop');
const Stock = require('../models/Stock');
const Report = require('../models/Report');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { ITEMS, CROWD_LEVELS, buildStockMap, countAvailableItems } = require('../utils/constants');

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const parseCoordinates = (latitude, longitude) => {
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }
  return { lat, lng };
};

const formatShopSummary = (shop, stockRows) => {
  const stock = buildStockMap(stockRows);
  return {
    id: shop._id,
    shopCode: shop.shopCode,
    name: shop.name,
    address: shop.address,
    area: shop.area,
    location: shop.location,
    timings: shop.timings,
    holidays: shop.holidays,
    isClosedToday: shop.isClosedToday,
    crowdLevel: shop.crowdLevel,
    distanceKm:
      shop.distance !== undefined ? Math.round((shop.distance / 1000) * 100) / 100 : undefined,
    availableCount: countAvailableItems(stock),
    stock,
  };
};

const applyShopFilters = (shops, { item, openOnly, search }) => {
  let filtered = shops;
  if (openOnly === 'true') {
    filtered = filtered.filter((s) => !s.isClosedToday);
  }
  if (item && ITEMS.includes(item)) {
    filtered = filtered.filter((s) => s.stock[item]?.status !== 'out');
  }
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    filtered = filtered.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) ||
        s.area?.toLowerCase().includes(q) ||
        s.address?.toLowerCase().includes(q) ||
        s.shopCode?.toLowerCase().includes(q)
    );
  }
  return filtered;
};

// POST /api/shops (owner)
exports.createShop = async (req, res) => {
  try {
    const shopCode = String(req.body?.shopCode || '').trim().toUpperCase();
    const name = String(req.body?.name || '').trim();
    const address = String(req.body?.address || '').trim();
    const area = req.body?.area ? String(req.body.area).trim() : '';
    const { latitude, longitude, timings, holidays } = req.body || {};

    if (!shopCode || !name || !address || latitude === undefined || longitude === undefined) {
      return res.status(400).json({
        message: 'shopCode, name, address, latitude and longitude are required',
      });
    }

    const coords = parseCoordinates(latitude, longitude);
    if (!coords) {
      return res.status(400).json({ message: 'Invalid latitude or longitude' });
    }

    if (timings) {
      if ((timings.open && !TIME_REGEX.test(timings.open)) || (timings.close && !TIME_REGEX.test(timings.close))) {
        return res.status(400).json({ message: 'Timings must be in HH:MM format' });
      }
    }

    // One shop per owner (MVP rule)
    const existing = await Shop.findOne({ owner: req.user._id });
    if (existing) {
      return res.status(400).json({ message: 'You already have a shop registered' });
    }

    const codeTaken = await Shop.findOne({ shopCode });
    if (codeTaken) {
      return res.status(400).json({ message: 'Shop code already registered' });
    }

    const cleanHolidays = Array.isArray(holidays)
      ? holidays.map((h) => String(h).trim()).filter(Boolean)
      : [];

    const shop = await Shop.create({
      shopCode,
      name,
      address,
      area,
      owner: req.user._id,
      location: { type: 'Point', coordinates: [coords.lng, coords.lat] }, // [longitude, latitude]
      timings,
      holidays: cleanHolidays,
    });

    res.status(201).json({ shop });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/shops/my (owner)
exports.getMyShop = async (req, res) => {
  try {
    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) return res.status(404).json({ message: 'No shop found for this owner' });
    res.json({ shop });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/shops (public browse/search across verified shops)
exports.getVerifiedShops = async (req, res) => {
  try {
    const { item, openOnly, search } = req.query;
    const docs = await Shop.find({ verified: true }).sort({ updatedAt: -1 }).limit(50).lean();
    const shopIds = docs.map((s) => s._id);
    const stockRows = await Stock.find({ shop: { $in: shopIds } }).lean();

    const byShop = {};
    stockRows.forEach((row) => {
      const key = String(row.shop);
      if (!byShop[key]) byShop[key] = [];
      byShop[key].push(row);
    });

    const formatted = docs.map((s) => formatShopSummary(s, byShop[String(s._id)] || []));
    const shops = applyShopFilters(formatted, { item, openOnly, search });

    res.json({ count: shops.length, shops });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/shops/:id (public)
exports.getShopById = async (req, res) => {
  try {
    const shop = await Shop.findOneAndUpdate(
      { _id: req.params.id, verified: true },
      { $inc: { viewCount: 1 } },
      { new: true }
    ).populate('owner', 'name');

    if (!shop) {
      return res.status(404).json({ message: 'Shop not found' });
    }
    res.json({ shop });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid shop id' });
    }
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/shops/my (owner updates own shop)
exports.updateMyShop = async (req, res) => {
  try {
    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) return res.status(404).json({ message: 'No shop found for this owner' });

    const { name, address, area, timings, holidays, isClosedToday, crowdLevel, latitude, longitude } =
      req.body || {};

    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (!trimmed) return res.status(400).json({ message: 'Shop name cannot be empty' });
      shop.name = trimmed;
    }
    if (address !== undefined) {
      const trimmed = String(address).trim();
      if (!trimmed) return res.status(400).json({ message: 'Address cannot be empty' });
      shop.address = trimmed;
    }
    if (area !== undefined) shop.area = String(area).trim();

    if (timings) {
      if (timings.open !== undefined) {
        if (!TIME_REGEX.test(timings.open)) {
          return res.status(400).json({ message: 'Opening time must be HH:MM' });
        }
        shop.timings.open = timings.open;
      }
      if (timings.close !== undefined) {
        if (!TIME_REGEX.test(timings.close)) {
          return res.status(400).json({ message: 'Closing time must be HH:MM' });
        }
        shop.timings.close = timings.close;
      }
    }

    if (holidays !== undefined) {
      if (!Array.isArray(holidays)) {
        return res.status(400).json({ message: 'holidays must be an array' });
      }
      shop.holidays = holidays.map((h) => String(h).trim()).filter(Boolean);
    }

    if (isClosedToday !== undefined) shop.isClosedToday = Boolean(isClosedToday);

    if (crowdLevel !== undefined) {
      if (!CROWD_LEVELS.includes(crowdLevel)) {
        return res.status(400).json({ message: 'crowdLevel must be low, medium or high' });
      }
      shop.crowdLevel = crowdLevel;
    }

    if (latitude !== undefined || longitude !== undefined) {
      const coords = parseCoordinates(latitude, longitude);
      if (!coords) {
        return res.status(400).json({ message: 'Invalid latitude or longitude' });
      }
      shop.location = { type: 'Point', coordinates: [coords.lng, coords.lat] };
    }

    await shop.save();
    res.json({ shop });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/shops/:id/verify (admin)
exports.verifyShop = async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.id);
    if (!shop) return res.status(404).json({ message: 'Shop not found' });
    shop.verified = req.body?.verified !== false;
    await shop.save();
    res.json({ shop });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid shop id' });
    }
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/shops/:id (admin)
exports.deleteShopAdmin = async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.id);
    if (!shop) return res.status(404).json({ message: 'Shop not found' });

    await Promise.all([
      Stock.deleteMany({ shop: shop._id }),
      Report.deleteMany({ shop: shop._id }),
      Notification.deleteMany({ shop: shop._id }),
      User.updateMany({ favouriteShops: shop._id }, { $pull: { favouriteShops: shop._id } }),
      shop.deleteOne(),
    ]);

    res.json({ message: 'Shop deleted' });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid shop id' });
    }
    res.status(500).json({ message: err.message });
  }
};

// GET /api/shops/nearby?lat=9.92&lng=78.11&radius=5   (public, radius in km)
exports.getNearbyShops = async (req, res) => {
  try {
    if (req.query.lat === undefined || req.query.lng === undefined) {
      return res.status(400).json({ message: 'lat and lng are required' });
    }

    const coords = parseCoordinates(req.query.lat, req.query.lng);
    const radius = req.query.radius === undefined ? 5 : Number(req.query.radius);

    if (!coords) {
      return res.status(400).json({ message: 'Invalid lat or lng' });
    }
    if (Number.isNaN(radius) || radius <= 0 || radius > 50) {
      return res.status(400).json({ message: 'radius must be between 1 and 50 km' });
    }

    const results = await Shop.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [coords.lng, coords.lat] }, // [longitude, latitude]
          distanceField: 'distance', // metres
          maxDistance: radius * 1000,
          spherical: true,
          query: { verified: true },
        },
      },
      { $limit: 50 },
      {
        $lookup: {
          from: 'stocks',
          localField: '_id',
          foreignField: 'shop',
          as: 'stockRows',
        },
      },
    ]);

    const formatted = results.map((s) => formatShopSummary(s, s.stockRows));
    const shops = applyShopFilters(formatted, {
      item: req.query.item,
      openOnly: req.query.openOnly,
      search: req.query.search,
    });

    res.json({ count: shops.length, shops });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/shops/admin/all (admin) - all shops incl. pending
exports.getAllShopsAdmin = async (req, res) => {
  try {
    const query = {};
    if (req.query.status === 'pending') query.verified = false;
    if (req.query.status === 'verified') query.verified = true;

    let shops = await Shop.find(query)
      .populate('owner', 'name phone')
      .sort({ verified: 1, createdAt: -1 });

    if (req.query.search && req.query.search.trim()) {
      const q = req.query.search.trim().toLowerCase();
      shops = shops.filter(
        (s) =>
          s.name?.toLowerCase().includes(q) ||
          s.shopCode?.toLowerCase().includes(q) ||
          s.area?.toLowerCase().includes(q) ||
          s.owner?.name?.toLowerCase().includes(q)
      );
    }

    res.json({ count: shops.length, shops });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
