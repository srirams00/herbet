-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 05, 2026 at 04:27 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `rentsphere`
--

-- --------------------------------------------------------

--
-- Table structure for table `admins`
--

CREATE TABLE `admins` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(120) NOT NULL,
  `email` varchar(160) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `account_status` enum('Active','Inactive') NOT NULL DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `admins`
--

INSERT INTO `admins` (`id`, `name`, `email`, `password_hash`, `account_status`, `created_at`, `updated_at`) VALUES
(1, 'Vikram Deshmukh (Admin)', 'admin@rentsphere.com', '$2y$10$dA0hp7LUEI9W0crJh4UETOr0EHrkkZn3kgcBrRHojSrzA.l2blf6e', 'Active', '2026-12-05 15:02:33', '2026-12-05 15:02:33');

-- --------------------------------------------------------

--
-- Table structure for table `bookings`
--

CREATE TABLE `bookings` (
  `id` int(10) UNSIGNED NOT NULL,
  `booking_reference` varchar(30) NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `equipment_id` int(10) UNSIGNED NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `quantity` int(10) UNSIGNED NOT NULL,
  `rental_days` int(10) UNSIGNED NOT NULL,
  `rental_price_per_day` decimal(10,2) NOT NULL,
  `rental_amount` decimal(12,2) NOT NULL,
  `security_deposit` decimal(12,2) NOT NULL DEFAULT 0.00,
  `total_amount` decimal(12,2) NOT NULL,
  `rental_purpose` text NOT NULL,
  `booking_status` enum('Pending','Approved','Rejected','Active','Returned','Overdue','Cancelled') NOT NULL DEFAULT 'Pending',
  `rejection_reason` text DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `issued_at` datetime DEFAULT NULL,
  `cancelled_at` datetime DEFAULT NULL,
  `returned_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ;

--
-- Dumping data for table `bookings`
--

INSERT INTO `bookings` (`id`, `booking_reference`, `user_id`, `equipment_id`, `start_date`, `end_date`, `quantity`, `rental_days`, `rental_price_per_day`, `rental_amount`, `security_deposit`, `total_amount`, `rental_purpose`, `booking_status`, `rejection_reason`, `approved_at`, `issued_at`, `cancelled_at`, `returned_at`, `created_at`, `updated_at`) VALUES
(1, 'RS-2026-000001', 1, 1, '2026-11-10', '2026-11-12', 1, 3, 3200.00, 9600.00, 8000.00, 17600.00, 'Corporate brand documentary shoot', 'Returned', NULL, '2026-11-08 11:00:00', '2026-11-10 09:00:00', NULL, '2026-11-12 18:30:00', '2026-11-08 04:45:00', '2026-12-05 15:02:33'),
(2, 'RS-2026-000002', 2, 3, '2026-11-14', '2026-11-18', 2, 5, 1850.00, 18500.00, 12000.00, 30500.00, 'On-site 4K film post-production sprint', 'Returned', NULL, '2026-11-12 09:30:00', '2026-11-14 08:45:00', NULL, '2026-11-19 11:15:00', '2026-11-11 11:30:00', '2026-12-05 15:02:33'),
(3, 'RS-2026-000003', 3, 10, '2026-11-25', '2026-11-29', 1, 5, 1900.00, 9500.00, 5000.00, 14500.00, 'Warehouse floor slab renovation', 'Overdue', NULL, '2026-11-23 14:00:00', '2026-11-25 09:30:00', NULL, NULL, '2026-11-22 06:30:00', '2026-12-05 15:02:33'),
(4, 'RS-2026-000004', 1, 5, '2026-12-03', '2026-12-07', 1, 5, 2200.00, 11000.00, 5000.00, 16000.00, 'Annual product launch keynote presentation', 'Active', NULL, '2026-11-30 10:30:00', '2026-12-03 09:00:00', NULL, NULL, '2026-11-29 09:50:00', '2026-12-05 15:02:33'),
(5, 'RS-2026-000005', 4, 7, '2026-12-04', '2026-12-06', 1, 3, 2400.00, 7200.00, 4500.00, 11700.00, 'Tech meetup & panel discussion audio', 'Active', NULL, '2026-12-02 11:00:00', '2026-12-04 09:30:00', NULL, NULL, '2026-12-01 11:10:00', '2026-12-05 15:02:33'),
(6, 'RS-2026-000006', 5, 13, '2026-12-01', '2026-12-03', 2, 3, 750.00, 4500.00, 4000.00, 8500.00, 'Trade show booth fabrication', 'Overdue', NULL, '2026-11-29 12:00:00', '2026-12-01 09:15:00', NULL, NULL, '2026-11-28 12:40:00', '2026-12-05 15:02:33'),
(7, 'RS-2026-000007', 1, 7, '2026-12-10', '2026-12-12', 1, 3, 2400.00, 7200.00, 4500.00, 11700.00, 'Design conference townhall audio setup', 'Approved', NULL, '2026-12-04 10:00:00', NULL, NULL, NULL, '2026-12-03 05:30:00', '2026-12-05 15:02:33'),
(8, 'RS-2026-000008', 1, 3, '2026-12-15', '2026-12-17', 1, 3, 1850.00, 5550.00, 6000.00, 11550.00, 'Video editing workshop', 'Pending', NULL, NULL, NULL, NULL, NULL, '2026-12-05 04:00:00', '2026-12-05 15:02:33'),
(9, 'RS-2026-000009', 6, 11, '2026-12-14', '2026-12-16', 2, 3, 1800.00, 10800.00, 8000.00, 18800.00, 'College cultural night stage lighting', 'Pending', NULL, NULL, NULL, NULL, NULL, '2026-12-04 08:45:00', '2026-12-05 15:02:33'),
(10, 'RS-2026-000010', 8, 16, '2026-12-09', '2026-12-11', 1, 3, 1550.00, 4650.00, 4000.00, 8650.00, 'Quarterly board hybrid AGM', 'Approved', NULL, '2026-12-03 16:00:00', NULL, NULL, NULL, '2026-12-02 04:50:00', '2026-12-05 15:02:33'),
(11, 'RS-2026-000011', 7, 12, '2026-11-20', '2026-11-21', 2, 2, 2100.00, 8400.00, 9000.00, 17400.00, 'Outdoor expo booth', 'Rejected', 'Account verification incomplete at booking time.', NULL, NULL, NULL, NULL, '2026-11-18 05:40:00', '2026-12-05 15:02:33'),
(12, 'RS-2026-000012', 4, 8, '2026-10-20', '2026-10-22', 1, 3, 1650.00, 4950.00, 3500.00, 8450.00, 'Live acoustic session recording', 'Returned', NULL, '2026-10-18 12:00:00', '2026-10-20 09:00:00', NULL, '2026-10-22 19:00:00', '2026-10-17 08:15:00', '2026-12-05 15:02:33'),
(25, 'RS-2026-000013', 11, 1, '2026-12-20', '2026-12-22', 1, 3, 3200.00, 9600.00, 8000.00, 17600.00, 'Documentary filming QA test - EQ-101', 'Returned', NULL, '2026-12-05 20:44:56', '2026-12-05 20:45:18', NULL, '2026-12-05 20:46:03', '2026-12-05 15:13:54', '2026-12-05 15:16:03'),
(26, 'RS-2026-000014', 11, 3, '2026-12-20', '2026-12-21', 1, 2, 1850.00, 3700.00, 6000.00, 9700.00, 'Workstation QA booking #2 - EQ-102', 'Cancelled', NULL, NULL, NULL, '2026-12-05 20:44:25', NULL, '2026-12-05 15:14:08', '2026-12-05 15:14:25'),
(27, 'RS-2026-000015', 12, 13, '2026-12-06', '2026-12-08', 1, 3, 750.00, 2250.00, 2000.00, 4250.00, 'hello', 'Active', NULL, '2026-12-05 20:51:58', '2026-12-05 20:52:02', NULL, NULL, '2026-12-05 15:21:17', '2026-12-05 15:22:02');

-- --------------------------------------------------------

--
-- Table structure for table `categories`
--

CREATE TABLE `categories` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(120) NOT NULL,
  `slug` varchar(140) NOT NULL,
  `icon` varchar(60) NOT NULL DEFAULT 'icon-powertool',
  `description` text NOT NULL,
  `image` varchar(255) DEFAULT NULL,
  `status` enum('Active','Inactive') NOT NULL DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `categories`
--

INSERT INTO `categories` (`id`, `name`, `slug`, `icon`, `description`, `image`, `status`, `created_at`, `updated_at`) VALUES
(1, 'Cameras & Photography', 'cameras-photography', 'icon-camera', 'Cinema cameras, full-frame mirrorless bodies, prime lenses, and stabilization rigs.', NULL, 'Active', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(2, 'Laptops & Computers', 'laptops-computers', 'icon-laptop', 'High-performance mobile workstations for editing, CAD, events, and corporate sprints.', NULL, 'Active', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(3, 'Projectors', 'projectors', 'icon-projector', 'High-lumen laser and 4K conference projectors for auditoriums and boardrooms.', NULL, 'Active', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(4, 'Audio & Sound Equipment', 'audio-sound', 'icon-audio', 'Powered PA speakers, digital/analog mixing consoles, and wireless microphone kits.', NULL, 'Active', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(5, 'Construction Tools', 'construction-tools', 'icon-construction', 'Precision rotary laser levels, concrete breakers, and site surveying instruments.', NULL, 'Active', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(6, 'Event Equipment', 'event-equipment', 'icon-event', 'Stage LED par lighting kits, DMX controllers, modular trusses, and event canopies.', NULL, 'Active', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(7, 'Power Tools', 'power-tools', 'icon-powertool', 'Brushless hammer drills, sliding compound miter saws, and industrial rotary tools.', NULL, 'Active', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(8, 'Office Equipment', 'office-equipment', 'icon-office', 'Enterprise multifunction printers, 4K video conferencing bars, and office hardware.', NULL, 'Active', '2026-12-05 15:02:33', '2026-12-05 15:02:33');

-- --------------------------------------------------------

--
-- Table structure for table `contact_messages`
--

CREATE TABLE `contact_messages` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(120) NOT NULL,
  `email` varchar(160) NOT NULL,
  `phone` varchar(25) NOT NULL,
  `subject` varchar(200) NOT NULL,
  `message` text NOT NULL,
  `status` enum('New','In Progress','Resolved') NOT NULL DEFAULT 'New',
  `admin_notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `contact_messages`
--

INSERT INTO `contact_messages` (`id`, `name`, `email`, `phone`, `subject`, `message`, `status`, `admin_notes`, `created_at`, `updated_at`) VALUES
(3, 'Live Browser QA', 'qa.browser@example.com', '+91 98765 12345', 'Full-Stack Enquiry', 'Testing real MySQL contact persistence.', 'Resolved', '', '2026-12-05 15:10:08', '2026-12-05 15:11:44');

-- --------------------------------------------------------

--
-- Table structure for table `equipment`
--

CREATE TABLE `equipment` (
  `id` int(10) UNSIGNED NOT NULL,
  `asset_code` varchar(30) NOT NULL,
  `category_id` int(10) UNSIGNED NOT NULL,
  `name` varchar(180) NOT NULL,
  `short_description` varchar(255) NOT NULL DEFAULT '',
  `description` text NOT NULL,
  `specifications` longtext DEFAULT NULL,
  `terms` text DEFAULT NULL,
  `rental_price_per_day` decimal(10,2) NOT NULL,
  `security_deposit` decimal(10,2) NOT NULL DEFAULT 0.00,
  `total_quantity` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `equipment_condition` enum('Excellent','Good','Fair','Needs Inspection') NOT NULL DEFAULT 'Excellent',
  `image` varchar(255) NOT NULL,
  `featured` tinyint(1) NOT NULL DEFAULT 0,
  `status` enum('Available','Unavailable','Maintenance','Inactive') NOT NULL DEFAULT 'Available',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ;

--
-- Dumping data for table `equipment`
--

INSERT INTO `equipment` (`id`, `asset_code`, `category_id`, `name`, `short_description`, `description`, `specifications`, `terms`, `rental_price_per_day`, `security_deposit`, `total_quantity`, `equipment_condition`, `image`, `featured`, `status`, `created_at`, `updated_at`) VALUES
(1, 'EQ-101', 1, 'Sony FX3 Cinema Line Full-Frame Rig', '4K 120fps full-frame cinema camera rig with 24-70mm GM II lens, XLR top handle, and dual batteries.', 'Built for commercial shoots, documentaries, and corporate productions. Includes Sony FX3 body, FE 24-70mm f/2.8 GM II lens, XLR audio handle, 2x CFexpress Type A 160GB cards, and 3x NP-FZ100 batteries in a Pelican hard case.', '{\"Sensor\":\"Full-Frame 10.2MP Exmor R CMOS\",\"Video\":\"4K UHD up to 120fps (10-bit 4:2:2)\",\"LensIncluded\":\"FE 24-70mm f/2.8 GM II\",\"Mount\":\"Sony E-Mount\",\"Weight\":\"715g (Body with battery)\",\"CaseIncluded\":\"Weather-sealed Hard Case\"}', 'Valid government ID required at pickup. Sensor and lens elements are inspected upon issue and return.', 3200.00, 8000.00, 4, 'Good', 'assets/images/eq-sony-fx3.jpg', 1, 'Available', '2026-12-05 15:02:33', '2026-12-05 15:08:34'),
(2, 'EQ-102', 1, 'Canon EOS R5 Mirrorless Pro Kit', '45MP full-frame mirrorless kit with RF 24-105mm f/4L IS USM lens and dual card slots.', 'Ideal for high-resolution commercial photography, weddings, and 8K RAW video workflows. Supplied with RF 24-105mm f/4L lens, dual LP-E6NH batteries, charger, and padded sling case.', '{\"Sensor\":\"45MP Full-Frame CMOS\",\"Video\":\"8K RAW / 4K 120fps\",\"Stabilization\":\"Up to 8-stop In-Body IS\",\"LensIncluded\":\"RF 24-105mm f/4L IS USM\",\"Storage\":\"CFexpress Type B + SD UHS-II\"}', 'Handle optics with included caps when not shooting. Any liquid or impact damage is assessed against security deposit.', 2600.00, 6500.00, 5, 'Excellent', 'assets/images/eq-canon-r5.svg', 0, 'Available', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(3, 'EQ-103', 2, 'Apple MacBook Pro 16\" M3 Max Workstation', '16-inch Liquid Retina XDR workstation with 36GB unified memory and 1TB NVMe SSD.', 'Engineered for 4K/8K video grading, software hackathons, and on-site DIT workflows. Comes wiped clean with macOS, 140W USB-C fast charger, and protective sleeve.', '{\"Processor\":\"Apple M3 Max (14-Core CPU, 30-Core GPU)\",\"Memory\":\"36GB Unified Memory\",\"Storage\":\"1TB High-Speed SSD\",\"Display\":\"16.2\\\" Liquid Retina XDR (120Hz)\",\"Ports\":\"3x Thunderbolt 4, HDMI, SDXC, MagSafe 3\"}', 'Customer must back up all project files before return; devices are securely factory-reset immediately after check-in.', 1850.00, 6000.00, 6, 'Excellent', 'assets/images/eq-macbook-pro-16.jpg', 1, 'Available', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(4, 'EQ-104', 2, 'Dell Precision 5680 Mobile Workstation', 'Intel Core i9 mobile workstation with NVIDIA RTX 3500 Ada GPU for CAD and 3D rendering.', 'Certified Windows 11 Pro workstation tailored for AutoCAD, Revit, SolidWorks, and training bootcamps. Includes 165W USB-C power adapter and carrying bag.', '{\"Processor\":\"Intel Core i9-13900H vPro\",\"Graphics\":\"NVIDIA RTX 3500 Ada (12GB GDDR6)\",\"Memory\":\"32GB LPDDR5\",\"Storage\":\"1TB PCIe Gen 4 NVMe\",\"OS\":\"Windows 11 Pro 64-bit\"}', 'Do not alter BIOS passwords or install unauthorized firmware. Return with original 165W adapter.', 1450.00, 5000.00, 8, 'Good', 'assets/images/eq-dell-precision.svg', 0, 'Available', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(5, 'EQ-105', 3, 'Epson EB-L630U 6200-Lumen Laser Projector', 'WUXGA 6,200-lumen 3LCD laser projector designed for bright conference halls and seminars.', 'Delivers sharp, high-contrast presentations even in ambient lighting without needing full room blackout. Includes 10m HDMI cable, remote control, and flight case.', '{\"Brightness\":\"6,200 ANSI Lumens (Color & White)\",\"Resolution\":\"WUXGA (1920 x 1200)\",\"LightSource\":\"Maintenance-free 20,000h Laser\",\"Connectivity\":\"2x HDMI, HDBaseT, VGA, Wireless LAN\",\"ThrowRatio\":\"1.35 - 2.20:1\"}', 'Allow 5 minutes cool-down before packing into flight case. Keep air intake vents unobstructed during operation.', 2200.00, 5000.00, 4, 'Excellent', 'assets/images/eq-epson-projector.svg', 1, 'Available', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(6, 'EQ-106', 3, 'BenQ LK936ST 4K Short-Throw Conference Projector', 'True 4K UHD 5,100-lumen short-throw laser projector for exhibitions and tight spaces.', 'Produces a 120-inch 4K image from under 2.2 meters away, eliminating presenter shadows. Ideal for trade booths, simulation rooms, and boardrooms.', '{\"Brightness\":\"5,100 ANSI Lumens\",\"Resolution\":\"4K UHD (3840 x 2160)\",\"ThrowRatio\":\"0.81 - 0.89 Short Throw\",\"LensShift\":\"Vertical ±60%, Horizontal ±23%\",\"Inputs\":\"HDMI 2.0, DisplayPort, RJ45\"}', 'Use a surge-protected power outlet. Lens cap must be fitted before transport.', 2800.00, 6000.00, 3, 'Excellent', 'assets/images/eq-benq-projector.svg', 0, 'Available', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(7, 'EQ-107', 4, 'JBL EON715 Powered PA Speaker Pair', 'Dual 15-inch 1300W active PA speakers with tripod stands, XLR cables, and Bluetooth control.', 'Complete portable sound reinforcement pair suitable for events up to 350 guests. Built-in 3-channel mixer, dbx DSP feedback suppression, and heavy-duty speaker stands included.', '{\"OutputPower\":\"1,300W Peak / 650W RMS per speaker\",\"DriverSize\":\"15-inch Woofer + 2414H Compression Driver\",\"MaxSPL\":\"128 dB\",\"Included\":\"2x Speakers, 2x Stands, 2x 10m XLR Cables\",\"Bluetooth\":\"Bluetooth 5.0 Streaming & App Control\"}', 'Keep speakers sheltered from rain or moisture. Do not drive amplifiers continuously into red clip indicators.', 2400.00, 4500.00, 5, 'Good', 'assets/images/eq-jbl-pa.svg', 1, 'Available', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(8, 'EQ-108', 4, 'Yamaha MG16XU 16-Channel Mixer & Wireless Mic Kit', '16-channel mixing console with SPX digital effects paired with 2 UHF wireless handheld mics.', 'Clean studio-grade D-PRE mic preamps, 1-knob compressors, USB audio interface, and two dual-channel UHF wireless handheld microphones with AA batteries.', '{\"Channels\":\"16 (10 Mic / 16 Line)\",\"Effects\":\"24 Built-in SPX Digital Programs\",\"WirelessMics\":\"2x UHF Handheld Transmitters + Receiver\",\"USBInterface\":\"24-bit / 192kHz 2-in/2-out\",\"PhantomPower\":\"+48V Global Switchable\"}', 'Return all microphone windscreens, receivers, and power bricks in the foam-lined road case.', 1650.00, 3500.00, 4, 'Excellent', 'assets/images/eq-yamaha-mixer.svg', 0, 'Available', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(9, 'EQ-109', 5, 'Bosch GLL 3-80 CG Green-Beam Laser Level Kit', '3x360° high-visibility green laser level with receiver, tripod, and 12V Li-ion battery.', 'Projects one horizontal and two vertical 360-degree green laser lines up to 120m diameter with receiver. Ideal for false ceilings, partition layout, and floor leveling.', '{\"LaserDiode\":\"Class 2 Green (500-540 nm)\",\"WorkingRange\":\"30m (120m with LR 7 Receiver)\",\"Accuracy\":\"±0.2 mm/m\",\"Protection\":\"IP54 Dust & Splash Proof\",\"Mount\":\"BT 150 Aluminum Tripod Included\"}', 'Lock the pendulum switch before transporting. Calibration is verified before every rental.', 950.00, 2500.00, 6, 'Excellent', 'assets/images/eq-bosch-laser.svg', 0, 'Available', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(10, 'EQ-110', 5, 'Hilti TE 1000-AVR Heavy Demolition Breaker', '26-Joule SDS-Max concrete breaker with active vibration reduction and 2 pointed chisels.', 'High-impact floor and lower-wall concrete demolition hammer featuring brushless SR motor and Active Vibration Reduction for extended operator comfort.', '{\"ImpactEnergy\":\"26 Joules\",\"FullHammerFreq\":\"1,950 impacts/minute\",\"ChuckType\":\"TE-S Polygon\",\"Weight\":\"12.5 kg\",\"Included\":\"2x Pointed Chisels, 1x Flat Chisel, Trolley Case\"}', 'Operators must wear ANSI/ISI safety goggles, ear protection, and steel-toe boots. Operate on 230V 16A supply.', 1900.00, 5000.00, 4, 'Good', 'assets/images/eq-hilti-breaker.svg', 1, 'Available', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(11, 'EQ-111', 6, 'Chauvet Pro LED Par Stage Lighting Kit & DMX', '6x RGBWA+UV LED par cans, 2 T-bar lighting stands, DMX cables, and 192-channel controller.', 'Vibrant flicker-free stage wash lighting package suited for corporate galas, college fests, and video shoots. Supports sound-active, master/slave, or full DMX control.', '{\"Fixtures\":\"6x 18x12W Hex-Color LED Par Cans\",\"Stands\":\"2x Heavy-Duty Lighting T-Bar Stands\",\"Controller\":\"192-Channel DMX512 Console\",\"Cables\":\"6x DMX Interconnect + PowerCon Links\",\"FlickerFree\":\"Yes (Camera Safe PWM)\"}', 'Ensure T-bar tripods are weighted or placed on level surfaces away from walkways.', 1800.00, 4000.00, 5, 'Excellent', 'assets/images/eq-stage-lighting.svg', 0, 'Available', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(12, 'EQ-112', 6, 'Heavy-Duty Aluminum 10x10 Canopy & Truss System', 'Commercial 3m x 3m waterproof event canopy with 4 cast-iron sandbag weights and truss arch.', 'Quick-deploy anodized aluminum frame with fire-retardant PVC canopy top and removable sidewalls for outdoor exhibitions, registration desks, and pop-up booths.', '{\"Footprint\":\"3.0m x 3.0m (10ft x 10ft)\",\"Frame\":\"40mm Hexagonal Anodized Aluminum\",\"Fabric\":\"500D Waterproof & UV-Resistant PVC\",\"Ballast\":\"4x 15kg Anchor Weights Included\",\"SetupTime\":\"Approx. 10 Minutes (2 People)\"}', 'Always secure all four legs with provided ballast weights. Dismantle canopy during winds exceeding 45 km/h.', 2100.00, 4500.00, 3, 'Good', 'assets/images/eq-canopy-truss.svg', 0, 'Available', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(13, 'EQ-113', 7, 'Makita 18V LXT Brushless Hammer Drill & Impact Combo', '18V brushless 2-tool kit with 2x 5.0Ah batteries, rapid charger, and 35-piece bit set.', 'Industrial-grade cordless drilling and fastening kit for metal, masonry, and woodwork installations. Includes XPH14 hammer drill, XDT16 impact driver, and Makpac case.', '{\"Voltage\":\"18V LXT Lithium-Ion\",\"Batteries\":\"2x 5.0Ah Packs + Rapid Optimum Charger\",\"MaxTorque\":\"141 Nm (Drill) / 180 Nm (Impact)\",\"Chuck\":\"13mm All-Metal Keyless Ratcheting\",\"Weight\":\"2.1 kg with Battery\"}', 'Use masonry bits for concrete and HSS bits for steel. Do not force stalled bits.', 750.00, 2000.00, 9, 'Excellent', 'assets/images/eq-makita-drill.svg', 1, 'Available', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(14, 'EQ-114', 7, 'DeWalt 12-Inch Sliding Compound Miter Saw', '1675W double-bevel 305mm sliding miter saw with XPS cutline LED and folding stand.', 'High-accuracy crosscutting and mitering for timber framing, exhibition carpentry, and interior fit-outs. Includes 60-tooth carbide blade and dust collection bag.', '{\"Motor\":\"1,675W / 3,800 RPM\",\"BladeDiameter\":\"305mm (12-inch) Carbide\",\"MiterCapacity\":\"50° Left / 60° Right\",\"BevelCapacity\":\"49° Left & Right\",\"StandIncluded\":\"Compact Folding Roller Stand\"}', 'Keep blade guard intact at all times. Inspect timber for nails before cutting.', 1350.00, 3500.00, 4, 'Good', 'assets/images/eq-dewalt-saw.svg', 0, 'Available', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(15, 'EQ-115', 8, 'HP LaserJet Enterprise MFP M430f Printer', 'High-speed monochrome laser print/scan/copy MFP (42 ppm) with duplex ADF and Ethernet.', 'Reliable office workhorse for temporary project offices, exam centers, and event registration hubs. Supplied with a fresh high-yield toner cartridge.', '{\"PrintSpeed\":\"Up to 42 ppm (A4)\",\"Functions\":\"Print, Scan, Copy, Duplex\",\"PaperCapacity\":\"350 Sheets Standard\",\"Connectivity\":\"Gigabit Ethernet, USB 2.0, Wi-Fi Direct\",\"Touchscreen\":\"4.3-inch Color Control Panel\"}', 'Includes 1,500 pages per rental week; excess toner billed only on bulk print jobs above 3,000 sheets.', 850.00, 2500.00, 5, 'Excellent', 'assets/images/eq-hp-printer.svg', 0, 'Available', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(16, 'EQ-116', 8, 'Poly Studio X50 All-in-One 4K Video Bar', '4K auto-framing conference camera bar with beamforming mic array and TC8 touch controller.', 'Plug-and-play Teams/Zoom boardroom bar for AGM meetings, hybrid seminars, and executive summits. Includes wall/display mount, HDMI cables, and TC8 tabletop touch panel.', '{\"Camera\":\"4K UHD, 120° FOV, 5x Digital Zoom\",\"Audio\":\"Stereo Speakers + 7.6m Mic Pickup\",\"NoiseBlock\":\"Poly NoiseBlockAI & Acoustic Fence\",\"Controller\":\"Poly TC8 PoE Touch Console\",\"Compatibility\":\"Zoom, Microsoft Teams, USB Device Mode\"}', 'Return with PoE injector, TC8 console, and HDMI cables.', 1550.00, 4000.00, 3, 'Excellent', 'assets/images/eq-poly-conference.svg', 0, 'Available', '2026-12-05 15:02:33', '2026-12-05 15:02:33');

-- --------------------------------------------------------

--
-- Table structure for table `equipment_images`
--

CREATE TABLE `equipment_images` (
  `id` int(10) UNSIGNED NOT NULL,
  `equipment_id` int(10) UNSIGNED NOT NULL,
  `image_url` varchar(255) NOT NULL,
  `sort_order` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `equipment_images`
--

INSERT INTO `equipment_images` (`id`, `equipment_id`, `image_url`, `sort_order`, `created_at`) VALUES
(1, 1, 'assets/images/eq-sony-fx3.jpg', 1, '2026-12-05 15:02:33'),
(2, 1, 'assets/images/eq-canon-r5.svg', 2, '2026-12-05 15:02:33'),
(3, 1, 'assets/images/eq-stage-lighting.svg', 3, '2026-12-05 15:02:33'),
(4, 2, 'assets/images/eq-canon-r5.svg', 1, '2026-12-05 15:02:33'),
(5, 2, 'assets/images/eq-sony-fx3.jpg', 2, '2026-12-05 15:02:33'),
(6, 3, 'assets/images/eq-macbook-pro-16.jpg', 1, '2026-12-05 15:02:33'),
(7, 3, 'assets/images/eq-dell-precision.svg', 2, '2026-12-05 15:02:33'),
(8, 4, 'assets/images/eq-dell-precision.svg', 1, '2026-12-05 15:02:33'),
(9, 5, 'assets/images/eq-epson-projector.svg', 1, '2026-12-05 15:02:33'),
(10, 5, 'assets/images/eq-benq-projector.svg', 2, '2026-12-05 15:02:33'),
(11, 6, 'assets/images/eq-benq-projector.svg', 1, '2026-12-05 15:02:33'),
(12, 7, 'assets/images/eq-jbl-pa.svg', 1, '2026-12-05 15:02:33'),
(13, 7, 'assets/images/eq-yamaha-mixer.svg', 2, '2026-12-05 15:02:33'),
(14, 8, 'assets/images/eq-yamaha-mixer.svg', 1, '2026-12-05 15:02:33'),
(15, 9, 'assets/images/eq-bosch-laser.svg', 1, '2026-12-05 15:02:33'),
(16, 10, 'assets/images/eq-hilti-breaker.svg', 1, '2026-12-05 15:02:33'),
(17, 11, 'assets/images/eq-stage-lighting.svg', 1, '2026-12-05 15:02:33'),
(18, 12, 'assets/images/eq-canopy-truss.svg', 1, '2026-12-05 15:02:33'),
(19, 13, 'assets/images/eq-makita-drill.svg', 1, '2026-12-05 15:02:33'),
(20, 14, 'assets/images/eq-dewalt-saw.svg', 1, '2026-12-05 15:02:33'),
(21, 15, 'assets/images/eq-hp-printer.svg', 1, '2026-12-05 15:02:33'),
(22, 16, 'assets/images/eq-poly-conference.svg', 1, '2026-12-05 15:02:33');

-- --------------------------------------------------------

--
-- Table structure for table `login_attempts`
--

CREATE TABLE `login_attempts` (
  `id` int(10) UNSIGNED NOT NULL,
  `email` varchar(160) NOT NULL,
  `ip_address` varchar(45) NOT NULL,
  `role` enum('customer','admin') NOT NULL,
  `attempted_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `id` int(10) UNSIGNED NOT NULL,
  `payment_reference` varchar(40) NOT NULL,
  `booking_id` int(10) UNSIGNED NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `payment_method` enum('Cash','UPI','Bank transfer') NOT NULL DEFAULT 'UPI',
  `payment_type` enum('Rental','Security Deposit','Combined','Additional Charge','Refund') NOT NULL DEFAULT 'Combined',
  `transaction_reference` varchar(100) DEFAULT NULL,
  `payment_status` enum('Pending','Partially paid','Paid','Refunded') NOT NULL DEFAULT 'Paid',
  `payment_date` date NOT NULL,
  `recorded_by` int(10) UNSIGNED DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ;

--
-- Dumping data for table `payments`
--

INSERT INTO `payments` (`id`, `payment_reference`, `booking_id`, `amount`, `payment_method`, `payment_type`, `transaction_reference`, `payment_status`, `payment_date`, `recorded_by`, `notes`, `created_at`, `updated_at`) VALUES
(1, 'PAY-2026-000001', 1, 17600.00, 'UPI', 'Combined', 'UPI-4319082211', 'Paid', '2026-11-09', NULL, 'Full rental + security deposit', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(2, 'PAY-2026-000002', 2, 30500.00, 'UPI', 'Combined', 'UPI-8823019412', 'Paid', '2026-11-13', NULL, 'Full rental + security deposit', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(3, 'PAY-2026-000003', 3, 14500.00, 'Cash', 'Combined', 'CASH-RC-003', 'Paid', '2026-11-25', NULL, 'Cash collected at warehouse pickup', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(4, 'PAY-2026-000004', 4, 16000.00, 'UPI', 'Combined', 'UPI-6712300981', 'Paid', '2026-12-03', NULL, 'UPI verified prior to dispatch', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(5, 'PAY-2026-000005', 5, 11700.00, 'UPI', 'Combined', 'UPI-9902145520', 'Paid', '2026-12-04', NULL, 'Full advance settlement', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(6, 'PAY-2026-000006', 10, 8650.00, 'Bank transfer', 'Combined', 'NEFT-77210943', 'Paid', '2026-12-04', NULL, 'Corporate NEFT transfer', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(7, 'PAY-2026-000007', 12, 8450.00, 'UPI', 'Combined', 'UPI-1129083341', 'Paid', '2026-10-19', NULL, 'Full settlement', '2026-12-05 15:02:33', '2026-12-05 15:02:33'),
(10, 'PAY-2026-000008', 25, 17600.00, 'UPI', 'Combined', 'UPI-QA-20261205', 'Paid', '2026-12-05', 1, '', '2026-12-05 15:15:39', '2026-12-05 15:15:39');

-- --------------------------------------------------------

--
-- Table structure for table `returns`
--

CREATE TABLE `returns` (
  `id` int(10) UNSIGNED NOT NULL,
  `return_reference` varchar(30) NOT NULL,
  `booking_id` int(10) UNSIGNED NOT NULL,
  `actual_return_date` date NOT NULL,
  `returned_quantity` int(10) UNSIGNED NOT NULL,
  `equipment_condition` enum('Excellent','Good','Fair','Damaged') NOT NULL DEFAULT 'Good',
  `late_days` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `late_fee` decimal(12,2) NOT NULL DEFAULT 0.00,
  `damage_fee` decimal(12,2) NOT NULL DEFAULT 0.00,
  `refundable_deposit` decimal(12,2) NOT NULL DEFAULT 0.00,
  `outstanding_due` decimal(12,2) NOT NULL DEFAULT 0.00,
  `refund_status` enum('Pending','Refunded','Adjusted','No Deposit') NOT NULL DEFAULT 'Refunded',
  `remarks` text DEFAULT NULL,
  `processed_by` int(10) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ;

--
-- Dumping data for table `returns`
--

INSERT INTO `returns` (`id`, `return_reference`, `booking_id`, `actual_return_date`, `returned_quantity`, `equipment_condition`, `late_days`, `late_fee`, `damage_fee`, `refundable_deposit`, `outstanding_due`, `refund_status`, `remarks`, `processed_by`, `created_at`) VALUES
(1, 'RET-2026-000001', 1, '2026-11-12', 1, 'Excellent', 0, 0.00, 0.00, 8000.00, 0.00, 'Refunded', 'All accessories, batteries, and CFexpress cards verified intact.', NULL, '2026-12-05 15:02:33'),
(2, 'RET-2026-000002', 2, '2026-11-19', 2, 'Good', 1, 3700.00, 0.00, 8300.00, 0.00, 'Adjusted', 'Returned 1 day late; 1 day late rental fee deducted from deposit.', NULL, '2026-12-05 15:02:33'),
(3, 'RET-2026-000003', 12, '2026-10-22', 1, 'Excellent', 0, 0.00, 0.00, 3500.00, 0.00, 'Refunded', 'Clean return with both wireless mics tested.', NULL, '2026-12-05 15:02:33'),
(6, 'RET-2026-000004', 25, '2026-12-05', 1, 'Good', 0, 0.00, 0.00, 8000.00, 0.00, 'Refunded', 'Returned in good condition - QA test', 1, '2026-12-05 15:16:03');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(10) UNSIGNED NOT NULL,
  `full_name` varchar(120) NOT NULL,
  `email` varchar(160) NOT NULL,
  `phone` varchar(25) NOT NULL,
  `address` varchar(255) NOT NULL,
  `city` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `account_status` enum('Active','Inactive') NOT NULL DEFAULT 'Active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `full_name`, `email`, `phone`, `address`, `city`, `password_hash`, `account_status`, `created_at`, `updated_at`) VALUES
(1, 'Aarav Sharma (Demo)', 'aarav.sharma@example.com', '+91 98450 11223', '42 Indiranagar 100 Feet Road', 'Bengaluru', '$2y$10$ZjXwFqaANKn4V1KGKoKQReRQJON5dJMz/L4/fLCuV6N8icM5VoKkm', 'Active', '2026-08-14 04:30:00', '2026-12-05 15:02:33'),
(2, 'Priya Nair (Demo)', 'priya.nair@example.com', '+91 98201 44556', '18 Bandra West Linking Road', 'Mumbai', '$2y$10$ZjXwFqaANKn4V1KGKoKQReRQJON5dJMz/L4/fLCuV6N8icM5VoKkm', 'Active', '2026-09-03 06:00:00', '2026-12-05 15:02:33'),
(3, 'Rohan Kulkarni (Demo)', 'rohan.k@example.com', '+91 97654 33210', '78 FC Road, Shivajinagar', 'Pune', '$2y$10$ZjXwFqaANKn4V1KGKoKQReRQJON5dJMz/L4/fLCuV6N8icM5VoKkm', 'Active', '2026-09-19 03:45:00', '2026-12-05 15:02:33'),
(4, 'Sneha Reddy (Demo)', 'sneha.reddy@example.com', '+91 99081 77889', '105 Jubilee Hills Road No. 36', 'Hyderabad', '$2y$10$ZjXwFqaANKn4V1KGKoKQReRQJON5dJMz/L4/fLCuV6N8icM5VoKkm', 'Active', '2026-10-02 08:50:00', '2026-12-05 15:02:33'),
(5, 'Vikram Malhotra (Demo)', 'vikram.m@example.com', '+91 98112 66778', '12 Connaught Place Outer Circle', 'New Delhi', '$2y$10$ZjXwFqaANKn4V1KGKoKQReRQJON5dJMz/L4/fLCuV6N8icM5VoKkm', 'Active', '2026-10-18 11:15:00', '2026-12-05 15:02:33'),
(6, 'Ananya Iyer (Demo)', 'ananya.iyer@example.com', '+91 98400 55443', '29 Anna Nagar 2nd Avenue', 'Chennai', '$2y$10$ZjXwFqaANKn4V1KGKoKQReRQJON5dJMz/L4/fLCuV6N8icM5VoKkm', 'Active', '2026-11-01 06:40:00', '2026-12-05 15:02:33'),
(7, 'Karan Patel (Demo)', 'karan.patel@example.com', '+91 98250 99887', '64 SG Highway, Bodakdev', 'Ahmedabad', '$2y$10$ZjXwFqaANKn4V1KGKoKQReRQJON5dJMz/L4/fLCuV6N8icM5VoKkm', 'Inactive', '2026-11-11 04:35:00', '2026-12-05 15:02:33'),
(8, 'Meera Menon (Demo)', 'meera.menon@example.com', '+91 94470 22334', '15 MG Road, Ernakulam', 'Kochi', '$2y$10$ZjXwFqaANKn4V1KGKoKQReRQJON5dJMz/L4/fLCuV6N8icM5VoKkm', 'Active', '2026-11-22 09:30:00', '2026-12-05 15:02:33'),
(11, 'Browser QA Customer', 'qa.browser.1796483611753@example.com', '+91 98765 54321', '45 MG Road', 'Bengaluru', '$2y$10$Hg7.hQSEAV7udnmWSoMOYujA2Oe7Gq.xak9c61T4AE4zwPoUqjdku', 'Active', '2026-12-05 15:13:34', '2026-12-05 15:13:34'),
(12, 'sriram S', 'sriram8794134@gmail.com', '+919952538080', '4/481 Fathimapuram 5th street north kattur', 'Trichy', '$2y$10$xc7SsHIEm0UANnJmfXmfZeUuG67ZZhhUqjZK83Y8PG5ZEeNcRVnJe', 'Active', '2026-12-05 15:19:17', '2026-12-05 15:19:17');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `admins`
--
ALTER TABLE `admins`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_admins_email` (`email`),
  ADD KEY `idx_admins_status` (`account_status`);

--
-- Indexes for table `bookings`
--
ALTER TABLE `bookings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_bookings_reference` (`booking_reference`),
  ADD KEY `idx_bookings_user` (`user_id`,`booking_status`),
  ADD KEY `idx_bookings_equipment_dates` (`equipment_id`,`booking_status`,`start_date`,`end_date`),
  ADD KEY `idx_bookings_status` (`booking_status`),
  ADD KEY `idx_bookings_dates` (`start_date`,`end_date`);

--
-- Indexes for table `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_categories_name` (`name`),
  ADD UNIQUE KEY `uq_categories_slug` (`slug`),
  ADD KEY `idx_categories_status` (`status`);

--
-- Indexes for table `contact_messages`
--
ALTER TABLE `contact_messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_contact_status` (`status`);

--
-- Indexes for table `equipment`
--
ALTER TABLE `equipment`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_equipment_asset_code` (`asset_code`),
  ADD KEY `idx_equipment_category` (`category_id`),
  ADD KEY `idx_equipment_status` (`status`),
  ADD KEY `idx_equipment_price` (`rental_price_per_day`);

--
-- Indexes for table `equipment_images`
--
ALTER TABLE `equipment_images`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_eq_images_equipment` (`equipment_id`);

--
-- Indexes for table `login_attempts`
--
ALTER TABLE `login_attempts`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_login_attempts_lookup` (`email`,`ip_address`,`role`,`attempted_at`);

--
-- Indexes for table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_payments_reference` (`payment_reference`),
  ADD KEY `idx_payments_booking` (`booking_id`),
  ADD KEY `idx_payments_status` (`payment_status`),
  ADD KEY `idx_payments_date` (`payment_date`),
  ADD KEY `fk_payments_admin` (`recorded_by`);

--
-- Indexes for table `returns`
--
ALTER TABLE `returns`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_returns_reference` (`return_reference`),
  ADD UNIQUE KEY `uq_returns_booking` (`booking_id`),
  ADD KEY `idx_returns_date` (`actual_return_date`),
  ADD KEY `fk_returns_admin` (`processed_by`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_users_email` (`email`),
  ADD KEY `idx_users_status` (`account_status`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `admins`
--
ALTER TABLE `admins`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `bookings`
--
ALTER TABLE `bookings`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `categories`
--
ALTER TABLE `categories`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `contact_messages`
--
ALTER TABLE `contact_messages`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `equipment`
--
ALTER TABLE `equipment`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `equipment_images`
--
ALTER TABLE `equipment_images`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=24;

--
-- AUTO_INCREMENT for table `login_attempts`
--
ALTER TABLE `login_attempts`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `payments`
--
ALTER TABLE `payments`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `returns`
--
ALTER TABLE `returns`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `bookings`
--
ALTER TABLE `bookings`
  ADD CONSTRAINT `fk_bookings_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipment` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_bookings_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON UPDATE CASCADE;

--
-- Constraints for table `equipment`
--
ALTER TABLE `equipment`
  ADD CONSTRAINT `fk_equipment_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON UPDATE CASCADE;

--
-- Constraints for table `equipment_images`
--
ALTER TABLE `equipment_images`
  ADD CONSTRAINT `fk_eq_images_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipment` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `fk_payments_admin` FOREIGN KEY (`recorded_by`) REFERENCES `admins` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_payments_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON UPDATE CASCADE;

--
-- Constraints for table `returns`
--
ALTER TABLE `returns`
  ADD CONSTRAINT `fk_returns_admin` FOREIGN KEY (`processed_by`) REFERENCES `admins` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_returns_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
