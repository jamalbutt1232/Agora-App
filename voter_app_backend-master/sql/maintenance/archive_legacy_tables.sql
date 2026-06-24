-- =============================================================================
-- archive_legacy_tables.sql
-- Creates backup copies of ORPHAN tables before any drop.
--
-- SAFETY:
--   - Does NOT drop anything.
--   - Only archives tables listed below (not used by backend Python).
--   - Skips tables that do not exist.
--   - Run inspect_schema_usage.sql first and review output.
--
-- Usage (LOCAL DEV ONLY until you confirm production audit):
--   mysql -u root -p voterApp < sql/maintenance/archive_legacy_tables.sql
--
-- Replace YYYYMMDD with today's date before running, or use the @suffix variable.
-- =============================================================================

USE voterApp;

SET @suffix = DATE_FORMAT(NOW(), '%Y%m%d');

-- Helper: archive if source table exists and backup does not yet exist.
-- notificationLogs — abandoned design (weekKey dedupe); backend uses notificationLog
SET @src = 'notificationLogs';
SET @bak = CONCAT('legacy_notificationLogs_backup_', @suffix);
SET @sql = (
  SELECT IF(
    EXISTS (SELECT 1 FROM information_schema.TABLES
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @src AND TABLE_TYPE = 'BASE TABLE')
    AND NOT EXISTS (SELECT 1 FROM information_schema.TABLES
                    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @bak),
    CONCAT('CREATE TABLE `', @bak, '` AS SELECT * FROM `', @src, '`'),
    'SELECT ''skip notificationLogs'' AS info'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- notificationTokens — abandoned; backend uses userDeviceToken (expoPushToken)
SET @src = 'notificationTokens';
SET @bak = CONCAT('legacy_notificationTokens_backup_', @suffix);
SET @sql = (
  SELECT IF(
    EXISTS (SELECT 1 FROM information_schema.TABLES
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @src AND TABLE_TYPE = 'BASE TABLE')
    AND NOT EXISTS (SELECT 1 FROM information_schema.TABLES
                    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @bak),
    CONCAT('CREATE TABLE `', @bak, '` AS SELECT * FROM `', @src, '`'),
    'SELECT ''skip notificationTokens'' AS info'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- notificationPreferences — abandoned; backend uses userNotificationPreference
SET @src = 'notificationPreferences';
SET @bak = CONCAT('legacy_notificationPreferences_backup_', @suffix);
SET @sql = (
  SELECT IF(
    EXISTS (SELECT 1 FROM information_schema.TABLES
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @src AND TABLE_TYPE = 'BASE TABLE')
    AND NOT EXISTS (SELECT 1 FROM information_schema.TABLES
                    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @bak),
    CONCAT('CREATE TABLE `', @bak, '` AS SELECT * FROM `', @src, '`'),
    'SELECT ''skip notificationPreferences'' AS info'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- consultationModerationHistory — abandoned; backend uses consultationStatusHistory
SET @src = 'consultationModerationHistory';
SET @bak = CONCAT('legacy_consultationModerationHistory_backup_', @suffix);
SET @sql = (
  SELECT IF(
    EXISTS (SELECT 1 FROM information_schema.TABLES
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @src AND TABLE_TYPE = 'BASE TABLE')
    AND NOT EXISTS (SELECT 1 FROM information_schema.TABLES
                    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @bak),
    CONCAT('CREATE TABLE `', @bak, '` AS SELECT * FROM `', @src, '`'),
    'SELECT ''skip consultationModerationHistory'' AS info'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- userConsentHistory — never wired; GDPR consent lives on users.* columns
SET @src = 'userConsentHistory';
SET @bak = CONCAT('legacy_userConsentHistory_backup_', @suffix);
SET @sql = (
  SELECT IF(
    EXISTS (SELECT 1 FROM information_schema.TABLES
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @src AND TABLE_TYPE = 'BASE TABLE')
    AND NOT EXISTS (SELECT 1 FROM information_schema.TABLES
                    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @bak),
    CONCAT('CREATE TABLE `', @bak, '` AS SELECT * FROM `', @src, '`'),
    'SELECT ''skip userConsentHistory'' AS info'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Optional: lowercase-only duplicate ballotfavourites on Linux if BOTH exist alongside ballotFavourites.
-- On Windows (lower_case_table_names=1) ballotFavourites and ballotfavourites are the SAME table — skip.
SET @sql = (
  SELECT IF(
    @@lower_case_table_names = 0
    AND EXISTS (SELECT 1 FROM information_schema.TABLES
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ballotfavourites')
    AND EXISTS (SELECT 1 FROM information_schema.TABLES
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ballotFavourites')
    AND NOT EXISTS (SELECT 1 FROM information_schema.TABLES
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = CONCAT('legacy_ballotfavourites_backup_', @suffix)),
    CONCAT('CREATE TABLE legacy_ballotfavourites_backup_', @suffix,
           ' AS SELECT * FROM ballotfavourites'),
    'SELECT ''skip ballotfavourites (not a separate table on this server)'' AS info'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SELECT CONCAT('Archive pass complete. Suffix: ', @suffix) AS result;
SELECT TABLE_NAME, TABLE_ROWS
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME LIKE 'legacy_%_backup_%'
ORDER BY TABLE_NAME;
