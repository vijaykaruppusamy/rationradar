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
    const shop = await Shop.findById(req.params.id).populate('owner', 'name phone');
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