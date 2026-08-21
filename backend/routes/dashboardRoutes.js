const express = require('express');
const router = express.Router();
const {
  getUserDashboard,
  getAdminDashboard
} = require('../controllers/dashboardController');
const { protect, adminOnly, studentOnly } = require('../middleware/authMiddleware');

router.get('/user/dashboard', protect, studentOnly, getUserDashboard);
router.get('/user', protect, studentOnly, getUserDashboard);

router.get('/admin/dashboard', protect, adminOnly, getAdminDashboard);
router.get('/admin', protect, adminOnly, getAdminDashboard);

module.exports = router;
