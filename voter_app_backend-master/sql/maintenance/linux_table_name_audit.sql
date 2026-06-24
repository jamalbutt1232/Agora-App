-- =============================================================================
-- linux_table_name_audit.sql
-- Run on production VPS (lower_case_table_names=0) before deploy.
-- Reports camelCase canonical tables vs orphan lowercase duplicates.
-- =============================================================================

USE voterApp;

SELECT @@lower_case_table_names AS lower_case_table_names,
       CASE @@lower_case_table_names
         WHEN 0 THEN 'CASE-SENSITIVE — exact table names required'
         ELSE 'Case-insensitive — duplicates may be hidden'
       END AS note;

SELECT 'CANONICAL (backend)' AS category, expected AS table_name,
       IF(EXISTS(
         SELECT 1 FROM information_schema.TABLES t
         WHERE t.TABLE_SCHEMA = DATABASE() AND t.TABLE_NAME = expected
       ), 'OK', 'MISSING') AS status
FROM (
  SELECT 'politicianAccount' AS expected UNION ALL SELECT 'publicFigure' UNION ALL
  SELECT 'ballotFavourites' UNION ALL SELECT 'userDeviceToken' UNION ALL
  SELECT 'userNotificationPreference' UNION ALL SELECT 'notificationLog' UNION ALL
  SELECT 'consultationStatusHistory' UNION ALL SELECT 'politicianStatusHistory' UNION ALL
  SELECT 'publicFigureVotes' UNION ALL SELECT 'publicFigureVotingHistory' UNION ALL
  SELECT 'publicFigureFavourites' UNION ALL SELECT 'ballotLocation' UNION ALL
  SELECT 'ballotOption' UNION ALL SELECT 'ballotVote' UNION ALL
  SELECT 'politicianPremiumSubscription' UNION ALL SELECT 'premiumSubscription' UNION ALL
  SELECT 'voteHistory' UNION ALL SELECT 'surveyTopic'
) canon
ORDER BY status DESC, table_name;

SELECT 'ORPHAN (drop after backup)' AS category, orphan AS table_name,
       IF(EXISTS(
         SELECT 1 FROM information_schema.TABLES t
         WHERE t.TABLE_SCHEMA = DATABASE() AND t.TABLE_NAME = orphan
       ), 'PRESENT', 'absent') AS status
FROM (
  SELECT 'notificationLogs' AS orphan UNION ALL SELECT 'notificationTokens' UNION ALL
  SELECT 'notificationPreferences' UNION ALL SELECT 'consultationModerationHistory' UNION ALL
  SELECT 'userConsentHistory'
) o
ORDER BY status DESC, table_name;

-- Dangerous: canonical missing but lowercase exists (Linux breakage)
SELECT 'DANGER' AS category, c.expected, LOWER(c.expected) AS lowercase_found
FROM (
  SELECT 'ballotFavourites' AS expected UNION ALL SELECT 'notificationLog' UNION ALL
  SELECT 'politicianAccount' UNION ALL SELECT 'publicFigure'
) c
WHERE NOT EXISTS (
  SELECT 1 FROM information_schema.TABLES t
  WHERE t.TABLE_SCHEMA = DATABASE() AND t.TABLE_NAME = c.expected
)
AND EXISTS (
  SELECT 1 FROM information_schema.TABLES t
  WHERE t.TABLE_SCHEMA = DATABASE() AND t.TABLE_NAME = LOWER(c.expected)
);
