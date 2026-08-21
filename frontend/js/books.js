/* ==========================================================================
   BOOKS CATALOG & DETAILS LOGIC
   ========================================================================== */

let allBooks = [];
let categoriesList = [];

// Initialize Books Catalog Page
async function initBooksCatalog() {
  const container = document.getElementById('books-container');
  if (!container) return;

  try {
    // Fetch categories to populate filter dropdown
    const catData = await apiFetch('/categories');
    categoriesList = catData.categories || [];
    populateCategoryDropdown(categoriesList);

    await loadBooks();

    // Attach event listeners for search and filters
    document.getElementById('searchInput')?.addEventListener('input', debounce(loadBooks, 300));
    document.getElementById('categoryFilter')?.addEventListener('change', loadBooks);
    document.getElementById('availabilityFilter')?.addEventListener('change', loadBooks);
    document.getElementById('sortByFilter')?.addEventListener('change', loadBooks);

  } catch (error) {
    showToast(error.message, 'error');
  }
}

function populateCategoryDropdown(categories) {
  const select = document.getElementById('categoryFilter');
  if (!select) return;

  select.innerHTML = '<option value="all">All Categories</option>';
  categories.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat.name;
    opt.textContent = cat.name;
    select.appendChild(opt);
  });
}

// Fetch & Render Books
async function loadBooks() {
  const container = document.getElementById('books-container');
  if (!container) return;

  container.innerHTML = `
    <div class="col-12 text-center py-5">
      <div class="spinner-border text-primary" role="status"></div>
      <p class="mt-2 text-muted">Loading library books...</p>
    </div>
  `;

  const search = document.getElementById('searchInput')?.value.trim() || '';
  const category = document.getElementById('categoryFilter')?.value || 'all';
  const availability = document.getElementById('availabilityFilter')?.value || '';
  const sortBy = document.getElementById('sortByFilter')?.value || 'newest';

  const queryParams = new URLSearchParams({
    ...(search && { search }),
    ...(category !== 'all' && { category }),
    ...(availability && { availability }),
    ...(sortBy && { sortBy })
  });

  try {
    const data = await apiFetch(`/books?${queryParams.toString()}`);
    allBooks = data.books || [];

    renderBookCards(allBooks, container);
  } catch (error) {
    container.innerHTML = `
      <div class="col-12 text-center py-5">
        <div class="alert alert-danger d-inline-block">Failed to load books: ${error.message}</div>
      </div>
    `;
  }
}

