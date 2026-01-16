-- --------------------------------------------------------
-- Host:                         127.0.0.1
-- Server version:               8.0.30 - MySQL Community Server - GPL
-- Server OS:                    Win64
-- HeidiSQL Version:             12.1.0.6537
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;


-- Dumping database structure for webportfolio_db
CREATE DATABASE IF NOT EXISTS `webportfolio_db` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;
USE `webportfolio_db`;

-- Dumping structure for table webportfolio_db.admin_sessions
CREATE TABLE IF NOT EXISTS `admin_sessions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `session_token` varchar(255) NOT NULL,
  `expires_at` timestamp NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `session_token` (`session_token`),
  KEY `idx_session_token` (`session_token`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_expires_at` (`expires_at`),
  CONSTRAINT `admin_sessions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=101 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Data exporting was unselected.

-- Dumping structure for table webportfolio_db.categories
CREATE TABLE IF NOT EXISTS `categories` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL,
  `slug` varchar(255) NOT NULL DEFAULT 'UNIQUE',
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci,
  `color` varchar(7) DEFAULT '#00ffff',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  KEY `idx_category_slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Data exporting was unselected.

-- Dumping structure for table webportfolio_db.contact_messages
CREATE TABLE IF NOT EXISTS `contact_messages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `subject` varchar(255) DEFAULT NULL,
  `message` text NOT NULL,
  `is_read` tinyint(1) DEFAULT '0',
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_read_status` (`is_read`),
  KEY `idx_created_date` (`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Data exporting was unselected.

-- Dumping structure for table webportfolio_db.projects
CREATE TABLE IF NOT EXISTS `projects` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `description` text NOT NULL,
  `long_description` text,
  `featured_image` varchar(500) DEFAULT NULL,
  `github_url` varchar(500) DEFAULT NULL,
  `live_url` varchar(500) DEFAULT NULL,
  `project_order` int DEFAULT '0',
  `is_featured` tinyint(1) DEFAULT '0',
  `is_published` tinyint(1) DEFAULT '1',
  `category_id` int DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`),
  KEY `category_id` (`category_id`),
  KEY `idx_project_order` (`project_order`),
  KEY `idx_featured` (`is_featured`),
  KEY `idx_published` (`is_published`),
  KEY `idx_slug` (`slug`),
  CONSTRAINT `projects_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Data exporting was unselected.

-- Dumping structure for view webportfolio_db.projects_with_technologies
-- Creating temporary table to overcome VIEW dependency errors
CREATE TABLE `projects_with_technologies` (
	`id` INT(10) NOT NULL,
	`title` VARCHAR(255) NOT NULL COLLATE 'utf8mb4_0900_ai_ci',
	`slug` VARCHAR(255) NOT NULL COLLATE 'utf8mb4_0900_ai_ci',
	`description` TEXT NOT NULL COLLATE 'utf8mb4_0900_ai_ci',
	`long_description` TEXT NULL COLLATE 'utf8mb4_0900_ai_ci',
	`featured_image` VARCHAR(500) NULL COLLATE 'utf8mb4_0900_ai_ci',
	`github_url` VARCHAR(500) NULL COLLATE 'utf8mb4_0900_ai_ci',
	`live_url` VARCHAR(500) NULL COLLATE 'utf8mb4_0900_ai_ci',
	`project_order` INT(10) NULL,
	`is_featured` TINYINT(1) NULL,
	`is_published` TINYINT(1) NULL,
	`category_id` INT(10) NULL,
	`category_name` VARCHAR(50) NULL COLLATE 'utf8mb4_0900_ai_ci',
	`category_color` VARCHAR(7) NULL COLLATE 'utf8mb4_0900_ai_ci',
	`created_at` TIMESTAMP NULL,
	`updated_at` TIMESTAMP NULL,
	`technologies` TEXT NULL COLLATE 'utf8mb4_0900_ai_ci'
) ENGINE=MyISAM;

-- Dumping structure for table webportfolio_db.project_analytics
CREATE TABLE IF NOT EXISTS `project_analytics` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text,
  `referrer` varchar(500) DEFAULT NULL,
  `viewed_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_project_views` (`project_id`,`viewed_at`),
  KEY `idx_view_date` (`viewed_at`),
  CONSTRAINT `project_analytics_ibfk_1` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=145 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Data exporting was unselected.

-- Dumping structure for table webportfolio_db.project_images
CREATE TABLE IF NOT EXISTS `project_images` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `image_url` varchar(500) NOT NULL,
  `alt_text` varchar(255) DEFAULT NULL,
  `is_primary` tinyint(1) DEFAULT '0',
  `display_order` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_project_order` (`project_id`,`display_order`),
  CONSTRAINT `project_images_ibfk_1` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Data exporting was unselected.

