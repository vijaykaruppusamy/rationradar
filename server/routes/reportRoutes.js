const express = require('express');
const { createReport, getMyShopReports } = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, authorize('customer'), createReport);
router.get('/my', protect, authorize('owner'), getMyShopReports);

module.exports = router;