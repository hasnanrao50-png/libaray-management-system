const express = require('express');
const router = express.Router();
const {
  createRequest,
  getMyRequests,
  cancelRequest,
  getAllRequests,
  approveRequest,
  rejectRequest
} = require('../controllers/requestController');
const { protect, adminOnly, studentOnly } = require('../middleware/authMiddleware');

router.post('/', protect, studentOnly, createRequest);
router.get('/my', protect, studentOnly, getMyRequests);
router.delete('/:id', protect, cancelRequest);

// Admin Routes
router.get('/admin', protect, adminOnly, getAllRequests);
router.put('/:id/approve', protect, adminOnly, approveRequest);
router.put('/:id/reject', protect, adminOnly, rejectRequest);

module.exports = router;
