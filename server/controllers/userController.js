const User = require('../models/User');
const Shop = require('../models/Shop');

// POST /api/users/favourites/:shopId
exports.addFavourite = async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.shopId);
    if (!shop || !shop.verified) return res.status(404).json({ message: 'Shop not found' });
    await User.findByIdAndUpdate(req.user._id, { $addToSet: { favouriteShops: shop._id } });
    res.json({ message: 'Added to favourites' });
  } catch (err) {
    res.status(500).json({ message: 'Invalid shop id' });
  }
};

// DELETE /api/users/favourites/:shopId
exports.removeFavourite = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { $pull: { favouriteShops: req.params.shopId } });
    res.json({ message: 'Removed from favourites' });
  } catch (err) {
    res.status(500).json({ message: 'Invalid shop id' });
  }
};

// GET /api/users/notifications
exports.getNotifications = async (req, res) => {
  try {
    const notifications = await require('../models/Notification')
      .find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ notifications });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/users/favourites
exports.getFavourites = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'favouriteShops',
      match: { verified: true },
      select: 'name address area location timings crowdLevel isClosedToday',
    });
    res.json({ favourites: user.favouriteShops });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/users/notifications/read-all
exports.markAllRead = async (req, res) => {
  try {
    const Notification = require('../models/Notification');
    const result = await Notification.updateMany(
      { user: req.user._id, read: false },
      { read: true }
    );
    res.json({ message: 'All notifications marked as read', updated: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};