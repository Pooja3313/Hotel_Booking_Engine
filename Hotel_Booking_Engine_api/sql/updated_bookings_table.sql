-- Drop and recreate bookings table with enum for booking_source and booking_type
DROP TABLE IF EXISTS `bookings`;
CREATE TABLE IF NOT EXISTS `bookings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `customer_id` int NOT NULL,
  `hotel_id` int NOT NULL,
  `booking_number` varchar(155) NOT NULL,
  `check_in` datetime NOT NULL,
  `check_out` datetime NOT NULL,
  `total_amount` decimal(10,2) NOT NULL COMMENT 'Final amount',
  `booking_source` enum('Booking Engine') NOT NULL DEFAULT 'Booking Engine',
  `booking_type` enum('Confirm Booking','Tentative','Hold','Group Booking') NOT NULL DEFAULT 'Confirm Booking',
  `booking_status` enum('confirmed','pending','cancelled','checked_in','checked_out') NOT NULL DEFAULT 'pending' COMMENT '(''confirmed'', ''pending'', ''cancelled'', ''checked_in'', ''checked_out'')',
  `payment_status` enum('pending','paid','refunded') NOT NULL DEFAULT 'pending' COMMENT '(''pending'', ''paid'', ''refunded'')',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `booking` (`booking_number`),
  KEY `customer_id` (`customer_id`),
  KEY `hotel_id` (`hotel_id`),
  KEY `check_in` (`check_in`),
  KEY `check_out` (`check_out`),
  KEY `booking_status` (`booking_status`),
  KEY `payment_status` (`payment_status`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
