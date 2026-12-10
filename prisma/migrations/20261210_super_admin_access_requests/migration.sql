-- Non-destructive additive migration for Super-Admin Access Requests workflow
-- Keeps `requesteduserlist` and all existing tables completely untouched.

CREATE TABLE IF NOT EXISTS `super_admin_access_requests` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `requesterUserId` INT NOT NULL,
  `requesterName` VARCHAR(191) NOT NULL,
  `requesterEmail` VARCHAR(191) NOT NULL,
  `currentRole` VARCHAR(80) NOT NULL DEFAULT 'admin',
  `reason` TEXT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'Pending',
  `reviewedByUserId` INT NULL,
  `reviewedByName` VARCHAR(191) NULL,
  `reviewedByEmail` VARCHAR(191) NULL,
  `reviewNote` VARCHAR(500) NULL,
  `requestedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `reviewedAt` DATETIME(3) NULL,
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `idx_sa_req_requesterUserId` (`requesterUserId`),
  INDEX `idx_sa_req_status` (`status`),
  INDEX `idx_sa_req_requestedAt` (`requestedAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
