# RentSphere — Online Equipment Rental and Asset Booking Management System

**Full-Stack Web Application (HTML5, CSS3, Vanilla ES6+ JavaScript, Core PHP 8+, MySQL / MariaDB)**  
Final-Year BCA Project

---

## 1. Project Overview

RentSphere is a commercial-grade online equipment rental and asset booking management platform. Customers can browse equipment across 8 categories, filter by price and availability, inspect technical specifications and image galleries, verify day-by-day date availability, calculate inclusive rental fees in Indian Rupees (₹), submit booking requests, and track active rentals.

Administrators manage equipment inventory, categories, booking approvals (with transaction-safe overlap checks), customer accounts, manual Cash/UPI/Bank transfer payments, equipment returns (including configurable late fees, damage charges, and refundable security deposit settlements), customer enquiries, and printable/CSV-exportable operational reports.

---

## 2. Technology Stack & Required PHP Extensions

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+), 100% offline local assets (no React/Vue/Node/npm/build tools)
- **Backend:** Core PHP 8.2+ (no Composer or external frameworks)
- **Database:** MySQL / MariaDB (`InnoDB`, `utf8mb4_unicode_ci`) via PHP PDO
- **Web Server:** XAMPP Apache (`http://localhost/RentSphere/frontend/`)
- **Database Administration:** phpMyAdmin (`http://localhost/phpmyadmin/`)

### Required PHP Extensions (Enabled in XAMPP by default)
- `pdo_mysql`
- `session`
- `json`
- `mbstring`
- `fileinfo` (required for secure image MIME verification)
- `openssl`

---

## 3. Complete Folder Structure

```text
RentSphere/
├── frontend/
│   ├── index.html                      # Public landing page
│   ├── equipment.html                  # Filterable equipment catalog
│   ├── equipment-details.html          # Gallery, specs, availability & quote calculator
│   ├── about.html                      # Project introduction, mission & lifecycle
│   ├── contact.html                    # Contact form & FAQ accordion
│   ├── login.html                      # Customer login
│   ├── register.html                   # Customer registration with password strength meter
│   ├── customer/
│   │   ├── dashboard.html              # Customer KPI cards & upcoming rentals
│   │   ├── booking.html                # Booking submission & live cost calculator
│   │   ├── my-bookings.html            # Customer bookings table & pending cancellation
│   │   ├── booking-details.html        # Booking, payment & return settlement details
│   │   └── profile.html                # Profile editing & password change
│   ├── admin/
│   │   ├── login.html                  # Administrator login
│   │   ├── dashboard.html              # Admin KPIs, SVG revenue chart & availability summary
│   │   ├── equipment.html              # Equipment CRUD, multipart upload & stock control
│   │   ├── categories.html             # Category CRUD & search
│   │   ├── bookings.html               # Booking approval, rejection, issuance & cancellation
│   │   ├── customers.html              # Customer directory, history & account activation
│   │   ├── payments.html               # Manual Cash/UPI/Bank transfer payment ledger
│   │   ├── returns.html                # Return inspection, late/damage fees & stock restoration
│   │   ├── reports.html                # Daily, Monthly, Usage, Revenue, Bookings, Overdue & Returns CSV/Print
│   │   └── enquiries.html              # Contact enquiries inbox & status tracking
│   ├── css/                            # style.css, auth.css, customer.css, admin.css, responsive.css
│   ├── js/                             # api.js, main.js, auth.js, equipment.js, booking.js, customer.js, admin.js
│   └── assets/                         # Local images, SVG icons, and offline font definitions
├── backend/
│   ├── config/                         # database.php, database.example.php, app.php, .htaccess
│   ├── middleware/                     # auth.php, admin.php, csrf.php
│   ├── helpers/                        # response.php, validation.php, upload.php
│   ├── services/                       # availability.php, pricing.php, booking_service.php
│   ├── auth/                           # session.php, register.php, login.php, admin-login.php, logout.php, change-password.php
│   ├── equipment/                      # list.php, details.php, create.php, update.php, delete.php
│   ├── categories/                     # list.php, create.php, update.php, delete.php
│   ├── bookings/                       # availability.php, create.php, list.php, update-status.php, cancel.php
│   ├── customers/                      # list.php, details.php, update.php, toggle-status.php
│   ├── payments/                       # list.php, record.php
│   ├── returns/                        # list.php, record.php
│   ├── reports/                        # summary.php (JSON + safe CSV export)
│   ├── contact/                        # submit.php, list.php, update-status.php
│   ├── admin/                          # dashboard.php
│   └── health.php                      # API & PDO MySQL health check
├── database/
│   ├── rentsphere.sql                  # Full InnoDB utf8mb4 schema (10 tables)
│   ├── sample_data.sql                 # 8 categories, 16 equipment items, demo customers/bookings/payments/returns
│   └── .htaccess                       # Blocks direct HTTP download of SQL files
├── uploads/
│   ├── equipment/                      # Uploaded equipment JPG/PNG/WebP images
│   └── .htaccess                       # Disables PHP execution & directory listing
├── scripts/
│   ├── initialize_database.php         # Safe CLI database & schema initializer
│   ├── seed_admin.php                  # CLI administrator seeder (idempotent, never overwrites existing passwords)
│   └── .htaccess                       # Blocks HTTP access to CLI scripts
├── tests/
│   └── run_tests.php                   # Plain-PHP business logic & HTTP API test suite
├── .gitignore
└── README.md
```

