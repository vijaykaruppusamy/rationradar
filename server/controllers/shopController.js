const Shop = require('../models/Shop');

// POST /api/shops (owner)
exports.createShop = async (req, res) => {
  try {
    const { shopCode, name, address, area, latitude, longitude, timings, holidays } = req.body;

    if (!shopCode || !name || !address || latitude === undefined || longitude === undefined) {
      return res.status(400).json({
        message: 'shopCode, name, address, latitude and longitude are required',
      });
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({ message: 'Invalid latitude or longitude' });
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

    const shop = await Shop.create({
      shopCode,
      name,
      address,
      area,
      owner: req.user._id,
      location: { type: 'Point', coordinates: [lng, lat] }, // [longitude, latitude]
      timings,
      holidays,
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

// GET /api/shops/:id (public)
exports.getShopById = async (req, res) => {
  try {
   const shop = await Shop.findById(req.params.id).populate('owner', 'name');
    if (!shop || !shop.verified) {
      return res.status(404).json({ message: 'Shop not found' });
    }
    shop.viewCount += 1;
    await shop.save();
    res.json({ shop });
  } catch (err) {
    res.status(500).json({ message: 'Invalid shop id' });
  }
};

// PUT /api/shops/my (owner updates own shop)
exports.updateMyShop = async (req, res) => {
  try {
    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) return res.status(404).json({ message: 'No shop found for this owner' });

    // Only these fields are editable by owner
    const { name, address, area, timings, holidays, isClosedToday, crowdLevel } = req.body;

    if (name !== undefined) shop.name = name;
    if (address !== undefined) shop.address = address;
    if (area !== undefined) shop.area = area;
    if (timings) {
      if (timings.open) shop.timings.open = timings.open;
      if (timings.close) shop.timings.close = timings.close;
    }
    if (holidays !== undefined) shop.holidays = holidays;
    if (isClosedToday !== undefined) shop.isClosedToday = isClosedToday;
    if (crowdLevel !== undefined) {
      if (!['low', 'medium', 'high'].includes(crowdLevel)) {
        return res.status(400).json({ message: 'crowdLevel must be low, medium or high' });
      }
      shop.crowdLevel = crowdLevel;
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
    shop.verified = req.body.verified !== false;
    await shop.save();
    res.json({ shop });
  } catch (err) {
    res.status(500).json({ message: 'Invalid shop id' });
  }
};

const ITEMS = ['rice', 'sugar', 'dal', 'oil', 'wheat'];

// GET /api/shops/nearby?lat=9.92&lng=78.11&radius=5   (public, radius in km)
exports.getNearbyShops = async (req, res) => {
  try {
    if (req.query.lat === undefined || req.query.lng === undefined) {
      return res.status(400).json({ message: 'lat and lng are required' });
    }

    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radius = req.query.radius === undefined ? 5 : Number(req.query.radius);

    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({ message: 'Invalid lat or lng' });
    }
    if (isNaN(radius) || radius <= 0 || radius > 50) {
      return res.status(400).json({ message: 'radius must be between 1 and 50 km' });
    }

    const results = await Shop.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [lng, lat] }, // [longitude, latitude]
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

    const shops = results.map((s) => {
      const byItem = {};
      s.stockRows.forEach((r) => (byItem[r.item] = r));

      const stock = {};
      ITEMS.forEach((item) => {
        stock[item] = {
          status: byItem[item] ? byItem[item].status : 'out',
          lastUpdated: byItem[item] ? byItem[item].updatedAt : null,
        };
      });

      return {
        id: s._id,
        name: s.name,
        address: s.address,
        area: s.area,
        location: s.location,
        timings: s.timings,
        holidays: s.holidays,
        isClosedToday: s.isClosedToday,
        crowdLevel: s.crowdLevel,
        distanceKm: Math.round((s.distance / 1000) * 100) / 100,
        availableCount: ITEMS.filter((i) => stock[i].status === 'available').length,
        stock,
      };
    });

    res.json({ count: shops.length, shops });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/shops/admin/all (admin) - all shops incl. pending
exports.getAllShopsAdmin = async (req, res) => {
  try {
    const shops = await Shop.find()
      .populate('owner', 'name phone')
      .sort({ verified: 1, createdAt: -1 });
    res.json({ count: shops.length, shops });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};