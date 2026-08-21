const Borrowing = require('../models/Borrowing');
const Book = require('../models/Book');
const BookRequest = require('../models/BookRequest');
const Notification = require('../models/Notification');

// Helper to update borrowing status based on due date
const calculateBorrowingState = (b) => {
  const obj = b.toObject ? b.toObject() : { ...b };
  if (obj.status === 'Returned') {
    obj.daysRemaining = 0;
    return obj;
  }

  const now = new Date();
  const dueDate = new Date(obj.dueDate);
  const diffTime = dueDate.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  obj.daysRemaining = diffDays;

  if (diffDays < 0) {
    obj.status = 'Overdue';
    obj.daysOverdue = Math.abs(diffDays);
  } else if (diffDays <= 3) {
    obj.status = 'Due Soon';
  } else {
    obj.status = 'Issued';
  }

  return obj;
};

// @desc    Get student's active issued books
// @route   GET /api/borrowings/my
// @access  Private/Student
const getMyBorrowings = async (req, res) => {
  try {
    const borrowings = await Borrowing.find({
      user: req.user._id,
      status: { $ne: 'Returned' }
    })
      .populate('book')
      .sort({ dueDate: 1 });

    const formatted = borrowings.map(calculateBorrowingState);

    return res.json({
      success: true,
      count: formatted.length,
      borrowings: formatted
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get student's return history
// @route   GET /api/borrowings/history
// @access  Private/Student
const getMyReturnHistory = async (req, res) => {
  try {
    const history = await Borrowing.find({
      user: req.user._id,
      status: 'Returned'
    })
      .populate('book')
      .sort({ returnDate: -1 });

    return res.json({
      success: true,
      count: history.length,
      history
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all borrowings (Admin)
// @route   GET /api/admin/borrowings
// @access  Private/Admin
const getAllBorrowings = async (req, res) => {
  try {
    const { status, search } = req.query;

    let query = {};
    if (status && status !== 'all') {
      if (status === 'overdue') {
        query.status = { $ne: 'Returned' };
        query.dueDate = { $lt: new Date() };
      } else {
        query.status = status;
      }
    }

    let borrowings = await Borrowing.find(query)
      .populate('book')
      .populate('user', 'name studentId email department phone')
      .sort({ createdAt: -1 });

    let formatted = borrowings.map(calculateBorrowingState);

    if (search) {
      const searchLower = search.toLowerCase();
      formatted = formatted.filter(b => 
        (b.user && (b.user.name.toLowerCase().includes(searchLower) || b.user.studentId.toLowerCase().includes(searchLower))) ||
        (b.book && (b.book.title.toLowerCase().includes(searchLower) || b.book.isbn.toLowerCase().includes(searchLower)))
      );
    }

    return res.json({
      success: true,
      count: formatted.length,
      borrowings: formatted
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Mark book as returned
// @route   PUT /api/borrowings/:id/return
// @access  Private/Admin
const returnBook = async (req, res) => {
  try {
    const borrowing = await Borrowing.findById(req.params.id).populate('book').populate('user');
    if (!borrowing) {
      return res.status(404).json({ success: false, message: 'Borrowing record not found' });
    }

    if (borrowing.status === 'Returned') {
      return res.status(400).json({ success: false, message: 'Book is already returned' });
    }

    const returnDate = new Date();
    borrowing.returnDate = returnDate;
    borrowing.status = 'Returned';
    await borrowing.save();

    // Increase available copies for the book
    if (borrowing.book) {
      const book = await Book.findById(borrowing.book._id);
      if (book) {
        book.availableCopies = Math.min(book.totalCopies, book.availableCopies + 1);
        await book.save();
      }
    }

    // Update associated request status if exists
    if (borrowing.requestId) {
      await BookRequest.findByIdAndUpdate(borrowing.requestId, { status: 'Returned' });
    }

    // Notify Student
    if (borrowing.user) {
      await Notification.create({
        user: borrowing.user._id,
        title: 'Book Returned Successfully 📖',
        message: `Your returned book "${borrowing.book ? borrowing.book.title : 'Book'}" has been processed by the library. Thank you!`,
        type: 'success'
      });
    }

    return res.json({
      success: true,
      message: 'Book marked as returned successfully',
      borrowing
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Extend borrowing due date
// @route   PUT /api/borrowings/:id/extend
// @access  Private/Admin
const extendDueDate = async (req, res) => {
  try {
    const { days } = req.body;
    const extendDays = parseInt(days) || 7;

    const borrowing = await Borrowing.findById(req.params.id).populate('book').populate('user');
    if (!borrowing) {
      return res.status(404).json({ success: false, message: 'Borrowing record not found' });
    }

    if (borrowing.status === 'Returned') {
      return res.status(400).json({ success: false, message: 'Cannot extend due date for a returned book' });
    }

    const currentDue = new Date(borrowing.dueDate);
    currentDue.setDate(currentDue.getDate() + extendDays);
    borrowing.dueDate = currentDue;

    if (currentDue > new Date()) {
      borrowing.status = 'Issued';
    }

    await borrowing.save();

    // Notify Student
    await Notification.create({
      user: borrowing.user._id,
      title: 'Due Date Extended 📅',
      message: `The due date for "${borrowing.book ? borrowing.book.title : 'Book'}" has been extended to ${currentDue.toLocaleDateString()}.`,
      type: 'info'
    });

    return res.json({
      success: true,
      message: `Due date extended by ${extendDays} days`,
      borrowing: calculateBorrowingState(borrowing)
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getMyBorrowings,
  getMyReturnHistory,
  getAllBorrowings,
  returnBook,
  extendDueDate
};
