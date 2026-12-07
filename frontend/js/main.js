/**
 * RentSphere - Shared UI Utilities, Navigation, Modals, Toasts & Safe Rendering
 */

(function (global) {
  'use strict';

  function escapeHTML(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatCurrency(amount) {
    const num = Number(amount || 0);
    return '₹' + num.toLocaleString('en-IN');
  }

  function formatDate(ymd) {
    if (!ymd) return '-';
    const parts = String(ymd).split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return escapeHTML(ymd);
    const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
  }

  function getStatusBadgeClass(status) {
    const s = String(status || '').toLowerCase();
    const map = {
      available: 'badge-available',
      approved: 'badge-approved',
      returned: 'badge-returned',
      paid: 'badge-paid',
      resolved: 'badge-available',
      pending: 'badge-pending',
      new: 'badge-pending',
      low: 'badge-low',
      partial: 'badge-partial',
      'partially paid': 'badge-partial',
      active: 'badge-active',
      'in progress': 'badge-active',
      rejected: 'badge-rejected',
      overdue: 'badge-overdue',
      unavailable: 'badge-unavailable',
      unpaid: 'badge-unpaid',
      inactive: 'badge-inactive',
      cancelled: 'badge-cancelled',
      refunded: 'badge-neutral',
      maintenance: 'badge-low'
    };
    return map[s] || 'badge-neutral';
  }

  function renderStatusBadge(status) {
    return `<span class="badge ${getStatusBadgeClass(status)}"><span class="badge-dot"></span>${escapeHTML(status)}</span>`;
  }

  function ensureToastContainer() {
    let container = document.getElementById('rs-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'rs-toast-container';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(message, type = 'info', duration = 3800) {
    const container = ensureToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
      <span>${escapeHTML(message)}</span>
      <button type="button" class="toast-close" aria-label="Dismiss notification">&times;</button>
    `;
    const closeBtn = toast.querySelector('.toast-close');
    const remove = () => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    };
    closeBtn.addEventListener('click', remove);
    container.appendChild(toast);
    if (duration > 0) {
      setTimeout(remove, duration);
    }
  }

  function confirmDialog({ title = 'Confirm Action', message = 'Are you sure?', confirmText = 'Confirm', confirmVariant = 'btn-primary' }) {
    return new Promise((resolve) => {
      let backdrop = document.getElementById('rs-confirm-modal');
      if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.id = 'rs-confirm-modal';
        backdrop.className = 'modal-backdrop';
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');
        document.body.appendChild(backdrop);
      }

      backdrop.innerHTML = `
        <div class="modal-dialog">
          <div class="modal-header">
            <h3>${escapeHTML(title)}</h3>
            <button type="button" class="modal-close" data-action="cancel" aria-label="Close dialog">&times;</button>
          </div>
          <div class="modal-body">
            <p>${escapeHTML(message)}</p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" data-action="cancel">Cancel</button>
            <button type="button" class="btn ${escapeHTML(confirmVariant)}" data-action="confirm">${escapeHTML(confirmText)}</button>
          </div>
        </div>
      `;

      const cleanup = (result) => {
        backdrop.classList.remove('open');
        document.removeEventListener('keydown', onKeyDown);
        resolve(result);
      };

      const onKeyDown = (e) => {
        if (e.key === 'Escape') cleanup(false);
      };

      document.addEventListener('keydown', onKeyDown);
      backdrop.querySelectorAll('[data-action="cancel"]').forEach((btn) => btn.addEventListener('click', () => cleanup(false)));
      backdrop.querySelector('[data-action="confirm"]').addEventListener('click', () => cleanup(true));
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) cleanup(false);
      }, { once: true });

      backdrop.classList.add('open');
      const confirmBtn = backdrop.querySelector('[data-action="confirm"]');
      if (confirmBtn) confirmBtn.focus();
    });
  }

  function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (!el) return;
    el.classList.add('open');
    const closeHandler = (e) => {
      if (e.key === 'Escape') {
        closeModal(modalId);
        document.removeEventListener('keydown', closeHandler);
      }
    };
    document.addEventListener('keydown', closeHandler);
  }

  function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.remove('open');
  }

  async function initPublicHeaderAndFooter(activePage) {
    const base = global.RentSphereAPI.getPathContext().frontendBase;
    const session = await global.RentSphereAPI.syncSession();

    // Top utility strip
    const demoSlot = document.getElementById('rs-demo-strip');
    if (demoSlot) {
      demoSlot.innerHTML = `
        <div class="demo-strip no-print">
          <div class="container">
            <div>
              <span class="demo-pill">RentSphere Portal</span>
              <span style="margin-left:8px;">Commercial Equipment Rental &amp; Asset Booking (₹ INR) • Support: +91 80 4120 9900</span>
            </div>
            <div class="demo-strip-actions">
              <a href="${base}admin/login.html" style="color:#E2E8F0; text-decoration:underline;">Admin Portal</a>
            </div>
          </div>
        </div>
      `;
    }

    // Header
    const headerSlot = document.getElementById('rs-site-header');
    if (headerSlot) {
      const navItems = [
        { key: 'home', label: 'Home', href: `${base}index.html` },
        { key: 'equipment', label: 'Equipment', href: `${base}equipment.html` },
        { key: 'about', label: 'About', href: `${base}about.html` },
        { key: 'contact', label: 'Contact', href: `${base}contact.html` }
      ];

      const authActionsHTML = session && session.role === 'customer'
        ? `
          <a href="${base}customer/dashboard.html" class="btn btn-outline btn-sm">My Dashboard</a>
          <button type="button" class="btn btn-dark btn-sm js-logout-btn">Logout</button>
        `
        : session && session.role === 'admin'
          ? `
            <a href="${base}admin/dashboard.html" class="btn btn-primary btn-sm">Admin Dashboard</a>
            <button type="button" class="btn btn-dark btn-sm js-logout-btn">Logout</button>
          `
          : `
            <a href="${base}login.html" class="btn btn-outline btn-sm">Login</a>
            <a href="${base}register.html" class="btn btn-primary btn-sm">Register</a>
          `;

      headerSlot.innerHTML = `
        <header class="site-header">
          <div class="container navbar">
            <a href="${base}index.html" class="brand-logo" aria-label="RentSphere Home">
              <img src="${base}assets/icons/logo.svg" alt="RentSphere logo">
              <span>Rent<em>Sphere</em></span>
            </a>
            <nav aria-label="Primary Navigation">
              <ul class="nav-links">
                ${navItems.map((item) => `
                  <li><a href="${item.href}" class="nav-link ${activePage === item.key ? 'active' : ''}">${item.label}</a></li>
                `).join('')}
              </ul>
            </nav>
            <div class="nav-actions">
              ${authActionsHTML}
            </div>
            <button type="button" class="nav-toggle" id="rs-mobile-nav-toggle" aria-expanded="false" aria-controls="rs-mobile-menu" aria-label="Toggle navigation menu">
              &#9776;
            </button>
          </div>
          <div class="mobile-menu" id="rs-mobile-menu">
            <ul class="mobile-nav-list">
              ${navItems.map((item) => `
                <li><a href="${item.href}" class="nav-link ${activePage === item.key ? 'active' : ''}">${item.label}</a></li>
              `).join('')}
            </ul>
            <div class="mobile-nav-actions">
              ${authActionsHTML}
            </div>
          </div>
        </header>
      `;

      const toggleBtn = document.getElementById('rs-mobile-nav-toggle');
      const mobileMenu = document.getElementById('rs-mobile-menu');
      if (toggleBtn && mobileMenu) {
        toggleBtn.addEventListener('click', () => {
          const isOpen = mobileMenu.classList.toggle('open');
          toggleBtn.setAttribute('aria-expanded', String(isOpen));
        });
      }
    }

    // Footer
    const footerSlot = document.getElementById('rs-site-footer');
    if (footerSlot) {
      footerSlot.innerHTML = `
        <footer class="site-footer">
          <div class="container">
            <div class="footer-grid">
              <div class="footer-brand">
                <a href="${base}index.html" class="brand-logo" style="color:#FFFFFF;">
                  <img src="${base}assets/icons/logo.svg" alt="RentSphere logo">
                  <span>Rent<em>Sphere</em></span>
                </a>
                <p>Commercial-grade equipment rental and asset booking platform for photography, IT, events, and construction teams across India.</p>
              </div>
              <div class="footer-col">
                <h4>Platform</h4>
                <ul class="footer-links">
                  <li><a href="${base}index.html">Home</a></li>
                  <li><a href="${base}equipment.html">Browse Equipment</a></li>
                  <li><a href="${base}about.html">About &amp; Rental Process</a></li>
                  <li><a href="${base}contact.html">Contact &amp; FAQs</a></li>
                </ul>
              </div>
              <div class="footer-col">
                <h4>Portals</h4>
                <ul class="footer-links">
                  <li><a href="${base}login.html">Customer Login</a></li>
                  <li><a href="${base}register.html">Customer Registration</a></li>
                  <li><a href="${base}customer/dashboard.html">Customer Dashboard</a></li>
                  <li><a href="${base}admin/login.html">Administrator Login</a></li>
                </ul>
              </div>
              <div class="footer-col">
                <h4>Contact Desk</h4>
                <ul class="footer-links">
                  <li>100 Feet Road, Indiranagar, Bengaluru</li>
                  <li>support@rentsphere.in</li>
                  <li>+91 80 4120 9900</li>
                  <li>Mon – Sat: 8:30 AM – 8:00 PM</li>
                </ul>
              </div>
            </div>
            <div class="footer-bottom">
              <span>&copy; 2026 RentSphere Equipment Rental &amp; Asset Management System (BCA Final-Year Project).</span>
              <span>All prices shown in INR (₹). Powered by Core PHP &amp; MySQL.</span>
            </div>
          </div>
        </footer>
      `;
    }

    bindGlobalActionHandlers();
  }

  function bindGlobalActionHandlers() {
    document.querySelectorAll('.js-logout-btn').forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', async () => {
        const current = global.RentSphereAPI.getCurrentUser();
        await global.RentSphereAPI.logout();
        showToast('Signed out successfully.', 'success');
        const base = global.RentSphereAPI.getPathContext().frontendBase;
        setTimeout(() => {
          global.location.href = current && current.role === 'admin' ? `${base}admin/login.html` : `${base}login.html`;
        }, 450);
      });
    });

    // Modal backdrop & close buttons
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      if (backdrop.dataset.bound) return;
      backdrop.dataset.bound = '1';
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.remove('open');
      });
      backdrop.querySelectorAll('[data-close-modal]').forEach((btn) => {
        btn.addEventListener('click', () => backdrop.classList.remove('open'));
      });
    });
  }

  function renderEquipmentCard(eq) {
    const base = global.RentSphereAPI.getPathContext().frontendBase;
    const imgSrc = global.RentSphereAPI.resolveFrontendUrl(eq.image);
    const availUnits = eq.availableToday !== undefined ? eq.availableToday : eq.totalQuantity;
    const isAvail = eq.availabilityStatus === 'Available' && availUnits > 0;
    const badgeStatus = isAvail ? 'Available' : 'Unavailable';

    return `
      <article class="equipment-card">
        <div class="equipment-card-media">
          <img src="${escapeHTML(imgSrc)}" alt="${escapeHTML(eq.name)}" loading="lazy">
          <div class="equipment-card-badges">
            <span class="badge badge-dark">${escapeHTML(eq.condition)}</span>
            ${renderStatusBadge(badgeStatus)}
          </div>
        </div>
        <div class="equipment-card-body">
          <div class="equipment-card-cat">${escapeHTML(eq.categoryName)}</div>
          <h3 class="equipment-card-title">${escapeHTML(eq.name)}</h3>
          <p class="equipment-card-desc">${escapeHTML(eq.shortDescription || eq.description)}</p>
          <div class="equipment-card-price-row">
            <div class="price-tag tabular-nums">${formatCurrency(eq.pricePerDay)} <span>/ day</span></div>
            <div class="stock-meta tabular-nums">${availUnits} of ${eq.totalQuantity} units free</div>
          </div>
          <div class="equipment-card-actions">
            <a href="${base}equipment-details.html?id=${encodeURIComponent(eq.id)}" class="btn btn-outline btn-sm">View Details</a>
            <a href="${base}customer/booking.html?equipmentId=${encodeURIComponent(eq.id)}" class="btn btn-primary btn-sm">Book Now</a>
          </div>
        </div>
      </article>
    `;
  }

  function exportCSV(filename, headers, rows) {
    const escapeCSV = (val) => {
      let s = String(val === null || val === undefined ? '' : val);
      if (/^[=+\-@\t\r]/.test(s)) {
        s = "'" + s;
      }
      return `"${s.replace(/"/g, '""')}"`;
    };
    const csvLines = [
      headers.map(escapeCSV).join(','),
      ...rows.map((row) => row.map(escapeCSV).join(','))
    ];
    const blob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  global.RentSphereUI = {
    escapeHTML,
    formatCurrency,
    formatDate,
    getStatusBadgeClass,
    renderStatusBadge,
    showToast,
    confirmDialog,
    openModal,
    closeModal,
    initPublicHeaderAndFooter,
    bindGlobalActionHandlers,
    renderEquipmentCard,
    exportCSV
  };
})(window);
