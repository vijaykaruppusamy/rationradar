const express = require('express');
const {
  createShop,
  getMyShop,
  getShopById,
  updateMyShop,
  verifyShop,
  deleteShopAdmin,
  getNearbyShops,
  getVerifiedShops,
  getAllShopsAdmin,
} = require('../controllers/shopController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Specific routes BEFORE /:id
router.get('/', getVerifiedShops);
router.get('/nearby', getNearbyShops);
router.get('/admin/all', protect, authorize('admin'), getAllShopsAdmin);

// Owner routes
router.post('/', protect, authorize('owner'), createShop);
router.get('/my', protect, authorize('owner'), getMyShop);
router.put('/my', protect, authorize('owner'), updateMyShop);

// Admin
router.patch('/:id/verify', protect, authorize('admin'), verifyShop);
router.delete('/:id', protect, authorize('admin'), deleteShopAdmin);

// Public
router.get('/:id', getShopById);

module.exports = router;
