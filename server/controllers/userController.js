const User = require('../models/User');
const Shop = require('../models/Shop');
const Stock = require('../models/Stock');
const Notification = require('../models/Notification');
const { buildStockMap, countAvailableItems } = require('../utils/constants');

// POST /api/users/favourites/:shopId
exports.addFavourite = async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.shopId);
    if (!shop || !shop.verified) return res.status(404).json({ message: 'Shop not found' });
    await User.findByIdAndUpdate(req.user._id, { $addToSet: { favouriteShops: shop._id } });
    res.json({ message: 'Added to favourites' });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid shop id' });
    }
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/users/favourites/:shopId
exports.removeFavourite = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { $pull: { favouriteShops: req.params.shopId } });
    res.json({ message: 'Removed from favourites' });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid shop id' });
    }
    res.status(500).json({ message: err.message });
  }
};

// GET /api/users/notifications
exports.getNotifications = async (req, res) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50),
      Notification.countDocuments({ user: req.user._id, read: false }),
    ]);
    res.json({ notifications, unreadCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/users/notifications/:id/read
exports.markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { read: true },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    res.json({ notification });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid notification id' });
    }
    res.status(500).json({ message: err.message });
  }
};

// GET /api/users/favourites
exports.getFavourites = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'favouriteShops',
      match: { verified: true },
      select: 'shopCode name address area location timings crowdLevel isClosedToday',
    });

    const shops = (user?.favouriteShops || []).filter(Boolean);
    const shopIds = shops.map((s) => s._id);
    const stockRows = await Stock.find({ shop: { $in: shopIds } }).lean();

    const byShop = {};
    stockRows.forEach((row) => {
      const key = String(row.shop);
      if (!byShop[key]) byShop[key] = [];
      byShop[key].push(row);
    });

    const favourites = shops.map((s) => {
      const stock = buildStockMap(byShop[String(s._id)] || []);
      return {
        ...s.toObject(),
        stock,
        availableCount: countAvailableItems(stock),
      };
    });

    res.json({ favourites });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/users/notifications/read-all
exports.markAllRead = async (req, res) => {
  try {
    const result = await Notification.updateMany(
      { user: req.user._id, read: false },
      { read: true }
    );
    res.json({ message: 'All notifications marked as read', updated: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
