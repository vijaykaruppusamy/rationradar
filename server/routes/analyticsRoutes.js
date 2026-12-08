const express = require('express');
const { ownerAnalytics, adminAnalytics } = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/owner', protect, authorize('owner'), ownerAnalytics);
router.get('/admin', protect, authorize('admin'), adminAnalytics);

module.exports = router;