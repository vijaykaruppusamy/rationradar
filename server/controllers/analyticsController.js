const Shop = require('../models/Shop');
const Stock = require('../models/Stock');
const Report = require('../models/Report');
const User = require('../models/User');

const ITEMS = ['rice', 'sugar', 'dal', 'oil', 'wheat'];

// GET /api/analytics/owner
exports.ownerAnalytics = async (req, res) => {
  try {
    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) return res.status(404).json({ message: 'No shop found for this owner' });

    const rows = await Stock.find({ shop: shop._id });
    const byItem = {};
    rows.forEach((r) => (byItem[r.item] = r.status));

    const summary = { available: 0, low: 0, out: 0 };
    ITEMS.forEach((i) => {
      summary[byItem[i] || 'out'] += 1;
    });

    const [openReports, totalReports] = await Promise.all([
      Report.countDocuments({ shop: shop._id, resolved: false }),
      Report.countDocuments({ shop: shop._id }),
    ]);

    const favourites = await User.countDocuments({ favouriteShops: shop._id });

    res.json({
      views: shop.viewCount,
      openReports,
      totalReports,
      favourites,
      stockSummary: summary,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/analytics/admin
exports.adminAnalytics = async (req, res) => {
  try {
    const [totalShops, verifiedShops, customers, owners, openReports] = await Promise.all([
      Shop.countDocuments(),
      Shop.countDocuments({ verified: true }),
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ role: 'owner' }),
      Report.countDocuments({ resolved: false }),
    ]);

    const areaAgg = await Shop.aggregate([
      { $group: { _id: { $ifNull: ['$area', 'Unknown'] }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    res.json({
      totalShops,
      verifiedShops,
      pendingShops: totalShops - verifiedShops,
      customers,
      owners,
      openReports,
      areas: areaAgg.map((a) => ({ area: a._id, count: a.count })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};