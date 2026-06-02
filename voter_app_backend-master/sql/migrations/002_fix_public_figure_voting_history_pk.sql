-- Fix publicFigureVotingHistory PRIMARY KEY for append-only history (Schema V2).
-- Error without this fix: Duplicate entry 'userID-figureID' for key 'publicfigurevotinghistory.PRIMARY'
-- Safe to re-run.

USE voterApp;

-- ---------------------------------------------------------------------------
-- 1. Ensure historyID column exists
-- ---------------------------------------------------------------------------
SET @has_history_id = (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'publicFigureVotingHistory'
      AND COLUMN_NAME = 'historyID'
);
SET @sql = IF(
    @has_history_id = 0,
    'ALTER TABLE publicFigureVotingHistory ADD COLUMN historyID BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY FIRST',
    'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_history_id = (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'publicFigureVotingHistory'
      AND COLUMN_NAME = 'historyID'
);

-- ---------------------------------------------------------------------------
-- 2. If PRIMARY KEY is still (userID, figureID) or composite, switch to historyID only
-- ---------------------------------------------------------------------------
SET @pk_includes_user = (
    SELECT COUNT(*) FROM information_schema.KEY_COLUMN_USAGE
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'publicFigureVotingHistory'
      AND CONSTRAINT_NAME = 'PRIMARY'
      AND COLUMN_NAME = 'userID'
);

SET @sql = IF(
    @pk_includes_user > 0 AND @has_history_id > 0,
    'ALTER TABLE publicFigureVotingHistory DROP PRIMARY KEY, MODIFY historyID BIGINT NOT NULL AUTO_INCREMENT, ADD PRIMARY KEY (historyID)',
    IF(
        @pk_includes_user > 0 AND @has_history_id = 0,
        'ALTER TABLE publicFigureVotingHistory DROP PRIMARY KEY, ADD COLUMN historyID BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY FIRST',
        'SELECT 1'
    )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Non-unique index for lookups (idempotent)
SET @has_idx = (
    SELECT COUNT(*) FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'publicFigureVotingHistory'
      AND INDEX_NAME = 'idx_pfv_hist_user_figure'
);
SET @sql = IF(
    @has_idx = 0,
    'ALTER TABLE publicFigureVotingHistory ADD KEY idx_pfv_hist_user_figure (userID, figureID)',
    'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ---------------------------------------------------------------------------
-- 3. Remove legacy daily bulk copy (triggers now append each vote)
-- ---------------------------------------------------------------------------
DROP EVENT IF EXISTS insertIntoVotingHistory;

-- ---------------------------------------------------------------------------
-- 4. Re-apply vote history triggers
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS tr_pf_vote_hist_ins;
DROP TRIGGER IF EXISTS tr_pf_vote_hist_upd;

DELIMITER //
CREATE TRIGGER tr_pf_vote_hist_ins
AFTER INSERT ON publicFigureVotes
FOR EACH ROW
BEGIN
    INSERT INTO publicFigureVotingHistory (userID, figureID, answer, isGoldenvote, voteTime)
    VALUES (NEW.userID, NEW.figureID, NEW.answer, NEW.isGoldenvote, NEW.voteTime);
END//

CREATE TRIGGER tr_pf_vote_hist_upd
AFTER UPDATE ON publicFigureVotes
FOR EACH ROW
BEGIN
    INSERT INTO publicFigureVotingHistory (userID, figureID, answer, isGoldenvote, voteTime)
    VALUES (NEW.userID, NEW.figureID, NEW.answer, NEW.isGoldenvote, NEW.voteTime);
END//
DELIMITER ;
