const mongoose = require('mongoose');

const authorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Author name is required'],
    trim: true,
    unique: true
  },
  biography: {
    type: String,
    default: ''
  },
  country: {
    type: String,
    default: 'Global'
  },
  image: {
    type: String,
    default: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Author', authorSchema);
