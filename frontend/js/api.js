/* ==========================================================================
   API CLIENT & GLOBAL UTILITIES
   ========================================================================== */

const API_BASE_URL = '/api';

// Auth Token Helper
function getToken() {
  return localStorage.getItem('token');
}

function getUser() {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
}

function setAuthSession(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

function clearAuthSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

// Universal API Fetcher
async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers
  };

  const config = {
    ...options,
    headers
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401 && !endpoint.includes('/auth/login')) {
        clearAuthSession();
        showToast('Session expired. Please log in again.', 'error');
        setTimeout(() => {
          window.location.href = '/login.html';
        }, 1200);
      }
      throw new Error(data.message || 'API request failed');
    }

    return data;
  } catch (error) {
    console.error(`API Error [${endpoint}]:`, error.message);
    throw error;
  }
}

// Toast Alert System
function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `custom-toast ${type}`;
  
  let icon = 'bi-info-circle-fill text-info';
  if (type === 'success') icon = 'bi-check-circle-fill text-success';
  if (type === 'error') icon = 'bi-exclamation-triangle-fill text-danger';
  if (type === 'warning') icon = 'bi-exclamation-circle-fill text-warning';

  toast.innerHTML = `
    <i class="bi ${icon} fs-5"></i>
    <div class="flex-grow-1 font-medium text-sm">${message}</div>
    <button type="button" class="btn-close ms-2 text-xs" onclick="this.parentElement.remove()"></button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 4000);
}

// Authorization Route Guards
function checkAuthGuard(requiredRole = null) {
  const user = getUser();
  const token = getToken();

  if (!token || !user) {
    window.location.href = '/login.html';
    return false;
  }

  if (requiredRole && user.role !== requiredRole) {
    if (user.role === 'admin') {
      window.location.href = '/admin/dashboard.html';
    } else {
      window.location.href = '/user/dashboard.html';
    }
    return false;
  }

  return true;
}

// Logout Handler
async function handleLogout() {
  try {
    await apiFetch('/auth/logout', { method: 'POST' });
  } catch (e) {
    // continue cleanup
  }
  clearAuthSession();
  showToast('Logged out successfully', 'success');
  setTimeout(() => {
    window.location.href = '/login.html';
  }, 500);
}

// Sidebar Active Link Highlighter
function highlightActiveSidebar() {
  const currentPath = window.location.pathname;
  const links = document.querySelectorAll('.sidebar-link');
  links.forEach(link => {
    if (link.getAttribute('href') && currentPath.endsWith(link.getAttribute('href'))) {
      link.classList.add('active');
    }
  });
}

// Load Unread Notifications Count
async function updateNotificationBadge() {
  const badgeEl = document.getElementById('navbar-notif-count');
  if (!badgeEl) return;
  try {
    const data = await apiFetch('/notifications');
    if (data.unreadCount > 0) {
      badgeEl.textContent = data.unreadCount;
      badgeEl.classList.remove('d-none');
    } else {
      badgeEl.classList.add('d-none');
    }
  } catch (e) {
    // Ignore notification error on unauthenticated views
  }
}

document.addEventListener('DOMContentLoaded', () => {
  highlightActiveSidebar();
  const user = getUser();
  if (user) {
    updateNotificationBadge();
  }
});
