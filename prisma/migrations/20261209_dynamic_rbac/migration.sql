-- Non-destructive additive migration for Dynamic Role-Based Access Control (RBAC)
-- Safe for existing `userlist` records and unrelated tables.

CREATE TABLE IF NOT EXISTS `roles` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(80) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `description` VARCHAR(500) NULL,
  `isSystem` BOOLEAN NOT NULL DEFAULT false,
  `isSuperAdmin` BOOLEAN NOT NULL DEFAULT false,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `defaultLandingPath` VARCHAR(255) NOT NULL DEFAULT '/dashboard/user',
  `createdById` INT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_roles_slug` (`slug`),
  INDEX `idx_roles_isActive` (`isActive`),
  INDEX `idx_roles_createdById` (`createdById`),
  CONSTRAINT `fk_roles_createdById`
    FOREIGN KEY (`createdById`) REFERENCES `userlist`(`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `role_page_access` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `roleId` INT NOT NULL,
  `pageKey` VARCHAR(120) NOT NULL,
  `routePath` VARCHAR(255) NOT NULL,
  `canAccess` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_role_page_access_role_page` (`roleId`, `pageKey`),
  INDEX `idx_role_page_access_roleId` (`roleId`),
  INDEX `idx_role_page_access_pageKey` (`pageKey`),
  CONSTRAINT `fk_role_page_access_roleId`
    FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
