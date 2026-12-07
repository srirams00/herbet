/**
 * RentSphere - Customer Booking & Dynamic Cost Calculator Module
 */

(function (global) {
  'use strict';

  async function initBookingPage() {
    const form = document.getElementById('customer-booking-form');
    if (!form) return;

    const API = global.RentSphereAPI;
    const UI = global.RentSphereUI;

    const eqSelect = document.getElementById('bk-equipment');
    const startInput = document.getElementById('bk-start-date');
    const endInput = document.getElementById('bk-end-date');
    const qtyInput = document.getElementById('bk-quantity');
    const purposeInput = document.getElementById('bk-purpose');
    const termsCheckbox = document.getElementById('bk-terms');
    const availBanner = document.getElementById('bk-availability-result');

    const today = API.getTodayYMD();
    startInput.min = today;
    endInput.min = today;

    const eqRes = await API.getEquipmentList({ includeInactive: false });
    const equipmentList = eqRes.success ? eqRes.data : [];

    eqSelect.innerHTML = `<option value="">-- Choose Equipment --</option>` +
      equipmentList.map((eq) => `<option value="${UI.escapeHTML(eq.id)}">${UI.escapeHTML(eq.name)} (${UI.formatCurrency(eq.pricePerDay)}/day • Stock: ${eq.totalQuantity})</option>`).join('');

    const params = new URLSearchParams(global.location.search);
    const addDays = (ymd, offset) => {
      const [y, m, d] = ymd.split('-').map(Number);
      return new Date(Date.UTC(y, m - 1, d + offset)).toISOString().slice(0, 10);
    };

    if (params.get('equipmentId') && equipmentList.some((e) => e.id === params.get('equipmentId'))) {
      eqSelect.value = params.get('equipmentId');
    } else if (equipmentList.length) {
      eqSelect.value = equipmentList[0].id;
    }

    startInput.value = params.get('startDate') || addDays(today, 1);
    endInput.value = params.get('endDate') || addDays(today, 3);
    qtyInput.value = params.get('quantity') || '1';

    function getSelectedEq() {
      return equipmentList.find((e) => e.id === eqSelect.value) || null;
    }

    function refreshQuotePanel() {
      const eq = getSelectedEq();
      const previewEl = document.getElementById('bk-summary-equipment');
      const daysEl = document.getElementById('bk-sum-days');
      const priceEl = document.getElementById('bk-sum-price');
      const rentalEl = document.getElementById('bk-sum-rental');
      const depEl = document.getElementById('bk-sum-deposit');
      const totalEl = document.getElementById('bk-sum-total');

      if (!eq) {
        if (previewEl) previewEl.innerHTML = '<p class="text-muted">Select an equipment item to view rental summary.</p>';
        return null;
      }

      if (previewEl) {
        previewEl.innerHTML = `
          <div style="display:flex; gap:12px; align-items:center; margin-bottom:14px;">
            <img src="${UI.escapeHTML(API.resolveFrontendUrl(eq.image))}" alt="${UI.escapeHTML(eq.name)}" style="width:76px; height:58px; object-fit:cover; border-radius:6px; border:1px solid var(--color-border);">
            <div>
              <div style="font-size:0.75rem; font-weight:700; color:var(--color-primary); text-transform:uppercase;">${UI.escapeHTML(eq.categoryName)}</div>
              <strong style="font-size:0.95rem;">${UI.escapeHTML(eq.name)}</strong>
              <div style="font-size:0.8rem; color:var(--color-text-secondary);">Total Stock: ${eq.totalQuantity} units</div>
            </div>
          </div>
        `;
      }

      const quote = API.calculateRentalQuote({
        pricePerDay: eq.pricePerDay,
        securityDeposit: eq.securityDeposit,
        startDate: startInput.value,
        endDate: endInput.value,
        quantity: qtyInput.value
      });

      if (!quote.valid) {
        daysEl.textContent = '-';
        priceEl.textContent = UI.formatCurrency(eq.pricePerDay) + ' / day';
        rentalEl.textContent = '-';
        depEl.textContent = '-';
        totalEl.textContent = '-';
        return quote;
      }

      daysEl.textContent = `${quote.rentalDays} day${quote.rentalDays > 1 ? 's' : ''}`;
      priceEl.textContent = `${UI.formatCurrency(quote.pricePerDay)} × ${quote.quantity}`;
      rentalEl.textContent = UI.formatCurrency(quote.rentalAmount);
      depEl.textContent = UI.formatCurrency(quote.securityDeposit);
      totalEl.textContent = UI.formatCurrency(quote.totalAmount);
      return quote;
    }

    async function runAvailabilityCheck(showToastOnOk = false) {
      const eq = getSelectedEq();
      if (!eq) {
        availBanner.hidden = false;
        availBanner.className = 'alert alert-error';
        availBanner.textContent = 'Please select an equipment item first.';
        return false;
      }
      const checkRes = await API.checkAvailability({
        equipmentId: eq.id,
        startDate: startInput.value,
        endDate: endInput.value,
        quantity: Number(qtyInput.value)
      });
      availBanner.hidden = false;
      if (!checkRes.success) {
        availBanner.className = 'alert alert-error';
        availBanner.textContent = checkRes.message;
        return false;
      }
      availBanner.className = checkRes.data.available ? 'alert alert-success' : 'alert alert-error';
      availBanner.textContent = checkRes.data.reason;
      if (showToastOnOk && checkRes.data.available) {
        UI.showToast('Equipment is available for your selected dates!', 'success');
      }
      return checkRes.data.available;
    }

    [eqSelect, startInput, endInput, qtyInput].forEach((el) => {
      el.addEventListener('change', () => {
        availBanner.hidden = true;
        refreshQuotePanel();
      });
      if (el.tagName === 'INPUT') {
        el.addEventListener('input', refreshQuotePanel);
      }
    });

    document.getElementById('btn-check-avail').addEventListener('click', () => runAvailabilityCheck(true));
    refreshQuotePanel();

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const quote = refreshQuotePanel();
      if (!quote || !quote.valid) {
        availBanner.hidden = false;
        availBanner.className = 'alert alert-error';
        availBanner.textContent = quote ? quote.error : 'Please select equipment and valid dates.';
        return;
      }
      if (purposeInput.value.trim().length < 5) {
        UI.showToast('Please briefly describe your rental purpose.', 'warning');
        purposeInput.focus();
        return;
      }
      if (!termsCheckbox.checked) {
        UI.showToast('Please accept the rental terms and conditions.', 'warning');
        termsCheckbox.focus();
        return;
      }

      const isAvail = await runAvailabilityCheck(false);
      if (!isAvail) {
        UI.showToast('Selected quantity is unavailable for those dates.', 'error');
        return;
      }

      const submitRes = await API.createBooking({
        equipmentId: eqSelect.value,
        startDate: startInput.value,
        endDate: endInput.value,
        quantity: Number(qtyInput.value),
        purpose: purposeInput.value.trim()
      });

      if (!submitRes.success) {
        availBanner.hidden = false;
        availBanner.className = 'alert alert-error';
        availBanner.textContent = submitRes.message;
        UI.showToast(submitRes.message, 'error');
        return;
      }

      UI.showToast(submitRes.message, 'success');
      setTimeout(() => {
        global.location.href = `booking-details.html?id=${encodeURIComponent(submitRes.data.id)}`;
      }, 650);
    });
  }

  global.RentSphereBooking = {
    initBookingPage
  };
})(window);
