const express = require('express');
const {
  createReport,
  getMyShopReports,
  getAdminReports,
  resolveReport,
} = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, authorize('customer'), createReport);
router.get('/my', protect, authorize('owner'), getMyShopReports);
router.get('/admin', protect, authorize('admin'), getAdminReports);
router.patch('/:id/resolve', protect, authorize('owner', 'admin'), resolveReport);

module.exports = router;
