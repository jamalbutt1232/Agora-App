-- Schema V2 migration — run against an existing voterApp database (backup first).
-- See docs/SCHEMA_V2_AUDIT.md for rationale.
-- After this file, re-run from parent folder: procedures.sql, triggers.sql, events.sql, views.sql

USE voterApp;

-- ---------------------------------------------------------------------------
-- 1. admins: adminID PK + unique email
-- ---------------------------------------------------------------------------
SET @has_admin_pk = (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'admins' AND COLUMN_NAME = 'adminID'
);
SET @sql = IF(
    @has_admin_pk = 0,
    'ALTER TABLE admins ADD COLUMN adminID INT AUTO_INCREMENT PRIMARY KEY FIRST',
    'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_admin_uq = (
    SELECT COUNT(*) FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'admins' AND INDEX_NAME = 'uq_admin_email'
);
SET @sql = IF(
    @has_admin_uq = 0,
    'ALTER TABLE admins ADD UNIQUE KEY uq_admin_email (email)',
    'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ---------------------------------------------------------------------------
-- 2. publicFigureVotingHistory: append-only historyID (not PK on userID+figureID)
-- ---------------------------------------------------------------------------
SET @has_history_id = (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'publicFigureVotingHistory' AND COLUMN_NAME = 'historyID'
);
SET @sql = IF(
    @has_history_id = 0,
    'ALTER TABLE publicFigureVotingHistory DROP PRIMARY KEY, ADD COLUMN historyID BIGINT AUTO_INCREMENT PRIMARY KEY FIRST',
    'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @pk_includes_user = (
    SELECT COUNT(*) FROM information_schema.KEY_COLUMN_USAGE
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'publicFigureVotingHistory'
      AND CONSTRAINT_NAME = 'PRIMARY'
      AND COLUMN_NAME = 'userID'
);
SET @sql = IF(
    @pk_includes_user > 0,
    'ALTER TABLE publicFigureVotingHistory DROP PRIMARY KEY, MODIFY historyID BIGINT NOT NULL AUTO_INCREMENT, ADD PRIMARY KEY (historyID)',
    'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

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

DROP EVENT IF EXISTS insertIntoVotingHistory;

-- ---------------------------------------------------------------------------
-- 3. voteHistory: dedupe + PK (figureID, answer, recordDate)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS voteHistory_v2 (
    figureID INT NOT NULL,
    answer BIT(1) NOT NULL,
    frequency INT NOT NULL,
    recordDate DATE NOT NULL,
    PRIMARY KEY (figureID, answer, recordDate),
    FOREIGN KEY (figureID) REFERENCES publicFigure(figureID)
        ON UPDATE CASCADE ON DELETE CASCADE
);

INSERT IGNORE INTO voteHistory_v2 (figureID, answer, frequency, recordDate)
SELECT figureID, answer, MAX(frequency) AS frequency, recordDate
FROM voteHistory
GROUP BY figureID, answer, recordDate;

DROP TABLE IF EXISTS voteHistory;
RENAME TABLE voteHistory_v2 TO voteHistory;

-- ---------------------------------------------------------------------------
-- 4. Unified ballot model
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ballot (
    ballotID INT AUTO_INCREMENT PRIMARY KEY,
    ballotKind VARCHAR(20) NOT NULL COMMENT 'CONSULTATION | SURVEY',
    titleText NVARCHAR(2000),
    subtitleText NVARCHAR(500) NULL,
    topicID INT NULL,
    responseType VARCHAR(32) NOT NULL DEFAULT 'BINARY_NULLABLE',
    picture NVARCHAR(500) NULL,
    creationDate TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    endDate TIMESTAMP NULL,
    resultsPublic BIT(1) NULL,
    seeResultsBeforeVoting BIT(1) NULL,
    isActive BIT(1) NULL,
    details VARCHAR(2000) NULL,
    FOREIGN KEY (topicID) REFERENCES surveyTopic(topicID)
        ON UPDATE CASCADE ON DELETE SET NULL,
    KEY idx_ballot_kind (ballotKind)
);

CREATE TABLE IF NOT EXISTS ballotLocation (
    ballotID INT NOT NULL,
    cityID INT NOT NULL,
    PRIMARY KEY (ballotID, cityID),
    FOREIGN KEY (ballotID) REFERENCES ballot(ballotID)
        ON UPDATE CASCADE ON DELETE CASCADE,
    FOREIGN KEY (cityID) REFERENCES city(cityID)
        ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ballotOption (
    optionID INT AUTO_INCREMENT PRIMARY KEY,
    ballotID INT NOT NULL,
    sortOrder INT NOT NULL DEFAULT 0,
    optionValue TINYINT NOT NULL,
    labelKey VARCHAR(128) NULL,
    labelText NVARCHAR(500) NULL,
    UNIQUE KEY uq_ballot_option_value (ballotID, optionValue),
    FOREIGN KEY (ballotID) REFERENCES ballot(ballotID)
        ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ballotVote (
    userID INT NOT NULL,
    ballotID INT NOT NULL,
    optionValue TINYINT NULL COMMENT 'matches ballotOption.optionValue; NULL = dont know',
    voteTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (userID, ballotID),
    FOREIGN KEY (userID) REFERENCES users(userID)
        ON UPDATE CASCADE ON DELETE CASCADE,
    FOREIGN KEY (ballotID) REFERENCES ballot(ballotID)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- Migrate questionPoll → ballot (preserve IDs) — skip if already migrated
SET @legacy_poll = (
    SELECT COUNT(*) FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'questionPoll' AND TABLE_TYPE = 'BASE TABLE'
);

SET @sql = IF(@legacy_poll > 0,
    'INSERT IGNORE INTO ballot (
        ballotID, ballotKind, titleText, subtitleText, topicID, responseType,
        picture, creationDate, endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
    )
    SELECT
        questionPollID, ''CONSULTATION'', QuestionText, NULL, NULL, ''BINARY_NULLABLE'',
        picture, creationDate, endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
    FROM questionPoll',
    'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @legacy_survey = (
    SELECT COUNT(*) FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'survey' AND TABLE_TYPE = 'BASE TABLE'
);

SET @sql = IF(@legacy_survey > 0,
    'INSERT IGNORE INTO ballot (
        ballotID, ballotKind, titleText, subtitleText, topicID, responseType,
        picture, creationDate, endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
    )
    SELECT
        surveyID, ''SURVEY'', questionText, surveyText, topicID, responseType,
        picture, creationDate, endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
    FROM survey',
    'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @max_ballot = (SELECT COALESCE(MAX(ballotID), 0) + 1 FROM ballot);
SET @sql = CONCAT('ALTER TABLE ballot AUTO_INCREMENT = ', @max_ballot);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = IF(@legacy_poll > 0,
    'INSERT IGNORE INTO ballotLocation (ballotID, cityID)
     SELECT questionPollID, cityID FROM questionPollLocations',
    'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_qpv = (
    SELECT COUNT(*) FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'questionPollVotes' AND TABLE_TYPE = 'BASE TABLE'
);
SET @sql = IF(@has_qpv > 0,
    'INSERT IGNORE INTO ballotVote (userID, ballotID, optionValue, voteTime, updatedAt)
     SELECT userID, questionPollID, answer, voteTime, NULL FROM questionPollVotes',
    'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_sv = (
    SELECT COUNT(*) FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'surveyVotes' AND TABLE_TYPE = 'BASE TABLE'
);
SET @sql = IF(@has_sv > 0,
    'INSERT IGNORE INTO ballotVote (userID, ballotID, optionValue, voteTime, updatedAt)
     SELECT userID, surveyID, answer, voteTime, updatedAt FROM surveyVotes',
    'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

INSERT IGNORE INTO ballotOption (ballotID, sortOrder, optionValue, labelText)
SELECT b.ballotID, 0, 0, 'No'
FROM ballot b
WHERE b.ballotKind = 'CONSULTATION' OR b.responseType = 'BINARY_NULLABLE';

INSERT IGNORE INTO ballotOption (ballotID, sortOrder, optionValue, labelText)
SELECT b.ballotID, 1, 1, 'Yes'
FROM ballot b
WHERE b.ballotKind = 'CONSULTATION' OR b.responseType = 'BINARY_NULLABLE';

INSERT IGNORE INTO ballotOption (ballotID, sortOrder, optionValue, labelText)
SELECT b.ballotID, v.n, v.n, CAST(v.n AS CHAR)
FROM ballot b
CROSS JOIN (
    SELECT 1 AS n UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5
) v
WHERE b.responseType IN ('SATISFACTION_5', 'LIKERT_5');

-- Drop legacy poll/survey base tables (views replace them)
SET @sql = IF(@has_qpv > 0, 'DROP TABLE IF EXISTS questionPollVotes', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF(@has_sv > 0, 'DROP TABLE IF EXISTS surveyVotes', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF(@legacy_poll > 0, 'DROP TABLE IF EXISTS questionPollLocations', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF(@legacy_poll > 0, 'DROP TABLE IF EXISTS questionPoll', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @sql = IF(@legacy_survey > 0, 'DROP TABLE IF EXISTS survey', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Legacy compatibility views
DROP VIEW IF EXISTS questionPollVotes;
DROP VIEW IF EXISTS surveyVotes;
DROP VIEW IF EXISTS questionPollLocations;
DROP VIEW IF EXISTS questionPoll;
DROP VIEW IF EXISTS survey;

CREATE VIEW questionPoll AS
SELECT ballotID AS questionPollID, titleText AS QuestionText, picture,
       creationDate AS creationdate,
       endDate AS enddate,
       resultsPublic,
       seeResultsBeforeVoting AS seeResultsbeforeVoting,
       isActive, details
FROM ballot WHERE ballotKind = 'CONSULTATION';

CREATE VIEW survey AS
SELECT ballotID AS surveyID, subtitleText AS surveyText, titleText AS questionText,
       topicID, responseType, picture,
       creationDate AS creationdate,
       endDate AS enddate,
       resultsPublic,
       seeResultsBeforeVoting AS seeResultsbeforeVoting,
       isActive, details
FROM ballot WHERE ballotKind = 'SURVEY';

CREATE VIEW questionPollLocations AS
SELECT bl.ballotID AS questionPollID, bl.cityID
FROM ballotLocation bl
INNER JOIN ballot b ON b.ballotID = bl.ballotID AND b.ballotKind = 'CONSULTATION';

CREATE VIEW questionPollVotes AS
SELECT bv.userID, bv.ballotID AS questionPollID, bv.optionValue AS answer, bv.voteTime
FROM ballotVote bv
INNER JOIN ballot b ON b.ballotID = bv.ballotID AND b.ballotKind = 'CONSULTATION';

CREATE VIEW surveyVotes AS
SELECT bv.userID, bv.ballotID AS surveyID, bv.optionValue AS answer, bv.voteTime, bv.updatedAt
FROM ballotVote bv
INNER JOIN ballot b ON b.ballotID = bv.ballotID AND b.ballotKind = 'SURVEY';

-- ---------------------------------------------------------------------------
-- 5. users: remove stored vote counters
-- ---------------------------------------------------------------------------
SET @has_daily = (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'dailyVotes'
);
SET @sql = IF(@has_daily > 0, 'ALTER TABLE users DROP COLUMN dailyVotes', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_golden = (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'goldenVoteAvailable'
);
SET @sql = IF(@has_golden > 0, 'ALTER TABLE users DROP COLUMN goldenVoteAvailable', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ---------------------------------------------------------------------------
-- 6. Triggers: log politician vote history on each insert/update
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