-- Dumping structure for view webportfolio_db.project_statistics
-- Creating temporary table to overcome VIEW dependency errors
CREATE TABLE `project_statistics` (
	`id` INT(10) NOT NULL,
	`title` VARCHAR(255) NOT NULL COLLATE 'utf8mb4_0900_ai_ci',
	`view_count` BIGINT(19) NOT NULL,
	`last_viewed` TIMESTAMP NULL,
	`created_at` TIMESTAMP NULL
) ENGINE=MyISAM;

-- Dumping structure for table webportfolio_db.project_technologies
CREATE TABLE IF NOT EXISTS `project_technologies` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `technology_id` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_project_tech` (`project_id`,`technology_id`),
  KEY `technology_id` (`technology_id`),
  CONSTRAINT `project_technologies_ibfk_1` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  CONSTRAINT `project_technologies_ibfk_2` FOREIGN KEY (`technology_id`) REFERENCES `technologies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=509 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Data exporting was unselected.

-- Dumping structure for table webportfolio_db.site_settings
CREATE TABLE IF NOT EXISTS `site_settings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `setting_key` varchar(100) NOT NULL,
  `setting_value` text,
  `setting_type` varchar(20) DEFAULT 'text',
  `description` text,
  `is_public` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `setting_key` (`setting_key`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Data exporting
INSERT INTO `site_settings` (`id`, `setting_key`, `setting_value`, `setting_type`, `description`, `is_public`, `created_at`, `updated_at`) VALUES
	(1, 'site_title', 'WEB PORTFOLIO', 'text', 'Website title', 1, '2025-10-14 18:50:33', '2025-10-14 18:50:33'),
	(2, 'site_description', 'Full Stack Developer', 'text', 'Site description', 1, '2025-10-14 18:50:33', '2025-10-14 18:50:33'),
	(3, 'contact_email', 'contact@mail.com', 'email', 'Contact email address', 1, '2025-10-14 18:50:33', '2025-10-14 18:50:33'),
	(4, 'github_url', 'https://github.com/username', 'url', 'GitHub profile URL', 1, '2025-10-14 18:50:33', '2025-10-14 18:50:33'),
	(5, 'linkedin_url', 'https://linkedin.com/in/username', 'url', 'LinkedIn profile URL', 1, '2025-10-14 18:50:33', '2025-10-14 18:50:33'),
	(6, 'twitter_url', 'https://twitter.com/username', 'url', 'Twitter profile URL', 1, '2025-10-14 18:50:33', '2025-10-14 18:50:33'),
	(7, 'about_text', 'I\'m a passionate full-stack developer who creates immersive digital experiences. I blend cutting-edge technology with creative design to build applications that not only function flawlessly but also captivate and inspire users.', 'textarea', 'About section text', 1, '2025-10-14 18:50:33', '2025-10-14 18:50:33'),
	(8, 'hero_title', 'Welcome to My Digital Universe', 'text', 'Hero section title', 1, '2025-10-14 18:50:33', '2025-10-14 18:50:33'),
	(9, 'hero_subtitle', 'Full Stack Developer', 'text', 'Hero section subtitle', 1, '2025-10-14 18:50:33', '2025-10-14 18:50:33'),
	(10, 'theme_primary_color', '#00ffff', 'color', 'Primary theme color', 1, '2025-10-14 18:50:33', '2025-10-14 18:50:33'),
	(11, 'theme_secondary_color', '#ff00ff', 'color', 'Secondary theme color', 1, '2025-10-14 18:50:33', '2025-10-14 18:50:33'),
	(12, 'theme_accent_color', '#ffff00', 'color', 'Accent theme color', 1, '2025-10-14 18:50:33', '2025-10-14 18:50:33'),
	(13, 'google_analytics_id', '', 'text', 'Google Analytics tracking ID', 0, '2025-10-14 18:50:33', '2025-10-14 18:50:33'),
	(14, 'maintenance_mode', 'false', 'boolean', 'Enable maintenance mode', 0, '2025-10-14 18:50:33', '2025-10-14 18:50:33');

-- Dumping structure for table webportfolio_db.skills
CREATE TABLE IF NOT EXISTS `skills` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `icon` varchar(100) DEFAULT NULL,
  `proficiency_level` int DEFAULT '3' COMMENT '1-5 scale',
  `category` varchar(50) DEFAULT 'technical',
  `display_order` int DEFAULT '0',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_category` (`category`),
  KEY `idx_display_order` (`display_order`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Data exporting was unselected.

-- Dumping structure for table webportfolio_db.technologies
CREATE TABLE IF NOT EXISTS `technologies` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `icon` varchar(100) DEFAULT NULL,
  `category` varchar(50) DEFAULT 'technology',
  `proficiency_level` int DEFAULT '3' COMMENT '1-5 scale',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Data exporting was unselected.

-- Dumping structure for table webportfolio_db.users
CREATE TABLE IF NOT EXISTS `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(50) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `full_name` varchar(100) DEFAULT NULL,
  `role` enum('admin','editor','viewer') DEFAULT 'editor',
  `is_active` tinyint(1) DEFAULT '1',
  `last_login` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_username` (`username`),
  KEY `idx_email` (`email`),
  KEY `idx_role` (`role`),
  KEY `idx_active` (`is_active`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Data exporting was unselected.

-- Dumping structure for view webportfolio_db.projects_with_technologies
-- Removing temporary table and create final VIEW structure
DROP TABLE IF EXISTS `projects_with_technologies`;
CREATE ALGORITHM=UNDEFINED SQL SECURITY DEFINER VIEW `projects_with_technologies` AS select `p`.`id` AS `id`,`p`.`title` AS `title`,`p`.`slug` AS `slug`,`p`.`description` AS `description`,`p`.`long_description` AS `long_description`,`p`.`featured_image` AS `featured_image`,`p`.`github_url` AS `github_url`,`p`.`live_url` AS `live_url`,`p`.`project_order` AS `project_order`,`p`.`is_featured` AS `is_featured`,`p`.`is_published` AS `is_published`,`p`.`category_id` AS `category_id`,`c`.`name` AS `category_name`,`c`.`color` AS `category_color`,`p`.`created_at` AS `created_at`,`p`.`updated_at` AS `updated_at`,group_concat(distinct `t`.`name` order by `t`.`name` ASC separator ', ') AS `technologies` from (((`projects` `p` left join `categories` `c` on((`p`.`category_id` = `c`.`id`))) left join `project_technologies` `pt` on((`p`.`id` = `pt`.`project_id`))) left join `technologies` `t` on((`pt`.`technology_id` = `t`.`id`))) where (`p`.`is_published` = true) group by `p`.`id`,`p`.`title`,`p`.`slug`,`p`.`description`,`p`.`long_description`,`p`.`featured_image`,`p`.`github_url`,`p`.`live_url`,`p`.`project_order`,`p`.`is_featured`,`p`.`is_published`,`p`.`category_id`,`c`.`name`,`c`.`color`,`p`.`created_at`,`p`.`updated_at`;

-- Dumping structure for view webportfolio_db.project_statistics
-- Removing temporary table and create final VIEW structure
DROP TABLE IF EXISTS `project_statistics`;
CREATE ALGORITHM=UNDEFINED SQL SECURITY DEFINER VIEW `project_statistics` AS select `p`.`id` AS `id`,`p`.`title` AS `title`,count(`pa`.`id`) AS `view_count`,max(`pa`.`viewed_at`) AS `last_viewed`,`p`.`created_at` AS `created_at` from (`projects` `p` left join `project_analytics` `pa` on((`p`.`id` = `pa`.`project_id`))) group by `p`.`id`,`p`.`title`,`p`.`created_at`;

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
