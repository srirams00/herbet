/**
 * RentSphere - Centralized PHP Backend API Client
 * ---------------------------------------------
 * Communicates exclusively with Core PHP + MySQL endpoints via same-origin
 * sessions and CSRF tokens. No mock data or localStorage persistence is used.
 */

(function (global) {
  'use strict';

  const USE_MOCK_API = false;

  let cachedSession = null;
  let cachedCsrfToken = '';
  let sessionFetchPromise = null;

  function getPathContext() {
    const pathname = (global.location && global.location.pathname ? global.location.pathname : '').replace(/\\/g, '/');
    const isNested = /\/(customer|admin)\/[^/]*$/.test(pathname);
    return {
      isNested,
      frontendBase: isNested ? '../' : './',
      backendBase: isNested ? '../../backend/' : '../backend/',
      projectRootBase: isNested ? '../../' : '../'
    };
  }

  function resolveFrontendUrl(relativePath) {
    if (!relativePath) return '';
    if (/^(https?:|data:|blob:|\/)/.test(relativePath)) return relativePath;
    const cleaned = String(relativePath).replace(/^\.\//, '');
    const ctx = getPathContext();
    if (cleaned.startsWith('uploads/')) {
      return ctx.projectRootBase + cleaned;
    }
    return ctx.frontendBase + cleaned;
  }

  function resolveBackendUrl(endpoint) {
    return getPathContext().backendBase + endpoint.replace(/^\//, '');
  }

  const ENDPOINTS = {
    auth: {
      session: 'auth/session.php',
      login: 'auth/login.php',
      adminLogin: 'auth/admin-login.php',
      register: 'auth/register.php',
      logout: 'auth/logout.php',
      changePassword: 'auth/change-password.php'
    },
    equipment: {
      list: 'equipment/list.php',
      details: 'equipment/details.php',
      create: 'equipment/create.php',
      update: 'equipment/update.php',
      delete: 'equipment/delete.php'
    },
    categories: {
      list: 'categories/list.php',
      create: 'categories/create.php',
      update: 'categories/update.php',
      delete: 'categories/delete.php'
    },
    bookings: {
      availability: 'bookings/availability.php',
      list: 'bookings/list.php',
      create: 'bookings/create.php',
      updateStatus: 'bookings/update-status.php',
      cancel: 'bookings/cancel.php'
    },
    customers: {
      list: 'customers/list.php',
      details: 'customers/details.php',
      update: 'customers/update.php',
      toggleStatus: 'customers/toggle-status.php'
    },
    payments: {
      list: 'payments/list.php',
      record: 'payments/record.php'
    },
    returns: {
      list: 'returns/list.php',
      record: 'returns/record.php'
    },
    admin: {
      dashboard: 'admin/dashboard.php'
    },
    reports: {
      summary: 'reports/summary.php'
    },
    contact: {
      submit: 'contact/submit.php',
      list: 'contact/list.php',
      updateStatus: 'contact/update-status.php'
    }
  };

  function getTodayYMD() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseYMDToUTC(ymd) {
    if (!ymd || typeof ymd !== 'string') return null;
    const parts = ymd.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    return Date.UTC(parts[0], parts[1] - 1, parts[2]);
  }

  function diffDaysInclusive(startYMD, endYMD) {
    const s = parseYMDToUTC(startYMD);
    const e = parseYMDToUTC(endYMD);
    if (s === null || e === null) return 0;
    return Math.round((e - s) / 86400000) + 1;
  }

  function diffDaysBetween(earlierYMD, laterYMD) {
    const a = parseYMDToUTC(earlierYMD);
    const b = parseYMDToUTC(laterYMD);
    if (a === null || b === null) return 0;
    return Math.round((b - a) / 86400000);
  }

  async function syncSession(force = false) {
    if (!force && sessionFetchPromise) {
      return sessionFetchPromise;
    }
    sessionFetchPromise = (async () => {
      try {
        const res = await fetch(resolveBackendUrl(ENDPOINTS.auth.session), {
          method: 'GET',
          credentials: 'same-origin'
        });
        const json = await res.json();
        if (json && json.success && json.data) {
          cachedCsrfToken = json.data.csrfToken || '';
          cachedSession = json.data.authenticated ? json.data : null;
        } else {
          cachedSession = null;
        }
        return cachedSession;
      } catch (err) {
        cachedSession = null;
        return null;
      } finally {
        sessionFetchPromise = null;
      }
    })();
    return sessionFetchPromise;
  }

  async function ensureCsrfToken() {
    if (!cachedCsrfToken) {
      await syncSession(true);
    }
    return cachedCsrfToken;
  }

  async function fetchPHP(endpoint, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const headers = { ...(options.headers || {}) };
    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

    if (!isFormData && method !== 'GET' && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    if (method !== 'GET' && method !== 'HEAD') {
      const token = await ensureCsrfToken();
      if (token) {
        headers['X-CSRF-Token'] = token;
      }
    }

    const url = resolveBackendUrl(endpoint);
    try {
      const response = await fetch(url, {
        credentials: 'same-origin',
        ...options,
        method,
        headers
      });

      const payload = await response.json().catch(() => null);
      if (!payload || typeof payload !== 'object') {
        return { success: false, data: null, message: `Server returned an unexpected response (${response.status}).`, status: response.status };
      }

      if (payload.success && payload.data && payload.data.csrfToken) {
        cachedCsrfToken = payload.data.csrfToken;
      }

      return { ...payload, status: response.status };
    } catch (err) {
      return {
        success: false,
        data: null,
        message: 'Unable to connect to RentSphere server. Ensure XAMPP Apache and MySQL are running.',
        status: 0
      };
    }
  }

  function buildQuery(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        qs.set(k, String(v));
      }
    });
    const s = qs.toString();
    return s ? `?${s}` : '';
  }

  const RentSphereAPI = {
    USE_MOCK_API,
    ENDPOINTS,
    getPathContext,
    resolveFrontendUrl,
    resolveBackendUrl,
    getTodayYMD,
    diffDaysInclusive,
    diffDaysBetween,
    syncSession,

    getCurrentUser() {
      return cachedSession;
    },

    // ---------------- AUTHENTICATION ----------------
    async loginCustomer({ email, password }) {
      const res = await fetchPHP(ENDPOINTS.auth.login, {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      if (res.success && res.data) {
        cachedSession = res.data;
        if (res.data.csrfToken) cachedCsrfToken = res.data.csrfToken;
      }
      return res;
    },

    async loginAdmin({ email, password }) {
      const res = await fetchPHP(ENDPOINTS.auth.adminLogin, {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      if (res.success && res.data) {
        cachedSession = res.data;
        if (res.data.csrfToken) cachedCsrfToken = res.data.csrfToken;
      }
      return res;
    },

    async registerCustomer(payload) {
      const res = await fetchPHP(ENDPOINTS.auth.register, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (res.success && res.data && res.data.session) {
        cachedSession = res.data.session;
        if (res.data.session.csrfToken) cachedCsrfToken = res.data.session.csrfToken;
      }
      return res;
    },

    async logout() {
      const res = await fetchPHP(ENDPOINTS.auth.logout, { method: 'POST', body: '{}' });
      cachedSession = null;
      cachedCsrfToken = '';
      return res;
    },

    async changePassword({ currentPassword, newPassword }) {
      return fetchPHP(ENDPOINTS.auth.changePassword, {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword })
      });
    },

    // ---------------- CATEGORIES ----------------
    async getCategories(search = '', includeInactive = false) {
      return fetchPHP(`${ENDPOINTS.categories.list}${buildQuery({ search, includeInactive: includeInactive ? 1 : '' })}`);
    },

    async createCategory(payload) {
      return fetchPHP(ENDPOINTS.categories.create, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    },

    async updateCategory(id, payload) {
      return fetchPHP(ENDPOINTS.categories.update, {
        method: 'POST',
        body: JSON.stringify({ id, ...payload })
      });
    },

    async deleteCategory(id, mode = 'delete') {
      return fetchPHP(ENDPOINTS.categories.delete, {
        method: 'POST',
        body: JSON.stringify({ id, mode })
      });
    },

    // ---------------- EQUIPMENT ----------------
    async getEquipmentList(filters = {}) {
      const q = buildQuery({
        search: filters.search,
        categoryId: filters.categoryId,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        availability: filters.availability,
        sort: filters.sort,
        featuredOnly: filters.featuredOnly ? 1 : '',
        includeInactive: filters.includeInactive ? 1 : ''
      });
      return fetchPHP(`${ENDPOINTS.equipment.list}${q}`);
    },

    async getEquipmentDetails(id) {
      return fetchPHP(`${ENDPOINTS.equipment.details}${buildQuery({ id })}`);
    },

    async createEquipment(payload) {
      if (payload instanceof FormData) {
        return fetchPHP(ENDPOINTS.equipment.create, { method: 'POST', body: payload });
      }
      return fetchPHP(ENDPOINTS.equipment.create, { method: 'POST', body: JSON.stringify(payload) });
    },

    async updateEquipment(id, payload) {
      if (payload instanceof FormData) {
        payload.append('id', id);
        return fetchPHP(ENDPOINTS.equipment.update, { method: 'POST', body: payload });
      }
      return fetchPHP(ENDPOINTS.equipment.update, { method: 'POST', body: JSON.stringify({ id, ...payload }) });
    },

    async deleteOrDeactivateEquipment(id, mode = 'deactivate') {
      return fetchPHP(ENDPOINTS.equipment.delete, {
        method: 'POST',
        body: JSON.stringify({ id, mode })
      });
    },

    // ---------------- AVAILABILITY & BILLING ----------------
    calculateRentalQuote({ pricePerDay, securityDeposit, startDate, endDate, quantity }) {
      const qty = Number(quantity);
      const today = getTodayYMD();
      if (!startDate || !endDate) {
        return { valid: false, error: 'Please select both start and end dates.' };
      }
      if (startDate < today) {
        return { valid: false, error: 'Rental start date cannot be in the past.' };
      }
      if (endDate < startDate) {
        return { valid: false, error: 'End date cannot be earlier than start date.' };
      }
      if (!Number.isInteger(qty) || qty <= 0) {
        return { valid: false, error: 'Required quantity must be at least 1.' };
      }
      const rentalDays = diffDaysInclusive(startDate, endDate);
      const rentalAmount = Number(pricePerDay) * rentalDays * qty;
      const applicableDeposit = Number(securityDeposit || 0) * qty;
      const totalAmount = rentalAmount + applicableDeposit;
      return {
        valid: true,
        rentalDays,
        quantity: qty,
        pricePerDay: Number(pricePerDay),
        rentalAmount,
        securityDeposit: applicableDeposit,
        totalAmount
      };
    },

    async checkAvailability({ equipmentId, startDate, endDate, quantity = 1, excludeBookingId = null, allowPastStart = false }) {
      return fetchPHP(ENDPOINTS.bookings.availability, {
        method: 'POST',
        body: JSON.stringify({ equipmentId, startDate, endDate, quantity, excludeBookingId, allowPastStart })
      });
    },

    // ---------------- BOOKINGS ----------------
    async getBookings(filters = {}) {
      const q = buildQuery({
        customerId: filters.customerId,
        status: filters.status,
        search: filters.search
      });
      return fetchPHP(`${ENDPOINTS.bookings.list}${q}`);
    },

    async getBookingById(id) {
      return fetchPHP(`${ENDPOINTS.bookings.list}${buildQuery({ id })}`);
    },

    async createBooking(payload) {
      return fetchPHP(ENDPOINTS.bookings.create, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    },

    async updateBookingStatus(id, { status, rejectionReason = '' }) {
      return fetchPHP(ENDPOINTS.bookings.updateStatus, {
        method: 'POST',
        body: JSON.stringify({ id, status, rejectionReason })
      });
    },

    async cancelBooking(id) {
      return fetchPHP(ENDPOINTS.bookings.cancel, {
        method: 'POST',
        body: JSON.stringify({ id })
      });
    },

    // ---------------- CUSTOMERS ----------------
    async getCustomers(filters = {}) {
      const q = buildQuery({ search: filters.search, status: filters.status });
      return fetchPHP(`${ENDPOINTS.customers.list}${q}`);
    },

    async getCustomerById(id) {
      return fetchPHP(`${ENDPOINTS.customers.details}${buildQuery({ id })}`);
    },

    async updateCustomerProfile(id, payload) {
      return fetchPHP(ENDPOINTS.customers.update, {
        method: 'POST',
        body: JSON.stringify({ id, ...payload })
      });
    },

    async toggleCustomerStatus(id) {
      return fetchPHP(ENDPOINTS.customers.toggleStatus, {
        method: 'POST',
        body: JSON.stringify({ id })
      });
    },

    // ---------------- PAYMENTS ----------------
    async getPayments(filters = {}) {
      const q = buildQuery({ status: filters.status, search: filters.search, bookingId: filters.bookingId });
      return fetchPHP(`${ENDPOINTS.payments.list}${q}`);
    },

    async recordPayment(payload) {
      return fetchPHP(ENDPOINTS.payments.record, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    },

    // ---------------- RETURNS ----------------
    async getReturns(filters = {}) {
      const q = buildQuery({ search: filters.search });
      return fetchPHP(`${ENDPOINTS.returns.list}${q}`);
    },

    async recordReturn(payload) {
      return fetchPHP(ENDPOINTS.returns.record, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    },

    // ---------------- ADMIN DASHBOARD & REPORTS ----------------
    async getAdminDashboardSummary() {
      return fetchPHP(ENDPOINTS.admin.dashboard);
    },

    async getReports({ type = 'bookings', startDate = '', endDate = '', categoryId = '' } = {}) {
      const q = buildQuery({ type, startDate, endDate, categoryId });
      return fetchPHP(`${ENDPOINTS.reports.summary}${q}`);
    },

    getReportCsvUrl({ type = 'bookings', startDate = '', endDate = '', categoryId = '' } = {}) {
      const q = buildQuery({ type, startDate, endDate, categoryId, format: 'csv' });
      return resolveBackendUrl(`${ENDPOINTS.reports.summary}${q}`);
    },

    // ---------------- CONTACT & ENQUIRIES ----------------
    async submitContactInquiry(payload) {
      return fetchPHP(ENDPOINTS.contact.submit, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    },

    async getContactEnquiries(status = 'all') {
      return fetchPHP(`${ENDPOINTS.contact.list}${buildQuery({ status })}`);
    },

    async updateEnquiryStatus(id, status, adminNotes = '') {
      return fetchPHP(ENDPOINTS.contact.updateStatus, {
        method: 'POST',
        body: JSON.stringify({ id, status, adminNotes })
      });
    }
  };

  global.RentSphereAPI = RentSphereAPI;
})(window);
