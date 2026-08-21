/* ==========================================================================
   ADMIN PANEL LOGIC (Books, Authors, Categories, Students, Requests, Borrowings, Returns, Overdue)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname;

  if (path.includes('/admin/')) {
    checkAuthGuard('admin');
  }

  if (path.includes('/admin/books.html')) initAdminBooksPage();
  if (path.includes('/admin/authors.html')) initAdminAuthorsPage();
  if (path.includes('/admin/categories.html')) initAdminCategoriesPage();
  if (path.includes('/admin/students.html')) initAdminStudentsPage();
  if (path.includes('/admin/requests.html')) initAdminRequestsPage();
  if (path.includes('/admin/issued-books.html')) initAdminIssuedBooksPage();
  if (path.includes('/admin/returned-books.html')) initAdminReturnedBooksPage();
  if (path.includes('/admin/overdue-books.html')) initAdminOverdueBooksPage();
});

/* ==========================================================================
   1. ADMIN BOOKS MANAGEMENT
   ========================================================================== */
let adminBooksList = [];

async function initAdminBooksPage() {
  const container = document.getElementById('admin-books-table');
  if (!container) return;

  await loadAdminBooks();

  document.getElementById('adminBookSearch')?.addEventListener('input', debounce(loadAdminBooks, 300));
  document.getElementById('adminBookCategoryFilter')?.addEventListener('change', loadAdminBooks);

  // Add Book Form Handler
  const addForm = document.getElementById('add-book-form');
  if (addForm) {
    addForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        title: document.getElementById('bookTitle').value.trim(),
        author: document.getElementById('bookAuthor').value.trim(),
        category: document.getElementById('bookCategory').value.trim(),
        isbn: document.getElementById('bookIsbn').value.trim(),
        publisher: document.getElementById('bookPublisher').value.trim(),
        publicationYear: document.getElementById('bookYear').value,
        totalCopies: document.getElementById('bookTotalCopies').value,
        availableCopies: document.getElementById('bookAvailableCopies').value,
        shelfNumber: document.getElementById('bookShelf').value.trim(),
        coverImage: document.getElementById('bookCover').value.trim(),
        description: document.getElementById('bookDescription').value.trim()
      };

      try {
        await apiFetch('/books', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Book added successfully!', 'success');
        bootstrap.Modal.getInstance(document.getElementById('addBookModal')).hide();
        addForm.reset();
        loadAdminBooks();
      } catch (error) {
        showToast(error.message, 'error');
      }
    });
  }
}

