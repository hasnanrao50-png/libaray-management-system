const User = require('../models/User');
const Category = require('../models/Category');
const Author = require('../models/Author');
const Book = require('../models/Book');
const BookRequest = require('../models/BookRequest');
const Borrowing = require('../models/Borrowing');
const Notification = require('../models/Notification');

const seedData = async () => {
  try {
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount > 0) {
      console.log('Database already initialized. Skipping full re-seeding.');
      return;
    }

    console.log('🌱 Seeding initial Library Management System database...');

    // 1. Create Admin
    const admin = await User.create({
      name: 'Library Administrator',
      email: 'admin@library.com',
      password: 'admin123',
      role: 'admin',
      phone: '+1 555-0199',
      department: 'Library Management',
      semester: 'N/A',
      profileImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
    });

    // 2. Create Sample Students
    const student1 = await User.create({
      name: 'John Doe',
      studentId: 'STU-2026-001',
      email: 'student@library.com',
      password: 'student123',
      role: 'student',
      phone: '+1 555-0101',
      department: 'Computer Science',
      semester: '6th',
      profileImage: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80'
    });

    const student2 = await User.create({
      name: 'Sarah Smith',
      studentId: 'STU-2026-002',
      email: 'sarah@library.com',
      password: 'student123',
      role: 'student',
      phone: '+1 555-0102',
      department: 'Electrical Engineering',
      semester: '4th',
      profileImage: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
    });

    const student3 = await User.create({
      name: 'Alex Johnson',
      studentId: 'STU-2026-003',
      email: 'alex@library.com',
      password: 'student123',
      role: 'student',
      phone: '+1 555-0103',
      department: 'Software Engineering',
      semester: '8th',
      profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
    });

    // 3. Create Categories
    const categoriesData = [
      { name: 'Computer Science', description: 'Foundations of computing, algorithms, and computing hardware systems.' },
      { name: 'Web Development', description: 'Modern web technology, full-stack frameworks, HTML, CSS, JS, and APIs.' },
      { name: 'Programming', description: 'Core programming languages, code craft, clean practices, and design patterns.' },
      { name: 'Database', description: 'Relational & NoSQL database management systems, SQL, data modeling, and indexing.' },
      { name: 'Networking', description: 'Computer networks, OSI architecture, TCP/IP protocols, and cloud infrastructure.' },
      { name: 'Artificial Intelligence', description: 'Machine learning, neural networks, deep learning, and intelligent agents.' },
      { name: 'Mathematics', description: 'Discrete mathematics, linear algebra, calculus, and probability for computer science.' },
      { name: 'Cyber Security', description: 'Ethical hacking, network defense, cryptography, and information security.' },
      { name: 'Data Science', description: 'Data analysis, visualization, statistical computing, and predictive analytics.' },
      { name: 'Software Engineering', description: 'System design architecture, testing, agile workflows, and project execution.' }
    ];

    const categories = await Category.insertMany(categoriesData);

    // 4. Create Authors
    const authorsData = [
      { name: 'Robert C. Martin', biography: 'Software engineer and author known as "Uncle Bob". Advocate of agile development and clean code.', country: 'United States' },
      { name: 'Martin Fowler', biography: 'British software developer, author and speaker on software architecture and refactoring.', country: 'United Kingdom' },
      { name: 'Thomas H. Cormen', biography: 'Co-author of Introduction to Algorithms and Professor Emeritus of Computer Science at Dartmouth.', country: 'United States' },
      { name: 'Andrew S. Tanenbaum', biography: 'Computer scientist and author of legendary computer networking and operating systems textbooks.', country: 'Netherlands' },
      { name: 'Kyle Simpson', biography: 'Evangelist of the Open Web, author of You Don\'t Know JS series.', country: 'United States' },
      { name: 'Stuart Russell', biography: 'Professor of Computer Science at UC Berkeley, pioneer in Artificial Intelligence.', country: 'United Kingdom' },
      { name: 'Donald Knuth', biography: 'Computer scientist and mathematician, author of The Art of Computer Programming.', country: 'United States' },
      { name: 'Eric Freeman', biography: 'Computer scientist with a PhD from Yale, author of Head First design books.', country: 'United States' }
    ];

    const authors = await Author.insertMany(authorsData);

    // 5. Create 15 Sample Books
    const booksData = [
      {
        title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
        author: 'Robert C. Martin',
        category: 'Programming',
        isbn: '978-0132350884',
        publisher: 'Prentice Hall',
        publicationYear: 2008,
        description: 'Even bad code can function. But if code isn\'t clean, it can bring a development organization to its knees. Every year, countless hours and significant resources are lost because of poorly written code. But it doesn\'t have to be that way.',
        coverImage: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=400&auto=format&fit=crop&q=80',
        totalCopies: 5,
        availableCopies: 4,
        shelfNumber: 'CS-101'
      },
      {
        title: 'Clean Architecture: A Craftsman\'s Guide to Software Structure',
        author: 'Robert C. Martin',
        category: 'Software Engineering',
        isbn: '978-0134494166',
        publisher: 'Prentice Hall',
        publicationYear: 2017,
        description: 'Practical software architecture solutions from legendary software craftsman Robert C. Martin. Learn universal rules of software structure and architecture.',
        coverImage: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80',
        totalCopies: 4,
        availableCopies: 3,
        shelfNumber: 'CS-102'
      },
      {
        title: 'Refactoring: Improving the Design of Existing Code',
        author: 'Martin Fowler',
        category: 'Software Engineering',
        isbn: '978-0134757599',
        publisher: 'Addison-Wesley Professional',
        publicationYear: 2018,
        description: 'For more than twenty years, serious programmers have relied on Martin Fowler\'s Refactoring to improve the design of existing code and enhance software maintainability.',
        coverImage: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&auto=format&fit=crop&q=80',
        totalCopies: 3,
        availableCopies: 2,
        shelfNumber: 'SE-201'
      },
      {
        title: 'Introduction to Algorithms (4th Edition)',
        author: 'Thomas H. Cormen',
        category: 'Computer Science',
        isbn: '978-0262046305',
        publisher: 'MIT Press',
        publicationYear: 2022,
        description: 'Comprehensive introduction to the modern study of computer algorithms. It covers a broad range of algorithms in depth, yet makes their design and analysis accessible.',
        coverImage: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=400&auto=format&fit=crop&q=80',
        totalCopies: 6,
        availableCopies: 5,
        shelfNumber: 'AL-301'
      },
      {
        title: 'Computer Networks (5th Edition)',
        author: 'Andrew S. Tanenbaum',
        category: 'Networking',
        isbn: '978-0132126953',
        publisher: 'Pearson',
        publicationYear: 2010,
        description: 'The definitive introduction to computer networks. Explores full protocol stacks from physical layer to application protocols including wireless, internet, and security.',
        coverImage: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=400&auto=format&fit=crop&q=80',
        totalCopies: 4,
        availableCopies: 3,
        shelfNumber: 'NET-101'
      },
      {
        title: 'You Don\'t Know JS Yet: Scope & Closures',
        author: 'Kyle Simpson',
        category: 'Web Development',
        isbn: '978-1838833961',
        publisher: 'O\'Reilly Media',
        publicationYear: 2020,
        description: 'Deep dive into JavaScript core mechanics. Learn how lexical scope, closures, lexical environment, and hoisting work behind the scenes in V8.',
        coverImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=400&auto=format&fit=crop&q=80',
        totalCopies: 5,
        availableCopies: 5,
        shelfNumber: 'WEB-401'
      },
      {
        title: 'Artificial Intelligence: A Modern Approach (4th Edition)',
        author: 'Stuart Russell',
        category: 'Artificial Intelligence',
        isbn: '978-0134610993',
        publisher: 'Pearson',
        publicationYear: 2020,
        description: 'The standard textbook in artificial intelligence. Comprehensive coverage of machine learning, deep learning, probabilistic reasoning, robotics, and natural language processing.',
        coverImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&auto=format&fit=crop&q=80',
        totalCopies: 4,
        availableCopies: 4,
        shelfNumber: 'AI-501'
      },
      {
        title: 'Head First Design Patterns',
        author: 'Eric Freeman',
        category: 'Programming',
        isbn: '978-0596007126',
        publisher: 'O\'Reilly Media',
        publicationYear: 2004,
        description: 'At any given moment someone has already solved your problem. This book shows you the tried-and-true software design patterns used by developers.',
        coverImage: 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=400&auto=format&fit=crop&q=80',
        totalCopies: 5,
        availableCopies: 4,
        shelfNumber: 'PRG-102'
      },
      {
        title: 'Database System Concepts (7th Edition)',
        author: 'Robert C. Martin',
        category: 'Database',
        isbn: '978-0078022159',
        publisher: 'McGraw-Hill',
        publicationYear: 2019,
        description: 'Fundamental concepts of database management. Covers SQL, relational algebra, transaction processing, concurrency control, and distributed databases.',
        coverImage: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=400&auto=format&fit=crop&q=80',
        totalCopies: 3,
        availableCopies: 3,
        shelfNumber: 'DB-201'
      },
      {
        title: 'The Art of Computer Programming, Vol 1',
        author: 'Donald Knuth',
        category: 'Computer Science',
        isbn: '978-0201896831',
        publisher: 'Addison-Wesley',
        publicationYear: 1997,
        description: 'The monumental work that set the standard for computer science literature. Volume 1 covers fundamental algorithms, information structures, and dynamic storage.',
        coverImage: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=400&auto=format&fit=crop&q=80',
        totalCopies: 2,
        availableCopies: 2,
        shelfNumber: 'CS-901'
      },
      {
        title: 'Practical Malware Analysis',
        author: 'Andrew S. Tanenbaum',
        category: 'Cyber Security',
        isbn: '978-1593272906',
        publisher: 'No Starch Press',
        publicationYear: 2012,
        description: 'The hands-on guide to dissecting malicious software. Learn disassembly, debugging, reverse engineering, and behavioral analysis.',
        coverImage: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=400&auto=format&fit=crop&q=80',
        totalCopies: 3,
        availableCopies: 3,
        shelfNumber: 'SEC-301'
      },
      {
        title: 'Python for Data Analysis (3rd Edition)',
        author: 'Kyle Simpson',
        category: 'Data Science',
        isbn: '978-1098114008',
        publisher: 'O\'Reilly Media',
        publicationYear: 2022,
        description: 'Complete guide for manipulating, processing, cleaning, and crunching datasets in Python using Pandas, NumPy, and Matplotlib.',
        coverImage: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&auto=format&fit=crop&q=80',
        totalCopies: 4,
        availableCopies: 4,
        shelfNumber: 'DS-401'
      },
      {
        title: 'Discrete Mathematics and Its Applications',
        author: 'Thomas H. Cormen',
        category: 'Mathematics',
        isbn: '978-1259676512',
        publisher: 'McGraw-Hill',
        publicationYear: 2018,
        description: 'Fosters mathematical maturity by introducing logic, proofs, set theory, graph theory, combinatorics, and recurrence relations.',
        coverImage: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=400&auto=format&fit=crop&q=80',
        totalCopies: 5,
        availableCopies: 5,
        shelfNumber: 'MATH-101'
      },
      {
        title: 'Full Stack JavaScript Development with Express & Node',
        author: 'Eric Freeman',
        category: 'Web Development',
        isbn: '978-1491956878',
        publisher: 'O\'Reilly Media',
        publicationYear: 2021,
        description: 'Learn modern full-stack web application development using Node.js, Express REST API architecture, and MongoDB data design.',
        coverImage: 'https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=400&auto=format&fit=crop&q=80',
        totalCopies: 4,
        availableCopies: 3,
        shelfNumber: 'WEB-102'
      },
      {
        title: 'Modern Operating Systems (4th Edition)',
        author: 'Andrew S. Tanenbaum',
        category: 'Computer Science',
        isbn: '978-0133591620',
        publisher: 'Pearson',
        publicationYear: 2014,
        description: 'Comprehensive coverage of modern operating systems, processes, threads, memory management, file systems, and virtualization.',
        coverImage: 'https://images.unsplash.com/photo-1607799279861-4dd421887fb3?w=400&auto=format&fit=crop&q=80',
        totalCopies: 3,
        availableCopies: 2,
        shelfNumber: 'CS-402'
      }
    ];

    const books = await Book.insertMany(booksData);

    // 6. Create Initial Requests & Active Borrowings for Student 1 (John Doe)
    const issueDate = new Date();
    issueDate.setDate(issueDate.getDate() - 5);
    const dueDate = new Date(issueDate);
    dueDate.setDate(dueDate.getDate() + 14);

    const borrowing1 = await Borrowing.create({
      user: student1._id,
      book: books[0]._id, // Clean Code
      issueDate,
      dueDate,
      status: 'Issued'
    });

    const pendingRequest = await BookRequest.create({
      user: student1._id,
      book: books[1]._id, // Clean Architecture
      requestDate: new Date(),
      status: 'Pending'
    });

    // Create a sample returned borrowing
    const pastIssueDate = new Date();
    pastIssueDate.setDate(pastIssueDate.getDate() - 30);
    const pastDueDate = new Date(pastIssueDate);
    pastDueDate.setDate(pastDueDate.getDate() + 14);
    const returnDate = new Date(pastIssueDate);
    returnDate.setDate(returnDate.getDate() + 10);

    await Borrowing.create({
      user: student1._id,
      book: books[2]._id, // Refactoring
      issueDate: pastIssueDate,
      dueDate: pastDueDate,
      returnDate,
      status: 'Returned'
    });

    // Create Initial Notifications
    await Notification.create({
      user: student1._id,
      title: 'Welcome to Online Library Management System!',
      message: 'Explore catalog books, submit book requests, and manage your borrowed books with ease.',
      type: 'info'
    });

    await Notification.create({
      user: student1._id,
      title: 'Book Request Submitted',
      message: `Your request for "${books[1].title}" is pending admin approval.`,
      type: 'info'
    });

    console.log('✅ Seed data successfully populated!');
    console.log('🔑 Credentials for test:');
    console.log('   Admin:   admin@library.com / admin123');
    console.log('   Student: student@library.com / student123');

  } catch (error) {
    console.error('Error seeding data:', error.message);
  }
};

module.exports = seedData;
