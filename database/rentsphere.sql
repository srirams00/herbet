-- =============================================================================
-- RentSphere - Online Equipment Rental and Asset Booking Management System
-- Complete MySQL / MariaDB Schema (InnoDB, utf8mb4)
-- Safe for repeated execution (uses CREATE TABLE IF NOT EXISTS).
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `rentsphere`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `rentsphere`;

-- 1. Customers / Users Table
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(25) NOT NULL,
  `address` VARCHAR(255) NOT NULL,
  `city` VARCHAR(100) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `account_status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_status` (`account_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Administrators Table
CREATE TABLE IF NOT EXISTS `admins` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `account_status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admins_email` (`email`),
  KEY `idx_admins_status` (`account_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Equipment Categories Table
CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `slug` VARCHAR(140) NOT NULL,
  `icon` VARCHAR(60) NOT NULL DEFAULT 'icon-powertool',
  `description` TEXT NOT NULL,
  `image` VARCHAR(255) DEFAULT NULL,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_name` (`name`),
  UNIQUE KEY `uq_categories_slug` (`slug`),
  KEY `idx_categories_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Equipment Table
CREATE TABLE IF NOT EXISTS `equipment` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `asset_code` VARCHAR(30) NOT NULL,
  `category_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(180) NOT NULL,
  `short_description` VARCHAR(255) NOT NULL DEFAULT '',
  `description` TEXT NOT NULL,
  `specifications` LONGTEXT DEFAULT NULL,
  `terms` TEXT DEFAULT NULL,
  `rental_price_per_day` DECIMAL(10,2) NOT NULL,
  `security_deposit` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total_quantity` INT UNSIGNED NOT NULL DEFAULT 1,
  `equipment_condition` ENUM('Excellent', 'Good', 'Fair', 'Needs Inspection') NOT NULL DEFAULT 'Excellent',
  `image` VARCHAR(255) NOT NULL,
  `featured` TINYINT(1) NOT NULL DEFAULT 0,
  `status` ENUM('Available', 'Unavailable', 'Maintenance', 'Inactive') NOT NULL DEFAULT 'Available',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_equipment_asset_code` (`asset_code`),
  KEY `idx_equipment_category` (`category_id`),
  KEY `idx_equipment_status` (`status`),
  KEY `idx_equipment_price` (`rental_price_per_day`),
  CONSTRAINT `fk_equipment_category`
    FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `chk_equipment_price` CHECK (`rental_price_per_day` >= 0),
  CONSTRAINT `chk_equipment_deposit` CHECK (`security_deposit` >= 0),
  CONSTRAINT `chk_equipment_qty` CHECK (`total_quantity` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Equipment Gallery Images Table
CREATE TABLE IF NOT EXISTS `equipment_images` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `equipment_id` INT UNSIGNED NOT NULL,
  `image_url` VARCHAR(255) NOT NULL,
  `sort_order` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_eq_images_equipment` (`equipment_id`),
  CONSTRAINT `fk_eq_images_equipment`
    FOREIGN KEY (`equipment_id`) REFERENCES `equipment` (`id`)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Bookings Table
CREATE TABLE IF NOT EXISTS `bookings` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_reference` VARCHAR(30) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `equipment_id` INT UNSIGNED NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `quantity` INT UNSIGNED NOT NULL,
  `rental_days` INT UNSIGNED NOT NULL,
  `rental_price_per_day` DECIMAL(10,2) NOT NULL,
  `rental_amount` DECIMAL(12,2) NOT NULL,
  `security_deposit` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(12,2) NOT NULL,
  `rental_purpose` TEXT NOT NULL,
  `booking_status` ENUM('Pending', 'Approved', 'Rejected', 'Active', 'Returned', 'Overdue', 'Cancelled') NOT NULL DEFAULT 'Pending',
  `rejection_reason` TEXT DEFAULT NULL,
  `approved_at` DATETIME DEFAULT NULL,
  `issued_at` DATETIME DEFAULT NULL,
  `cancelled_at` DATETIME DEFAULT NULL,
  `returned_at` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_bookings_reference` (`booking_reference`),
  KEY `idx_bookings_user` (`user_id`, `booking_status`),
  KEY `idx_bookings_equipment_dates` (`equipment_id`, `booking_status`, `start_date`, `end_date`),
  KEY `idx_bookings_status` (`booking_status`),
  KEY `idx_bookings_dates` (`start_date`, `end_date`),
  CONSTRAINT `fk_bookings_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_bookings_equipment`
    FOREIGN KEY (`equipment_id`) REFERENCES `equipment` (`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `chk_bookings_qty` CHECK (`quantity` >= 1),
  CONSTRAINT `chk_bookings_days` CHECK (`rental_days` >= 1),
  CONSTRAINT `chk_bookings_dates` CHECK (`end_date` >= `start_date`),
  CONSTRAINT `chk_bookings_rate` CHECK (`rental_price_per_day` >= 0),
  CONSTRAINT `chk_bookings_rental_amt` CHECK (`rental_amount` >= 0),
  CONSTRAINT `chk_bookings_deposit` CHECK (`security_deposit` >= 0),
  CONSTRAINT `chk_bookings_total` CHECK (`total_amount` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Payments Table
CREATE TABLE IF NOT EXISTS `payments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `payment_reference` VARCHAR(40) NOT NULL,
  `booking_id` INT UNSIGNED NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `payment_method` ENUM('Cash', 'UPI', 'Bank transfer') NOT NULL DEFAULT 'UPI',
  `payment_type` ENUM('Rental', 'Security Deposit', 'Combined', 'Additional Charge', 'Refund') NOT NULL DEFAULT 'Combined',
  `transaction_reference` VARCHAR(100) DEFAULT NULL,
  `payment_status` ENUM('Pending', 'Partially paid', 'Paid', 'Refunded') NOT NULL DEFAULT 'Paid',
  `payment_date` DATE NOT NULL,
  `recorded_by` INT UNSIGNED DEFAULT NULL,
  `notes` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_payments_reference` (`payment_reference`),
  KEY `idx_payments_booking` (`booking_id`),
  KEY `idx_payments_status` (`payment_status`),
  KEY `idx_payments_date` (`payment_date`),
  CONSTRAINT `fk_payments_booking`
    FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_payments_admin`
    FOREIGN KEY (`recorded_by`) REFERENCES `admins` (`id`)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT `chk_payments_amount` CHECK (`amount` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Returns Table
CREATE TABLE IF NOT EXISTS `returns` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `return_reference` VARCHAR(30) NOT NULL,
  `booking_id` INT UNSIGNED NOT NULL,
  `actual_return_date` DATE NOT NULL,
  `returned_quantity` INT UNSIGNED NOT NULL,
  `equipment_condition` ENUM('Excellent', 'Good', 'Fair', 'Damaged') NOT NULL DEFAULT 'Good',
  `late_days` INT UNSIGNED NOT NULL DEFAULT 0,
  `late_fee` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `damage_fee` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `refundable_deposit` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `outstanding_due` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `refund_status` ENUM('Pending', 'Refunded', 'Adjusted', 'No Deposit') NOT NULL DEFAULT 'Refunded',
  `remarks` TEXT DEFAULT NULL,
  `processed_by` INT UNSIGNED DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_returns_reference` (`return_reference`),
  UNIQUE KEY `uq_returns_booking` (`booking_id`),
  KEY `idx_returns_date` (`actual_return_date`),
  CONSTRAINT `fk_returns_booking`
    FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_returns_admin`
    FOREIGN KEY (`processed_by`) REFERENCES `admins` (`id`)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT `chk_returns_qty` CHECK (`returned_quantity` >= 1),
  CONSTRAINT `chk_returns_late_fee` CHECK (`late_fee` >= 0),
  CONSTRAINT `chk_returns_damage_fee` CHECK (`damage_fee` >= 0),
  CONSTRAINT `chk_returns_refund` CHECK (`refundable_deposit` >= 0),
  CONSTRAINT `chk_returns_outstanding` CHECK (`outstanding_due` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Contact Messages Table
CREATE TABLE IF NOT EXISTS `contact_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(25) NOT NULL,
  `subject` VARCHAR(200) NOT NULL,
  `message` TEXT NOT NULL,
  `status` ENUM('New', 'In Progress', 'Resolved') NOT NULL DEFAULT 'New',
  `admin_notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_contact_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Login Attempts Table (Authentication Throttling)
CREATE TABLE IF NOT EXISTS `login_attempts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(160) NOT NULL,
  `ip_address` VARCHAR(45) NOT NULL,
  `role` ENUM('customer', 'admin') NOT NULL,
  `attempted_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_login_attempts_lookup` (`email`, `ip_address`, `role`, `attempted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