async function loadAdminBooks() {
  const container = document.getElementById('admin-books-table');
  if (!container) return;

  const search = document.getElementById('adminBookSearch')?.value || '';
  const category = document.getElementById('adminBookCategoryFilter')?.value || 'all';

  const queryParams = new URLSearchParams({
    ...(search && { search }),
    ...(category !== 'all' && { category })
  });

  try {
    const data = await apiFetch(`/books?${queryParams.toString()}`);
    adminBooksList = data.books || [];

    if (adminBooksList.length === 0) {
      container.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-muted">No books found.</td></tr>`;
      return;
    }

    container.innerHTML = adminBooksList.map((b, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>
          <div class="d-flex align-items-center gap-3">
            <img src="${b.coverImage}" style="width: 36px; height: 48px; object-fit: cover;" class="rounded" onerror="this.src='https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80'">
            <div>
              <strong class="d-block">${escapeHtml(b.title)}</strong>
              <small class="text-muted">ISBN: ${escapeHtml(b.isbn)}</small>
            </div>
          </div>
        </td>
        <td>${escapeHtml(b.author)}</td>
        <td><span class="badge bg-light text-dark border">${escapeHtml(b.category)}</span></td>
        <td>${b.availableCopies} / ${b.totalCopies}</td>
        <td>${escapeHtml(b.shelfNumber || 'N/A')}</td>
        <td>
          <button onclick="editBookModal('${b._id}')" class="btn btn-outline-primary btn-sm me-1" title="Edit">
            <i class="bi bi-pencil"></i>
          </button>
          <button onclick="deleteBookConfirm('${b._id}', '${escapeHtml(b.title)}')" class="btn btn-outline-danger btn-sm" title="Delete">
            <i class="bi bi-trash"></i>
          </button>
        </td>
      </tr>
    `).join('');

  } catch (error) {
    container.innerHTML = `<tr><td colspan="7" class="text-danger p-3">${error.message}</td></tr>`;
  }
}

async function editBookModal(bookId) {
  const book = adminBooksList.find(b => b._id === bookId);
  if (!book) return;

  document.getElementById('editBookId').value = book._id;
  document.getElementById('editBookTitle').value = book.title;
  document.getElementById('editBookAuthor').value = book.author;
  document.getElementById('editBookCategory').value = book.category;
  document.getElementById('editBookIsbn').value = book.isbn;
  document.getElementById('editBookPublisher').value = book.publisher || '';
  document.getElementById('editBookYear').value = book.publicationYear || '';
  document.getElementById('editBookTotalCopies').value = book.totalCopies;
  document.getElementById('editBookAvailableCopies').value = book.availableCopies;
  document.getElementById('editBookShelf').value = book.shelfNumber || '';
  document.getElementById('editBookCover').value = book.coverImage || '';
  document.getElementById('editBookDescription').value = book.description || '';

  const modal = new bootstrap.Modal(document.getElementById('editBookModal'));
  modal.show();
}

async function handleUpdateBook(e) {
  e.preventDefault();
  const bookId = document.getElementById('editBookId').value;
  const payload = {
    title: document.getElementById('editBookTitle').value.trim(),
    author: document.getElementById('editBookAuthor').value.trim(),
    category: document.getElementById('editBookCategory').value.trim(),
    isbn: document.getElementById('editBookIsbn').value.trim(),
    publisher: document.getElementById('editBookPublisher').value.trim(),
    publicationYear: document.getElementById('editBookYear').value,
    totalCopies: document.getElementById('editBookTotalCopies').value,
    availableCopies: document.getElementById('editBookAvailableCopies').value,
    shelfNumber: document.getElementById('editBookShelf').value.trim(),
    coverImage: document.getElementById('editBookCover').value.trim(),
    description: document.getElementById('editBookDescription').value.trim()
  };

  try {
    await apiFetch(`/books/${bookId}`, { method: 'PUT', body: JSON.stringify(payload) });
    showToast('Book updated successfully!', 'success');
    bootstrap.Modal.getInstance(document.getElementById('editBookModal')).hide();
    loadAdminBooks();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function deleteBookConfirm(bookId, title) {
  if (!confirm(`Are you sure you want to delete "${title}"? This action cannot be undone.`)) return;

  try {
    await apiFetch(`/books/${bookId}`, { method: 'DELETE' });
    showToast('Book deleted successfully', 'success');
    loadAdminBooks();
  } catch (error) {
    showToast(error.message, 'error');
  }
}


/* ==========================================================================
   2. ADMIN AUTHORS MANAGEMENT
   ========================================================================== */
async function initAdminAuthorsPage() {
  const container = document.getElementById('admin-authors-table');
  if (!container) return;

  await loadAdminAuthors();

  document.getElementById('add-author-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('authorName').value.trim();
    const country = document.getElementById('authorCountry').value.trim();
    const biography = document.getElementById('authorBio').value.trim();

    try {
      await apiFetch('/authors', { method: 'POST', body: JSON.stringify({ name, country, biography }) });
      showToast('Author added successfully', 'success');
      bootstrap.Modal.getInstance(document.getElementById('addAuthorModal')).hide();
      e.target.reset();
      loadAdminAuthors();
    } catch (error) {
      showToast(error.message, 'error');
    }
  });
}

async function loadAdminAuthors() {
  const container = document.getElementById('admin-authors-table');
  if (!container) return;

  try {
    const data = await apiFetch('/authors');
    const authors = data.authors || [];

    container.innerHTML = authors.map((a, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>
          <div class="d-flex align-items-center gap-3">
            <img src="${a.image}" style="width: 36px; height: 36px; object-fit: cover;" class="rounded-circle" onerror="this.src='https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80'">
            <strong class="d-block">${escapeHtml(a.name)}</strong>
          </div>
        </td>
        <td>${escapeHtml(a.country || 'Global')}</td>
        <td><span class="badge bg-primary fs-7">${a.bookCount} Books</span></td>
        <td>
          <button onclick="deleteAuthorConfirm('${a._id}', '${escapeHtml(a.name)}')" class="btn btn-outline-danger btn-sm">
            <i class="bi bi-trash"></i>
          </button>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    container.innerHTML = `<tr><td colspan="5" class="text-danger p-3">${error.message}</td></tr>`;
  }
}

async function deleteAuthorConfirm(id, name) {
  if (!confirm(`Delete author "${name}"?`)) return;
  try {
    await apiFetch(`/authors/${id}`, { method: 'DELETE' });
    showToast('Author deleted', 'success');
    loadAdminAuthors();
  } catch (error) {
    showToast(error.message, 'error');
  }
}


/* ==========================================================================
   3. ADMIN CATEGORIES MANAGEMENT
   ========================================================================== */
async function initAdminCategoriesPage() {
  const container = document.getElementById('admin-categories-table');
  if (!container) return;

  await loadAdminCategories();

  document.getElementById('add-category-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('catName').value.trim();
    const description = document.getElementById('catDesc').value.trim();

    try {
      await apiFetch('/categories', { method: 'POST', body: JSON.stringify({ name, description }) });
      showToast('Category created successfully', 'success');
      bootstrap.Modal.getInstance(document.getElementById('addCatModal')).hide();
      e.target.reset();
      loadAdminCategories();
    } catch (error) {
      showToast(error.message, 'error');
    }
  });
}

async function loadAdminCategories() {
  const container = document.getElementById('admin-categories-table');
  if (!container) return;

  try {
    const data = await apiFetch('/categories');
    const categories = data.categories || [];

    container.innerHTML = categories.map((c, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong class="text-primary">${escapeHtml(c.name)}</strong></td>
        <td>${escapeHtml(c.description || 'No description')}</td>
        <td><span class="badge bg-info text-dark">${c.bookCount} Books</span></td>
        <td>
          <button onclick="deleteCatConfirm('${c._id}', '${escapeHtml(c.name)}')" class="btn btn-outline-danger btn-sm">
            <i class="bi bi-trash"></i>
          </button>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    container.innerHTML = `<tr><td colspan="5" class="text-danger p-3">${error.message}</td></tr>`;
  }
}

async function deleteCatConfirm(id, name) {
  if (!confirm(`Delete category "${name}"?`)) return;
  try {
    await apiFetch(`/categories/${id}`, { method: 'DELETE' });
    showToast('Category deleted', 'success');
    loadAdminCategories();
  } catch (error) {
    showToast(error.message, 'error');
  }
}


/* ==========================================================================
   4. ADMIN STUDENTS MANAGEMENT
   ========================================================================== */
async function initAdminStudentsPage() {
  const container = document.getElementById('admin-students-table');
  if (!container) return;

  await loadAdminStudents();

  document.getElementById('studentSearch')?.addEventListener('input', debounce(loadAdminStudents, 300));
  document.getElementById('studentStatusFilter')?.addEventListener('change', loadAdminStudents);
}

async function loadAdminStudents() {
  const container = document.getElementById('admin-students-table');
  if (!container) return;

  const search = document.getElementById('studentSearch')?.value || '';
  const status = document.getElementById('studentStatusFilter')?.value || 'all';

  const queryParams = new URLSearchParams({
    ...(search && { search }),
    ...(status !== 'all' && { status })
  });

  try {
    const data = await apiFetch(`/students?${queryParams.toString()}`);
    const students = data.students || [];

    if (students.length === 0) {
      container.innerHTML = `<tr><td colspan="8" class="text-center py-4 text-muted">No students found.</td></tr>`;
      return;
    }

    container.innerHTML = students.map((s, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>
          <div class="d-flex align-items-center gap-3">
            <img src="${s.profileImage}" style="width: 36px; height: 36px; object-fit: cover;" class="rounded-circle" onerror="this.src='https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'">
            <div>
              <strong class="d-block">${escapeHtml(s.name)}</strong>
              <small class="text-muted">${escapeHtml(s.email)}</small>
            </div>
          </div>
        </td>
        <td><strong class="text-dark">${escapeHtml(s.studentId || 'N/A')}</strong></td>
        <td>${escapeHtml(s.department || 'N/A')}</td>
        <td>${escapeHtml(s.semester || 'N/A')}</td>
        <td>
          <span class="badge ${s.status === 'active' ? 'bg-success' : 'bg-danger'}">
            ${s.status.toUpperCase()}
          </span>
        </td>
        <td>${new Date(s.createdAt).toLocaleDateString()}</td>
        <td>
          <button onclick="toggleStudentStatus('${s._id}', '${s.status}')" class="btn ${s.status === 'active' ? 'btn-outline-warning' : 'btn-outline-success'} btn-sm me-1">
            ${s.status === 'active' ? 'Deactivate' : 'Activate'}
          </button>
          <button onclick="viewStudentDetailsModal('${s._id}')" class="btn btn-outline-info btn-sm">
            <i class="bi bi-eye"></i> Details
          </button>
        </td>
      </tr>
    `).join('');

  } catch (error) {
    container.innerHTML = `<tr><td colspan="8" class="text-danger p-3">${error.message}</td></tr>`;
  }
}

async function toggleStudentStatus(studentId, currentStatus) {
  const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
  try {
    await apiFetch(`/students/${studentId}`, {
      method: 'PUT',
      body: JSON.stringify({ status: newStatus })
    });
    showToast(`Student status changed to ${newStatus}`, 'success');
    loadAdminStudents();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function viewStudentDetailsModal(studentId) {
  try {
    const data = await apiFetch(`/students/${studentId}`);
    const s = data.student;
    const borrowings = data.borrowings || [];
    const requests = data.requests || [];

    const content = `
      <div class="row">
        <div class="col-md-4 text-center border-end">
          <img src="${s.profileImage}" class="rounded-circle mb-3" style="width: 90px; height: 90px; object-fit: cover;">
          <h5 class="fw-bold mb-1">${escapeHtml(s.name)}</h5>
          <span class="badge bg-secondary mb-2">ID: ${escapeHtml(s.studentId)}</span>
          <p class="text-muted text-sm mb-1">${escapeHtml(s.email)}</p>
          <p class="text-muted text-sm">${escapeHtml(s.phone || 'No phone')}</p>
        </div>
        <div class="col-md-8">
          <h6>Active Borrowed Books (${borrowings.filter(b=>b.status!=='Returned').length})</h6>
          <ul class="list-group mb-3">
            ${borrowings.filter(b=>b.status!=='Returned').map(b=> `
              <li class="list-group-item d-flex justify-content-between align-items-center">
                ${b.book ? escapeHtml(b.book.title) : 'Book'}
                <span class="badge bg-primary">Due: ${new Date(b.dueDate).toLocaleDateString()}</span>
              </li>
            `).join('') || '<li class="list-group-item text-muted">No active borrowed books</li>'}
          </ul>

          <h6>Recent Requests (${requests.length})</h6>
          <ul class="list-group">
            ${requests.slice(0,3).map(r=> `
              <li class="list-group-item d-flex justify-content-between align-items-center">
                ${r.book ? escapeHtml(r.book.title) : 'Book'}
                <span class="badge bg-info text-dark">${r.status}</span>
              </li>
            `).join('') || '<li class="list-group-item text-muted">No requests history</li>'}
          </ul>
        </div>
      </div>
    `;

    document.getElementById('studentDetailModalBody').innerHTML = content;
    const modal = new bootstrap.Modal(document.getElementById('studentDetailModal'));
    modal.show();

  } catch (error) {
    showToast(error.message, 'error');
  }
}


/* ==========================================================================
   5. ADMIN BOOK REQUESTS MANAGEMENT
   ========================================================================== */
async function initAdminRequestsPage() {
  const container = document.getElementById('admin-requests-table');
  if (!container) return;

  await loadAdminRequests();
  document.getElementById('requestStatusFilter')?.addEventListener('change', loadAdminRequests);
}

async function loadAdminRequests() {
  const container = document.getElementById('admin-requests-table');
  if (!container) return;

  const status = document.getElementById('requestStatusFilter')?.value || 'all';

  try {
    const data = await apiFetch(`/requests/admin?status=${status}`);
    const requests = data.requests || [];

    if (requests.length === 0) {
      container.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">No requests found.</td></tr>`;
      return;
    }

    container.innerHTML = requests.map((r, idx) => {
      let statusClass = 'status-pending';
      if (r.status === 'Approved') statusClass = 'status-approved';
      if (r.status === 'Rejected') statusClass = 'status-rejected';

      const isPending = r.status === 'Pending';

      return `
        <tr>
          <td>${idx + 1}</td>
          <td>
            <strong class="d-block">${r.user ? escapeHtml(r.user.name) : 'Student'}</strong>
            <small class="text-muted">ID: ${r.user ? escapeHtml(r.user.studentId) : 'N/A'}</small>
          </td>
          <td>
            <strong class="d-block">${r.book ? escapeHtml(r.book.title) : 'Book'}</strong>
            <small class="text-muted">ISBN: ${r.book ? escapeHtml(r.book.isbn) : 'N/A'}</small>
          </td>
          <td>${new Date(r.requestDate).toLocaleDateString()}</td>
          <td><span class="status-badge ${statusClass}">${r.status}</span></td>
          <td>
            ${isPending ? `
              <button onclick="approveBookRequest('${r._id}')" class="btn btn-success btn-sm me-1">
                <i class="bi bi-check-circle me-1"></i> Approve
              </button>
              <button onclick="rejectBookRequestModal('${r._id}')" class="btn btn-outline-danger btn-sm">
                <i class="bi bi-x-circle me-1"></i> Reject
              </button>
            ` : `<span class="text-muted text-xs">Processed</span>`}
          </td>
        </tr>
      `;
    }).join('');

  } catch (error) {
    container.innerHTML = `<tr><td colspan="6" class="text-danger p-3">${error.message}</td></tr>`;
  }
}

async function approveBookRequest(requestId) {
  try {
    await apiFetch(`/requests/${requestId}/approve`, { method: 'PUT' });
    showToast('Request approved and book issued successfully!', 'success');
    loadAdminRequests();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function rejectBookRequestModal(requestId) {
  const reason = prompt('Please enter a reason for rejecting this request:');
  if (reason === null) return; // User cancelled prompt

  try {
    await apiFetch(`/requests/${requestId}/reject`, {
      method: 'PUT',
      body: JSON.stringify({ adminNote: reason })
    });
    showToast('Book request rejected', 'info');
    loadAdminRequests();
  } catch (error) {
    showToast(error.message, 'error');
  }
}


/* ==========================================================================
   6. ADMIN ISSUED BOOKS & RETURN SYSTEM
   ========================================================================== */
async function initAdminIssuedBooksPage() {
  const container = document.getElementById('admin-issued-table');
  if (!container) return;

  await loadAdminIssuedBooks();
}

async function loadAdminIssuedBooks() {
  const container = document.getElementById('admin-issued-table');
  if (!container) return;

  try {
    const data = await apiFetch('/borrowings/admin?status=Issued');
    const borrowings = data.borrowings || [];

    if (borrowings.length === 0) {
      container.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-muted">No currently issued books.</td></tr>`;
      return;
    }

    container.innerHTML = borrowings.map((b, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>
          <strong class="d-block">${b.user ? escapeHtml(b.user.name) : 'Student'}</strong>
          <small class="text-muted">ID: ${b.user ? escapeHtml(b.user.studentId) : 'N/A'}</small>
        </td>
        <td>${b.book ? escapeHtml(b.book.title) : 'Book'}</td>
        <td>${new Date(b.issueDate).toLocaleDateString()}</td>
        <td><strong class="text-dark">${new Date(b.dueDate).toLocaleDateString()}</strong></td>
        <td><span class="status-badge status-issued">${b.status}</span></td>
        <td>
          <button onclick="markAsReturnedAction('${b._id}')" class="btn btn-success btn-sm me-1">
            <i class="bi bi-box-arrow-in-left me-1"></i> Return Book
          </button>
          <button onclick="extendDueDateAction('${b._id}')" class="btn btn-outline-primary btn-sm">
            <i class="bi bi-calendar-plus me-1"></i> Extend
          </button>
        </td>
      </tr>
    `).join('');

  } catch (error) {
    container.innerHTML = `<tr><td colspan="7" class="text-danger p-3">${error.message}</td></tr>`;
  }
}

async function markAsReturnedAction(borrowingId) {
  if (!confirm('Confirm marking this book as RETURNED to the library stock?')) return;

  try {
    await apiFetch(`/borrowings/${borrowingId}/return`, { method: 'PUT' });
    showToast('Book returned and stock restored!', 'success');
    if (document.getElementById('admin-issued-table')) loadAdminIssuedBooks();
    if (document.getElementById('admin-overdue-table')) initAdminOverdueBooksPage();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function extendDueDateAction(borrowingId) {
  try {
    await apiFetch(`/borrowings/${borrowingId}/extend`, {
      method: 'PUT',
      body: JSON.stringify({ days: 7 })
    });
    showToast('Due date extended by +7 days', 'success');
    loadAdminIssuedBooks();
  } catch (error) {
    showToast(error.message, 'error');
  }
}


/* ==========================================================================
   7. ADMIN RETURNED BOOKS LOG
   ========================================================================== */
async function initAdminReturnedBooksPage() {
  const container = document.getElementById('admin-returned-table');
  if (!container) return;

  try {
    const data = await apiFetch('/borrowings/admin?status=Returned');
    const borrowings = data.borrowings || [];

    if (borrowings.length === 0) {
      container.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">No returned books logged.</td></tr>`;
      return;
    }

    container.innerHTML = borrowings.map((b, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>
          <strong class="d-block">${b.user ? escapeHtml(b.user.name) : 'Student'}</strong>
          <small class="text-muted">ID: ${b.user ? escapeHtml(b.user.studentId) : 'N/A'}</small>
        </td>
        <td>${b.book ? escapeHtml(b.book.title) : 'Book'}</td>
        <td>${new Date(b.issueDate).toLocaleDateString()}</td>
        <td>${new Date(b.dueDate).toLocaleDateString()}</td>
        <td><strong class="text-success">${new Date(b.returnDate).toLocaleDateString()}</strong></td>
      </tr>
    `).join('');
  } catch (error) {
    container.innerHTML = `<tr><td colspan="6" class="text-danger p-3">${error.message}</td></tr>`;
  }
}


/* ==========================================================================
   8. ADMIN OVERDUE BOOKS MANAGEMENT
   ========================================================================== */
async function initAdminOverdueBooksPage() {
  const container = document.getElementById('admin-overdue-table');
  if (!container) return;

  try {
    const data = await apiFetch('/borrowings/admin?status=overdue');
    const borrowings = data.borrowings || [];

    if (borrowings.length === 0) {
      container.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-muted">🎉 Great news! No books are currently overdue.</td></tr>`;
      return;
    }

    container.innerHTML = borrowings.map((b, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>
          <strong class="d-block">${b.user ? escapeHtml(b.user.name) : 'Student'}</strong>
          <small class="text-muted">Phone: ${b.user ? escapeHtml(b.user.phone || 'N/A') : 'N/A'}</small>
        </td>
        <td>${b.book ? escapeHtml(b.book.title) : 'Book'}</td>
        <td>${new Date(b.issueDate).toLocaleDateString()}</td>
        <td><strong class="text-danger">${new Date(b.dueDate).toLocaleDateString()}</strong></td>
        <td><span class="badge bg-danger fs-7">${b.daysOverdue || Math.abs(b.daysRemaining)} Days Overdue</span></td>
        <td>
          <button onclick="markAsReturnedAction('${b._id}')" class="btn btn-success btn-sm me-1">
            <i class="bi bi-box-arrow-in-left me-1"></i> Return Book
          </button>
        </td>
      </tr>
    `).join('');

  } catch (error) {
    container.innerHTML = `<tr><td colspan="7" class="text-danger p-3">${error.message}</td></tr>`;
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, function(m) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
  });
}

function debounce(func, wait) {
  let timeout;
  return function(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}
