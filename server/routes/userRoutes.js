const express = require('express');
const {
  addFavourite,
  removeFavourite,
  getFavourites,
  getNotifications,
  markNotificationRead,
  markAllRead,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/favourites', protect, getFavourites);
router.post('/favourites/:shopId', protect, addFavourite);
router.delete('/favourites/:shopId', protect, removeFavourite);
router.get('/notifications', protect, getNotifications);
router.patch('/notifications/read-all', protect, markAllRead);
router.patch('/notifications/:id/read', protect, markNotificationRead);

module.exports = router;
