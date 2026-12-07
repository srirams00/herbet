/**
 * RentSphere - Customer Dashboard, My Bookings, Booking Details & Profile Module
 */

(function (global) {
  'use strict';

  async function requireCustomerSession() {
    const session = await global.RentSphereAPI.syncSession();
    if (!session || session.role !== 'customer') {
      const target = encodeURIComponent(global.location.pathname.split('/').slice(-2).join('/') + global.location.search);
      global.location.href = `../login.html?redirect=${target}`;
      return null;
    }
    return session;
  }

  async function renderCustomerShell(activeKey, pageTitle) {
    const session = await requireCustomerSession();
    if (!session) return null;

    const UI = global.RentSphereUI;
    const base = '../';
    const initials = session.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

    const navItems = [
      { key: 'dashboard', label: 'Dashboard', href: 'dashboard.html', icon: '&#9638;' },
      { key: 'booking', label: 'New Booking', href: 'booking.html', icon: '&#43;' },
      { key: 'my-bookings', label: 'My Bookings', href: 'my-bookings.html', icon: '&#128203;' },
      { key: 'profile', label: 'My Profile', href: 'profile.html', icon: '&#128100;' },
      { key: 'browse', label: 'Browse Equipment', href: `${base}equipment.html`, icon: '&#128269;' }
    ];

    const sidebarEl = document.getElementById('customer-sidebar');
    if (sidebarEl) {
      sidebarEl.innerHTML = `
        <div class="portal-sidebar-header">
          <a href="${base}index.html" class="brand-logo">
            <img src="${base}assets/icons/logo.svg" alt="RentSphere logo">
            <span>Rent<em>Sphere</em></span>
          </a>
        </div>
        <div class="portal-user-card">
          <div class="portal-avatar">${UI.escapeHTML(initials)}</div>
          <div class="portal-user-meta">
            <strong>${UI.escapeHTML(session.name)}</strong>
            <span>Customer Portal</span>
          </div>
        </div>
        <nav class="portal-nav" aria-label="Customer Navigation">
          ${navItems.map((n) => `
            <a href="${n.href}" class="portal-nav-link ${activeKey === n.key ? 'active' : ''}">
              <span>${n.icon}</span>
              <span>${n.label}</span>
            </a>
          `).join('')}
        </nav>
        <div class="portal-sidebar-footer">
          <button type="button" class="btn btn-primary btn-sm btn-block js-logout-btn">Logout</button>
        </div>
      `;
    }

    const topbarEl = document.getElementById('customer-topbar');
    if (topbarEl) {
      topbarEl.innerHTML = `
        <div class="portal-topbar-left">
          <button type="button" class="mobile-sidebar-btn" id="customer-mobile-menu-btn" aria-label="Open menu">&#9776;</button>
          <h1 class="portal-topbar-title">${UI.escapeHTML(pageTitle)}</h1>
        </div>
        <div style="display:flex; align-items:center; gap:10px;">
          <a href="booking.html" class="btn btn-primary btn-sm">+ New Booking</a>
        </div>
      `;
    }

    const backdrop = document.getElementById('sidebar-backdrop');
    const mobileBtn = document.getElementById('customer-mobile-menu-btn');
    if (mobileBtn && sidebarEl && backdrop) {
      mobileBtn.addEventListener('click', () => {
        sidebarEl.classList.toggle('mobile-open');
        backdrop.classList.toggle('open');
      });
      backdrop.addEventListener('click', () => {
        sidebarEl.classList.remove('mobile-open');
        backdrop.classList.remove('open');
      });
    }

    UI.bindGlobalActionHandlers();
    return session;
  }

  async function initCustomerDashboard() {
    const session = await renderCustomerShell('dashboard', 'Customer Dashboard');
    if (!session) return;

    const UI = global.RentSphereUI;
    const API = global.RentSphereAPI;
    const res = await API.getBookings({ customerId: session.id });
    const bookings = res.success ? res.data : [];

    const total = bookings.length;
    const pending = bookings.filter((b) => b.status === 'Pending').length;
    const approved = bookings.filter((b) => b.status === 'Approved').length;
    const active = bookings.filter((b) => b.status === 'Active' || b.status === 'Overdue').length;
    const completed = bookings.filter((b) => b.status === 'Returned').length;

    const statsEl = document.getElementById('customer-stats-grid');
    if (statsEl) {
      statsEl.innerHTML = `
        <div class="stat-card">
          <div class="stat-card-label">Total Bookings</div>
          <div class="stat-card-value tabular-nums">${total}</div>
          <div class="stat-card-sub">All requests submitted</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-label">Pending Bookings</div>
          <div class="stat-card-value tabular-nums text-warning">${pending}</div>
          <div class="stat-card-sub">Awaiting admin review</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-label">Approved Bookings</div>
          <div class="stat-card-value tabular-nums text-success">${approved}</div>
          <div class="stat-card-sub">Ready for pickup</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-label">Active Rentals</div>
          <div class="stat-card-value tabular-nums" style="color:var(--color-info);">${active}</div>
          <div class="stat-card-sub">Currently in your custody</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-label">Completed Rentals</div>
          <div class="stat-card-value tabular-nums">${completed}</div>
          <div class="stat-card-sub">Returned &amp; settled</div>
        </div>
      `;
    }

    const recentBody = document.getElementById('customer-recent-bookings');
    if (recentBody) {
      if (!bookings.length) {
        recentBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:28px;" class="text-muted">No bookings yet. <a href="booking.html" class="text-primary">Create your first booking</a>.</td></tr>`;
      } else {
        recentBody.innerHTML = bookings.slice(0, 5).map((b) => `
          <tr>
            <td class="font-mono">${UI.escapeHTML(b.id)}</td>
            <td><strong>${UI.escapeHTML(b.equipmentName)}</strong></td>
            <td>${UI.formatDate(b.startDate)} – ${UI.formatDate(b.endDate)}</td>
            <td class="tabular-nums">${UI.formatCurrency(b.totalAmount)}</td>
            <td>${UI.renderStatusBadge(b.status)}</td>
            <td><a href="booking-details.html?id=${encodeURIComponent(b.id)}" class="btn btn-outline btn-sm">Details</a></td>
          </tr>
        `).join('');
      }
    }

    const upcomingEl = document.getElementById('customer-upcoming-list');
    if (upcomingEl) {
      const upcoming = bookings.filter((b) => ['Pending', 'Approved', 'Active'].includes(b.status));
      if (!upcoming.length) {
        upcomingEl.innerHTML = `<p class="text-muted">No upcoming or active rental dates.</p>`;
      } else {
        upcomingEl.innerHTML = upcoming.slice(0, 4).map((b) => `
          <div class="upcoming-item">
            <div class="upcoming-item-top">
              <strong style="font-size:0.9rem;">${UI.escapeHTML(b.equipmentName)}</strong>
              ${UI.renderStatusBadge(b.status)}
            </div>
            <div style="font-size:0.8125rem; color:var(--color-text-secondary);">
              ${UI.formatDate(b.startDate)} &rarr; ${UI.formatDate(b.endDate)} (${b.quantity} unit${b.quantity > 1 ? 's' : ''})
            </div>
          </div>
        `).join('');
      }
    }
  }

  async function initMyBookings() {
    const session = await renderCustomerShell('my-bookings', 'My Bookings');
    if (!session) return;

    const UI = global.RentSphereUI;
    const API = global.RentSphereAPI;
    const tbody = document.getElementById('my-bookings-tbody');
    const statusFilter = document.getElementById('mb-status-filter');
    const searchInput = document.getElementById('mb-search');

    async function loadTable() {
      const res = await API.getBookings({
        customerId: session.id,
        status: statusFilter ? statusFilter.value : 'all',
        search: searchInput ? searchInput.value : ''
      });
      const rows = res.success ? res.data : [];

      if (!rows.length) {
        tbody.innerHTML = `
          <tr>
            <td colspan="9">
              <div class="empty-state" style="border:none;">
                <h3>No Bookings Found</h3>
                <p>You have no bookings matching the selected criteria.</p>
                <a href="booking.html" class="btn btn-primary btn-sm">Book Equipment</a>
              </div>
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = rows.map((b) => `
        <tr>
          <td class="font-mono">${UI.escapeHTML(b.id)}</td>
          <td><strong>${UI.escapeHTML(b.equipmentName)}</strong></td>
          <td>${UI.formatDate(b.startDate)}</td>
          <td>${UI.formatDate(b.endDate)}</td>
          <td class="tabular-nums">${b.quantity}</td>
          <td class="tabular-nums"><strong>${UI.formatCurrency(b.totalAmount)}</strong></td>
          <td>${UI.renderStatusBadge(b.status)}</td>
          <td>${UI.renderStatusBadge(b.paymentStatus)}</td>
          <td>
            <div class="action-btn-group">
              <a href="booking-details.html?id=${encodeURIComponent(b.id)}" class="btn btn-outline btn-sm">View Details</a>
              ${b.status === 'Pending' ? `<button type="button" class="btn btn-danger btn-sm js-cancel-booking" data-id="${UI.escapeHTML(b.id)}">Cancel</button>` : ''}
            </div>
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('.js-cancel-booking').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const confirmed = await UI.confirmDialog({
            title: 'Cancel Booking Request',
            message: `Are you sure you want to cancel pending booking ${id}?`,
            confirmText: 'Yes, Cancel Booking',
            confirmVariant: 'btn-danger'
          });
          if (!confirmed) return;
          const cancelRes = await API.cancelBooking(id);
          if (!cancelRes.success) {
            UI.showToast(cancelRes.message, 'error');
            return;
          }
          UI.showToast(cancelRes.message, 'success');
          loadTable();
        });
      });
    }

    if (statusFilter) statusFilter.addEventListener('change', loadTable);
    if (searchInput) searchInput.addEventListener('input', loadTable);
    loadTable();
  }

  async function initBookingDetails() {
    const session = await renderCustomerShell('my-bookings', 'Booking Details');
    if (!session) return;

    const UI = global.RentSphereUI;
    const API = global.RentSphereAPI;
    const root = document.getElementById('booking-details-root');
    const params = new URLSearchParams(global.location.search);
    const id = params.get('id');

    if (!id) {
      root.innerHTML = `<div class="empty-state"><h3>No Booking Selected</h3><a href="my-bookings.html" class="btn btn-primary btn-sm">Back to My Bookings</a></div>`;
      return;
    }

    const res = await API.getBookingById(id);
    if (!res.success || Number(res.data.booking.customerId) !== Number(session.id)) {
      root.innerHTML = `<div class="empty-state"><h3>Booking Not Found</h3><p>Unable to locate booking ${UI.escapeHTML(id)} under your account.</p><a href="my-bookings.html" class="btn btn-primary btn-sm">Back to My Bookings</a></div>`;
      return;
    }

    const { booking: b, equipment: eq, payment, returnRecord } = res.data;

    root.innerHTML = `
      <div style="margin-bottom:16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
        <a href="my-bookings.html" class="btn btn-outline btn-sm">&larr; Back to My Bookings</a>
        <div style="display:flex; gap:8px;">
          ${b.status === 'Pending' ? `<button type="button" class="btn btn-danger btn-sm" id="btn-bd-cancel">Cancel Pending Booking</button>` : ''}
        </div>
      </div>

      ${b.status === 'Rejected' && b.rejectionReason ? `
        <div class="alert alert-error"><strong>Rejection Reason:</strong> ${UI.escapeHTML(b.rejectionReason)}</div>
      ` : ''}

      <div class="portal-grid-2">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Booking <span class="font-mono">${UI.escapeHTML(b.id)}</span></h2>
            ${UI.renderStatusBadge(b.status)}
          </div>
          <div class="card-body">
            <table class="specs-table">
              <tbody>
                <tr><th>Equipment</th><td><strong>${UI.escapeHTML(b.equipmentName)}</strong></td></tr>
                <tr><th>Start Date</th><td>${UI.formatDate(b.startDate)}</td></tr>
                <tr><th>End Date</th><td>${UI.formatDate(b.endDate)}</td></tr>
                <tr><th>Rental Duration</th><td>${b.rentalDays} day(s)</td></tr>
                <tr><th>Quantity</th><td>${b.quantity} unit(s)</td></tr>
                <tr><th>Purpose</th><td>${UI.escapeHTML(b.purpose || '-')}</td></tr>
                <tr><th>Submitted On</th><td>${UI.formatDate(b.createdAt)}</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Charges &amp; Payment</h2>
            ${UI.renderStatusBadge(b.paymentStatus)}
          </div>
          <div class="card-body">
            <div class="cost-breakdown" style="margin-top:0;">
              <div class="cost-row"><span>Daily Rate × Days × Qty</span><span>${UI.formatCurrency(b.pricePerDay)} × ${b.rentalDays} × ${b.quantity}</span></div>
              <div class="cost-row"><span>Rental Amount</span><strong>${UI.formatCurrency(b.rentalAmount)}</strong></div>
              <div class="cost-row"><span>Security Deposit</span><span>${UI.formatCurrency(b.securityDeposit)}</span></div>
              <div class="cost-row total"><span>Total Payable</span><span>${UI.formatCurrency(b.totalAmount)}</span></div>
            </div>
            ${payment ? `
              <p class="text-muted" style="font-size:0.875rem;">
                Paid via <strong>${UI.escapeHTML(payment.method)}</strong> on ${UI.formatDate(payment.paymentDate)} (Ref: <span class="font-mono">${UI.escapeHTML(payment.reference)}</span>)
              </p>
            ` : `<p class="text-muted" style="font-size:0.875rem;">Payment is collected at pickup or recorded by the RentSphere desk upon approval.</p>`}

            ${returnRecord ? `
              <div style="margin-top:16px; padding-top:14px; border-top:1px solid var(--color-border);">
                <h3 style="font-size:0.95rem; margin-bottom:8px;">Return Settlement</h3>
                <div class="cost-row"><span>Returned On</span><span>${UI.formatDate(returnRecord.actualReturnDate)}</span></div>
                <div class="cost-row"><span>Condition</span><span>${UI.escapeHTML(returnRecord.condition)}</span></div>
                <div class="cost-row"><span>Late / Damage Deductions</span><span>${UI.formatCurrency(returnRecord.lateCharge + returnRecord.damageCharge)}</span></div>
                <div class="cost-row total"><span>Refundable Deposit</span><span class="text-success">${UI.formatCurrency(returnRecord.refundableDeposit)}</span></div>
              </div>
            ` : ''}

            ${eq ? `<a href="../equipment-details.html?id=${encodeURIComponent(eq.id)}" class="btn btn-outline btn-sm btn-block" style="margin-top:14px;">View Equipment Specs</a>` : ''}
          </div>
        </div>
      </div>
    `;

    const cancelBtn = document.getElementById('btn-bd-cancel');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', async () => {
        const ok = await UI.confirmDialog({
          title: 'Cancel Booking',
          message: `Cancel booking ${b.id}?`,
          confirmText: 'Cancel Booking',
          confirmVariant: 'btn-danger'
        });
        if (!ok) return;
        const r = await API.cancelBooking(b.id);
        if (r.success) {
          UI.showToast(r.message, 'success');
          initBookingDetails();
        } else {
          UI.showToast(r.message, 'error');
        }
      });
    }
  }

  async function initCustomerProfile() {
    const session = await renderCustomerShell('profile', 'My Profile');
    if (!session) return;

    const UI = global.RentSphereUI;
    const API = global.RentSphereAPI;

    const res = await API.getCustomerById(session.id);
    if (!res.success) return;
    const customer = res.data.customer;

    document.getElementById('prof-name').value = customer.name;
    document.getElementById('prof-email').value = customer.email;
    document.getElementById('prof-phone').value = customer.phone;
    document.getElementById('prof-address').value = customer.address;
    document.getElementById('prof-city').value = customer.city;
    document.getElementById('prof-reg-date').textContent = UI.formatDate(customer.registrationDate);
    document.getElementById('prof-status-badge').innerHTML = UI.renderStatusBadge(customer.status);

    document.getElementById('profile-update-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('prof-name').value.trim();
      const phone = document.getElementById('prof-phone').value.trim();
      const address = document.getElementById('prof-address').value.trim();
      const city = document.getElementById('prof-city').value.trim();

      if (name.length < 2 || phone.replace(/\D/g, '').length < 10 || !address || !city) {
        UI.showToast('Please fill in valid profile details.', 'error');
        return;
      }

      const updRes = await API.updateCustomerProfile(session.id, { name, phone, address, city });
      if (!updRes.success) {
        UI.showToast(updRes.message, 'error');
        return;
      }
      UI.showToast(updRes.message, 'success');
      await renderCustomerShell('profile', 'My Profile');
    });

    document.getElementById('password-change-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const currentPassword = document.getElementById('pwd-current').value;
      const newPassword = document.getElementById('pwd-new').value;
      const confirmPassword = document.getElementById('pwd-confirm').value;
      if (newPassword.length < 8) {
        UI.showToast('New password must be at least 8 characters.', 'error');
        return;
      }
      if (newPassword !== confirmPassword) {
        UI.showToast('New password and confirmation do not match.', 'error');
        return;
      }
      const pwdRes = await API.changePassword({ currentPassword, newPassword });
      if (pwdRes.success) {
        UI.showToast(pwdRes.message, 'success');
        e.target.reset();
      } else {
        UI.showToast(pwdRes.message, 'error');
      }
    });
  }

  global.RentSphereCustomer = {
    renderCustomerShell,
    initCustomerDashboard,
    initMyBookings,
    initBookingDetails,
    initCustomerProfile
  };
})(window);
