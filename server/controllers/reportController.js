const Report = require('../models/Report');
const Shop = require('../models/Shop');
const Stock = require('../models/Stock');
const {
  ITEMS,
  REPORT_TYPES,
  REPORT_THRESHOLD,
  REPORT_WINDOW_MS,
} = require('../utils/constants');

// POST /api/reports (customer)
exports.createReport = async (req, res) => {
  try {
    const { shopId, item, type } = req.body || {};

    if (!shopId || !item || !type) {
      return res.status(400).json({ message: 'shopId, item and type are required' });
    }
    if (!ITEMS.includes(item)) {
      return res.status(400).json({ message: `Invalid item: ${item}` });
    }
    if (!REPORT_TYPES.includes(type)) {
      return res.status(400).json({ message: `type must be one of: ${REPORT_TYPES.join(', ')}` });
    }

    const shop = await Shop.findById(shopId);
    if (!shop || !shop.verified) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    const since = new Date(Date.now() - REPORT_WINDOW_MS);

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

      if (reportCount >= REPORT_THRESHOLD) {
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
      threshold: REPORT_THRESHOLD,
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

// GET /api/reports/admin (admin) - open reports across all shops
exports.getAdminReports = async (req, res) => {
  try {
    const reports = await Report.find({ resolved: false })
      .populate('shop', 'name shopCode area')
      .populate('user', 'name phone')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ count: reports.length, reports });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/reports/:id/resolve (owner of that shop or admin)
exports.resolveReport = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });

    if (req.user.role === 'owner') {
      const shop = await Shop.findOne({ owner: req.user._id });
      if (!shop || String(shop._id) !== String(report.shop)) {
        return res.status(403).json({ message: 'Not allowed to resolve this report' });
      }
    }

    report.resolved = true;
    await report.save();
    res.json({ message: 'Report marked as resolved', report });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid report id' });
    }
    res.status(500).json({ message: err.message });
  }
};
