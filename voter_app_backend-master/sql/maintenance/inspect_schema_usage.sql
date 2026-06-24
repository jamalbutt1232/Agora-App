-- =============================================================================
-- inspect_schema_usage.sql
-- Read-only schema audit for voterApp (local dev + production pre-cleanup).
-- Run: mysql -u root -p voterApp < sql/maintenance/inspect_schema_usage.sql
-- Does NOT modify data.
-- =============================================================================

USE voterApp;

SELECT '=== SERVER / CASE SENSITIVITY ===' AS section;
SELECT @@version AS mysql_version,
       @@lower_case_table_names AS lower_case_table_names,
       CASE @@lower_case_table_names
         WHEN 0 THEN 'Linux default — table names are CASE-SENSITIVE'
         WHEN 1 THEN 'Windows default — names stored lowercase, case-insensitive'
         WHEN 2 THEN 'Mixed — stored as declared, compared lowercase'
       END AS case_note;

SELECT '=== ALL TABLES AND VIEWS ===' AS section;
SELECT TABLE_NAME, TABLE_TYPE, ENGINE, TABLE_ROWS,
       ROUND((DATA_LENGTH + INDEX_LENGTH) / 1024, 1) AS total_kb
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
ORDER BY TABLE_TYPE, TABLE_NAME;

-- ---------------------------------------------------------------------------
-- Canonical names expected by backend (camelCase — required on Linux VPS)
-- See sql/migrations/013_milestone5_schema_alignment.sql
-- ---------------------------------------------------------------------------
SELECT '=== CANONICAL TABLES (backend expects these exact names on Linux) ===' AS section;
SELECT t.expected_name,
       CASE WHEN i.TABLE_NAME IS NOT NULL THEN 'EXISTS' ELSE 'MISSING' END AS status,
       i.TABLE_ROWS AS approx_rows
FROM (
  SELECT 'admins' AS expected_name UNION ALL
  SELECT 'ballot' UNION ALL SELECT 'ballotFavourites' UNION ALL
  SELECT 'ballotLocation' UNION ALL SELECT 'ballotOption' UNION ALL SELECT 'ballotVote' UNION ALL
  SELECT 'city' UNION ALL SELECT 'complaints' UNION ALL
  SELECT 'consultationStatusHistory' UNION ALL
  SELECT 'notificationLog' UNION ALL
  SELECT 'politicianAccount' UNION ALL SELECT 'politicianPremiumSubscription' UNION ALL
  SELECT 'politicianStatusHistory' UNION ALL SELECT 'premiumSubscription' UNION ALL
  SELECT 'province' UNION ALL SELECT 'publicFigure' UNION ALL
  SELECT 'publicFigureFavourites' UNION ALL SELECT 'publicFigureVotes' UNION ALL
  SELECT 'publicFigureVotingHistory' UNION ALL SELECT 'suggestions' UNION ALL
  SELECT 'surveyTopic' UNION ALL SELECT 'userDeviceToken' UNION ALL
  SELECT 'userNotificationPreference' UNION ALL SELECT 'users' UNION ALL
  SELECT 'voteHistory'
) t
LEFT JOIN information_schema.TABLES i
  ON i.TABLE_SCHEMA = DATABASE()
 AND i.TABLE_NAME = t.expected_name
 AND i.TABLE_TYPE = 'BASE TABLE'
ORDER BY status DESC, t.expected_name;

-- ---------------------------------------------------------------------------
-- Orphan / legacy table names (NOT referenced in backend Python)
-- ---------------------------------------------------------------------------
SELECT '=== ORPHAN / LEGACY TABLE NAMES (should not exist on production) ===' AS section;
SELECT t.orphan_name,
       CASE WHEN i.TABLE_NAME IS NOT NULL THEN 'PRESENT' ELSE 'absent' END AS status,
       COALESCE(i.TABLE_ROWS, 0) AS approx_rows
FROM (
  SELECT 'ballotfavourites' AS orphan_name UNION ALL
  SELECT 'notificationTokens' UNION ALL SELECT 'notificationtokens' UNION ALL
  SELECT 'notificationPreferences' UNION ALL SELECT 'notificationpreferences' UNION ALL
  SELECT 'notificationLogs' UNION ALL SELECT 'notificationlogs' UNION ALL
  SELECT 'consultationModerationHistory' UNION ALL SELECT 'consultationmoderationhistory' UNION ALL
  SELECT 'userConsentHistory' UNION ALL SELECT 'userconsenthistory'
) t
LEFT JOIN information_schema.TABLES i
  ON i.TABLE_SCHEMA = DATABASE()
 AND LOWER(i.TABLE_NAME) = LOWER(t.orphan_name)
 AND i.TABLE_TYPE = 'BASE TABLE'
ORDER BY status DESC, t.orphan_name;

