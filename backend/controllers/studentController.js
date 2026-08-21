const User = require('../models/User');
const Borrowing = require('../models/Borrowing');
const BookRequest = require('../models/BookRequest');

// @desc    Get all students
// @route   GET /api/students
// @access  Private/Admin
const getStudents = async (req, res) => {
  try {
    const { search, department, status } = req.query;

    let query = { role: 'student' };

    if (search) {
      const regex = new RegExp(search, 'i');
      query.$or = [{ name: regex }, { studentId: regex }, { email: regex }];
    }

    if (department && department !== 'all') {
      query.department = department;
    }

    if (status && status !== 'all') {
      query.status = status;
    }

    const students = await User.find(query).select('-password').sort({ createdAt: -1 });

    return res.json({
      success: true,
      count: students.length,
      students
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single student details with borrowings and requests
// @route   GET /api/students/:id
// @access  Private/Admin
const getStudentById = async (req, res) => {
  try {
    const student = await User.findById(req.params.id).select('-password');
    if (!student || student.role !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const borrowings = await Borrowing.find({ user: student._id }).populate('book').sort({ createdAt: -1 });
    const requests = await BookRequest.find({ user: student._id }).populate('book').sort({ createdAt: -1 });

    return res.json({
      success: true,
      student,
      borrowings,
      requests
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update student status or details
// @route   PUT /api/students/:id
// @access  Private/Admin
const updateStudent = async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const { name, phone, department, semester, status } = req.body;

    student.name = name ? name.trim() : student.name;
    student.phone = phone !== undefined ? phone : student.phone;
    student.department = department !== undefined ? department : student.department;
    student.semester = semester !== undefined ? semester : student.semester;
    if (status && ['active', 'inactive'].includes(status)) {
      student.status = status;
    }

    await student.save();
    return res.json({
      success: true,
      message: 'Student record updated successfully',
      student
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete student account
// @route   DELETE /api/students/:id
// @access  Private/Admin
const deleteStudent = async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // Check active borrowings
    const activeBorrowings = await Borrowing.countDocuments({
      user: student._id,
      status: { $in: ['Issued', 'Due Soon', 'Overdue'] }
    });

    if (activeBorrowings > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete student account. The student has ${activeBorrowings} active borrowed books.`
      });
    }

    await BookRequest.deleteMany({ user: student._id });
    await Borrowing.deleteMany({ user: student._id });
    await student.deleteOne();

    return res.json({
      success: true,
      message: 'Student account deleted successfully'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getStudents,
  getStudentById,
  updateStudent,
  deleteStudent
};
