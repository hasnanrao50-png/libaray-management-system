const Book = require('../models/Book');
const Borrowing = require('../models/Borrowing');
const BookRequest = require('../models/BookRequest');

// @desc    Get all books with search, filter, and pagination
// @route   GET /api/books
// @access  Public
const getBooks = async (req, res) => {
  try {
    const { search, category, author, availability, sortBy } = req.query;

    let query = {};

    // Search by title, author, ISBN, category
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { title: searchRegex },
        { author: searchRegex },
        { isbn: searchRegex },
        { category: searchRegex }
      ];
    }

    // Filter by Category
    if (category && category !== 'all') {
      query.category = category;
    }

    // Filter by Author
    if (author && author !== 'all') {
      query.author = author;
    }

    // Filter by Availability
    if (availability) {
      if (availability === 'available') {
        query.availableCopies = { $gt: 0 };
      } else if (availability === 'unavailable') {
        query.availableCopies = { $eq: 0 };
      }
    }

    // Sorting
    let sortOptions = { createdAt: -1 };
    if (sortBy === 'title_asc') sortOptions = { title: 1 };
    if (sortBy === 'title_desc') sortOptions = { title: -1 };
    if (sortBy === 'newest') sortOptions = { createdAt: -1 };
    if (sortBy === 'oldest') sortOptions = { createdAt: 1 };

    const books = await Book.find(query).sort(sortOptions);

    return res.json({
      success: true,
      count: books.length,
      books
    });
  } catch (error) {
    console.error('Get books error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single book by ID
// @route   GET /api/books/:id
// @access  Public
const getBookById = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }
    return res.json({ success: true, book });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a new book
// @route   POST /api/books
// @access  Private/Admin
const createBook = async (req, res) => {
  try {
    const {
      title,
      author,
      category,
      isbn,
      publisher,
      publicationYear,
      description,
      coverImage,
      totalCopies,
      availableCopies,
      shelfNumber
    } = req.body;

    if (!title || !author || !category || !isbn) {
      return res.status(400).json({ success: false, message: 'Title, Author, Category, and ISBN are required' });
    }

    const existingIsbn = await Book.findOne({ isbn: isbn.trim() });
    if (existingIsbn) {
      return res.status(400).json({ success: false, message: 'A book with this ISBN already exists' });
    }

    const total = parseInt(totalCopies) || 1;
    const avail = availableCopies !== undefined ? parseInt(availableCopies) : total;

    const book = await Book.create({
      title: title.trim(),
      author: author.trim(),
      category: category.trim(),
      isbn: isbn.trim(),
      publisher: publisher || 'Academic Press',
      publicationYear: publicationYear || new Date().getFullYear(),
      description: description || '',
      coverImage: coverImage || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80',
      totalCopies: total,
      availableCopies: avail,
      shelfNumber: shelfNumber || 'A-1'
    });

    return res.status(201).json({
      success: true,
      message: 'Book created successfully',
      book
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update a book
// @route   PUT /api/books/:id
// @access  Private/Admin
const updateBook = async (req, res) => {
  try {
    let book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    const {
      title,
      author,
      category,
      isbn,
      publisher,
      publicationYear,
      description,
      coverImage,
      totalCopies,
      availableCopies,
      shelfNumber
    } = req.body;

    if (isbn && isbn !== book.isbn) {
      const existingIsbn = await Book.findOne({ isbn: isbn.trim(), _id: { $ne: req.params.id } });
      if (existingIsbn) {
        return res.status(400).json({ success: false, message: 'ISBN already in use by another book' });
      }
    }

    book.title = title ? title.trim() : book.title;
    book.author = author ? author.trim() : book.author;
    book.category = category ? category.trim() : book.category;
    book.isbn = isbn ? isbn.trim() : book.isbn;
    book.publisher = publisher || book.publisher;
    book.publicationYear = publicationYear || book.publicationYear;
    book.description = description !== undefined ? description : book.description;
    book.coverImage = coverImage || book.coverImage;
    book.totalCopies = totalCopies !== undefined ? parseInt(totalCopies) : book.totalCopies;
    book.availableCopies = availableCopies !== undefined ? parseInt(availableCopies) : book.availableCopies;
    book.shelfNumber = shelfNumber || book.shelfNumber;

    const updatedBook = await book.save();
    return res.json({
      success: true,
      message: 'Book updated successfully',
      book: updatedBook
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a book
// @route   DELETE /api/books/:id
// @access  Private/Admin
const deleteBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    // Check if there are active borrowings for this book
    const activeBorrowings = await Borrowing.find({
      book: req.params.id,
      status: { $in: ['Issued', 'Due Soon', 'Overdue'] }
    });

    if (activeBorrowings.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete book. There are currently ${activeBorrowings.length} active issued copies.`
      });
    }

    // Also clean up pending book requests for this book
    await BookRequest.deleteMany({ book: req.params.id });

    await book.deleteOne();
    return res.json({
      success: true,
      message: 'Book deleted successfully'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook
};