function renderBookCards(books, container) {
  if (books.length === 0) {
    container.innerHTML = `
      <div class="col-12 text-center py-5">
        <i class="bi bi-journal-x display-4 text-muted"></i>
        <h5 class="mt-3 text-muted">No books found</h5>
        <p class="text-secondary text-sm">Try broadening your search query or changing filters.</p>
      </div>
    `;
    return;
  }

  const user = getUser();
  const isStudent = user && user.role === 'student';

  container.innerHTML = books.map(book => {
    let badgeClass = 'badge-available';
    let badgeText = 'Available';

    if (book.availableCopies === 0) {
      badgeClass = 'badge-unavailable';
      badgeText = 'Not Available';
    } else if (book.availableCopies <= 2) {
      badgeClass = 'badge-limited';
      badgeText = `Limited (${book.availableCopies} left)`;
    }

    const requestBtnDisabled = book.availableCopies === 0 ? 'disabled' : '';

    return `
      <div class="col-xl-3 col-lg-4 col-md-6 col-sm-12 mb-4">
        <div class="book-card">
          <div class="book-cover-wrapper">
            <img src="${book.coverImage}" class="book-cover-img" alt="${book.title}" onerror="this.src='https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80'">
            <span class="book-badge-availability ${badgeClass}">${badgeText}</span>
          </div>
          <div class="book-card-body">
            <div class="book-category-tag">${escapeHtml(book.category)}</div>
            <h5 class="book-title" title="${escapeHtml(book.title)}">${escapeHtml(book.title)}</h5>
            <div class="book-author"><i class="bi bi-person me-1"></i>${escapeHtml(book.author)}</div>
            <div class="book-meta-info">
              <span>ISBN: ${escapeHtml(book.isbn)}</span>
              <span>Shelf: ${escapeHtml(book.shelfNumber || 'N/A')}</span>
            </div>
          </div>
          <div class="book-card-footer">
            <a href="/book-details.html?id=${book._id}" class="btn btn-outline-primary btn-sm flex-grow-1">
              <i class="bi bi-eye me-1"></i> Details
            </a>
            ${isStudent ? `
              <button onclick="requestBook('${book._id}', '${escapeHtml(book.title)}')" class="btn btn-primary btn-sm flex-grow-1" ${requestBtnDisabled}>
                <i class="bi bi-bookmark-plus me-1"></i> Request
              </button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// Request Book Handler
async function requestBook(bookId, bookTitle) {
  const user = getUser();
  if (!user) {
    showToast('Please log in to request a book', 'warning');
    setTimeout(() => { window.location.href = '/login.html'; }, 1000);
    return;
  }

  if (user.role !== 'student') {
    showToast('Only registered students can request books', 'warning');
    return;
  }

  try {
    const data = await apiFetch('/requests', {
      method: 'POST',
      body: JSON.stringify({ bookId })
    });

    showToast(`Success: Request for "${bookTitle}" submitted!`, 'success');
    loadBooks(); // refresh availability UI
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// Initialize Book Details Page
async function initBookDetailsPage() {
  const detailsContainer = document.getElementById('book-details-container');
  if (!detailsContainer) return;

  const urlParams = new URLSearchParams(window.location.search);
  const bookId = urlParams.get('id');

  if (!bookId) {
    window.location.href = '/books.html';
    return;
  }

  try {
    const data = await apiFetch(`/books/${bookId}`);
    const book = data.book;

    let badgeClass = 'badge-available';
    let badgeText = 'Available';
    if (book.availableCopies === 0) {
      badgeClass = 'badge-unavailable';
      badgeText = 'Not Available';
    } else if (book.availableCopies <= 2) {
      badgeClass = 'badge-limited';
      badgeText = `Limited (${book.availableCopies} Left)`;
    }

    const user = getUser();
    const isStudent = user && user.role === 'student';
    const requestBtnDisabled = book.availableCopies === 0 ? 'disabled' : '';

    detailsContainer.innerHTML = `
      <div class="row g-4">
        <div class="col-md-4">
          <div class="glass-card p-3 text-center">
            <img src="${book.coverImage}" class="img-fluid rounded shadow" alt="${book.title}" style="max-height: 400px; object-fit: cover;" onerror="this.src='https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80'">
            <div class="mt-3">
              <span class="book-badge-availability ${badgeClass} fs-6 px-3 py-2">${badgeText}</span>
            </div>
          </div>
        </div>
        <div class="col-md-8">
          <div class="glass-card p-4">
            <span class="badge bg-primary mb-2">${escapeHtml(book.category)}</span>
            <h2 class="fw-bold mb-2">${escapeHtml(book.title)}</h2>
            <h5 class="text-secondary mb-4"><i class="bi bi-person me-2"></i>By ${escapeHtml(book.author)}</h5>
            
            <p class="text-muted leading-relaxed mb-4">${escapeHtml(book.description || 'No description available for this book.')}</p>

            <div class="row g-3 bg-light rounded p-3 mb-4">
              <div class="col-6 col-sm-4">
                <small class="text-muted d-block">ISBN</small>
                <strong>${escapeHtml(book.isbn)}</strong>
              </div>
              <div class="col-6 col-sm-4">
                <small class="text-muted d-block">Publisher</small>
                <strong>${escapeHtml(book.publisher || 'N/A')}</strong>
              </div>
              <div class="col-6 col-sm-4">
                <small class="text-muted d-block">Publication Year</small>
                <strong>${book.publicationYear || 'N/A'}</strong>
              </div>
              <div class="col-6 col-sm-4">
                <small class="text-muted d-block">Shelf Number</small>
                <strong>${escapeHtml(book.shelfNumber || 'N/A')}</strong>
              </div>
              <div class="col-6 col-sm-4">
                <small class="text-muted d-block">Available Copies</small>
                <strong class="text-success">${book.availableCopies}</strong>
              </div>
              <div class="col-6 col-sm-4">
                <small class="text-muted d-block">Total Copies</small>
                <strong>${book.totalCopies}</strong>
              </div>
            </div>

            <div class="d-flex gap-3">
              ${isStudent ? `
                <button onclick="requestBook('${book._id}', '${escapeHtml(book.title)}')" class="btn btn-primary btn-lg px-4" ${requestBtnDisabled}>
                  <i class="bi bi-bookmark-plus me-2"></i> Request This Book
                </button>
              ` : `
                <a href="/login.html" class="btn btn-primary btn-lg px-4">
                  Log in to Request
                </a>
              `}
              <a href="/books.html" class="btn btn-outline-secondary btn-lg px-4">
                <i class="bi bi-arrow-left me-2"></i> Back to Catalog
              </a>
            </div>
          </div>
        </div>
      </div>
    `;

  } catch (error) {
    detailsContainer.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
  }
}

// Helpers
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

document.addEventListener('DOMContentLoaded', () => {
  initBooksCatalog();
  initBookDetailsPage();
});
