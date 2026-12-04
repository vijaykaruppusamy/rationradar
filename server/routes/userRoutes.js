const express = require('express');
const { addFavourite, removeFavourite, getNotifications } = require('../controllers/userController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/favourites/:shopId', protect, addFavourite);
router.delete('/favourites/:shopId', protect, removeFavourite);
router.get('/notifications', protect, getNotifications);

module.exports = router;