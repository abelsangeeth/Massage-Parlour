// Client State Management
let currentUser = null;
let currentOtpFlow = null; // 'login' or 'register'
let tempOtpEmail = '';

// DOM Elements
const elements = {
  navUserArea: document.getElementById('nav-user-area'),
  btnLoginTrigger: document.getElementById('btn-login-trigger'),
  btnRegisterTrigger: document.getElementById('btn-register-trigger'),
  btnLogout: document.getElementById('btn-logout'),
  
  sessionsLoader: document.getElementById('sessions-loader'),
  sessionsGrid: document.getElementById('sessions-grid'),
  
  dashboard: document.getElementById('dashboard'),
  dashboardUsername: document.getElementById('dashboard-username'),
  bookingsLoader: document.getElementById('bookings-loader'),
  noBookings: document.getElementById('no-bookings'),
  bookingsList: document.getElementById('bookings-list'),
  
  modalOverlay: document.getElementById('modal-overlay'),
  modalLogin: document.getElementById('modal-login'),
  modalRegister: document.getElementById('modal-register'),
  modalOtp: document.getElementById('modal-otp'),
  modalBooking: document.getElementById('modal-booking'),
  
  formLogin: document.getElementById('form-login'),
  formRegister: document.getElementById('form-register'),
  formOtp: document.getElementById('form-otp'),
  formBooking: document.getElementById('form-booking'),
  
  loginError: document.getElementById('login-error'),
  registerError: document.getElementById('register-error'),
  otpError: document.getElementById('otp-error'),
  bookingError: document.getElementById('booking-error'),
  
  otpTargetEmail: document.getElementById('otp-target-email'),
  bookingSessionName: document.getElementById('booking-session-name'),
  bookingSessionDetails: document.getElementById('booking-session-details'),
  bookingSessionId: document.getElementById('booking-session-id'),
  bookingDateInput: document.getElementById('booking-date'),
  
  linkShowRegister: document.getElementById('link-show-register'),
  linkShowLogin: document.getElementById('link-show-login'),
};

// API Base Path
const API_URL = '/api';

// Initialize App
document.addEventListener('DOMContentLoaded', async () => {
  initModals();
  initAuthEvents();
  initBookingEvents();
  await checkAuthStatus();
  await loadSessions();
});

// Modal Logic
function initModals() {
  // Close buttons inside modals
  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', closeModal);
  });

  // Close when clicking overlay background
  elements.modalOverlay.addEventListener('click', (e) => {
    if (e.target === elements.modalOverlay) {
      closeModal();
    }
  });

  // Show login/register modals
  if (elements.btnLoginTrigger) {
    elements.btnLoginTrigger.addEventListener('click', () => openModal('login'));
  }
  if (elements.btnRegisterTrigger) {
    elements.btnRegisterTrigger.addEventListener('click', () => openModal('register'));
  }
  
  // Toggle between modals inside footer links
  elements.linkShowRegister.addEventListener('click', (e) => {
    e.preventDefault();
    openModal('register');
  });
  elements.linkShowLogin.addEventListener('click', (e) => {
    e.preventDefault();
    openModal('login');
  });
}

function openModal(modalName, data = null) {
  elements.modalOverlay.style.display = 'flex';
  
  // Hide all modals first
  elements.modalLogin.style.display = 'none';
  elements.modalRegister.style.display = 'none';
  elements.modalOtp.style.display = 'none';
  elements.modalBooking.style.display = 'none';

  // Clear errors
  elements.loginError.innerText = '';
  elements.registerError.innerText = '';
  elements.otpError.innerText = '';
  elements.bookingError.innerText = '';

  if (modalName === 'login') {
    elements.modalLogin.style.display = 'block';
  } else if (modalName === 'register') {
    elements.modalRegister.style.display = 'block';
  } else if (modalName === 'otp') {
    elements.otpTargetEmail.innerText = tempOtpEmail;
    elements.modalOtp.style.display = 'block';
    document.getElementById('otp-code').value = '';
    document.getElementById('otp-code').focus();
  } else if (modalName === 'booking' && data) {
    elements.bookingSessionName.innerText = data.name;
    elements.bookingSessionDetails.innerText = `${data.durationMinutes} Minutes • $${data.price.toFixed(2)}`;
    elements.bookingSessionId.value = data.id;
    
    // Set minimum date to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0); // 9:00 AM
    
    // Format to yyyy-MM-ddThh:mm matching datetime-local input
    const formattedDate = tomorrow.toISOString().slice(0, 16);
    elements.bookingDateInput.value = formattedDate;
    elements.bookingDateInput.min = formattedDate;
    
    elements.modalBooking.style.display = 'block';
  }
}

