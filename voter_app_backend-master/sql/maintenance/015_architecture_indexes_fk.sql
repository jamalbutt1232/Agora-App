-- =============================================================================
-- 015_architecture_indexes_fk.sql
-- Recommended schema hardening (READ/REVIEW before apply).
-- Does NOT drop tables. Safe to re-run (idempotent guards).
--
-- Apply on Linux production AFTER inspect_schema_usage.sql confirms camelCase tables.
-- =============================================================================

USE voterApp;

-- ---------------------------------------------------------------------------
-- publicFigure.politicianID — reverse link to politicianAccount
-- Backend: politician_service.py joins on pf.politicianID = pa.politicianID
-- Currently: nullable, no FK, no index on many DBs
-- ---------------------------------------------------------------------------
SET @idx := (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'publicFigure'
    AND INDEX_NAME = 'idx_public_figure_politician'
);
SET @sql := IF(@idx = 0,
  'ALTER TABLE publicFigure ADD KEY idx_public_figure_politician (politicianID)',
  'SELECT ''idx_public_figure_politician exists'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @fk := (
  SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'publicFigure'
    AND CONSTRAINT_NAME = 'fk_public_figure_politician'
);
SET @sql := IF(@fk = 0,
  'ALTER TABLE publicFigure ADD CONSTRAINT fk_public_figure_politician
     FOREIGN KEY (politicianID) REFERENCES politicianAccount(politicianID)
     ON UPDATE CASCADE ON DELETE SET NULL',
  'SELECT ''fk_public_figure_politician exists'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ---------------------------------------------------------------------------
-- ballot.submittedByPoliticianID — politician dashboard / my submissions
-- ---------------------------------------------------------------------------
SET @idx := (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'ballot'
    AND INDEX_NAME = 'idx_ballot_submitted_politician'
);
SET @sql := IF(@idx = 0,
  'ALTER TABLE ballot ADD KEY idx_ballot_submitted_politician (submittedByPoliticianID)',
  'SELECT ''idx_ballot_submitted_politician exists'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ---------------------------------------------------------------------------
-- publicFigureVotingHistory — expiring-votes query filters by userID + voteTime
-- ---------------------------------------------------------------------------
SET @idx := (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'publicFigureVotingHistory'
    AND INDEX_NAME = 'idx_pfv_hist_user_time'
);
SET @sql := IF(@idx = 0,
  'ALTER TABLE publicFigureVotingHistory ADD KEY idx_pfv_hist_user_time (userID, voteTime)',
  'SELECT ''idx_pfv_hist_user_time exists'' AS info');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SELECT '015_architecture_indexes_fk complete' AS result;
