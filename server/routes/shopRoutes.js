const express = require('express');
const {
  createShop,
  getMyShop,
  getShopById,
  updateMyShop,
  verifyShop,
  getNearbyShops,
} = require('../controllers/shopController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Public (specific routes BEFORE /:id)
router.get('/nearby', getNearbyShops);

// Owner routes
router.post('/', protect, authorize('owner'), createShop);
router.get('/my', protect, authorize('owner'), getMyShop);
router.put('/my', protect, authorize('owner'), updateMyShop);

// Admin
router.patch('/:id/verify', protect, authorize('admin'), verifyShop);

// Public
router.get('/:id', getShopById);

module.exports = router;