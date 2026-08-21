/* ==========================================================================
   STUDENT PANEL LOGIC (Issued Books, Requests, History, Profile, Notifications)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname;

  if (path.includes('/user/my-books.html')) {
    checkAuthGuard('student');
    loadMyIssuedBooks();
  } else if (path.includes('/user/my-requests.html')) {
    checkAuthGuard('student');
    loadMyRequests();
  } else if (path.includes('/user/history.html')) {
    checkAuthGuard('student');
    loadMyReturnHistory();
  } else if (path.includes('/user/profile.html')) {
    checkAuthGuard('student');
    loadUserProfilePage();
  } else if (path.includes('/user/notifications.html')) {
    checkAuthGuard('student');
    loadNotificationsPage();
  }
});

// 1. My Issued Books
async function loadMyIssuedBooks() {
  const container = document.getElementById('my-issued-books-table');
  if (!container) return;

  try {
    const data = await apiFetch('/borrowings/my');
    const borrowings = data.borrowings || [];

    if (borrowings.length === 0) {
      container.innerHTML = `
        <tr>
          <td colspan="6" class="text-center py-5 text-muted">
            <i class="bi bi-journal-check display-5 d-block mb-3 text-secondary"></i>
            You currently have no issued books. Browse the catalog to request a book!
          </td>
        </tr>
      `;
      return;
    }

    container.innerHTML = borrowings.map((b, index) => {
      let statusClass = 'status-issued';
      let statusText = 'Issued';

      if (b.status === 'Due Soon') {
        statusClass = 'status-duesoon';
        statusText = 'Due Soon';
      } else if (b.status === 'Overdue') {
        statusClass = 'status-overdue';
        statusText = `Overdue (${b.daysOverdue || Math.abs(b.daysRemaining)} days)`;
      }

      const issueDateStr = new Date(b.issueDate).toLocaleDateString();
      const dueDateStr = new Date(b.dueDate).toLocaleDateString();
      const daysLeft = b.daysRemaining >= 0 ? `${b.daysRemaining} Days` : 'OVERDUE';

      return `
        <tr>
          <td>${index + 1}</td>
          <td>
            <div class="d-flex align-items-center gap-3">
              <img src="${b.book ? b.book.coverImage : ''}" style="width: 42px; height: 56px; object-fit: cover;" class="rounded shadow-sm" onerror="this.src='https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80'">
              <div>
                <strong class="d-block text-dark">${b.book ? escapeHtml(b.book.title) : 'Book'}</strong>
                <small class="text-muted">ISBN: ${b.book ? escapeHtml(b.book.isbn) : 'N/A'}</small>
              </div>
            </div>
          </td>
          <td>${b.book ? escapeHtml(b.book.author) : 'N/A'}</td>
          <td>${issueDateStr}</td>
          <td><strong class="text-dark">${dueDateStr}</strong></td>
          <td>
            <span class="status-badge ${statusClass}">${statusText}</span>
          </td>
          <td>
            <span class="badge ${b.daysRemaining < 0 ? 'bg-danger' : b.daysRemaining <= 3 ? 'bg-warning text-dark' : 'bg-success'}">${daysLeft}</span>
          </td>
        </tr>
      `;
    }).join('');

  } catch (error) {
    container.innerHTML = `<tr><td colspan="6" class="text-danger p-3">${error.message}</td></tr>`;
  }
}

// 2. My Book Requests
async function loadMyRequests() {
  const container = document.getElementById('my-requests-table');
  if (!container) return;

  try {
    const data = await apiFetch('/requests/my');
    const requests = data.requests || [];

    if (requests.length === 0) {
      container.innerHTML = `
        <tr>
          <td colspan="6" class="text-center py-5 text-muted">
            <i class="bi bi-inbox display-5 d-block mb-3 text-secondary"></i>
            No book requests found.
          </td>
        </tr>
      `;
      return;
    }

    container.innerHTML = requests.map(r => {
      let statusClass = 'status-pending';
      if (r.status === 'Approved') statusClass = 'status-approved';
      if (r.status === 'Rejected') statusClass = 'status-rejected';
      if (r.status === 'Cancelled') statusClass = 'status-cancelled';
      if (r.status === 'Returned') statusClass = 'status-returned';

      const requestDateStr = new Date(r.requestDate).toLocaleDateString();
      const issueDateStr = r.issueDate ? new Date(r.issueDate).toLocaleDateString() : '-';
      const dueDateStr = r.dueDate ? new Date(r.dueDate).toLocaleDateString() : '-';

      const isPending = r.status === 'Pending';

      return `
        <tr>
          <td>
            <div class="d-flex align-items-center gap-3">
              <img src="${r.book ? r.book.coverImage : ''}" style="width: 40px; height: 52px; object-fit: cover;" class="rounded" onerror="this.src='https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80'">
              <div>
                <strong class="d-block">${r.book ? escapeHtml(r.book.title) : 'Book'}</strong>
                <small class="text-muted">By ${r.book ? escapeHtml(r.book.author) : 'N/A'}</small>
              </div>
            </div>
          </td>
          <td>${requestDateStr}</td>
          <td><span class="status-badge ${statusClass}">${r.status}</span></td>
          <td>${issueDateStr}</td>
          <td>${dueDateStr}</td>
          <td>
            ${isPending ? `
              <button onclick="cancelMyRequest('${r._id}')" class="btn btn-outline-danger btn-sm">
                <i class="bi bi-x-circle me-1"></i> Cancel
              </button>
            ` : '<span class="text-muted text-xs">No Action</span>'}
          </td>
        </tr>
      `;
    }).join('');

  } catch (error) {
    container.innerHTML = `<tr><td colspan="6" class="text-danger p-3">${error.message}</td></tr>`;
  }
}

async function cancelMyRequest(requestId) {
  if (!confirm('Are you sure you want to cancel this pending book request?')) return;

  try {
    await apiFetch(`/requests/${requestId}`, { method: 'DELETE' });
    showToast('Request cancelled successfully', 'success');
    loadMyRequests();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// 3. Return History
async function loadMyReturnHistory() {
  const container = document.getElementById('return-history-table');
  if (!container) return;

  try {
    const data = await apiFetch('/borrowings/history');
    const history = data.history || [];

    if (history.length === 0) {
      container.innerHTML = `
        <tr>
          <td colspan="6" class="text-center py-5 text-muted">
            <i class="bi bi-clock-history display-5 d-block mb-3 text-secondary"></i>
            No returned books history found.
          </td>
        </tr>
      `;
      return;
    }

    container.innerHTML = history.map((h, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>
          <div class="d-flex align-items-center gap-3">
            <img src="${h.book ? h.book.coverImage : ''}" style="width: 38px; height: 50px; object-fit: cover;" class="rounded" onerror="this.src='https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80'">
            <div>
              <strong class="d-block">${h.book ? escapeHtml(h.book.title) : 'Book'}</strong>
              <small class="text-muted">ISBN: ${h.book ? escapeHtml(h.book.isbn) : 'N/A'}</small>
            </div>
          </div>
        </td>
        <td>${h.book ? escapeHtml(h.book.author) : 'N/A'}</td>
        <td>${new Date(h.issueDate).toLocaleDateString()}</td>
        <td>${new Date(h.dueDate).toLocaleDateString()}</td>
        <td><strong class="text-success">${new Date(h.returnDate).toLocaleDateString()}</strong></td>
        <td><span class="status-badge status-returned">Returned</span></td>
      </tr>
    `).join('');

  } catch (error) {
    container.innerHTML = `<tr><td colspan="6" class="text-danger p-3">${error.message}</td></tr>`;
  }
}

// 4. Student Profile Page
async function loadUserProfilePage() {
  const user = getUser();
  if (!user) return;

  document.getElementById('profile-name-header').textContent = user.name;
  document.getElementById('profile-id-header').textContent = `Student ID: ${user.studentId || 'N/A'}`;
  document.getElementById('profile-img').src = user.profileImage || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';

  // Fill Edit Profile Form
  document.getElementById('prof-name').value = user.name || '';
  document.getElementById('prof-studentId').value = user.studentId || '';
  document.getElementById('prof-email').value = user.email || '';
  document.getElementById('prof-phone').value = user.phone || '';
  document.getElementById('prof-department').value = user.department || '';
  document.getElementById('prof-semester').value = user.semester || '';

  // Handle Edit Profile Submission
  const profileForm = document.getElementById('edit-profile-form');
  if (profileForm) {
    profileForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('prof-name').value.trim();
      const phone = document.getElementById('prof-phone').value.trim();
      const department = document.getElementById('prof-department').value;
      const semester = document.getElementById('prof-semester').value;

      try {
        const data = await apiFetch('/auth/profile', {
          method: 'PUT',
          body: JSON.stringify({ name, phone, department, semester })
        });

        // Update local session
        const updatedUser = { ...getUser(), ...data.user };
        localStorage.setItem('user', JSON.stringify(updatedUser));

        showToast('Profile updated successfully!', 'success');
      } catch (error) {
        showToast(error.message, 'error');
      }
    });
  }

  // Handle Change Password Form
  const passwordForm = document.getElementById('change-password-form');
  if (passwordForm) {
    passwordForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const currentPassword = document.getElementById('currentPassword').value;
      const newPassword = document.getElementById('newPassword').value;
      const confirmNewPassword = document.getElementById('confirmNewPassword').value;

      if (newPassword !== confirmNewPassword) {
        showToast('New passwords do not match', 'error');
        return;
      }

      try {
        await apiFetch('/auth/change-password', {
          method: 'PUT',
          body: JSON.stringify({ currentPassword, newPassword, confirmNewPassword })
        });

        showToast('Password changed successfully!', 'success');
        passwordForm.reset();
      } catch (error) {
        showToast(error.message, 'error');
      }
    });
  }
}

// 5. Notifications Page
async function loadNotificationsPage() {
  const container = document.getElementById('notifications-list');
  if (!container) return;

  try {
    const data = await apiFetch('/notifications');
    const notifications = data.notifications || [];

    if (notifications.length === 0) {
      container.innerHTML = `
        <div class="text-center py-5 text-muted">
          <i class="bi bi-bell-slash display-5 d-block mb-3 text-secondary"></i>
          You have no notifications.
        </div>
      `;
      return;
    }

    container.innerHTML = notifications.map(n => `
      <div class="glass-card p-3 mb-3 border-start border-4 ${n.type === 'success' ? 'border-success' : n.type === 'error' ? 'border-danger' : 'border-primary'} ${!n.isRead ? 'bg-light' : ''}">
        <div class="d-flex align-items-center justify-content-between">
          <h6 class="fw-bold mb-1">${escapeHtml(n.title)}</h6>
          <small class="text-muted">${new Date(n.createdAt).toLocaleString()}</small>
        </div>
        <p class="text-secondary text-sm mb-0 mt-1">${escapeHtml(n.message)}</p>
      </div>
    `).join('');

  } catch (error) {
    container.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
  }
}

async function markAllNotificationsRead() {
  try {
    await apiFetch('/notifications/read-all', { method: 'PUT' });
    showToast('All notifications marked as read', 'success');
    loadNotificationsPage();
    updateNotificationBadge();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, function(m) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
  });
}
