const Author = require('../models/Author');
const Book = require('../models/Book');

// @desc    Get all authors with book count
// @route   GET /api/authors
// @access  Public
const getAuthors = async (req, res) => {
  try {
    const { search } = req.query;
    let query = {};
    if (search) {
      query.name = new RegExp(search, 'i');
    }

    const authors = await Author.find(query).sort({ name: 1 });
    
    // Attach book count for each author
    const authorsWithCount = await Promise.all(
      authors.map(async (author) => {
        const bookCount = await Book.countDocuments({ author: new RegExp(`^${author.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
        return {
          ...author.toObject(),
          bookCount
        };
      })
    );

    return res.json({
      success: true,
      count: authorsWithCount.length,
      authors: authorsWithCount
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get author by ID
// @route   GET /api/authors/:id
// @access  Public
const getAuthorById = async (req, res) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ success: false, message: 'Author not found' });
    }
    const books = await Book.find({ author: new RegExp(`^${author.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
    return res.json({
      success: true,
      author,
      bookCount: books.length,
      books
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create author
// @route   POST /api/authors
// @access  Private/Admin
const createAuthor = async (req, res) => {
  try {
    const { name, biography, country, image } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Author name is required' });
    }

    const existing = await Author.findOne({ name: name.trim() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Author with this name already exists' });
    }

    const author = await Author.create({
      name: name.trim(),
      biography: biography || '',
      country: country || 'Global',
      image: image || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80'
    });

    return res.status(201).json({ success: true, message: 'Author created successfully', author });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update author
// @route   PUT /api/authors/:id
// @access  Private/Admin
const updateAuthor = async (req, res) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ success: false, message: 'Author not found' });
    }

    const { name, biography, country, image } = req.body;
    const oldName = author.name;

    if (name && name !== author.name) {
      const existing = await Author.findOne({ name: name.trim(), _id: { $ne: req.params.id } });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Author with this name already exists' });
      }
      author.name = name.trim();
      // Update books with old author name to new author name
      await Book.updateMany({ author: oldName }, { author: author.name });
    }

    author.biography = biography !== undefined ? biography : author.biography;
    author.country = country || author.country;
    author.image = image || author.image;

    await author.save();
    return res.json({ success: true, message: 'Author updated successfully', author });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete author
// @route   DELETE /api/authors/:id
// @access  Private/Admin
const deleteAuthor = async (req, res) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ success: false, message: 'Author not found' });
    }

    const bookCount = await Book.countDocuments({ author: author.name });
    if (bookCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete author "${author.name}". There are ${bookCount} books assigned to this author.`
      });
    }

    await author.deleteOne();
    return res.json({ success: true, message: 'Author deleted successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAuthors,
  getAuthorById,
  createAuthor,
  updateAuthor,
  deleteAuthor
};
