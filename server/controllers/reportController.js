const Report = require('../models/Report');
const Shop = require('../models/Shop');
const Stock = require('../models/Stock');

const ITEMS = ['rice', 'sugar', 'dal', 'oil', 'wheat'];
const TYPES = ['out_of_stock', 'available', 'wrong_info'];
const THRESHOLD = 3; // distinct users needed to auto-mark "out"
const WINDOW_MS = 24 * 60 * 60 * 1000; // reports older than 24h are ignored

// POST /api/reports (customer)
// body: { "shopId": "...", "item": "rice", "type": "out_of_stock" }
exports.createReport = async (req, res) => {
  try {
    const { shopId, item, type } = req.body || {};

    if (!shopId || !item || !type) {
      return res.status(400).json({ message: 'shopId, item and type are required' });
    }
    if (!ITEMS.includes(item)) {
      return res.status(400).json({ message: `Invalid item: ${item}` });
    }
    if (!TYPES.includes(type)) {
      return res.status(400).json({ message: `type must be one of: ${TYPES.join(', ')}` });
    }

    const shop = await Shop.findById(shopId);
    if (!shop || !shop.verified) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    const since = new Date(Date.now() - WINDOW_MS);

    // Same user, same shop, same item, same type, last 24h => block
    const duplicate = await Report.findOne({
      shop: shop._id,
      user: req.user._id,
      item,
      type,
      resolved: false,
      createdAt: { $gte: since },
    });
    if (duplicate) {
      return res.status(400).json({ message: 'You already reported this item recently' });
    }

    await Report.create({ shop: shop._id, user: req.user._id, item, type });

    // Auto "out" logic
    let autoMarkedOut = false;
    let reportCount = 0;

    if (type === 'out_of_stock') {
      const filter = {
        shop: shop._id,
        item,
        type: 'out_of_stock',
        resolved: false,
        createdAt: { $gte: since },
      };
      const users = await Report.distinct('user', filter);
      reportCount = users.length;

      if (reportCount >= THRESHOLD) {
        await Stock.findOneAndUpdate(
          { shop: shop._id, item },
          { status: 'out' },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
        await Report.updateMany(filter, { resolved: true });
        autoMarkedOut = true;
      }
    }

    res.status(201).json({
      message: 'Report submitted',
      reportCount,
      threshold: THRESHOLD,
      autoMarkedOut,
    });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid shop id' });
    }
    res.status(500).json({ message: err.message });
  }
};

// GET /api/reports/my (owner) - open reports on own shop
exports.getMyShopReports = async (req, res) => {
  try {
    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) return res.status(404).json({ message: 'No shop found for this owner' });

    const reports = await Report.find({ shop: shop._id, resolved: false })
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ count: reports.length, reports });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};