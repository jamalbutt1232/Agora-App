-- =============================================================================
-- 017_ballot_moderation_columns_review.sql
-- NEEDS MANUAL REVIEW — do not run blindly.
--
-- Some local DBs have ballot.moderationStatus / moderationPublicReason
-- alongside ballot.editorialStatus (Week 5). Backend Python uses ONLY
-- editorialStatus + consultationStatusHistory. moderation* columns have
-- ZERO references in voter_app_backend-master/logic.
--
-- Steps:
--   1. SHOW COLUMNS FROM ballot LIKE 'moderation%';
--   2. If moderationStatus duplicates editorialStatus, migrate data if needed.
--   3. Uncomment DROP section only after backup + confirmation.
-- =============================================================================

USE voterApp;

-- Inspection only (always safe)
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'ballot'
  AND COLUMN_NAME IN ('editorialStatus', 'moderationStatus', 'moderationPublicReason', 'rejectionReason');

SELECT editorialStatus, moderationStatus, COUNT(*) AS cnt
FROM ballot
GROUP BY editorialStatus, moderationStatus
ORDER BY cnt DESC
LIMIT 20;

-- ---------------------------------------------------------------------------
-- UNCOMMENT ONLY AFTER MANUAL REVIEW:
-- ---------------------------------------------------------------------------
-- ALTER TABLE ballot DROP COLUMN moderationPublicReason;
-- ALTER TABLE ballot DROP COLUMN moderationStatus;
-- ALTER TABLE ballot DROP INDEX idx_ballot_moderation;
