/**
 * RentSphere - Authentication Module (Customer Registration, Customer Login, Admin Login)
 */

(function (global) {
  'use strict';

  const REMEMBER_EMAIL_KEY = 'rs_demo_remember_email';

  function bindPasswordToggles() {
    document.querySelectorAll('.password-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');
        const input = document.getElementById(targetId);
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.textContent = show ? 'Hide' : 'Show';
        btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      });
    });
  }

  function setFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const err = document.getElementById(errorId);
    if (input) {
      if (message) input.classList.add('is-invalid');
      else input.classList.remove('is-invalid');
    }
    if (err) err.textContent = message || '';
  }

  function evaluatePasswordStrength(pwd) {
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
    if (/\d/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
    const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
    const colors = ['#E5E7EB', '#DC2626', '#F59E0B', '#2563EB', '#16A34A'];
    return { score, label: pwd ? labels[score] : 'Enter at least 8 characters', color: colors[score] };
  }

  function initRegisterPage() {
    bindPasswordToggles();
    const form = document.getElementById('register-form');
    if (!form) return;

    const pwdInput = document.getElementById('reg-password');
    const bars = document.querySelectorAll('.strength-bar');
    const strengthText = document.getElementById('reg-strength-text');

    if (pwdInput) {
      pwdInput.addEventListener('input', () => {
        const res = evaluatePasswordStrength(pwdInput.value);
        bars.forEach((bar, i) => {
          bar.style.backgroundColor = i < res.score ? res.color : '#E5E7EB';
        });
        if (strengthText) {
          strengthText.textContent = `Password strength: ${res.label}`;
          strengthText.style.color = res.score >= 3 ? '#16A34A' : res.score >= 2 ? '#B45309' : '#64748B';
        }
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('reg-name').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const phone = document.getElementById('reg-phone').value.trim();
      const address = document.getElementById('reg-address').value.trim();
      const city = document.getElementById('reg-city').value.trim();
      const password = document.getElementById('reg-password').value;
      const confirmPwd = document.getElementById('reg-confirm-password').value;
      const terms = document.getElementById('reg-terms').checked;

      let valid = true;
      if (name.length < 2) {
        setFieldError('reg-name', 'err-reg-name', 'Please enter your full name.');
        valid = false;
      } else setFieldError('reg-name', 'err-reg-name', '');

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        setFieldError('reg-email', 'err-reg-email', 'Please enter a valid email address.');
        valid = false;
      } else setFieldError('reg-email', 'err-reg-email', '');

      const digits = phone.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 13) {
        setFieldError('reg-phone', 'err-reg-phone', 'Enter a valid 10-digit mobile number.');
        valid = false;
      } else setFieldError('reg-phone', 'err-reg-phone', '');

      if (address.length < 5) {
        setFieldError('reg-address', 'err-reg-address', 'Please enter your street address.');
        valid = false;
      } else setFieldError('reg-address', 'err-reg-address', '');

      if (city.length < 2) {
        setFieldError('reg-city', 'err-reg-city', 'Please enter your city.');
        valid = false;
      } else setFieldError('reg-city', 'err-reg-city', '');

      if (password.length < 8) {
        setFieldError('reg-password', 'err-reg-password', 'Password must be at least 8 characters.');
        valid = false;
      } else setFieldError('reg-password', 'err-reg-password', '');

      if (confirmPwd !== password || !confirmPwd) {
        setFieldError('reg-confirm-password', 'err-reg-confirm', 'Passwords do not match.');
        valid = false;
      } else setFieldError('reg-confirm-password', 'err-reg-confirm', '');

      if (!terms) {
        setFieldError('reg-terms', 'err-reg-terms', 'You must accept the rental terms & conditions.');
        valid = false;
      } else setFieldError('reg-terms', 'err-reg-terms', '');

      if (!valid) return;

      const res = await global.RentSphereAPI.registerCustomer({ name, email, phone, address, city, password, confirmPassword: confirmPwd });
      const alertEl = document.getElementById('register-alert');
      if (!res.success) {
        if (alertEl) {
          alertEl.className = 'alert alert-error';
          alertEl.textContent = res.message;
          alertEl.hidden = false;
        }
        return;
      }
      global.RentSphereUI.showToast(res.message, 'success');
      setTimeout(() => {
        global.location.href = 'customer/dashboard.html';
      }, 650);
    });
  }

  function initCustomerLoginPage() {
    bindPasswordToggles();
    const form = document.getElementById('customer-login-form');
    if (!form) return;

    const emailInput = document.getElementById('login-email');
    const pwdInput = document.getElementById('login-password');
    const rememberInput = document.getElementById('login-remember');
    const savedEmail = localStorage.getItem(REMEMBER_EMAIL_KEY);
    if (savedEmail && emailInput) {
      emailInput.value = savedEmail;
      if (rememberInput) rememberInput.checked = true;
    }

    const demoFillBtn = document.getElementById('btn-fill-demo-customer');
    if (demoFillBtn) {
      demoFillBtn.addEventListener('click', () => {
        emailInput.value = 'aarav.sharma@example.com';
        pwdInput.value = 'Customer@123';
        global.RentSphereUI.showToast('Demo customer credentials filled.', 'info', 2500);
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = emailInput.value.trim();
      const password = pwdInput.value;
      const alertEl = document.getElementById('login-alert');

      let valid = true;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError('login-email', 'err-login-email', 'Enter a valid email address.');
        valid = false;
      } else setFieldError('login-email', 'err-login-email', '');

      if (!password || password.length < 6) {
        setFieldError('login-password', 'err-login-password', 'Enter your password (at least 6 characters).');
        valid = false;
      } else setFieldError('login-password', 'err-login-password', '');

      if (!valid) return;

      const res = await global.RentSphereAPI.loginCustomer({ email, password });
      if (!res.success) {
        if (alertEl) {
          alertEl.className = 'alert alert-error';
          alertEl.textContent = res.message;
          alertEl.hidden = false;
        }
        return;
      }

      if (rememberInput && rememberInput.checked) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, email);
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }

      global.RentSphereUI.showToast('Welcome back! Redirecting to dashboard...', 'success');
      const params = new URLSearchParams(global.location.search);
      const redirect = params.get('redirect');
      setTimeout(() => {
        global.location.href = redirect && !redirect.startsWith('http') ? redirect : 'customer/dashboard.html';
      }, 500);
    });
  }

  function initAdminLoginPage() {
    bindPasswordToggles();
    const form = document.getElementById('admin-login-form');
    if (!form) return;

    const emailInput = document.getElementById('admin-email');
    const pwdInput = document.getElementById('admin-password');
    const demoBtn = document.getElementById('btn-fill-demo-admin');
    if (demoBtn) {
      demoBtn.addEventListener('click', () => {
        emailInput.value = 'admin@rentsphere.com';
        pwdInput.value = 'Admin@123';
        global.RentSphereUI.showToast('Temporary demo administrator credentials filled.', 'info', 2500);
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = emailInput.value.trim();
      const password = pwdInput.value;
      const alertEl = document.getElementById('admin-login-alert');

      if (!email || !password) {
        if (alertEl) {
          alertEl.className = 'alert alert-error';
          alertEl.textContent = 'Please enter both administrator email and password.';
          alertEl.hidden = false;
        }
        return;
      }

      const res = await global.RentSphereAPI.loginAdmin({ email, password });
      if (!res.success) {
        if (alertEl) {
          alertEl.className = 'alert alert-error';
          alertEl.textContent = res.message;
          alertEl.hidden = false;
        }
        return;
      }
      global.RentSphereUI.showToast('Administrator signed in.', 'success');
      setTimeout(() => {
        global.location.href = 'dashboard.html';
      }, 450);
    });
  }

  global.RentSphereAuth = {
    initRegisterPage,
    initCustomerLoginPage,
    initAdminLoginPage
  };
})(window);
