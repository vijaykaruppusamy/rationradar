const Shop = require('../models/Shop');
const Stock = require('../models/Stock');
const Report = require('../models/Report');
const User = require('../models/User');
const { ITEMS } = require('../utils/constants');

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

    const [openReports, totalReports, favourites] = await Promise.all([
      Report.countDocuments({ shop: shop._id, resolved: false }),
      Report.countDocuments({ shop: shop._id }),
      User.countDocuments({ favouriteShops: shop._id }),
    ]);

    res.json({
      views: shop.viewCount,
      openReports,
      totalReports,
      favourites,
      verified: shop.verified,
      stockSummary: summary,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/analytics/admin
exports.adminAnalytics = async (req, res) => {
  try {
    const [totalShops, verifiedShops, customers, owners, openReports, verifiedShopIds] =
      await Promise.all([
        Shop.countDocuments(),
        Shop.countDocuments({ verified: true }),
        User.countDocuments({ role: 'customer' }),
        User.countDocuments({ role: 'owner' }),
        Report.countDocuments({ resolved: false }),
        Shop.find({ verified: true }).distinct('_id'),
      ]);

    const areaAgg = await Shop.aggregate([
      {
        $project: {
          cleanArea: {
            $let: {
              vars: { trimmed: { $trim: { input: { $ifNull: ['$area', ''] } } } },
              in: { $cond: [{ $eq: ['$$trimmed', ''] }, 'Other', '$$trimmed'] },
            },
          },
        },
      },
      { $group: { _id: '$cleanArea', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    const stockRows = await Stock.find({ shop: { $in: verifiedShopIds } }).select('status').lean();
    const stockSummary = { available: 0, low: 0, out: 0 };
    stockRows.forEach((r) => {
      if (stockSummary[r.status] !== undefined) stockSummary[r.status] += 1;
    });

    res.json({
      totalShops,
      verifiedShops,
      pendingShops: totalShops - verifiedShops,
      customers,
      owners,
      openReports,
      stockSummary,
      areas: areaAgg.map((a) => ({ area: a._id, count: a.count })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