---

## 4. Database Configuration & Import Instructions

Default local configuration in `backend/config/database.php` (copy `backend/config/database.example.php` to `backend/config/database.local.php` to override on another machine):

- **Host:** `localhost`
- **Port:** `3306`
- **Database:** `rentsphere`
- **Username:** `root`
- **Password:** *(empty)*
- **Charset:** `utf8mb4`

### Option A: phpMyAdmin Import
1. Open `http://localhost/phpmyadmin/`
2. Create an empty database named `rentsphere` (Collation: `utf8mb4_unicode_ci`).
3. Select `rentsphere` -> **Import** -> choose `database/rentsphere.sql` -> Click **Go**.
4. *(Optional for demo data)* **Import** -> choose `database/sample_data.sql` -> Click **Go**.

### Option B: CLI Initialization (XAMPP PHP)
```bat
C:\xampp\php\php.exe scripts\initialize_database.php --with-sample
```

---

## 5. Administrator Initialization & Demo Login Credentials

Initialize the administrator account from the command line:
```bat
C:\xampp\php\php.exe scripts\seed_admin.php
```
*(Re-running `seed_admin.php` skips existing administrators without resetting passwords. Custom flags `--email=... --password=... --name="..."` are supported.)*

### Temporary Demonstration Credentials
> **Security Notice:** These credentials are for **local college demonstration only** and must be changed before any public deployment.

- **Administrator Login** (`/frontend/admin/login.html`):
  - **Email:** `admin@rentsphere.com`
  - **Password:** `Admin@123`
- **Sample Customer Login** (`/frontend/login.html`, seeded via `sample_data.sql`):
  - **Email:** `aarav.sharma@example.com`
  - **Password:** `Customer@123`
  - *(You can also register a brand-new customer account at `/frontend/register.html`.)*

---

## 6. Business Logic Rules

### Inclusive Calendar-Day Billing & Deposit Calculation
- `Rental Days = (End Date - Start Date) + 1`
- `Rental Amount = Rental Price Per Day × Rental Days × Quantity`
- `Security Deposit = Deposit Per Unit × Quantity`
- `Total Amount = Rental Amount + Security Deposit`
- Prices and totals are always computed and locked at booking time on the PHP backend.

### Day-by-Day Peak Concurrency Availability
- For each calendar day in `[Start Date, End Date]`: `Available = Total Stock - Reserved Quantity`.
- The available quantity for the requested period is the **minimum available quantity across all days in the range** (peak concurrency, avoiding false over-counting of disjoint bookings).
- **Stock rules:** `Pending`, `Rejected`, `Cancelled`, and `Returned` bookings do **not** reserve stock; `Approved` reserves `[start_date, end_date]`; `Active` reserves until returned (`max(end_date, today)`); `Overdue` remains unavailable until returned.

### Booking Lifecycle & Late Fee Return Policy
- Valid transitions: `Pending → Approved / Rejected / Cancelled`, `Approved → Active / Cancelled`, `Active → Overdue / Returned`, `Overdue → Returned`.
- Late fee policy (configurable via `RS_LATE_FEE_MULTIPLIER` in `backend/config/app.php`, default `1.0`):
  - `Late Days = max(0, Actual Return Date - Scheduled End Date)`
  - `Late Fee = Late Days × Daily Rate × Quantity × RS_LATE_FEE_MULTIPLIER`
  - `Refundable Deposit = max(0, Collected Deposit - (Late Fee + Damage Fee))`
  - `Outstanding Due = max(0, (Late Fee + Damage Fee) - Collected Deposit)`