function closeModal() {
  elements.modalOverlay.style.display = 'none';
  elements.modalLogin.style.display = 'none';
  elements.modalRegister.style.display = 'none';
  elements.modalOtp.style.display = 'none';
  elements.modalBooking.style.display = 'none';
}

// Authentication Logic
function initAuthEvents() {
  // Login form submit (Step 1: Check creds, request OTP)
  elements.formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    elements.loginError.innerText = '';
    
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const resData = await response.json();
      if (!resData.success) {
        throw new Error(resData.error.message || 'Login failed');
      }

      if (resData.data.requiresOtp) {
        currentOtpFlow = 'login';
        tempOtpEmail = email;
        openModal('otp');
      }
    } catch (error) {
      elements.loginError.innerText = error.message;
    }
  });

  // Register form submit (Step 1: Save user, request OTP)
  elements.formRegister.addEventListener('submit', async (e) => {
    e.preventDefault();
    elements.registerError.innerText = '';
    
    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });

      const resData = await response.json();
      if (!resData.success) {
        throw new Error(resData.error.message || 'Registration failed');
      }

      if (resData.data.requiresVerification) {
        currentOtpFlow = 'register';
        tempOtpEmail = email;
        openModal('otp');
      }
    } catch (error) {
      elements.registerError.innerText = error.message;
    }
  });

  // OTP Form submit (Step 2: Confirm OTP code, log in user)
  elements.formOtp.addEventListener('submit', async (e) => {
    e.preventDefault();
    elements.otpError.innerText = '';
    
    const code = document.getElementById('otp-code').value.trim();
    const endpoint = currentOtpFlow === 'login' ? 'verify-otp' : 'verify-registration';

    try {
      const response = await fetch(`${API_URL}/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: tempOtpEmail, code }),
      });

      const resData = await response.json();
      if (!resData.success) {
        throw new Error(resData.error.message || 'Verification failed');
      }

      // Login Successful!
      currentUser = resData.data.user;
      updateUiForAuth();
      closeModal();
      await loadUserBookings();
    } catch (error) {
      elements.otpError.innerText = error.message;
    }
  });

  // Logout Trigger
  elements.btnLogout.addEventListener('click', handleLogout);
}

// Shared Logout Action
async function handleLogout() {
  try {
    await fetch(`${API_URL}/auth/logout`, { method: 'POST' });
    currentUser = null;
    updateUiForAuth();
  } catch (error) {
    console.error('Logout failed:', error);
  }
}

// Check session on app load
async function checkAuthStatus() {
  try {
    const response = await fetch(`${API_URL}/auth/me`);
    const resData = await response.json();
    if (resData.success && resData.data.user) {
      currentUser = resData.data.user;
      updateUiForAuth();
      await loadUserBookings();
    } else {
      currentUser = null;
      updateUiForAuth();
    }
  } catch (error) {
    currentUser = null;
    updateUiForAuth();
  }
}

// UI State Toggles
function updateUiForAuth() {
  if (currentUser) {
    // Logged In State
    elements.navUserArea.innerHTML = `
      <span class="nav-username" style="margin-right: 12px; font-size: 14px;">Hello, <strong>${currentUser.name || currentUser.email}</strong></span>
      <a href="#dashboard" class="btn btn-outline" style="margin-right: 8px; padding: 8px 16px;">My Portal</a>
      <button id="btn-logout-nav" class="btn btn-gold" style="padding: 8px 16px;">Sign Out</button>
    `;
    elements.dashboardUsername.innerText = currentUser.name || currentUser.email;
    elements.dashboard.style.display = 'block';

    // Bind nav logout button
    document.getElementById('btn-logout-nav').addEventListener('click', handleLogout);
  } else {
    // Logged Out State
    elements.navUserArea.innerHTML = `
      <button id="btn-login-trigger" class="btn btn-outline">Sign In</button>
      <button id="btn-register-trigger" class="btn btn-gold">Join Now</button>
    `;
    elements.dashboard.style.display = 'none';
    
    // Re-bind click event listeners to new elements
    document.getElementById('btn-login-trigger').addEventListener('click', () => openModal('login'));
    document.getElementById('btn-register-trigger').addEventListener('click', () => openModal('register'));
  }
}

// Massage Sessions Loading
async function loadSessions() {
  try {
    elements.sessionsLoader.style.display = 'flex';
    elements.sessionsGrid.style.display = 'none';

    const response = await fetch(`${API_URL}/sessions`);
    const resData = await response.json();
    if (!resData.success) throw new Error('Could not load sessions');

    renderSessions(resData.data);
  } catch (error) {
    elements.sessionsLoader.innerHTML = `<p class="form-error">Failed to reveal wellness options. Refresh page.</p>`;
  }
}

function renderSessions(sessions) {
  elements.sessionsGrid.innerHTML = '';
  
  sessions.forEach(session => {
    const card = document.createElement('div');
    card.className = 'session-card glass-panel';
    
    card.innerHTML = `
      <div class="session-card-img-wrap">
        <img src="${session.imageUrl}" alt="${session.name}" class="session-card-img">
      </div>
      <div class="session-card-body">
        <div class="session-meta">
          <span class="session-duration">${session.durationMinutes} MINS</span>
          <span class="session-price">$${session.price.toFixed(2)}</span>
        </div>
        <h3>${session.name}</h3>
        <p>${session.description}</p>
        <button class="btn btn-gold btn-full btn-book-session" data-id="${session.id}">Reserve Appointment</button>
      </div>
    `;

    // Bind Booking trigger
    card.querySelector('.btn-book-session').addEventListener('click', () => {
      if (!currentUser) {
        openModal('login');
      } else {
        openModal('booking', session);
      }
    });

    elements.sessionsGrid.appendChild(card);
  });

  elements.sessionsLoader.style.display = 'none';
  elements.sessionsGrid.style.display = 'grid';
}

// Bookings Actions
function initBookingEvents() {
  elements.formBooking.addEventListener('submit', async (e) => {
    e.preventDefault();
    elements.bookingError.innerText = '';

    const sessionId = elements.bookingSessionId.value;
    const bookingTime = elements.bookingDateInput.value;

    try {
      const response = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, bookingTime }),
      });

      const resData = await response.json();
      if (!resData.success) {
        throw new Error(resData.error.message || 'Booking failed');
      }

      closeModal();
      await loadUserBookings();
      // Scroll to dashboard
      elements.dashboard.scrollIntoView({ behavior: 'smooth' });
    } catch (error) {
      elements.bookingError.innerText = error.message;
    }
  });
}

async function loadUserBookings() {
  if (!currentUser) return;

  try {
    elements.bookingsLoader.style.display = 'flex';
    elements.noBookings.style.display = 'none';
    elements.bookingsList.style.display = 'none';

    const response = await fetch(`${API_URL}/bookings`);
    const resData = await response.json();
    if (!resData.success) throw new Error();

    renderBookings(resData.data);
  } catch (error) {
    elements.bookingsLoader.innerHTML = `<p class="form-error">Could not load scheduled bookings.</p>`;
  }
}

function renderBookings(bookings) {
  elements.bookingsLoader.style.display = 'none';

  if (bookings.length === 0) {
    elements.noBookings.style.display = 'block';
    return;
  }

  elements.bookingsList.innerHTML = '';
  
  bookings.forEach(booking => {
    const formattedDate = new Date(booking.bookingTime).toLocaleString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const isFuture = new Date(booking.bookingTime) > new Date();
    const canCancel = isFuture && booking.status !== 'CANCELLED';

    const item = document.createElement('div');
    item.className = 'booking-item';
    
    item.innerHTML = `
      <div class="booking-info">
        <div class="booking-time">${formattedDate}</div>
        <h4>${booking.session.name}</h4>
        <div class="booking-meta">
          Duration: ${booking.session.durationMinutes} mins • Price: $${booking.session.price.toFixed(2)}
        </div>
      </div>
      <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 12px;">
        <span class="booking-status booking-status-${booking.status.toLowerCase()}">${booking.status}</span>
        ${canCancel ? `<button class="btn btn-outline btn-danger btn-cancel-booking" data-id="${booking.id}">Cancel</button>` : ''}
      </div>
    `;

    if (canCancel) {
      item.querySelector('.btn-cancel-booking').addEventListener('click', async () => {
        if (confirm(`Are you sure you want to cancel your ${booking.session.name} booking on ${formattedDate}?`)) {
          try {
            const response = await fetch(`${API_URL}/bookings/${booking.id}/cancel`, { method: 'PATCH' });
            const resData = await response.json();
            if (!resData.success) throw new Error(resData.error.message);
            await loadUserBookings();
          } catch (e) {
            alert(`Cancellation error: ${e.message}`);
          }
        }
      });
    }

    elements.bookingsList.appendChild(item);
  });

  elements.bookingsList.style.display = 'grid';
}
