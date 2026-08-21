const express = require('express');
const router = express.Router();
const {
  getMyBorrowings,
  getMyReturnHistory,
  getAllBorrowings,
  returnBook,
  extendDueDate
} = require('../controllers/borrowingController');
const { protect, adminOnly, studentOnly } = require('../middleware/authMiddleware');

router.get('/my', protect, studentOnly, getMyBorrowings);
router.get('/history', protect, studentOnly, getMyReturnHistory);

// Admin Routes
router.get('/admin', protect, adminOnly, getAllBorrowings);
router.put('/:id/return', protect, adminOnly, returnBook);
router.put('/:id/extend', protect, adminOnly, extendDueDate);

module.exports = router;
