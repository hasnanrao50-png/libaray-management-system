const Book = require('../models/Book');
const Author = require('../models/Author');
const Category = require('../models/Category');
const User = require('../models/User');
const BookRequest = require('../models/BookRequest');
const Borrowing = require('../models/Borrowing');
const Notification = require('../models/Notification');

// @desc    Get Student Dashboard Metrics
// @route   GET /api/user/dashboard
// @access  Private/Student
const getUserDashboard = async (req, res) => {
  try {
    const userId = req.user._id;

    // Total available books in library
    const books = await Book.find({});
    const totalBooksAvailable = books.reduce((acc, b) => acc + (b.availableCopies || 0), 0);

    // Student stats
    const activeBorrowings = await Borrowing.find({
      user: userId,
      status: { $ne: 'Returned' }
    }).populate('book');

    const pendingRequestsCount = await BookRequest.countDocuments({ user: userId, status: 'Pending' });
    const returnedCount = await Borrowing.countDocuments({ user: userId, status: 'Returned' });

    // Calculate overdue vs due soon
    const now = new Date();
    let overdueCount = 0;
    let dueSoonBooks = [];

    const processedBorrowings = activeBorrowings.map(b => {
      const bObj = b.toObject();
      const diffTime = new Date(bObj.dueDate).getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      bObj.daysRemaining = diffDays;

      if (diffDays < 0) {
        overdueCount++;
        bObj.status = 'Overdue';
      } else if (diffDays <= 3) {
        bObj.status = 'Due Soon';
        dueSoonBooks.push(bObj);
      } else {
        bObj.status = 'Issued';
      }
      return bObj;
    });

    // Recent notifications
    const notifications = await Notification.find({ user: userId }).sort({ createdAt: -1 }).limit(5);

    return res.json({
      success: true,
      stats: {
        totalBooksAvailable,
        myIssuedBooks: activeBorrowings.length,
        pendingRequests: pendingRequestsCount,
        returnedBooks: returnedCount,
        overdueBooks: overdueCount
      },
      recentlyIssued: processedBorrowings.slice(0, 5),
      dueSoonBooks,
      notifications
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get Admin Dashboard Metrics & Chart Data
// @route   GET /api/admin/dashboard
// @access  Private/Admin
const getAdminDashboard = async (req, res) => {
  try {
    const totalBooks = await Book.countDocuments({});
    const totalAuthors = await Author.countDocuments({});
    const totalCategories = await Category.countDocuments({});
    const totalStudents = await User.countDocuments({ role: 'student' });

    const allBooks = await Book.find({});
    const availableBooksCount = allBooks.reduce((acc, b) => acc + (b.availableCopies || 0), 0);

    const activeIssuedCount = await Borrowing.countDocuments({ status: { $ne: 'Returned' } });
    const pendingRequestsCount = await BookRequest.countDocuments({ status: 'Pending' });
    const returnedCount = await Borrowing.countDocuments({ status: 'Returned' });

    // Calculate overdue books count
    const now = new Date();
    const overdueCount = await Borrowing.countDocuments({
      status: { $ne: 'Returned' },
      dueDate: { $lt: now }
    });

    // Books by Category for Chart
    const categories = await Category.find({});
    const booksByCategory = await Promise.all(
      categories.map(async (c) => {
        const count = await Book.countDocuments({ category: new RegExp(`^${c.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
        return { category: c.name, count };
      })
    );

    // Request Status breakdown
    const requestStatusCounts = {
      pending: pendingRequestsCount,
      approved: await BookRequest.countDocuments({ status: 'Approved' }),
      rejected: await BookRequest.countDocuments({ status: 'Rejected' }),
      cancelled: await BookRequest.countDocuments({ status: 'Cancelled' })
    };

    // Recent activity logs
    const recentRequests = await BookRequest.find({})
      .populate('user', 'name studentId')
      .populate('book', 'title')
      .sort({ createdAt: -1 })
      .limit(5);

    return res.json({
      success: true,
      stats: {
        totalBooks,
        totalAuthors,
        totalCategories,
        totalStudents,
        availableBooks: availableBooksCount,
        issuedBooks: activeIssuedCount,
        pendingRequests: pendingRequestsCount,
        returnedBooks: returnedCount,
        overdueBooks: overdueCount
      },
      charts: {
        booksByCategory,
        requestStatusCounts
      },
      recentRequests
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getUserDashboard,
  getAdminDashboard
};
