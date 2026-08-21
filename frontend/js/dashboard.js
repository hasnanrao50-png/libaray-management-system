/* ==========================================================================
   DASHBOARD LOGIC (Student & Admin Dashboard + Chart.js Integration)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname;

  if (path.includes('/user/dashboard.html')) {
    checkAuthGuard('student');
    initStudentDashboard();
  } else if (path.includes('/admin/dashboard.html')) {
    checkAuthGuard('admin');
    initAdminDashboard();
  }
});

// Student Dashboard Handler
async function initStudentDashboard() {
  try {
    const data = await apiFetch('/user/dashboard');
    const stats = data.stats || {};

    // Update Stat Cards
    document.getElementById('stat-total-available').textContent = stats.totalBooksAvailable || 0;
    document.getElementById('stat-my-issued').textContent = stats.myIssuedBooks || 0;
    document.getElementById('stat-pending-requests').textContent = stats.pendingRequests || 0;
    document.getElementById('stat-returned-books').textContent = stats.returnedBooks || 0;
    document.getElementById('stat-overdue-books').textContent = stats.overdueBooks || 0;

    // Recently Issued Table
    const recentlyIssuedTable = document.getElementById('dash-recently-issued-table');
    if (recentlyIssuedTable) {
      const books = data.recentlyIssued || [];
      if (books.length === 0) {
        recentlyIssuedTable.innerHTML = `<tr><td colspan="5" class="text-center py-4 text-muted">No active issued books.</td></tr>`;
      } else {
        recentlyIssuedTable.innerHTML = books.map((b, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td><strong class="text-dark">${b.book ? escapeHtml(b.book.title) : 'Book'}</strong></td>
            <td>${new Date(b.issueDate).toLocaleDateString()}</td>
            <td>${new Date(b.dueDate).toLocaleDateString()}</td>
            <td>
              <span class="badge ${b.daysRemaining < 0 ? 'bg-danger' : b.daysRemaining <= 3 ? 'bg-warning text-dark' : 'bg-primary'}">
                ${b.daysRemaining < 0 ? 'Overdue' : b.daysRemaining <= 3 ? 'Due Soon' : `${b.daysRemaining} Days Left`}
              </span>
            </td>
          </tr>
        `).join('');
      }
    }

    // Due Soon Table
    const dueSoonTable = document.getElementById('dash-due-soon-table');
    if (dueSoonTable) {
      const dueSoon = data.dueSoonBooks || [];
      if (dueSoon.length === 0) {
        dueSoonTable.innerHTML = `<tr><td colspan="4" class="text-center py-4 text-muted">No books due soon.</td></tr>`;
      } else {
        dueSoonTable.innerHTML = dueSoon.map(b => `
          <tr>
            <td><strong class="text-dark">${b.book ? escapeHtml(b.book.title) : 'Book'}</strong></td>
            <td>${new Date(b.dueDate).toLocaleDateString()}</td>
            <td><span class="badge bg-warning text-dark">${b.daysRemaining} Days Left</span></td>
          </tr>
        `).join('');
      }
    }

    // Recent Notifications List
    const notifContainer = document.getElementById('dash-recent-notifs');
    if (notifContainer) {
      const notifications = data.notifications || [];
      if (notifications.length === 0) {
        notifContainer.innerHTML = `<div class="text-muted text-center py-3">No notifications.</div>`;
      } else {
        notifContainer.innerHTML = notifications.map(n => `
          <div class="d-flex align-items-start gap-3 p-2 mb-2 rounded bg-light">
            <i class="bi ${n.type === 'success' ? 'bi-check-circle-fill text-success' : 'bi-info-circle-fill text-info'} fs-5 mt-1"></i>
            <div>
              <strong class="d-block text-sm">${escapeHtml(n.title)}</strong>
              <small class="text-muted">${escapeHtml(n.message)}</small>
            </div>
          </div>
        `).join('');
      }
    }

  } catch (error) {
    showToast(`Dashboard error: ${error.message}`, 'error');
  }
}

// Admin Dashboard Handler
async function initAdminDashboard() {
  try {
    const data = await apiFetch('/admin/dashboard');
    const stats = data.stats || {};
    const chartsData = data.charts || {};

    // Update Stat Cards
    document.getElementById('admin-stat-total-books').textContent = stats.totalBooks || 0;
    document.getElementById('admin-stat-authors').textContent = stats.totalAuthors || 0;
    document.getElementById('admin-stat-categories').textContent = stats.totalCategories || 0;
    document.getElementById('admin-stat-students').textContent = stats.totalStudents || 0;
    document.getElementById('admin-stat-available').textContent = stats.availableBooks || 0;
    document.getElementById('admin-stat-issued').textContent = stats.issuedBooks || 0;
    document.getElementById('admin-stat-pending').textContent = stats.pendingRequests || 0;
    document.getElementById('admin-stat-returned').textContent = stats.returnedBooks || 0;
    document.getElementById('admin-stat-overdue').textContent = stats.overdueBooks || 0;

    // Render Recent Requests Table
    const requestsTable = document.getElementById('admin-recent-requests-table');
    if (requestsTable) {
      const requests = data.recentRequests || [];
      if (requests.length === 0) {
        requestsTable.innerHTML = `<tr><td colspan="5" class="text-center py-4 text-muted">No recent requests.</td></tr>`;
      } else {
        requestsTable.innerHTML = requests.map(r => `
          <tr>
            <td><strong class="text-dark">${r.user ? escapeHtml(r.user.name) : 'Student'}</strong></td>
            <td>${r.book ? escapeHtml(r.book.title) : 'Book'}</td>
            <td>${new Date(r.requestDate).toLocaleDateString()}</td>
            <td>
              <span class="badge ${r.status === 'Approved' ? 'bg-success' : r.status === 'Pending' ? 'bg-warning text-dark' : 'bg-danger'}">
                ${r.status}
              </span>
            </td>
          </tr>
        `).join('');
      }
    }

    // Chart.js - Books by Category
    const categoryCanvas = document.getElementById('categoryChart');
    if (categoryCanvas && typeof Chart !== 'undefined') {
      const catList = chartsData.booksByCategory || [];
      const labels = catList.map(c => c.category);
      const values = catList.map(c => c.count);

      new Chart(categoryCanvas, {
        type: 'bar',
        data: {
          labels: labels,
          datasets: [{
            label: 'Books Count',
            data: values,
            backgroundColor: 'rgba(79, 70, 229, 0.75)',
            borderColor: '#4f46e5',
            borderWidth: 1.5,
            borderRadius: 6
          }]
        },
        options: {
          responsive: true,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
        }
      });
    }

    // Chart.js - Request Status Breakdown
    const requestCanvas = document.getElementById('requestStatusChart');
    if (requestCanvas && typeof Chart !== 'undefined') {
      const counts = chartsData.requestStatusCounts || {};
      new Chart(requestCanvas, {
        type: 'doughnut',
        data: {
          labels: ['Pending', 'Approved', 'Rejected', 'Cancelled'],
          datasets: [{
            data: [counts.pending || 0, counts.approved || 0, counts.rejected || 0, counts.cancelled || 0],
            backgroundColor: ['#f59e0b', '#10b981', '#ef4444', '#94a3b8'],
            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },
        options: {
          responsive: true,
          plugins: { legend: { position: 'bottom' } }
        }
      });
    }

  } catch (error) {
    showToast(`Admin Dashboard error: ${error.message}`, 'error');
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, function(m) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
  });
}
