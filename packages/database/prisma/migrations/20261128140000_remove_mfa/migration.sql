-- Remove the retired second-factor credentials without changing accounts or sessions.
ALTER TABLE "User"
  DROP COLUMN "mfaEnabled",
  DROP COLUMN "mfaSecretEncrypted",
  DROP COLUMN "recoveryCodeHashes";

UPDATE "Role"
SET "description" = 'Toàn quyền hệ thống; tài khoản quản trị được giới hạn.'
WHERE "code" = 'SUPER_ADMIN'
  AND "description" = 'Toàn quyền hệ thống; tài khoản giới hạn và bắt buộc MFA.';