-- ---------------------------------------------------------------------------
-- Side-by-side: canonical vs orphan notification/consultation/GDPR pairs
-- ---------------------------------------------------------------------------
SELECT '=== ROW COUNTS: CANONICAL vs ORPHAN PAIRS ===' AS section;

-- notificationLog (canonical) vs notificationLogs (orphan)
SELECT 'notificationLog' AS tbl,
       (SELECT COUNT(*) FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notificationLog') AS table_exists,
       (SELECT COUNT(*) FROM notificationLog) AS row_count
UNION ALL
SELECT 'notificationLogs',
       (SELECT COUNT(*) FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notificationLogs'),
       IFNULL((SELECT COUNT(*) FROM notificationLogs), -1);

SELECT 'userDeviceToken' AS tbl,
       (SELECT COUNT(*) FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'userDeviceToken') AS table_exists,
       (SELECT COUNT(*) FROM userDeviceToken) AS row_count
UNION ALL
SELECT 'notificationTokens',
       (SELECT COUNT(*) FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notificationTokens'),
       IFNULL((SELECT COUNT(*) FROM notificationTokens), -1);

SELECT 'userNotificationPreference' AS tbl,
       (SELECT COUNT(*) FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'userNotificationPreference') AS table_exists,
       (SELECT COUNT(*) FROM userNotificationPreference) AS row_count
UNION ALL
SELECT 'notificationPreferences',
       (SELECT COUNT(*) FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notificationPreferences'),
       IFNULL((SELECT COUNT(*) FROM notificationPreferences), -1);

SELECT 'consultationStatusHistory' AS tbl,
       (SELECT COUNT(*) FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'consultationStatusHistory') AS table_exists,
       (SELECT COUNT(*) FROM consultationStatusHistory) AS row_count
UNION ALL
SELECT 'consultationModerationHistory',
       (SELECT COUNT(*) FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'consultationModerationHistory'),
       IFNULL((SELECT COUNT(*) FROM consultationModerationHistory), -1);

SELECT 'users (GDPR columns)' AS tbl,
       1 AS table_exists,
       (SELECT COUNT(*) FROM users WHERE privacyAccepted = 1) AS row_count
UNION ALL
SELECT 'userConsentHistory',
       (SELECT COUNT(*) FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'userConsentHistory'),
       IFNULL((SELECT COUNT(*) FROM userConsentHistory), -1);

-- ---------------------------------------------------------------------------
-- Politician model integrity
-- ---------------------------------------------------------------------------
SELECT '=== POLITICIAN MODEL INTEGRITY ===' AS section;
SELECT COUNT(*) AS politician_accounts FROM politicianAccount;
SELECT COUNT(*) AS public_figures FROM publicFigure;
SELECT COUNT(*) AS linked_figure_on_account
FROM politicianAccount WHERE figureID IS NOT NULL;
SELECT COUNT(*) AS verified_politicians
FROM politicianAccount WHERE accountStatus = 'verified';
SELECT COUNT(*) AS figures_with_politicianID
FROM publicFigure WHERE politicianID IS NOT NULL;
SELECT COUNT(*) AS status_history_rows FROM politicianStatusHistory;
SELECT COUNT(*) AS premium_sub_rows FROM politicianPremiumSubscription;

-- ---------------------------------------------------------------------------
-- Empty tables (candidates for review — not auto-drop)
-- ---------------------------------------------------------------------------
SELECT '=== EMPTY BASE TABLES (TABLE_ROWS = 0) ===' AS section;
SELECT TABLE_NAME, TABLE_ROWS
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_TYPE = 'BASE TABLE'
  AND TABLE_ROWS = 0
ORDER BY TABLE_NAME;

-- ---------------------------------------------------------------------------
-- Foreign keys
-- ---------------------------------------------------------------------------
SELECT '=== FOREIGN KEYS ===' AS section;
SELECT CONSTRAINT_NAME, TABLE_NAME, COLUMN_NAME,
       REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME;

-- ---------------------------------------------------------------------------
-- Compatibility views
-- ---------------------------------------------------------------------------
SELECT '=== COMPATIBILITY VIEWS (read-only aliases over ballot/ballotVote) ===' AS section;
SELECT TABLE_NAME AS view_name
FROM information_schema.VIEWS
WHERE TABLE_SCHEMA = DATABASE()
ORDER BY TABLE_NAME;

SELECT '=== GDPR COLUMNS ON users ===' AS section;
SHOW COLUMNS FROM users
WHERE Field IN (
  'privacyAccepted', 'dataProcessingConsent', 'termsAccepted',
  'notificationsConsent', 'consentAt', 'optOutStats', 'accountDeletedAt', 'premiumUser'
);

SELECT '=== PREMIUM COLUMNS ON politicianAccount ===' AS section;
SHOW COLUMNS FROM politicianAccount
WHERE Field IN ('premiumStatus', 'premiumExpiresAt', 'stripePremiumSubscriptionID');

SELECT '=== DONE (read-only) ===' AS section;
