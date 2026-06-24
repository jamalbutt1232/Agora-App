-- =============================================================================
-- drop_confirmed_legacy_tables.sql
-- DANGER: Drops ORPHAN tables only — after manual confirmation.
--
-- PREREQUISITES (all required):
--   1. Ran inspect_schema_usage.sql and reviewed output.
--   2. Ran archive_legacy_tables.sql successfully (backup tables exist).
--   3. Confirmed each target table has 0 rows OR data was migrated.
--   4. Confirmed backend tests pass (pytest week5/week6).
--   5. On production: verify @@lower_case_table_names = 0 and canonical camelCase tables exist.
--
-- DO NOT RUN on production without a full mysqldump backup.
--
-- Tables dropped (never referenced in logic/*.py):
--   notificationLogs      → duplicate design of notificationLog
--   notificationTokens    → duplicate of userDeviceToken
--   notificationPreferences → duplicate of userNotificationPreference
--   consultationModerationHistory → duplicate of consultationStatusHistory
--   userConsentHistory    → GDPR audit never implemented; consent on users.*
--
-- NEVER dropped by this script:
--   politicianAccount, publicFigure, notificationLog, userDeviceToken,
--   userNotificationPreference, consultationStatusHistory, ballotFavourites,
--   premiumSubscription, politicianPremiumSubscription
-- =============================================================================

USE voterApp;

-- Abort if canonical notificationLog is missing (misconfigured DB)
SET @abort := (
  SELECT COUNT(*) = 0 FROM information_schema.TABLES
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notificationLog'
);
SET @sql := IF(@abort,
  'SIGNAL SQLSTATE ''45000'' SET MESSAGE_TEXT = ''ABORT: notificationLog missing — wrong database?''',
  'SELECT ''precheck ok'' AS status');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Only drop when table exists AND row count is 0 (safety guard)
-- notificationLogs
SET @cnt := IFNULL((SELECT TABLE_ROWS FROM information_schema.TABLES
                    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notificationLogs'), -1);
SET @sql := IF(@cnt = 0,
  'DROP TABLE IF EXISTS notificationLogs',
  CONCAT('SELECT ''SKIP notificationLogs: rows='', @cnt) AS warn'));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- notificationTokens
SET @cnt := IFNULL((SELECT TABLE_ROWS FROM information_schema.TABLES
                    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notificationTokens'), -1);
SET @sql := IF(@cnt = 0,
  'DROP TABLE IF EXISTS notificationTokens',
  CONCAT('SELECT ''SKIP notificationTokens: rows='', @cnt) AS warn'));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- notificationPreferences
SET @cnt := IFNULL((SELECT TABLE_ROWS FROM information_schema.TABLES
                    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notificationPreferences'), -1);
SET @sql := IF(@cnt = 0,
  'DROP TABLE IF EXISTS notificationPreferences',
  CONCAT('SELECT ''SKIP notificationPreferences: rows='', @cnt) AS warn'));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- consultationModerationHistory
SET @cnt := IFNULL((SELECT TABLE_ROWS FROM information_schema.TABLES
                    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'consultationModerationHistory'), -1);
SET @sql := IF(@cnt = 0,
  'DROP TABLE IF EXISTS consultationModerationHistory',
  CONCAT('SELECT ''SKIP consultationModerationHistory: rows='', @cnt) AS warn'));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- userConsentHistory
SET @cnt := IFNULL((SELECT TABLE_ROWS FROM information_schema.TABLES
                    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'userConsentHistory'), -1);
SET @sql := IF(@cnt = 0,
  'DROP TABLE IF EXISTS userConsentHistory',
  CONCAT('SELECT ''SKIP userConsentHistory: rows='', @cnt) AS warn'));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ballotfavourites lowercase duplicate — ONLY on Linux when separate from ballotFavourites
SET @sql := (
  SELECT IF(
    @@lower_case_table_names = 0
    AND EXISTS (SELECT 1 FROM information_schema.TABLES
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ballotfavourites')
    AND EXISTS (SELECT 1 FROM information_schema.TABLES
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ballotFavourites')
    AND (SELECT COUNT(*) FROM ballotfavourites) = 0,
    'DROP TABLE IF EXISTS ballotfavourites',
    'SELECT ''SKIP ballotfavourites (not applicable or has data)'' AS info'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SELECT 'Drop pass complete. Re-run inspect_schema_usage.sql to verify.' AS result;
