-- Repair: recreate questionPoll / survey compatibility views if missing.
-- Safe to re-run. Works on Schema V2 (ballot tables) with or without Week 5 columns.

DROP VIEW IF EXISTS questionPollVotes;
DROP VIEW IF EXISTS questionPollLocations;
DROP VIEW IF EXISTS questionPoll;
DROP VIEW IF EXISTS surveyVotes;
DROP VIEW IF EXISTS survey;

CREATE VIEW questionPoll AS
SELECT ballotID AS questionPollID, titleText AS QuestionText, picture,
       creationDate AS creationdate,
       endDate AS enddate,
       resultsPublic,
       seeResultsBeforeVoting AS seeResultsbeforeVoting,
       isActive, details
FROM ballot WHERE ballotKind = 'CONSULTATION';

CREATE VIEW questionPollLocations AS
SELECT bl.ballotID AS questionPollID, bl.cityID
FROM ballotLocation bl
INNER JOIN ballot b ON b.ballotID = bl.ballotID AND b.ballotKind = 'CONSULTATION';

CREATE VIEW questionPollVotes AS
SELECT bv.userID, bv.ballotID AS questionPollID, bv.optionValue AS answer, bv.voteTime
FROM ballotVote bv
INNER JOIN ballot b ON b.ballotID = bv.ballotID AND b.ballotKind = 'CONSULTATION';

CREATE VIEW survey AS
SELECT ballotID AS surveyID, subtitleText AS surveyText, titleText AS questionText,
       topicID, responseType, picture,
       creationDate AS creationdate,
       endDate AS enddate,
       resultsPublic,
       seeResultsBeforeVoting AS seeResultsbeforeVoting,
       isActive, details
FROM ballot WHERE ballotKind = 'SURVEY';

CREATE VIEW surveyVotes AS
SELECT bv.userID, bv.ballotID AS surveyID, bv.optionValue AS answer, bv.voteTime, bv.updatedAt
FROM ballotVote bv
INNER JOIN ballot b ON b.ballotID = bv.ballotID AND b.ballotKind = 'SURVEY';

-- Re-add editorial columns to questionPoll view when Week 5 migration columns exist.
SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ballot' AND COLUMN_NAME = 'editorialStatus'
);
SET @sql := IF(@col > 0,
  'CREATE OR REPLACE VIEW questionPoll AS
   SELECT ballotID AS questionPollID, titleText AS QuestionText, picture,
          creationDate AS creationdate, endDate AS enddate,
          resultsPublic, seeResultsBeforeVoting AS seeResultsbeforeVoting,
          isActive, details,
          editorialStatus, rejectionReason, internalNotes,
          startDate, reviewedAt, reviewedByAdminID, submittedByPoliticianID
   FROM ballot WHERE ballotKind = ''CONSULTATION''',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
