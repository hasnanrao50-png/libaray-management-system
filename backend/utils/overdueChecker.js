const Borrowing = require('../models/Borrowing');
const Notification = require('../models/Notification');

const checkOverdueBooks = async () => {
  try {
    const now = new Date();
    const activeBorrowings = await Borrowing.find({
      status: { $in: ['Issued', 'Due Soon'] },
      dueDate: { $lt: now }
    }).populate('book').populate('user');

    for (const b of activeBorrowings) {
      b.status = 'Overdue';
      await b.save();

      // Check if overdue notification already sent today
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const existingNotif = await Notification.findOne({
        user: b.user._id,
        title: 'Book Overdue Alert ⚠️',
        createdAt: { $gte: startOfDay }
      });

      if (!existingNotif && b.user) {
        await Notification.create({
          user: b.user._id,
          title: 'Book Overdue Alert ⚠️',
          message: `The book "${b.book ? b.book.title : 'Book'}" was due on ${new Date(b.dueDate).toLocaleDateString()} and is now OVERDUE. Please return it as soon as possible.`,
          type: 'error'
        });
      }
    }
  } catch (error) {
    console.error('Overdue checker error:', error.message);
  }
};

module.exports = checkOverdueBooks;
