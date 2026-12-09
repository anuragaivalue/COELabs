-- ============================================================================
-- Non-Destructive Blog CMS Migration (MySQL / InnoDB)
-- Creates normalized Blog CMS tables (`blog_categories`, `blog_tags`,
-- `blog_tag_mappings`, `blog_media`, `blog_redirects`) and upgrades `blog_posts`
-- without modifying any unrelated tables (`partners`, `contact_inquiries`,
-- `userlist`, `content`, `oem`, etc.).
-- ============================================================================

CREATE TABLE IF NOT EXISTS `blog_categories` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `slug` VARCHAR(140) NOT NULL,
  `description` VARCHAR(500) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_blog_categories_name` (`name`),
  UNIQUE INDEX `uq_blog_categories_slug` (`slug`),
  INDEX `idx_blog_categories_createdAt` (`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `blog_tags` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(80) NOT NULL,
  `slug` VARCHAR(100) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_blog_tags_name` (`name`),
  UNIQUE INDEX `uq_blog_tags_slug` (`slug`),
  INDEX `idx_blog_tags_createdAt` (`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `blog_posts` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL,
  `content` LONGTEXT NOT NULL,
  `excerpt` VARCHAR(600) NULL,
  `status` ENUM('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'SCHEDULED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
  `publishedAt` DATETIME(3) NULL,
  `scheduledFor` DATETIME(3) NULL,
  `metaTitle` VARCHAR(255) NULL,
  `metaDescription` VARCHAR(500) NULL,
  `metaTags` VARCHAR(500) NULL,
  `canonicalUrl` VARCHAR(1000) NULL,
  `ogTitle` VARCHAR(255) NULL,
  `ogDescription` VARCHAR(500) NULL,
  `ogImage` VARCHAR(1000) NULL,
  `videoUrl` VARCHAR(1000) NULL,
  `featuredImage` VARCHAR(1000) NULL,
  `featuredImageAlt` VARCHAR(255) NULL,
  `authorId` INT NOT NULL,
  `categoryId` INT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_blog_posts_slug` (`slug`),
  INDEX `idx_blog_posts_authorId` (`authorId`),
  INDEX `idx_blog_posts_categoryId` (`categoryId`),
  INDEX `idx_blog_posts_status` (`status`),
  INDEX `idx_blog_posts_publishedAt` (`publishedAt`),
  INDEX `idx_blog_posts_scheduledFor` (`scheduledFor`),
  INDEX `idx_blog_posts_status_publishedAt` (`status`, `publishedAt`),
  INDEX `idx_blog_posts_createdAt` (`createdAt`),
  CONSTRAINT `fk_blog_posts_author` FOREIGN KEY (`authorId`) REFERENCES `userlist`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_blog_posts_category` FOREIGN KEY (`categoryId`) REFERENCES `blog_categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `blog_tag_mappings` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `postId` INT NOT NULL,
  `tagId` INT NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_blog_tag_mappings_post_tag` (`postId`, `tagId`),
  INDEX `idx_blog_tag_mappings_postId` (`postId`),
  INDEX `idx_blog_tag_mappings_tagId` (`tagId`),
  CONSTRAINT `fk_blog_tag_mappings_post` FOREIGN KEY (`postId`) REFERENCES `blog_posts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_blog_tag_mappings_tag` FOREIGN KEY (`tagId`) REFERENCES `blog_tags`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `blog_media` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `postId` INT NULL,
  `uploadedById` INT NOT NULL,
  `mediaType` ENUM('IMAGE', 'VIDEO') NOT NULL,
  `url` VARCHAR(1000) NOT NULL,
  `gcsPath` VARCHAR(500) NOT NULL,
  `bucket` VARCHAR(191) NOT NULL,
  `filename` VARCHAR(255) NOT NULL,
  `mimeType` VARCHAR(120) NOT NULL,
  `sizeBytes` INT NOT NULL,
  `altText` VARCHAR(255) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `idx_blog_media_postId` (`postId`),
  INDEX `idx_blog_media_uploadedById` (`uploadedById`),
  INDEX `idx_blog_media_mediaType` (`mediaType`),
  INDEX `idx_blog_media_createdAt` (`createdAt`),
  CONSTRAINT `fk_blog_media_post` FOREIGN KEY (`postId`) REFERENCES `blog_posts`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_blog_media_uploader` FOREIGN KEY (`uploadedById`) REFERENCES `userlist`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `blog_redirects` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `fromSlug` VARCHAR(255) NOT NULL,
  `toSlug` VARCHAR(255) NOT NULL,
  `statusCode` INT NOT NULL DEFAULT 301,
  `postId` INT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_blog_redirects_fromSlug` (`fromSlug`),
  INDEX `idx_blog_redirects_toSlug` (`toSlug`),
  INDEX `idx_blog_redirects_postId` (`postId`),
  CONSTRAINT `fk_blog_redirects_post` FOREIGN KEY (`postId`) REFERENCES `blog_posts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `blog_replies` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `postId` INT NOT NULL,
  `authorId` INT NOT NULL,
  `body` TEXT NOT NULL,
  `videoUrl` VARCHAR(1000) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `idx_blog_replies_postId` (`postId`),
  INDEX `idx_blog_replies_authorId` (`authorId`),
  INDEX `idx_blog_replies_createdAt` (`createdAt`),
  CONSTRAINT `fk_blog_replies_post` FOREIGN KEY (`postId`) REFERENCES `blog_posts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_blog_replies_author` FOREIGN KEY (`authorId`) REFERENCES `userlist`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
