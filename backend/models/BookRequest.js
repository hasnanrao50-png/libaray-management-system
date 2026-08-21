const mongoose = require('mongoose');

const bookRequestSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  book: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Book',
    required: true
  },
  requestDate: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected', 'Returned', 'Cancelled'],
    default: 'Pending'
  },
  approvedDate: {
    type: Date
  },
  rejectedDate: {
    type: Date
  },
  adminNote: {
    type: String,
    default: ''
  },
  issueDate: {
    type: Date
  },
  dueDate: {
    type: Date
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('BookRequest', bookRequestSchema);
