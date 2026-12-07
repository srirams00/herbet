/**
 * RentSphere - Public Equipment Listing & Equipment Details Module
 */

(function (global) {
  'use strict';

  async function initEquipmentCatalogPage() {
    const grid = document.getElementById('catalog-grid');
    const countEl = document.getElementById('catalog-count');
    const searchEl = document.getElementById('filter-search');
    const catEl = document.getElementById('filter-category');
    const minPriceEl = document.getElementById('filter-min-price');
    const maxPriceEl = document.getElementById('filter-max-price');
    const availEl = document.getElementById('filter-availability');
    const sortEl = document.getElementById('filter-sort');
    const resetBtn = document.getElementById('filter-reset');

    if (!grid) return;

    // Load categories
    const catRes = await global.RentSphereAPI.getCategories();
    if (catRes.success && catEl) {
      catEl.innerHTML = `<option value="all">All Categories</option>` +
        catRes.data.map((c) => `<option value="${global.RentSphereUI.escapeHTML(c.id)}">${global.RentSphereUI.escapeHTML(c.name)} (${c.equipmentCount})</option>`).join('');
    }

    // Apply initial query parameters
    const params = new URLSearchParams(global.location.search);
    if (params.get('search') && searchEl) searchEl.value = params.get('search');
    if (params.get('category') && catEl) catEl.value = params.get('category');

    async function renderCatalog() {
      grid.innerHTML = `<div class="loading-banner" style="grid-column: 1 / -1;"><span class="spinner"></span><span>Loading equipment catalog...</span></div>`;
      const res = await global.RentSphereAPI.getEquipmentList({
        search: searchEl ? searchEl.value : '',
        categoryId: catEl ? catEl.value : 'all',
        minPrice: minPriceEl ? minPriceEl.value : '',
        maxPrice: maxPriceEl ? maxPriceEl.value : '',
        availability: availEl ? availEl.value : 'all',
        sort: sortEl ? sortEl.value : 'featured'
      });

      if (!res.success) {
        grid.innerHTML = `<div class="alert alert-error" style="grid-column: 1 / -1;">${global.RentSphereUI.escapeHTML(res.message)}</div>`;
        return;
      }

      const items = res.data;
      if (countEl) {
        countEl.textContent = `Showing ${items.length} equipment item${items.length === 1 ? '' : 's'}`;
      }

      if (!items.length) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1;">
            <div class="empty-state-icon">&#128269;</div>
            <h3>No equipment matches your filters</h3>
            <p>Try adjusting your search keywords, category, or price ceiling.</p>
            <button type="button" class="btn btn-primary btn-sm" id="empty-reset-filters">Reset All Filters</button>
          </div>
        `;
        const emptyBtn = document.getElementById('empty-reset-filters');
        if (emptyBtn && resetBtn) emptyBtn.addEventListener('click', () => resetBtn.click());
        return;
      }

      grid.innerHTML = items.map((eq) => global.RentSphereUI.renderEquipmentCard(eq)).join('');
    }

    [searchEl, catEl, minPriceEl, maxPriceEl, availEl, sortEl].forEach((el) => {
      if (!el) return;
      const evt = el.tagName === 'INPUT' ? 'input' : 'change';
      el.addEventListener(evt, renderCatalog);
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (searchEl) searchEl.value = '';
        if (catEl) catEl.value = 'all';
        if (minPriceEl) minPriceEl.value = '';
        if (maxPriceEl) maxPriceEl.value = '';
        if (availEl) availEl.value = 'all';
        if (sortEl) sortEl.value = 'featured';
        renderCatalog();
      });
    }

    renderCatalog();
  }

  async function initEquipmentDetailsPage() {
    const container = document.getElementById('equipment-details-root');
    if (!container) return;

    const params = new URLSearchParams(global.location.search);
    const eqId = params.get('id') || 'EQ-101';

    const res = await global.RentSphereAPI.getEquipmentDetails(eqId);
    if (!res.success) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>Equipment Not Found</h3>
          <p>${global.RentSphereUI.escapeHTML(res.message)}</p>
          <a href="equipment.html" class="btn btn-primary">Back to Equipment Catalog</a>
        </div>
      `;
      return;
    }

    const { equipment: eq, related } = res.data;
    const UI = global.RentSphereUI;
    const API = global.RentSphereAPI;
    const gallery = eq.gallery && eq.gallery.length ? eq.gallery : [eq.image];
    const today = API.getTodayYMD();

    // Default start = tomorrow, end = +2 days
    const addDays = (ymd, offset) => {
      const [y, m, d] = ymd.split('-').map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d + offset));
      return dt.toISOString().slice(0, 10);
    };
    const defaultStart = addDays(today, 1);
    const defaultEnd = addDays(today, 3);

    const specRows = Object.entries(eq.specs || {}).map(([k, v]) => `
      <tr>
        <th>${UI.escapeHTML(k.replace(/([A-Z])/g, ' $1').trim())}</th>
        <td>${UI.escapeHTML(v)}</td>
      </tr>
    `).join('');

    container.innerHTML = `
      <div class="details-layout">
        <div>
          <div class="gallery-main">
            <img id="details-main-img" src="${UI.escapeHTML(API.resolveFrontendUrl(gallery[0]))}" alt="${UI.escapeHTML(eq.name)}">
          </div>
          ${gallery.length > 1 ? `
            <div class="gallery-thumbs">
              ${gallery.map((img, i) => `
                <button type="button" class="gallery-thumb ${i === 0 ? 'active' : ''}" data-img="${UI.escapeHTML(API.resolveFrontendUrl(img))}" aria-label="View image ${i + 1}">
                  <img src="${UI.escapeHTML(API.resolveFrontendUrl(img))}" alt="${UI.escapeHTML(eq.name)} thumbnail ${i + 1}">
                </button>
              `).join('')}
            </div>
          ` : ''}

          <div class="card" style="margin-top:24px;">
            <div class="card-header">
              <h2 class="card-title">Technical Specifications</h2>
            </div>
            <div class="card-body" style="padding:0;">
              <table class="specs-table">
                <tbody>
                  <tr><th>Asset Code</th><td class="font-mono">${UI.escapeHTML(eq.id)}</td></tr>
                  <tr><th>Condition</th><td>${UI.escapeHTML(eq.condition)}</td></tr>
                  <tr><th>Total Fleet Stock</th><td>${eq.totalQuantity} units</td></tr>
                  ${specRows}
                </tbody>
              </table>
            </div>
          </div>

          <div class="card" style="margin-top:20px;">
            <div class="card-header">
              <h2 class="card-title">Rental Terms &amp; Conditions</h2>
            </div>
            <div class="card-body">
              <p class="text-muted">${UI.escapeHTML(eq.terms)}</p>
            </div>
          </div>
        </div>

        <div class="card summary-sticky">
          <div class="card-body">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
              <span class="equipment-card-cat" style="margin:0;">${UI.escapeHTML(eq.categoryName)}</span>
              ${UI.renderStatusBadge(eq.availabilityStatus === 'Available' && eq.availableToday > 0 ? 'Available' : 'Unavailable')}
            </div>
            <h1 style="font-size:1.65rem; font-weight:800; line-height:1.25; margin-bottom:10px;">${UI.escapeHTML(eq.name)}</h1>
            <p class="text-muted" style="margin-bottom:18px;">${UI.escapeHTML(eq.description)}</p>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; padding:14px; background:var(--color-bg); border:1px solid var(--color-border); border-radius:var(--radius-sm); margin-bottom:20px;">
              <div>
                <div style="font-size:0.78rem; color:var(--color-text-secondary);">Rental Rate</div>
                <div class="price-tag tabular-nums">${UI.formatCurrency(eq.pricePerDay)} <span>/ day</span></div>
              </div>
              <div>
                <div style="font-size:0.78rem; color:var(--color-text-secondary);">Refundable Deposit</div>
                <div style="font-size:1.15rem; font-weight:700;" class="tabular-nums">${UI.formatCurrency(eq.securityDeposit)} <span style="font-size:0.78rem; font-weight:500; color:var(--color-text-secondary);">/ unit</span></div>
              </div>
            </div>

            <form id="details-calc-form">
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label" for="det-start-date">Start Date <span class="required">*</span></label>
                  <input type="date" id="det-start-date" class="form-control" min="${today}" value="${defaultStart}" required>
                </div>
                <div class="form-group">
                  <label class="form-label" for="det-end-date">End Date <span class="required">*</span></label>
                  <input type="date" id="det-end-date" class="form-control" min="${today}" value="${defaultEnd}" required>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label" for="det-qty">Required Quantity (Total Stock: ${eq.totalQuantity}) <span class="required">*</span></label>
                <input type="number" id="det-qty" class="form-control" min="1" max="${eq.totalQuantity}" value="1" required>
              </div>

              <div id="det-availability-banner" class="alert alert-info" hidden></div>

              <div class="cost-breakdown" id="det-cost-breakdown">
                <div class="cost-row"><span>Rental Duration</span><strong id="det-days">-</strong></div>
                <div class="cost-row"><span>Daily Rate &times; Qty</span><span id="det-rate-qty">-</span></div>
                <div class="cost-row"><span>Rental Amount</span><strong id="det-rental-amt">-</strong></div>
                <div class="cost-row"><span>Applicable Security Deposit</span><span id="det-deposit-amt">-</span></div>
                <div class="cost-row total"><span>Estimated Total</span><span id="det-total-amt">-</span></div>
              </div>

              <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                <button type="button" id="btn-det-check-avail" class="btn btn-outline">Check Availability</button>
                <button type="submit" id="btn-det-book-now" class="btn btn-primary">Book Now</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div style="margin-top:56px;">
        <div class="section-header">
          <div>
            <span class="section-eyebrow">More Options</span>
            <h2 class="section-title">Related Equipment</h2>
          </div>
          <a href="equipment.html" class="btn btn-outline btn-sm">View All Equipment</a>
        </div>
        <div class="equipment-grid">
          ${related.map((r) => UI.renderEquipmentCard(r)).join('')}
        </div>
      </div>
    `;

    // Gallery thumbnail switching
    const mainImg = document.getElementById('details-main-img');
    container.querySelectorAll('.gallery-thumb').forEach((btn) => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.gallery-thumb').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        if (mainImg) mainImg.src = btn.getAttribute('data-img');
      });
    });

    const startInput = document.getElementById('det-start-date');
    const endInput = document.getElementById('det-end-date');
    const qtyInput = document.getElementById('det-qty');
    const banner = document.getElementById('det-availability-banner');

    function updateQuoteDisplay() {
      const quote = API.calculateRentalQuote({
        pricePerDay: eq.pricePerDay,
        securityDeposit: eq.securityDeposit,
        startDate: startInput.value,
        endDate: endInput.value,
        quantity: qtyInput.value
      });

      if (!quote.valid) {
        document.getElementById('det-days').textContent = '-';
        document.getElementById('det-rate-qty').textContent = '-';
        document.getElementById('det-rental-amt').textContent = '-';
        document.getElementById('det-deposit-amt').textContent = '-';
        document.getElementById('det-total-amt').textContent = '-';
        return quote;
      }

      document.getElementById('det-days').textContent = `${quote.rentalDays} day${quote.rentalDays > 1 ? 's' : ''}`;
      document.getElementById('det-rate-qty').textContent = `${UI.formatCurrency(quote.pricePerDay)} × ${quote.quantity}`;
      document.getElementById('det-rental-amt').textContent = UI.formatCurrency(quote.rentalAmount);
      document.getElementById('det-deposit-amt').textContent = UI.formatCurrency(quote.securityDeposit);
      document.getElementById('det-total-amt').textContent = UI.formatCurrency(quote.totalAmount);
      return quote;
    }

    [startInput, endInput, qtyInput].forEach((el) => el.addEventListener('change', updateQuoteDisplay));
    updateQuoteDisplay();

    document.getElementById('btn-det-check-avail').addEventListener('click', async () => {
      const checkRes = await API.checkAvailability({
        equipmentId: eq.id,
        startDate: startInput.value,
        endDate: endInput.value,
        quantity: Number(qtyInput.value)
      });
      banner.hidden = false;
      if (!checkRes.success) {
        banner.className = 'alert alert-error';
        banner.textContent = checkRes.message;
        return;
      }
      banner.className = checkRes.data.available ? 'alert alert-success' : 'alert alert-warning';
      banner.textContent = checkRes.data.reason;
    });

    document.getElementById('details-calc-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const quote = updateQuoteDisplay();
      if (!quote.valid) {
        banner.hidden = false;
        banner.className = 'alert alert-error';
        banner.textContent = quote.error;
        return;
      }
      const bookingParams = new URLSearchParams({
        equipmentId: eq.id,
        startDate: startInput.value,
        endDate: endInput.value,
        quantity: qtyInput.value
      });
      global.location.href = `customer/booking.html?${bookingParams.toString()}`;
    });
  }

  global.RentSphereEquipment = {
    initEquipmentCatalogPage,
    initEquipmentDetailsPage
  };
})(window);
