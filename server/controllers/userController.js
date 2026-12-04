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