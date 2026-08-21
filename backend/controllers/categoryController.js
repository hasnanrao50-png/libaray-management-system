const Category = require('../models/Category');
const Book = require('../models/Book');

// @desc    Get all categories with book count
// @route   GET /api/categories
// @access  Public
const getCategories = async (req, res) => {
  try {
    const { search } = req.query;
    let query = {};
    if (search) {
      query.name = new RegExp(search, 'i');
    }

    const categories = await Category.find(query).sort({ name: 1 });
    
    // Attach book count for each category
    const categoriesWithCount = await Promise.all(
      categories.map(async (cat) => {
        const bookCount = await Book.countDocuments({ category: new RegExp(`^${cat.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
        return {
          ...cat.toObject(),
          bookCount
        };
      })
    );

    return res.json({
      success: true,
      count: categoriesWithCount.length,
      categories: categoriesWithCount
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create category
// @route   POST /api/categories
// @access  Private/Admin
const createCategory = async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const existing = await Category.findOne({ name: name.trim() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Category with this name already exists' });
    }

    const category = await Category.create({
      name: name.trim(),
      description: description || ''
    });

    return res.status(201).json({ success: true, message: 'Category created successfully', category });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update category
// @route   PUT /api/categories/:id
// @access  Private/Admin
const updateCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const { name, description } = req.body;
    const oldName = category.name;

    if (name && name !== category.name) {
      const existing = await Category.findOne({ name: name.trim(), _id: { $ne: req.params.id } });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Category with this name already exists' });
      }
      category.name = name.trim();
      // Update books with old category name to new category name
      await Book.updateMany({ category: oldName }, { category: category.name });
    }

    category.description = description !== undefined ? description : category.description;

    await category.save();
    return res.json({ success: true, message: 'Category updated successfully', category });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete category
// @route   DELETE /api/categories/:id
// @access  Private/Admin
const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const bookCount = await Book.countDocuments({ category: category.name });
    if (bookCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category "${category.name}". There are ${bookCount} books assigned to this category.`
      });
    }

    await category.deleteOne();
    return res.json({ success: true, message: 'Category deleted successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory
};
