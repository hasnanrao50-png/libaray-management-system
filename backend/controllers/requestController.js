const BookRequest = require('../models/BookRequest');
const Book = require('../models/Book');
const Borrowing = require('../models/Borrowing');
const Notification = require('../models/Notification');

const MAX_BORROW_LIMIT = parseInt(process.env.MAX_BORROW_LIMIT) || 3;
const DEFAULT_BORROW_DAYS = parseInt(process.env.DEFAULT_BORROW_DAYS) || 14;

// @desc    Submit a book request
// @route   POST /api/requests
// @access  Private/Student
const createRequest = async (req, res) => {
  try {
    const { bookId } = req.body;

    if (!bookId) {
      return res.status(400).json({ success: false, message: 'Book ID is required' });
    }

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    if (book.availableCopies <= 0) {
      return res.status(400).json({ success: false, message: 'This book currently has no available copies to request.' });
    }

    // Check duplicate active request for same book
    const existingActiveRequest = await BookRequest.findOne({
      user: req.user._id,
      book: bookId,
      status: { $in: ['Pending', 'Approved'] }
    });

    if (existingActiveRequest) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active request or borrowing for this book.'
      });
    }

    // Check student borrowing limit
    const activeBorrowingsCount = await Borrowing.countDocuments({
      user: req.user._id,
      status: { $in: ['Issued', 'Due Soon', 'Overdue'] }
    });

    const pendingRequestsCount = await BookRequest.countDocuments({
      user: req.user._id,
      status: 'Pending'
    });

    if ((activeBorrowingsCount + pendingRequestsCount) >= MAX_BORROW_LIMIT) {
      return res.status(400).json({
        success: false,
        message: `Borrowing limit reached. You can have a maximum of ${MAX_BORROW_LIMIT} active books/requests at a time.`
      });
    }

    const bookRequest = await BookRequest.create({
      user: req.user._id,
      book: bookId,
      requestDate: new Date(),
      status: 'Pending'
    });

    // Notify Student
    await Notification.create({
      user: req.user._id,
      title: 'Book Request Submitted',
      message: `Your request for "${book.title}" has been submitted successfully and is pending admin approval.`,
      type: 'info'
    });

    const populatedRequest = await BookRequest.findById(bookRequest._id).populate('book').populate('user', 'name studentId email');

    return res.status(201).json({
      success: true,
      message: 'Book request submitted successfully.',
      request: populatedRequest
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get current user requests
// @route   GET /api/requests/my
// @access  Private/Student
const getMyRequests = async (req, res) => {
  try {
    const requests = await BookRequest.find({ user: req.user._id })
      .populate('book')
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      count: requests.length,
      requests
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Cancel a pending request by student
// @route   DELETE /api/requests/:id
// @access  Private/Student
const cancelRequest = async (req, res) => {
  try {
    const request = await BookRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }

    if (request.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this request' });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a request that is already ${request.status}.`
      });
    }

    request.status = 'Cancelled';
    await request.save();

    await Notification.create({
      user: request.user,
      title: 'Request Cancelled',
      message: 'Your book request was cancelled.',
      type: 'warning'
    });

    return res.json({
      success: true,
      message: 'Book request cancelled successfully'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all requests (Admin)
// @route   GET /api/requests/admin
// @access  Private/Admin
const getAllRequests = async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = {};

    if (status && status !== 'all') {
      query.status = status;
    }

    let requests = await BookRequest.find(query)
      .populate('book')
      .populate('user', 'name studentId email department phone')
      .sort({ createdAt: -1 });

    if (search) {
      const searchLower = search.toLowerCase();
      requests = requests.filter(r => 
        (r.user && (r.user.name.toLowerCase().includes(searchLower) || r.user.studentId.toLowerCase().includes(searchLower))) ||
        (r.book && r.book.title.toLowerCase().includes(searchLower))
      );
    }

    return res.json({
      success: true,
      count: requests.length,
      requests
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Approve book request (Admin)
// @route   PUT /api/requests/:id/approve
// @access  Private/Admin
const approveRequest = async (req, res) => {
  try {
    const request = await BookRequest.findById(req.params.id).populate('book').populate('user');
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({ success: false, message: `Request is already ${request.status}` });
    }

    const book = await Book.findById(request.book._id);
    if (!book || book.availableCopies <= 0) {
      return res.status(400).json({ success: false, message: 'No available copies left for this book to approve request.' });
    }

    const issueDate = new Date();
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + DEFAULT_BORROW_DAYS);

    // Update request
    request.status = 'Approved';
    request.approvedDate = issueDate;
    request.issueDate = issueDate;
    request.dueDate = dueDate;
    await request.save();

    // Decrease available copies
    book.availableCopies = Math.max(0, book.availableCopies - 1);
    await book.save();

    // Create Borrowing record
    const borrowing = await Borrowing.create({
      user: request.user._id,
      book: book._id,
      requestId: request._id,
      issueDate,
      dueDate,
      status: 'Issued'
    });

    // Notify Student
    await Notification.create({
      user: request.user._id,
      title: 'Book Request Approved! 📚',
      message: `Your request for "${book.title}" has been APPROVED. Please collect your book. Due date is ${dueDate.toLocaleDateString()}.`,
      type: 'success'
    });

    return res.json({
      success: true,
      message: 'Request approved and book issued successfully.',
      request,
      borrowing
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reject book request (Admin)
// @route   PUT /api/requests/:id/reject
// @access  Private/Admin
const rejectRequest = async (req, res) => {
  try {
    const { adminNote } = req.body;
    const request = await BookRequest.findById(req.params.id).populate('book');
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({ success: false, message: `Request is already ${request.status}` });
    }

    request.status = 'Rejected';
    request.rejectedDate = new Date();
    if (adminNote) request.adminNote = adminNote;
    await request.save();

    // Notify Student
    await Notification.create({
      user: request.user,
      title: 'Book Request Rejected',
      message: `Your request for "${request.book ? request.book.title : 'Book'}" was rejected. ${adminNote ? 'Reason: ' + adminNote : ''}`,
      type: 'error'
    });

    return res.json({
      success: true,
      message: 'Book request rejected',
      request
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createRequest,
  getMyRequests,
  cancelRequest,
  getAllRequests,
  approveRequest,
  rejectRequest
};
