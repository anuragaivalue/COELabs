-- Non-destructive additive migration for OEM Onboarding intake & review workflow
-- Leaves existing `oem`, `partners`, and all other tables completely untouched.

CREATE TABLE IF NOT EXISTS `oem_onboardings` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `oemName` VARCHAR(191) NOT NULL,
  `contactEmail` VARCHAR(191) NULL,
  `logoUrl` VARCHAR(1000) NULL,
  `logoFilename` VARCHAR(255) NULL,
  `logoGcsPath` VARCHAR(500) NULL,
  `details` TEXT NOT NULL,
  `documentation` JSON NULL,
  `demoLinks` JSON NULL,
  `comments` TEXT NULL,
  `requests` TEXT NULL,
  `status` ENUM('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  `adminNote` TEXT NULL,
  `submittedById` INT NULL,
  `submittedBy` VARCHAR(191) NULL,
  `reviewedById` INT NULL,
  `reviewedByName` VARCHAR(191) NULL,
  `reviewedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `idx_oem_onboarding_status` (`status`),
  INDEX `idx_oem_onboarding_createdAt` (`createdAt`),
  INDEX `idx_oem_onboarding_submittedById` (`submittedById`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
