const express = require('express');
const {
  updateStock,
  stockArrived,
  getMyStock,
  getShopStock,
} = require('../controllers/stockController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Owner
router.get('/my', protect, authorize('owner'), getMyStock);
router.put('/my', protect, authorize('owner'), updateStock);
router.post('/my/arrived', protect, authorize('owner'), stockArrived);

// Public
router.get('/shop/:shopId', getShopStock);

module.exports = router;