---

## 7. API Endpoint Reference

All endpoints return JSON `{ "success": bool, "message": string, "data": ..., "errors": {} }` with standard HTTP codes (`200`, `201`, `400`, `401`, `403`, `404`, `405`, `409`, `422`, `429`, `500`).

| Module | Endpoints | Auth / Protection |
|---|---|---|
| Health | `GET backend/health.php` | Public |
| Auth | `GET auth/session.php`, `POST auth/register.php`, `POST auth/login.php`, `POST auth/admin-login.php`, `POST auth/logout.php`, `POST auth/change-password.php` | Sessions, `password_hash`, Throttling, CSRF |
| Categories | `GET categories/list.php`, `POST categories/create.php`, `POST categories/update.php`, `POST categories/delete.php` | Public GET / Admin + CSRF |
| Equipment | `GET equipment/list.php`, `GET equipment/details.php`, `POST equipment/create.php`, `POST equipment/update.php`, `POST equipment/delete.php` | Public GET / Admin + CSRF + Multipart Upload |
| Bookings | `GET/POST bookings/availability.php`, `POST bookings/create.php`, `GET bookings/list.php`, `POST bookings/update-status.php`, `POST bookings/cancel.php` | Customer Ownership / Admin + CSRF + Row Locks |
| Customers | `GET customers/list.php`, `GET customers/details.php`, `POST customers/update.php`, `POST customers/toggle-status.php` | Ownership / Admin + CSRF |
| Payments | `GET payments/list.php`, `POST payments/record.php` | Admin + CSRF |
| Returns | `GET returns/list.php`, `POST returns/record.php` | Admin + CSRF + Transaction |
| Dashboard & Reports | `GET admin/dashboard.php`, `GET reports/summary.php` (`&format=csv`) | Admin Only + CSV Formula Guard |
| Contact | `POST contact/submit.php`, `GET contact/list.php`, `POST contact/update-status.php` | Public Submit / Admin + CSRF |

---

## 8. Local XAMPP, GitHub Transfer & College Lab Setup

1. Install or open **XAMPP**.
2. Download the repository ZIP from GitHub, extract it, and rename the folder to `RentSphere`.
3. Copy `RentSphere` into `C:\xampp\htdocs\RentSphere`.
4. Start **Apache** and **MySQL** in the XAMPP Control Panel.
5. Open `http://localhost/phpmyadmin/`, create database `rentsphere`, and import `database/rentsphere.sql` (plus `database/sample_data.sql` for sample data).
6. Run `C:\xampp\php\php.exe scripts\seed_admin.php` from the `RentSphere` folder.
7. Verify `backend/config/database.php` matches your MySQL credentials (`root` / empty password by default).
8. Open `http://localhost/RentSphere/frontend/` in your browser.

---

## 9. Security Considerations & Troubleshooting

- **Security:** PDO prepared statements on all queries, bcrypt `password_hash()` / `password_verify()`, HttpOnly + SameSite=Lax cookies (`Secure` when HTTPS), session ID regeneration on login, per-session CSRF tokens (`X-CSRF-Token`), login attempt throttling (5 attempts / 15 minutes), MIME/extension/size validation for uploads (`uploads/.htaccess` blocks PHP execution), `.htaccess` protection on `backend/config/`, `database/`, and `scripts/`, XSS-safe DOM escaping (`escapeHTML`), and CSV formula injection protection.
- **Troubleshooting:**
  - *Database connection error:* Ensure MySQL is started in XAMPP and `rentsphere` database exists.
  - *403 CSRF error:* Refresh the page so `auth/session.php` issues a fresh session CSRF token.
  - *Uploaded images not showing:* Confirm Apache `uploads/equipment/` exists and is writable.

---

## 10. Automated & Live Testing Summary

- **PHP Syntax Lint:** All PHP files under `backend/` and `scripts/` passed `php -l`.
- **Automated Test Suite (`C:\xampp\php\php.exe tests\run_tests.php`):** 59/59 checks passed covering PDO connectivity, all 10 tables, inclusive pricing, peak concurrency availability, return deposit settlement, CSV formula protection, HTTP 403 on protected folders, 401/403 authorization & ownership checks, CSRF enforcement, duplicate email/return prevention, full booking-to-return lifecycle, reports, and contact enquiries.
- **Live Browser Integration:** Verified via Chromium against `http://localhost/RentSphere/frontend/` with Apache & MySQL running.
