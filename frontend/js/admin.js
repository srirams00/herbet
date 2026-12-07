/**
 * RentSphere - Administrator Portal Module (Connected to Core PHP + MySQL Backend)
 */

(function (global) {
  'use strict';

  async function requireAdminSession() {
    const session = await global.RentSphereAPI.syncSession();
    if (!session || session.role !== 'admin') {
      global.location.href = 'login.html';
      return null;
    }
    return session;
  }

  async function renderAdminShell(activeKey, pageTitle) {
    const session = await requireAdminSession();
    if (!session) return null;

    const UI = global.RentSphereUI;
    const navItems = [
      { key: 'dashboard', label: 'Dashboard', href: 'dashboard.html', icon: '&#9638;' },
      { key: 'equipment', label: 'Equipment Management', href: 'equipment.html', icon: '&#128295;' },
      { key: 'categories', label: 'Category Management', href: 'categories.html', icon: '&#128193;' },
      { key: 'bookings', label: 'Booking Management', href: 'bookings.html', icon: '&#128203;' },
      { key: 'customers', label: 'Customer Management', href: 'customers.html', icon: '&#128101;' },
      { key: 'payments', label: 'Payment Management', href: 'payments.html', icon: '&#8377;' },
      { key: 'returns', label: 'Return Management', href: 'returns.html', icon: '&#8634;' },
      { key: 'reports', label: 'Reports', href: 'reports.html', icon: '&#128202;' },
      { key: 'enquiries', label: 'Enquiries', href: 'enquiries.html', icon: '&#9993;' }
    ];

    const sidebarEl = document.getElementById('admin-sidebar');
    if (sidebarEl) {
      sidebarEl.innerHTML = `
        <div class="admin-sidebar-header">
          <a href="../index.html" class="brand-logo">
            <img src="../assets/icons/logo.svg" alt="RentSphere logo">
            <span class="brand-text">Rent<em>Sphere</em></span>
          </a>
          <span class="admin-role-tag">Admin</span>
        </div>
        <nav class="admin-nav" aria-label="Administrator Navigation">
          ${navItems.map((n) => `
            <a href="${n.href}" class="admin-nav-link ${activeKey === n.key ? 'active' : ''}" title="${n.label}">
              <span class="admin-nav-icon">${n.icon}</span>
              <span class="sidebar-label">${n.label}</span>
            </a>
          `).join('')}
        </nav>
        <div class="admin-sidebar-footer">
          <button type="button" class="btn btn-primary btn-sm btn-block js-logout-btn">
            <span class="sidebar-label">Logout</span>
          </button>
        </div>
      `;
    }

    const topbarEl = document.getElementById('admin-topbar');
    if (topbarEl) {
      topbarEl.innerHTML = `
        <div class="admin-topbar-left">
          <button type="button" class="mobile-sidebar-btn" id="admin-mobile-btn" aria-label="Toggle mobile menu">&#9776;</button>
          <button type="button" class="sidebar-collapse-btn" id="admin-collapse-btn" aria-label="Collapse sidebar">&#9776;</button>
          <h1 style="font-size:1.15rem; font-weight:700;">${UI.escapeHTML(pageTitle)}</h1>
        </div>
        <div class="admin-topbar-right">
          <span class="badge badge-available">MySQL Live</span>
          <span style="font-size:0.875rem; font-weight:600; color:var(--color-dark);">${UI.escapeHTML(session.name)}</span>
        </div>
      `;
    }

    const shell = document.getElementById('admin-shell');
    const collapseBtn = document.getElementById('admin-collapse-btn');
    if (collapseBtn && shell) {
      collapseBtn.addEventListener('click', () => {
        shell.classList.toggle('sidebar-collapsed');
      });
    }

    const mobileBtn = document.getElementById('admin-mobile-btn');
    const backdrop = document.getElementById('sidebar-backdrop');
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

  // ---------------- DASHBOARD ----------------
  async function initAdminDashboard() {
    if (!await renderAdminShell('dashboard', 'Administrator Dashboard')) return;
    const UI = global.RentSphereUI;
    const API = global.RentSphereAPI;

    const res = await API.getAdminDashboardSummary();
    if (!res.success) {
      UI.showToast(res.message || 'Failed to load dashboard summary.', 'error');
      return;
    }
    const { stats, monthlyRevenue, categoryAvailability, recentBookings } = res.data;

    document.getElementById('admin-stats-grid').innerHTML = `
      <div class="stat-card">
        <div class="stat-card-label">Total Equipment</div>
        <div class="stat-card-value tabular-nums">${stats.totalEquipmentItems} <span style="font-size:0.9rem; font-weight:500; color:var(--color-text-secondary);">items (${stats.totalEquipmentUnits} units)</span></div>
        <div class="stat-card-sub">Active catalog fleet</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-label">Available Equipment</div>
        <div class="stat-card-value tabular-nums text-success">${stats.availableEquipmentUnits}</div>
        <div class="stat-card-sub">Units ready for dispatch today</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-label">Active Rentals</div>
        <div class="stat-card-value tabular-nums" style="color:var(--color-info);">${stats.activeRentals}</div>
        <div class="stat-card-sub">Currently issued (${stats.approvedBookings} approved)</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-label">Pending Requests</div>
        <div class="stat-card-value tabular-nums text-warning">${stats.pendingRequests}</div>
        <div class="stat-card-sub">Awaiting admin approval</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-label">Registered Customers</div>
        <div class="stat-card-value tabular-nums">${stats.registeredCustomers}</div>
        <div class="stat-card-sub">Customer accounts in DB</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-label">Overdue Rentals</div>
        <div class="stat-card-value tabular-nums text-error">${stats.overdueRentals}</div>
        <div class="stat-card-sub">Require return follow-up</div>
      </div>
      <div class="stat-card stat-card-wide">
        <div class="stat-card-label">Total Rental Revenue</div>
        <div class="stat-card-value tabular-nums" style="color:var(--color-primary);">${UI.formatCurrency(stats.totalRevenue)}</div>
        <div class="stat-card-sub">Collected rental charges (excluding refundable security deposits)</div>
      </div>
    `;

    // Native SVG Revenue Chart
    const chartEl = document.getElementById('admin-revenue-chart');
    if (chartEl) {
      if (!monthlyRevenue || !monthlyRevenue.length) {
        chartEl.innerHTML = '<p class="text-muted">No recorded rental revenue yet.</p>';
      } else {
        const maxVal = Math.max(...monthlyRevenue.map((m) => m.amount), 10000);
        const width = 620;
        const height = 220;
        const padLeft = 56;
        const padBottom = 34;
        const chartH = height - padBottom - 20;
        const slotW = (width - padLeft - 20) / monthlyRevenue.length;
        const barW = Math.min(54, slotW * 0.56);

        const barsSVG = monthlyRevenue.map((m, idx) => {
          const barH = Math.max(4, Math.round((m.amount / maxVal) * chartH));
          const x = padLeft + idx * slotW + (slotW - barW) / 2;
          const y = 20 + (chartH - barH);
          const label = m.month.slice(2);
          return `
            <g>
              <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="4" fill="#F97316"></rect>
              <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-size="11" font-weight="700" fill="#1F2937">₹${Math.round(m.amount / 1000)}k</text>
              <text x="${x + barW / 2}" y="${height - 10}" text-anchor="middle" font-size="11" fill="#64748B">${UI.escapeHTML(label)}</text>
            </g>
          `;
        }).join('');

        chartEl.innerHTML = `
          <svg viewBox="0 0 ${width} ${height}" class="bar-chart-svg" role="img" aria-label="Monthly rental revenue chart">
            <line x1="${padLeft}" y1="20" x2="${padLeft}" y2="${20 + chartH}" stroke="#E5E7EB" stroke-width="1"/>
            <line x1="${padLeft}" y1="${20 + chartH}" x2="${width - 10}" y2="${20 + chartH}" stroke="#E5E7EB" stroke-width="1"/>
            <text x="${padLeft - 8}" y="26" text-anchor="end" font-size="10" fill="#64748B">₹${Math.round(maxVal / 1000)}k</text>
            <text x="${padLeft - 8}" y="${20 + chartH}" text-anchor="end" font-size="10" fill="#64748B">₹0</text>
            ${barsSVG}
          </svg>
        `;
      }
    }

    const availEl = document.getElementById('admin-avail-summary');
    if (availEl) {
      availEl.innerHTML = categoryAvailability.map((c) => {
        const pct = c.total > 0 ? Math.round((c.available / c.total) * 100) : 0;
        return `
          <div class="avail-bar-row">
            <div class="avail-bar-labels">
              <span>${UI.escapeHTML(c.name)}</span>
              <span class="tabular-nums text-muted">${c.available}/${c.total} free</span>
            </div>
            <div class="avail-bar-track">
              <div class="avail-bar-fill" style="width:${pct}%;"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    const tbody = document.getElementById('admin-recent-bookings');
    if (tbody) {
      tbody.innerHTML = recentBookings.map((b) => `
        <tr>
          <td class="font-mono">${UI.escapeHTML(b.id)}</td>
          <td>${UI.escapeHTML(b.customerName)}</td>
          <td>${UI.escapeHTML(b.equipmentName)}</td>
          <td>${UI.formatDate(b.startDate)} – ${UI.formatDate(b.endDate)}</td>
          <td class="tabular-nums">${UI.formatCurrency(b.totalAmount)}</td>
          <td>${UI.renderStatusBadge(b.status)}</td>
          <td><a href="bookings.html" class="btn btn-outline btn-sm">Manage</a></td>
        </tr>
      `).join('');
    }
  }

  // ---------------- EQUIPMENT MANAGEMENT ----------------
  async function initAdminEquipment() {
    if (!await renderAdminShell('equipment', 'Equipment Management')) return;
    const UI = global.RentSphereUI;
    const API = global.RentSphereAPI;

    const tbody = document.getElementById('admin-equipment-tbody');
    const searchEl = document.getElementById('ae-search');
    const catFilterEl = document.getElementById('ae-category');
    const statusFilterEl = document.getElementById('ae-status');
    const form = document.getElementById('equipment-modal-form');
    const modalTitle = document.getElementById('equipment-modal-title');
    const fileInput = document.getElementById('eq-image-file');
    const previewImg = document.getElementById('eq-image-preview');
    const hiddenImageInput = document.getElementById('eq-image-url');

    let selectedFile = null;

    const catRes = await API.getCategories('', true);
    const categories = catRes.success ? catRes.data : [];

    if (catFilterEl) {
      catFilterEl.innerHTML = `<option value="all">All Categories</option>` +
        categories.map((c) => `<option value="${UI.escapeHTML(c.id)}">${UI.escapeHTML(c.name)}</option>`).join('');
    }
    const eqCatSelect = document.getElementById('eq-category');
    if (eqCatSelect) {
      eqCatSelect.innerHTML = categories.map((c) => `<option value="${UI.escapeHTML(c.id)}">${UI.escapeHTML(c.name)}</option>`).join('');
    }

    if (fileInput && previewImg) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        selectedFile = file || null;
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          previewImg.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    async function loadEquipmentTable() {
      const res = await API.getEquipmentList({
        includeInactive: true,
        search: searchEl ? searchEl.value : '',
        categoryId: catFilterEl ? catFilterEl.value : 'all',
        availability: statusFilterEl ? statusFilterEl.value : 'all'
      });
      const list = res.success ? res.data : [];
      if (!list.length) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:28px;" class="text-muted">No equipment items found.</td></tr>`;
        return;
      }

      tbody.innerHTML = list.map((eq) => `
        <tr>
          <td><img src="${UI.escapeHTML(API.resolveFrontendUrl(eq.image))}" alt="${UI.escapeHTML(eq.name)}" class="table-thumb"></td>
          <td>
            <strong>${UI.escapeHTML(eq.name)}</strong>
            <div class="font-mono text-muted" style="font-size:0.75rem;">${UI.escapeHTML(eq.id)}</div>
          </td>
          <td>${UI.escapeHTML(eq.categoryName)}</td>
          <td class="tabular-nums">${UI.formatCurrency(eq.pricePerDay)}</td>
          <td class="tabular-nums">${UI.formatCurrency(eq.securityDeposit)}</td>
          <td class="tabular-nums">${eq.availableToday} / ${eq.totalQuantity}</td>
          <td>${UI.renderStatusBadge(eq.availabilityStatus)}</td>
          <td>
            <div class="action-btn-group">
              <button type="button" class="btn btn-outline btn-sm js-edit-eq" data-id="${UI.escapeHTML(eq.id)}">Edit</button>
              <button type="button" class="btn btn-outline btn-sm js-toggle-eq" data-id="${UI.escapeHTML(eq.id)}">${eq.availabilityStatus === 'Inactive' ? 'Activate' : 'Deactivate'}</button>
              <button type="button" class="btn btn-danger btn-sm js-del-eq" data-id="${UI.escapeHTML(eq.id)}">Delete</button>
            </div>
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('.js-edit-eq').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = list.find((e) => e.id === btn.getAttribute('data-id'));
          if (!item) return;
          selectedFile = null;
          if (fileInput) fileInput.value = '';
          modalTitle.textContent = `Edit Equipment (${item.id})`;
          document.getElementById('eq-edit-id').value = item.id;
          document.getElementById('eq-name').value = item.name;
          document.getElementById('eq-category').value = String(item.categoryId);
          document.getElementById('eq-price').value = item.pricePerDay;
          document.getElementById('eq-deposit').value = item.securityDeposit;
          document.getElementById('eq-quantity').value = item.totalQuantity;
          document.getElementById('eq-condition').value = item.condition;
          document.getElementById('eq-status').value = item.availabilityStatus;
          document.getElementById('eq-description').value = item.description;
          document.getElementById('eq-specs').value = Object.entries(item.specs || {}).map(([k, v]) => `${k}: ${v}`).join('\n');
          hiddenImageInput.value = item.image;
          previewImg.src = API.resolveFrontendUrl(item.image);
          UI.openModal('equipment-modal');
        });
      });

      tbody.querySelectorAll('.js-toggle-eq').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const r = await API.deleteOrDeactivateEquipment(btn.getAttribute('data-id'), 'deactivate');
          UI.showToast(r.message, r.success ? 'success' : 'error');
          loadEquipmentTable();
        });
      });

      tbody.querySelectorAll('.js-del-eq').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const ok = await UI.confirmDialog({
            title: 'Delete Equipment',
            message: `Permanently delete equipment ${id}? Equipment with booking history cannot be deleted and should be deactivated instead.`,
            confirmText: 'Delete',
            confirmVariant: 'btn-danger'
          });
          if (!ok) return;
          const r = await API.deleteOrDeactivateEquipment(id, 'delete');
          UI.showToast(r.message, r.success ? 'success' : 'error');
          loadEquipmentTable();
        });
      });
    }

    document.getElementById('btn-add-equipment').addEventListener('click', () => {
      form.reset();
      selectedFile = null;
      modalTitle.textContent = 'Add New Equipment';
      document.getElementById('eq-edit-id').value = '';
      hiddenImageInput.value = 'assets/images/eq-makita-drill.svg';
      previewImg.src = API.resolveFrontendUrl('assets/images/eq-makita-drill.svg');
      UI.openModal('equipment-modal');
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const editId = document.getElementById('eq-edit-id').value;
      const specsLines = document.getElementById('eq-specs').value.split('\n').map((l) => l.trim()).filter(Boolean);
      const specsObj = {};
      specsLines.forEach((line, idx) => {
        const colonIdx = line.indexOf(':');
        if (colonIdx > 0) {
          specsObj[line.slice(0, colonIdx).trim()] = line.slice(colonIdx + 1).trim();
        } else {
          specsObj[`Detail ${idx + 1}`] = line;
        }
      });

      const fd = new FormData();
      fd.append('name', document.getElementById('eq-name').value.trim());
      fd.append('categoryId', document.getElementById('eq-category').value);
      fd.append('pricePerDay', document.getElementById('eq-price').value);
      fd.append('securityDeposit', document.getElementById('eq-deposit').value);
      fd.append('totalQuantity', document.getElementById('eq-quantity').value);
      fd.append('condition', document.getElementById('eq-condition').value);
      fd.append('availabilityStatus', document.getElementById('eq-status').value);
      fd.append('description', document.getElementById('eq-description').value.trim());
      fd.append('specs', JSON.stringify(specsObj));
      fd.append('image', hiddenImageInput.value);
      if (selectedFile) {
        fd.append('imageFile', selectedFile);
      }

      const res = editId
        ? await API.updateEquipment(editId, fd)
        : await API.createEquipment(fd);

      if (!res.success) {
        UI.showToast(res.message, 'error');
        return;
      }
      UI.showToast(res.message, 'success');
      UI.closeModal('equipment-modal');
      loadEquipmentTable();
    });

    [searchEl, catFilterEl, statusFilterEl].forEach((el) => {
      if (el) el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', loadEquipmentTable);
    });
    loadEquipmentTable();
  }

  // ---------------- CATEGORY MANAGEMENT ----------------
  async function initAdminCategories() {
    if (!await renderAdminShell('categories', 'Category Management')) return;
    const UI = global.RentSphereUI;
    const API = global.RentSphereAPI;

    const tbody = document.getElementById('admin-categories-tbody');
    const searchEl = document.getElementById('ac-search');
    const form = document.getElementById('category-modal-form');

    async function loadCategories() {
      const res = await API.getCategories(searchEl ? searchEl.value : '', true);
      const list = res.success ? res.data : [];
      if (!list.length) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:28px;" class="text-muted">No categories found.</td></tr>`;
        return;
      }
      tbody.innerHTML = list.map((c) => `
        <tr>
          <td class="font-mono">${UI.escapeHTML(c.id)}</td>
          <td>
            <strong>${UI.escapeHTML(c.name)}</strong>
            <div style="margin-top:4px;">${UI.renderStatusBadge(c.status)}</div>
          </td>
          <td class="text-muted">${UI.escapeHTML(c.description)}</td>
          <td class="tabular-nums">${c.equipmentCount} item(s)</td>
          <td>
            <div class="action-btn-group">
              <button type="button" class="btn btn-outline btn-sm js-edit-cat" data-id="${UI.escapeHTML(c.id)}">Edit</button>
              <button type="button" class="btn btn-outline btn-sm js-toggle-cat" data-id="${UI.escapeHTML(c.id)}">${c.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
              <button type="button" class="btn btn-danger btn-sm js-del-cat" data-id="${UI.escapeHTML(c.id)}">Delete</button>
            </div>
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('.js-edit-cat').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cat = list.find((c) => String(c.id) === btn.getAttribute('data-id'));
          if (!cat) return;
          document.getElementById('cat-modal-title').textContent = `Edit Category (#${cat.id})`;
          document.getElementById('cat-edit-id').value = cat.id;
          document.getElementById('cat-name').value = cat.name;
          document.getElementById('cat-icon').value = cat.icon || 'icon-powertool';
          document.getElementById('cat-description').value = cat.description || '';
          UI.openModal('category-modal');
        });
      });

      tbody.querySelectorAll('.js-toggle-cat').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const r = await API.deleteCategory(btn.getAttribute('data-id'), 'deactivate');
          UI.showToast(r.message, r.success ? 'success' : 'error');
          loadCategories();
        });
      });

      tbody.querySelectorAll('.js-del-cat').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const ok = await UI.confirmDialog({
            title: 'Delete Category',
            message: `Delete category #${id}? Categories containing equipment cannot be deleted.`,
            confirmText: 'Delete',
            confirmVariant: 'btn-danger'
          });
          if (!ok) return;
          const r = await API.deleteCategory(id, 'delete');
          UI.showToast(r.message, r.success ? 'success' : 'error');
          loadCategories();
        });
      });
    }

    document.getElementById('btn-add-category').addEventListener('click', () => {
      form.reset();
      document.getElementById('cat-modal-title').textContent = 'Add Category';
      document.getElementById('cat-edit-id').value = '';
      UI.openModal('category-modal');
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const editId = document.getElementById('cat-edit-id').value;
      const payload = {
        name: document.getElementById('cat-name').value.trim(),
        icon: document.getElementById('cat-icon').value,
        description: document.getElementById('cat-description').value.trim()
      };
      const res = editId ? await API.updateCategory(editId, payload) : await API.createCategory(payload);
      if (!res.success) {
        UI.showToast(res.message, 'error');
        return;
      }
      UI.showToast(res.message, 'success');
      UI.closeModal('category-modal');
      loadCategories();
    });

    if (searchEl) searchEl.addEventListener('input', loadCategories);
    loadCategories();
  }

  // ---------------- BOOKING MANAGEMENT ----------------
  async function initAdminBookings() {
    if (!await renderAdminShell('bookings', 'Booking Management')) return;
    const UI = global.RentSphereUI;
    const API = global.RentSphereAPI;

    const tbody = document.getElementById('admin-bookings-tbody');
    const searchEl = document.getElementById('ab-search');
    const statusEl = document.getElementById('ab-status');
    const rejectForm = document.getElementById('reject-booking-form');

    async function loadBookings() {
      const res = await API.getBookings({
        search: searchEl ? searchEl.value : '',
        status: statusEl ? statusEl.value : 'all'
      });
      const list = res.success ? res.data : [];

      if (!list.length) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:28px;" class="text-muted">No bookings match your filters.</td></tr>`;
        return;
      }

      tbody.innerHTML = list.map((b) => `
        <tr>
          <td class="font-mono">${UI.escapeHTML(b.id)}</td>
          <td><strong>${UI.escapeHTML(b.customerName)}</strong></td>
          <td>${UI.escapeHTML(b.equipmentName)}</td>
          <td>${UI.formatDate(b.startDate)} – ${UI.formatDate(b.endDate)}</td>
          <td class="tabular-nums">${b.quantity}</td>
          <td class="tabular-nums"><strong>${UI.formatCurrency(b.totalAmount)}</strong></td>
          <td>${UI.renderStatusBadge(b.status)}</td>
          <td>${UI.renderStatusBadge(b.paymentStatus)}</td>
          <td>
            <div class="action-btn-group">
              <button type="button" class="btn btn-outline btn-sm js-view-bk" data-id="${UI.escapeHTML(b.id)}">View</button>
              ${b.status === 'Pending' ? `
                <button type="button" class="btn btn-success btn-sm js-approve-bk" data-id="${UI.escapeHTML(b.id)}">Approve</button>
                <button type="button" class="btn btn-danger btn-sm js-reject-bk" data-id="${UI.escapeHTML(b.id)}">Reject</button>
              ` : ''}
              ${b.status === 'Approved' ? `
                <button type="button" class="btn btn-primary btn-sm js-issue-bk" data-id="${UI.escapeHTML(b.id)}">Mark Issued / Active</button>
                <button type="button" class="btn btn-danger btn-sm js-admin-cancel-bk" data-id="${UI.escapeHTML(b.id)}">Cancel</button>
              ` : ''}
              ${b.status === 'Active' ? `
                <button type="button" class="btn btn-outline btn-sm js-overdue-bk" data-id="${UI.escapeHTML(b.id)}">Mark Overdue</button>
              ` : ''}
            </div>
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('.js-view-bk').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const det = await API.getBookingById(btn.getAttribute('data-id'));
          if (!det.success) return;
          const { booking: b, customer } = det.data;
          document.getElementById('booking-view-body').innerHTML = `
            <table class="specs-table">
              <tbody>
                <tr><th>Booking Reference</th><td class="font-mono">${UI.escapeHTML(b.id)}</td></tr>
                <tr><th>Customer</th><td>${UI.escapeHTML(b.customerName)} (${UI.escapeHTML(customer ? customer.phone : '-')})</td></tr>
                <tr><th>Equipment</th><td>${UI.escapeHTML(b.equipmentName)}</td></tr>
                <tr><th>Rental Dates</th><td>${UI.formatDate(b.startDate)} to ${UI.formatDate(b.endDate)} (${b.rentalDays} days)</td></tr>
                <tr><th>Quantity</th><td>${b.quantity} unit(s)</td></tr>
                <tr><th>Rental Amount</th><td>${UI.formatCurrency(b.rentalAmount)}</td></tr>
                <tr><th>Security Deposit</th><td>${UI.formatCurrency(b.securityDeposit)}</td></tr>
                <tr><th>Total Amount</th><td><strong>${UI.formatCurrency(b.totalAmount)}</strong></td></tr>
                <tr><th>Paid / Balance</th><td>${UI.formatCurrency(b.paidAmount || 0)} paid • ${UI.formatCurrency(b.balanceDue ?? b.totalAmount)} due</td></tr>
                <tr><th>Booking Status</th><td>${UI.renderStatusBadge(b.status)}</td></tr>
                <tr><th>Payment Status</th><td>${UI.renderStatusBadge(b.paymentStatus)}</td></tr>
                <tr><th>Purpose</th><td>${UI.escapeHTML(b.purpose || '-')}</td></tr>
                ${b.rejectionReason ? `<tr><th>Rejection Reason</th><td class="text-error">${UI.escapeHTML(b.rejectionReason)}</td></tr>` : ''}
              </tbody>
            </table>
          `;
          UI.openModal('booking-view-modal');
        });
      });

      tbody.querySelectorAll('.js-approve-bk').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const r = await API.updateBookingStatus(id, { status: 'Approved' });
          UI.showToast(r.message, r.success ? 'success' : 'error');
          loadBookings();
        });
      });

      tbody.querySelectorAll('.js-reject-bk').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.getElementById('reject-booking-id').value = btn.getAttribute('data-id');
          document.getElementById('reject-reason').value = '';
          UI.openModal('reject-booking-modal');
        });
      });

      tbody.querySelectorAll('.js-issue-bk').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const ok = await UI.confirmDialog({
            title: 'Issue Equipment',
            message: `Mark equipment for booking ${id} as issued and set rental status to Active?`,
            confirmText: 'Mark Issued / Active',
            confirmVariant: 'btn-primary'
          });
          if (!ok) return;
          const r = await API.updateBookingStatus(id, { status: 'Active' });
          UI.showToast(r.message, r.success ? 'success' : 'error');
          loadBookings();
        });
      });

      tbody.querySelectorAll('.js-admin-cancel-bk').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const ok = await UI.confirmDialog({
            title: 'Cancel Approved Booking',
            message: `Cancel approved booking ${id}? Reserved stock for these dates will be released.`,
            confirmText: 'Cancel Booking',
            confirmVariant: 'btn-danger'
          });
          if (!ok) return;
          const r = await API.cancelBooking(id);
          UI.showToast(r.message, r.success ? 'info' : 'error');
          loadBookings();
        });
      });

      tbody.querySelectorAll('.js-overdue-bk').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const r = await API.updateBookingStatus(id, { status: 'Overdue' });
          UI.showToast(r.message, r.success ? 'warning' : 'error');
          loadBookings();
        });
      });
    }

    if (rejectForm) {
      rejectForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('reject-booking-id').value;
        const reason = document.getElementById('reject-reason').value.trim();
        const r = await API.updateBookingStatus(id, { status: 'Rejected', rejectionReason: reason });
        if (!r.success) {
          UI.showToast(r.message, 'error');
          return;
        }
        UI.showToast(r.message, 'info');
        UI.closeModal('reject-booking-modal');
        loadBookings();
      });
    }

    if (searchEl) searchEl.addEventListener('input', loadBookings);
    if (statusEl) statusEl.addEventListener('change', loadBookings);
    loadBookings();
  }

  // ---------------- CUSTOMER MANAGEMENT ----------------
  async function initAdminCustomers() {
    if (!await renderAdminShell('customers', 'Customer Management')) return;
    const UI = global.RentSphereUI;
    const API = global.RentSphereAPI;

    const tbody = document.getElementById('admin-customers-tbody');
    const searchEl = document.getElementById('acust-search');
    const statusEl = document.getElementById('acust-status');

    async function loadCustomers() {
      const res = await API.getCustomers({
        search: searchEl ? searchEl.value : '',
        status: statusEl ? statusEl.value : 'all'
      });
      const list = res.success ? res.data : [];

      if (!list.length) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:28px;" class="text-muted">No customers found.</td></tr>`;
        return;
      }

      tbody.innerHTML = list.map((c) => `
        <tr>
          <td>
            <strong>${UI.escapeHTML(c.name)}</strong>
            <div class="font-mono text-muted" style="font-size:0.75rem;">CUS-${UI.escapeHTML(c.id)}</div>
          </td>
          <td>${UI.escapeHTML(c.email)}</td>
          <td>${UI.escapeHTML(c.phone)}</td>
          <td>${UI.formatDate(c.registrationDate)}</td>
          <td class="tabular-nums">${c.bookingCount} booking(s)</td>
          <td>${UI.renderStatusBadge(c.status)}</td>
          <td>
            <div class="action-btn-group">
              <button type="button" class="btn btn-outline btn-sm js-view-cust" data-id="${UI.escapeHTML(c.id)}">Details</button>
              <button type="button" class="btn ${c.status === 'Active' ? 'btn-danger' : 'btn-success'} btn-sm js-toggle-cust" data-id="${UI.escapeHTML(c.id)}">
                ${c.status === 'Active' ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('.js-view-cust').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const det = await API.getCustomerById(btn.getAttribute('data-id'));
          if (!det.success) return;
          const { customer: c, bookings } = det.data;
          document.getElementById('customer-detail-body').innerHTML = `
            <table class="specs-table" style="margin-bottom:18px;">
              <tbody>
                <tr><th>Customer ID</th><td class="font-mono">CUS-${UI.escapeHTML(c.id)}</td></tr>
                <tr><th>Name</th><td>${UI.escapeHTML(c.name)}</td></tr>
                <tr><th>Email</th><td>${UI.escapeHTML(c.email)}</td></tr>
                <tr><th>Phone</th><td>${UI.escapeHTML(c.phone)}</td></tr>
                <tr><th>Address</th><td>${UI.escapeHTML(c.address)}, ${UI.escapeHTML(c.city)}</td></tr>
                <tr><th>Registered</th><td>${UI.formatDate(c.registrationDate)}</td></tr>
                <tr><th>Account Status</th><td>${UI.renderStatusBadge(c.status)}</td></tr>
              </tbody>
            </table>
            <h4 style="margin-bottom:10px;">Booking History (${bookings.length})</h4>
            ${bookings.length ? `
              <div class="table-responsive">
                <table class="data-table" style="min-width:460px;">
                  <thead><tr><th>Reference</th><th>Equipment</th><th>Dates</th><th>Total</th><th>Status</th></tr></thead>
                  <tbody>
                    ${bookings.map((b) => `
                      <tr>
                        <td class="font-mono">${UI.escapeHTML(b.id)}</td>
                        <td>${UI.escapeHTML(b.equipmentName)}</td>
                        <td>${UI.formatDate(b.startDate)} – ${UI.formatDate(b.endDate)}</td>
                        <td class="tabular-nums">${UI.formatCurrency(b.totalAmount)}</td>
                        <td>${UI.renderStatusBadge(b.status)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : '<p class="text-muted">No bookings on record.</p>'}
          `;
          UI.openModal('customer-detail-modal');
        });
      });

      tbody.querySelectorAll('.js-toggle-cust').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const r = await API.toggleCustomerStatus(btn.getAttribute('data-id'));
          UI.showToast(r.message, r.success ? 'success' : 'error');
          loadCustomers();
        });
      });
    }

    if (searchEl) searchEl.addEventListener('input', loadCustomers);
    if (statusEl) statusEl.addEventListener('change', loadCustomers);
    loadCustomers();
  }

  // ---------------- PAYMENT MANAGEMENT ----------------
  async function initAdminPayments() {
    if (!await renderAdminShell('payments', 'Payment Management')) return;
    const UI = global.RentSphereUI;
    const API = global.RentSphereAPI;

    const tbody = document.getElementById('admin-payments-tbody');
    const searchEl = document.getElementById('ap-search');
    const statusEl = document.getElementById('ap-status');
    const form = document.getElementById('payment-modal-form');
    const bkSelect = document.getElementById('pay-booking-id');
    const editPaymentIdEl = document.getElementById('pay-edit-id');
    const amountEl = document.getElementById('pay-amount');
    const typeEl = document.getElementById('pay-type');

    let bookingChoices = [];

    async function populateBookingDropdown() {
      const bkRes = await API.getBookings();
      bookingChoices = (bkRes.success ? bkRes.data : []).filter((b) => !['Rejected', 'Cancelled'].includes(b.status));
      bkSelect.innerHTML = bookingChoices.map((b) =>
        `<option value="${UI.escapeHTML(b.id)}">${UI.escapeHTML(b.id)} — ${UI.escapeHTML(b.customerName)} (Total: ${UI.formatCurrency(b.totalAmount)} • Due: ${UI.formatCurrency(b.balanceDue ?? b.totalAmount)} • ${b.paymentStatus})</option>`
      ).join('');
      syncAmountFromBooking();
    }

    function syncAmountFromBooking() {
      if (editPaymentIdEl && editPaymentIdEl.value) return;
      const b = bookingChoices.find((x) => x.id === bkSelect.value);
      if (b && amountEl) {
        amountEl.value = b.balanceDue > 0 ? b.balanceDue : b.totalAmount;
      }
    }

    bkSelect.addEventListener('change', syncAmountFromBooking);

    async function loadPayments() {
      const res = await API.getPayments({
        search: searchEl ? searchEl.value : '',
        status: statusEl ? statusEl.value : 'all'
      });
      const list = res.success ? res.data : [];

      if (!list.length) {
        tbody.innerHTML = `<tr><td colspan="10" style="text-align:center; padding:28px;" class="text-muted">No payment records found.</td></tr>`;
        return;
      }

      tbody.innerHTML = list.map((p) => `
        <tr>
          <td class="font-mono">${UI.escapeHTML(p.id)}</td>
          <td class="font-mono">${UI.escapeHTML(p.bookingId)}</td>
          <td><strong>${UI.escapeHTML(p.customerName)}</strong></td>
          <td class="tabular-nums">${UI.formatCurrency(p.amount)} <div class="text-muted" style="font-size:0.74rem;">${UI.escapeHTML(p.type)}</div></td>
          <td class="tabular-nums">${UI.formatCurrency(p.securityDeposit)}</td>
          <td class="tabular-nums"><strong>${UI.formatCurrency(p.totalAmount)}</strong></td>
          <td>${UI.escapeHTML(p.method)}</td>
          <td>${UI.renderStatusBadge(p.status)}</td>
          <td>${UI.formatDate(p.paymentDate)}</td>
          <td>
            <button type="button" class="btn btn-outline btn-sm js-edit-pay" data-pay-id="${UI.escapeHTML(p.id)}" data-booking="${UI.escapeHTML(p.bookingId)}" data-amount="${p.amount}" data-type="${UI.escapeHTML(p.type)}" data-method="${UI.escapeHTML(p.method)}" data-status="${UI.escapeHTML(p.status)}" data-ref="${UI.escapeHTML(p.reference)}">Update</button>
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('.js-edit-pay').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (editPaymentIdEl) editPaymentIdEl.value = btn.getAttribute('data-pay-id');
          await populateBookingDropdown();
          bkSelect.value = btn.getAttribute('data-booking');
          bkSelect.disabled = true;
          if (amountEl) {
            amountEl.value = btn.getAttribute('data-amount');
            amountEl.readOnly = true;
          }
          if (typeEl) {
            typeEl.value = btn.getAttribute('data-type');
            typeEl.disabled = true;
          }
          document.getElementById('pay-method').value = btn.getAttribute('data-method');
          document.getElementById('pay-status').value = btn.getAttribute('data-status');
          document.getElementById('pay-date').value = API.getTodayYMD();
          document.getElementById('pay-reference').value = btn.getAttribute('data-ref') || '';
          UI.openModal('payment-modal');
        });
      });
    }

    document.getElementById('btn-record-payment').addEventListener('click', async () => {
      if (editPaymentIdEl) editPaymentIdEl.value = '';
      bkSelect.disabled = false;
      if (amountEl) amountEl.readOnly = false;
      if (typeEl) {
        typeEl.disabled = false;
        typeEl.value = 'Combined';
      }
      await populateBookingDropdown();
      document.getElementById('pay-date').value = API.getTodayYMD();
      document.getElementById('pay-reference').value = '';
      document.getElementById('pay-status').value = 'Paid';
      UI.openModal('payment-modal');
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        paymentId: editPaymentIdEl ? editPaymentIdEl.value : '',
        bookingId: bkSelect.value,
        amount: amountEl ? Number(amountEl.value) : undefined,
        type: typeEl ? typeEl.value : 'Combined',
        method: document.getElementById('pay-method').value,
        status: document.getElementById('pay-status').value,
        paymentDate: document.getElementById('pay-date').value,
        reference: document.getElementById('pay-reference').value.trim()
      };
      const res = await API.recordPayment(payload);
      if (!res.success) {
        UI.showToast(res.message, 'error');
        return;
      }
      UI.showToast(res.message, 'success');
      UI.closeModal('payment-modal');
      loadPayments();
    });

    if (searchEl) searchEl.addEventListener('input', loadPayments);
    if (statusEl) statusEl.addEventListener('change', loadPayments);
    loadPayments();
  }

  // ---------------- RETURN MANAGEMENT ----------------
  async function initAdminReturns() {
    if (!await renderAdminShell('returns', 'Return Management')) return;
    const UI = global.RentSphereUI;
    const API = global.RentSphereAPI;

    const activeTbody = document.getElementById('admin-active-returns-tbody');
    const historyTbody = document.getElementById('admin-return-history-tbody');
    const form = document.getElementById('return-modal-form');

    let currentReturnBooking = null;

    function updateReturnCalculation() {
      if (!currentReturnBooking) return;
      const actualDate = document.getElementById('ret-actual-date').value || API.getTodayYMD();
      const dmg = Math.max(0, Number(document.getElementById('ret-damage-charge').value) || 0);
      const lateDays = Math.max(0, API.diffDaysBetween(currentReturnBooking.endDate, actualDate));
      const lateCharge = lateDays * Number(currentReturnBooking.pricePerDay) * Number(currentReturnBooking.quantity);

      // Estimate collected deposit based on paidAmount vs rentalAmount
      const paidAmt = Number(currentReturnBooking.paidAmount || 0);
      const rentalAmt = Number(currentReturnBooking.rentalAmount || 0);
      const bookingDeposit = Number(currentReturnBooking.securityDeposit || 0);
      const collectedDeposit = Math.min(bookingDeposit, Math.max(0, paidAmt - rentalAmt));

      const refundable = Math.max(0, collectedDeposit - lateCharge - dmg);

      document.getElementById('ret-calc-late-days').textContent = `${lateDays} day(s)`;
      document.getElementById('ret-calc-late-charge').textContent = UI.formatCurrency(lateCharge);
      document.getElementById('ret-calc-deposit').textContent = `${UI.formatCurrency(collectedDeposit)} (of ${UI.formatCurrency(bookingDeposit)})`;
      document.getElementById('ret-calc-refund').textContent = UI.formatCurrency(refundable);
    }

    async function loadReturnViews() {
      const bkRes = await API.getBookings();
      const activeRentals = (bkRes.success ? bkRes.data : []).filter((b) => ['Active', 'Overdue'].includes(b.status));

      if (!activeRentals.length) {
        activeTbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px;" class="text-muted">No active or overdue rentals awaiting return.</td></tr>`;
      } else {
        activeTbody.innerHTML = activeRentals.map((b) => `
          <tr>
            <td class="font-mono">${UI.escapeHTML(b.id)}</td>
            <td><strong>${UI.escapeHTML(b.customerName)}</strong></td>
            <td>${UI.escapeHTML(b.equipmentName)} (&times;${b.quantity})</td>
            <td>${UI.formatDate(b.endDate)}</td>
            <td class="tabular-nums">${UI.formatCurrency(b.securityDeposit)}</td>
            <td>${UI.renderStatusBadge(b.status)}</td>
            <td>
              <button type="button" class="btn btn-primary btn-sm js-process-return" data-id="${UI.escapeHTML(b.id)}">Record Return</button>
            </td>
          </tr>
        `).join('');

        activeTbody.querySelectorAll('.js-process-return').forEach((btn) => {
          btn.addEventListener('click', () => {
            currentReturnBooking = activeRentals.find((b) => b.id === btn.getAttribute('data-id'));
            if (!currentReturnBooking) return;
            document.getElementById('ret-booking-id').value = currentReturnBooking.id;
            document.getElementById('ret-booking-summary').textContent = `${currentReturnBooking.id} — ${currentReturnBooking.equipmentName} (${currentReturnBooking.customerName})`;
            document.getElementById('ret-expected-date').textContent = UI.formatDate(currentReturnBooking.endDate);
            document.getElementById('ret-actual-date').value = API.getTodayYMD();
            document.getElementById('ret-condition').value = 'Good';
            document.getElementById('ret-damage-charge').value = '0';
            document.getElementById('ret-notes').value = '';
            updateReturnCalculation();
            UI.openModal('return-modal');
          });
        });
      }

      const retRes = await API.getReturns();
      const history = retRes.success ? retRes.data : [];
      if (!history.length) {
        historyTbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:24px;" class="text-muted">No completed return records yet.</td></tr>`;
      } else {
        historyTbody.innerHTML = history.map((r) => `
          <tr>
            <td class="font-mono">${UI.escapeHTML(r.id)}</td>
            <td class="font-mono">${UI.escapeHTML(r.bookingId)}</td>
            <td>${UI.escapeHTML(r.customerName)}</td>
            <td>${UI.escapeHTML(r.equipmentName)}</td>
            <td>${UI.formatDate(r.actualReturnDate)}</td>
            <td>${UI.escapeHTML(r.condition)}</td>
            <td class="tabular-nums">${UI.formatCurrency(r.lateCharge)}</td>
            <td class="tabular-nums">${UI.formatCurrency(r.damageCharge)}</td>
            <td class="tabular-nums"><strong class="text-success">${UI.formatCurrency(r.refundableDeposit)}</strong></td>
          </tr>
        `).join('');
      }
    }

    document.getElementById('ret-actual-date').addEventListener('change', updateReturnCalculation);
    document.getElementById('ret-damage-charge').addEventListener('input', updateReturnCalculation);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const res = await API.recordReturn({
        bookingId: document.getElementById('ret-booking-id').value,
        actualReturnDate: document.getElementById('ret-actual-date').value,
        condition: document.getElementById('ret-condition').value,
        damageCharge: Number(document.getElementById('ret-damage-charge').value),
        notes: document.getElementById('ret-notes').value
      });
      if (!res.success) {
        UI.showToast(res.message, 'error');
        return;
      }
      UI.showToast(res.message, 'success');
      UI.closeModal('return-modal');
      loadReturnViews();
    });

    loadReturnViews();
  }

  // ---------------- REPORTS ----------------
  async function initAdminReports() {
    if (!await renderAdminShell('reports', 'Rental Reports & Analytics')) return;
    const UI = global.RentSphereUI;
    const API = global.RentSphereAPI;

    let activeType = 'daily';
    let lastRows = [];

    const startInput = document.getElementById('rep-start-date');
    const endInput = document.getElementById('rep-end-date');
    const catSelect = document.getElementById('rep-category');
    const thead = document.getElementById('rep-thead');
    const tbody = document.getElementById('rep-tbody');
    const titleEl = document.getElementById('rep-table-title');

    if (catSelect) {
      const catRes = await API.getCategories('', true);
      if (catRes.success) {
        catSelect.innerHTML = '<option value="">All Categories</option>' +
          catRes.data.map((c) => `<option value="${c.id}">${UI.escapeHTML(c.name)}</option>`).join('');
      }
    }

    const REPORT_CONFIG = {
      daily: {
        title: 'Daily Rental Report',
        columns: [
          { key: 'date', label: 'Date', fmt: (v) => UI.formatDate(v) },
          { key: 'bookings', label: 'Bookings Count' },
          { key: 'units', label: 'Units Requested' },
          { key: 'rentalRevenue', label: 'Rental Revenue', fmt: (v) => UI.formatCurrency(v) }
        ]
      },
      monthly: {
        title: 'Monthly Rental Report',
        columns: [
          { key: 'month', label: 'Month' },
          { key: 'totalBookings', label: 'Total Bookings' },
          { key: 'completed', label: 'Completed Returns' },
          { key: 'activeOrOverdue', label: 'Active / Overdue' },
          { key: 'rentalValue', label: 'Rental Value', fmt: (v) => UI.formatCurrency(v) }
        ]
      },
      usage: {
        title: 'Equipment Usage Report',
        columns: [
          { key: 'equipmentId', label: 'Asset ID' },
          { key: 'equipmentName', label: 'Equipment Name' },
          { key: 'category', label: 'Category' },
          { key: 'totalStock', label: 'Fleet Stock' },
          { key: 'bookingCount', label: 'Bookings' },
          { key: 'totalUnitDays', label: 'Total Unit-Days' },
          { key: 'revenue', label: 'Rental Revenue', fmt: (v) => UI.formatCurrency(v) }
        ]
      },
      revenue: {
        title: 'Revenue & Collection Report',
        columns: [
          { key: 'paymentId', label: 'Payment ID' },
          { key: 'bookingId', label: 'Booking ID' },
          { key: 'customerName', label: 'Customer' },
          { key: 'paymentDate', label: 'Date', fmt: (v) => UI.formatDate(v) },
          { key: 'method', label: 'Method' },
          { key: 'rentalAmount', label: 'Rental Amount', fmt: (v) => UI.formatCurrency(v) },
          { key: 'securityDeposit', label: 'Deposit', fmt: (v) => UI.formatCurrency(v) },
          { key: 'totalCollected', label: 'Collected', fmt: (v) => UI.formatCurrency(v) },
          { key: 'status', label: 'Status' }
        ]
      },
      bookings: {
        title: 'Comprehensive Booking Report',
        columns: [
          { key: 'bookingId', label: 'Booking ID' },
          { key: 'customerName', label: 'Customer' },
          { key: 'equipmentName', label: 'Equipment' },
          { key: 'startDate', label: 'Start Date', fmt: (v) => UI.formatDate(v) },
          { key: 'endDate', label: 'End Date', fmt: (v) => UI.formatDate(v) },
          { key: 'quantity', label: 'Qty' },
          { key: 'totalAmount', label: 'Total Amount', fmt: (v) => UI.formatCurrency(v) },
          { key: 'status', label: 'Status' },
          { key: 'paymentStatus', label: 'Payment' }
        ]
      },
      overdue: {
        title: 'Overdue Rental Report',
        columns: [
          { key: 'bookingId', label: 'Booking ID' },
          { key: 'customerName', label: 'Customer' },
          { key: 'equipmentName', label: 'Equipment' },
          { key: 'dueDate', label: 'Due Date', fmt: (v) => UI.formatDate(v) },
          { key: 'daysOverdue', label: 'Days Overdue' },
          { key: 'estimatedLateFee', label: 'Est. Late Charge', fmt: (v) => UI.formatCurrency(v) },
          { key: 'status', label: 'Status' }
        ]
      },
      returns: {
        title: 'Equipment Returns Report',
        columns: [
          { key: 'returnId', label: 'Return ID' },
          { key: 'bookingId', label: 'Booking ID' },
          { key: 'customerName', label: 'Customer' },
          { key: 'equipmentName', label: 'Equipment' },
          { key: 'actualReturnDate', label: 'Returned Date', fmt: (v) => UI.formatDate(v) },
          { key: 'condition', label: 'Condition' },
          { key: 'lateFee', label: 'Late Fee', fmt: (v) => UI.formatCurrency(v) },
          { key: 'damageFee', label: 'Damage Fee', fmt: (v) => UI.formatCurrency(v) },
          { key: 'refundableDeposit', label: 'Refunded Deposit', fmt: (v) => UI.formatCurrency(v) }
        ]
      }
    };

    async function renderReport() {
      const cfg = REPORT_CONFIG[activeType];
      titleEl.textContent = cfg.title;

      const res = await API.getReports({
        type: activeType,
        startDate: startInput.value,
        endDate: endInput.value,
        categoryId: catSelect ? catSelect.value : ''
      });
      const data = res.success ? res.data : [];
      lastRows = data;

      thead.innerHTML = `<tr>${cfg.columns.map((c) => `<th>${UI.escapeHTML(c.label)}</th>`).join('')}</tr>`;
      if (!data.length) {
        tbody.innerHTML = `<tr><td colspan="${cfg.columns.length}" style="text-align:center; padding:28px;" class="text-muted">No records found for this filter range.</td></tr>`;
        return;
      }

      tbody.innerHTML = data.map((row) => `
        <tr>
          ${cfg.columns.map((c) => {
            const raw = row[c.key];
            if (c.key === 'status' || c.key === 'paymentStatus') return `<td>${UI.renderStatusBadge(raw)}</td>`;
            const formatted = c.fmt ? c.fmt(raw) : UI.escapeHTML(raw);
            return `<td class="tabular-nums">${formatted}</td>`;
          }).join('')}
        </tr>
      `).join('');
    }

    document.querySelectorAll('.report-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.report-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        activeType = tab.getAttribute('data-report');
        renderReport();
      });
    });

    document.getElementById('btn-rep-apply').addEventListener('click', renderReport);
    document.getElementById('btn-rep-reset').addEventListener('click', () => {
      startInput.value = '';
      endInput.value = '';
      if (catSelect) catSelect.value = '';
      renderReport();
    });
    document.getElementById('btn-rep-print').addEventListener('click', () => global.print());
    document.getElementById('btn-rep-csv').addEventListener('click', () => {
      if (!lastRows.length) {
        UI.showToast('No report rows available to export.', 'warning');
        return;
      }
      const csvUrl = API.getReportCsvUrl({
        type: activeType,
        startDate: startInput.value,
        endDate: endInput.value,
        categoryId: catSelect ? catSelect.value : ''
      });
      global.location.href = csvUrl;
      UI.showToast(`Downloading ${activeType} CSV report...`, 'success');
    });

    renderReport();
  }

  // ---------------- CONTACT ENQUIRIES ----------------
  async function initAdminEnquiries() {
    if (!await renderAdminShell('enquiries', 'Customer Enquiries')) return;
    const UI = global.RentSphereUI;
    const API = global.RentSphereAPI;

    const tbody = document.getElementById('admin-enquiries-tbody');
    const statusEl = document.getElementById('enq-status-filter');

    async function loadEnquiries() {
      const res = await API.getContactEnquiries(statusEl ? statusEl.value : 'all');
      const list = res.success ? res.data : [];
      if (!list.length) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:28px;" class="text-muted">No contact enquiries found.</td></tr>`;
        return;
      }

      tbody.innerHTML = list.map((m) => `
        <tr>
          <td class="font-mono">#${m.id}</td>
          <td>
            <strong>${UI.escapeHTML(m.name)}</strong>
            <div class="text-muted" style="font-size:0.78rem;">${UI.escapeHTML(m.email)} • ${UI.escapeHTML(m.phone)}</div>
          </td>
          <td><strong>${UI.escapeHTML(m.subject)}</strong></td>
          <td style="max-width:300px;">${UI.escapeHTML(m.message)}</td>
          <td>${UI.formatDate(m.createdAt)}</td>
          <td>${UI.renderStatusBadge(m.status)}</td>
          <td>
            <div class="action-btn-group">
              ${m.status !== 'In Progress' ? `<button type="button" class="btn btn-outline btn-sm js-enq-status" data-id="${m.id}" data-status="In Progress">In Progress</button>` : ''}
              ${m.status !== 'Resolved' ? `<button type="button" class="btn btn-success btn-sm js-enq-status" data-id="${m.id}" data-status="Resolved">Resolve</button>` : ''}
            </div>
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('.js-enq-status').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const r = await API.updateEnquiryStatus(btn.getAttribute('data-id'), btn.getAttribute('data-status'));
          UI.showToast(r.message, r.success ? 'success' : 'error');
          loadEnquiries();
        });
      });
    }

    if (statusEl) statusEl.addEventListener('change', loadEnquiries);
    loadEnquiries();
  }

  global.RentSphereAdmin = {
    initAdminDashboard,
    initAdminEquipment,
    initAdminCategories,
    initAdminBookings,
    initAdminCustomers,
    initAdminPayments,
    initAdminReturns,
    initAdminReports,
    initAdminEnquiries
  };
})(window);
