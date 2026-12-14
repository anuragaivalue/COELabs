-- Additive, non-destructive Privacy Policy consent columns (nullable for legacy rows).
-- Safe to run once MySQL (XAMPP) is running if `npx prisma db push` has not been executed yet.

ALTER TABLE `users`
  ADD COLUMN `privacyPolicyAcceptedAt` DATETIME(3) NULL,
  ADD COLUMN `privacyPolicyVersion` VARCHAR(32) NULL;

ALTER TABLE `userlist`
  ADD COLUMN `privacyPolicyAcceptedAt` DATETIME(3) NULL,
  ADD COLUMN `privacyPolicyVersion` VARCHAR(32) NULL;

ALTER TABLE `requesteduserlist`
  ADD COLUMN `privacyPolicyAcceptedAt` DATETIME(3) NULL,
  ADD COLUMN `privacyPolicyVersion` VARCHAR(32) NULL;

ALTER TABLE `oem_onboardings`
  ADD COLUMN `privacyPolicyAcceptedAt` DATETIME(3) NULL,
  ADD COLUMN `privacyPolicyVersion` VARCHAR(32) NULL;
