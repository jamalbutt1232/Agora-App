-- Milestone 5 production schema alignment (MySQL 8 on Linux — case-sensitive table names)
-- Safe to re-run. Does NOT drop tables or delete data.
--
-- Backend code expects these exact table names (camelCase):
--   ballotFavourites, userDeviceToken, userNotificationPreference,
--   notificationLog, consultationStatusHistory, politicianStatusHistory,
--   politicianAccount, users, ballot, publicFigureFavourites
--
-- NOT used by backend (orphan / wrong names — do not create):
--   ballotfavourites, notificationTokens, notificationPreferences,
--   notificationLogs, consultationModerationHistory, userConsentHistory
--
-- Run after 001–012 on production VPS:
--   mysql -u voterapp -p voterApp < sql/migrations/013_milestone5_schema_alignment.sql

-- ---------------------------------------------------------------------------
-- politicianAccount — columns required by POST /politician/signup
-- ---------------------------------------------------------------------------
SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'politicianAccount' AND COLUMN_NAME = 'picture'
);
SET @sql := IF(@col = 0,
  'ALTER TABLE politicianAccount ADD COLUMN picture NVARCHAR(500) NULL AFTER officialSourceUrl',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'politicianAccount' AND COLUMN_NAME = 'linkedUserID'
);
SET @sql := IF(@col = 0,
  'ALTER TABLE politicianAccount ADD COLUMN linkedUserID INT NULL AFTER picture',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @fk := (
  SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'politicianAccount'
    AND CONSTRAINT_NAME = 'fk_politician_linked_user'
);
SET @sql := IF(@fk = 0,
  'ALTER TABLE politicianAccount ADD CONSTRAINT fk_politician_linked_user FOREIGN KEY (linkedUserID) REFERENCES users(userID) ON UPDATE CASCADE ON DELETE SET NULL',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'politicianAccount' AND COLUMN_NAME = 'paidAt'
);
SET @sql := IF(@col = 0,
  'ALTER TABLE politicianAccount ADD COLUMN paidAt TIMESTAMP NULL AFTER paymentStatus',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

UPDATE politicianAccount
SET paymentStatus = 'unpaid'
WHERE paymentStatus IS NULL OR TRIM(paymentStatus) = '';

SET @idx := (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'politicianAccount'
    AND INDEX_NAME = 'uq_politician_checkout_session'
);
SET @sql := IF(@idx = 0,
  'ALTER TABLE politicianAccount ADD UNIQUE KEY uq_politician_checkout_session (stripeCheckoutSessionID)',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ---------------------------------------------------------------------------
-- politicianStatusHistory — required after signup (record_status_history)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS politicianStatusHistory (
    historyID BIGINT AUTO_INCREMENT PRIMARY KEY,
    politicianID INT NOT NULL,
    status VARCHAR(32) NOT NULL,
    note TEXT NULL,
    changedByAdminID INT NULL,
    changedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_pol_hist_politician (politicianID),
    CONSTRAINT fk_pol_hist_politician FOREIGN KEY (politicianID)
        REFERENCES politicianAccount(politicianID) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_pol_hist_admin FOREIGN KEY (changedByAdminID)
        REFERENCES admins(adminID) ON UPDATE CASCADE ON DELETE SET NULL
);

-- ---------------------------------------------------------------------------
-- users — GDPR consent columns (signup checkboxes)
-- ---------------------------------------------------------------------------
SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'privacyAccepted'
);
SET @sql := IF(@col = 0,
  'ALTER TABLE users
     ADD COLUMN privacyAccepted BIT(1) NOT NULL DEFAULT 0 AFTER picture,
     ADD COLUMN dataProcessingConsent BIT(1) NOT NULL DEFAULT 0 AFTER privacyAccepted,
     ADD COLUMN termsAccepted BIT(1) NOT NULL DEFAULT 0 AFTER dataProcessingConsent,
     ADD COLUMN notificationsConsent BIT(1) NOT NULL DEFAULT 0 AFTER termsAccepted,
     ADD COLUMN consentAt TIMESTAMP NULL AFTER notificationsConsent,
     ADD COLUMN optOutStats BIT(1) NOT NULL DEFAULT 0 AFTER consentAt,
     ADD COLUMN accountDeletedAt TIMESTAMP NULL AFTER optOutStats',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

UPDATE users
SET privacyAccepted = 1,
    dataProcessingConsent = 1,
    termsAccepted = 1,
    consentAt = COALESCE(consentAt, signupDate)
WHERE privacyAccepted = 0 AND accountDeletedAt IS NULL;

-- ---------------------------------------------------------------------------
-- Push notification tables
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS userDeviceToken (
    tokenID BIGINT AUTO_INCREMENT PRIMARY KEY,
    userID INT NOT NULL,
    platform VARCHAR(16) NOT NULL DEFAULT 'unknown',
    expoPushToken VARCHAR(512) NOT NULL,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_expo_token (userID, expoPushToken),
    KEY idx_expo_token (expoPushToken),
    CONSTRAINT fk_device_user FOREIGN KEY (userID)
        REFERENCES users(userID) ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS userNotificationPreference (
    userID INT PRIMARY KEY,
    pushEnabled BIT(1) NOT NULL DEFAULT 1,
    consultationAlerts BIT(1) NOT NULL DEFAULT 1,
    voteRenewalReminders BIT(1) NOT NULL DEFAULT 1,
    resultsAlerts BIT(1) NOT NULL DEFAULT 1,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_pref_user FOREIGN KEY (userID)
        REFERENCES users(userID) ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notificationLog (
    logID BIGINT AUTO_INCREMENT PRIMARY KEY,
    userID INT NULL,
    channel VARCHAR(16) NOT NULL DEFAULT 'push',
    kind VARCHAR(64) NOT NULL,
    title NVARCHAR(200) NULL,
    body NVARCHAR(500) NULL,
    payload JSON NULL,
    sentAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_notif_log_user (userID),
    KEY idx_notif_log_kind (kind)
);

-- ---------------------------------------------------------------------------
-- ballot — editorial workflow columns (favourites list filters on editorialStatus)
-- ---------------------------------------------------------------------------
SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ballot' AND COLUMN_NAME = 'editorialStatus'
);
SET @sql := IF(@col = 0,
  'ALTER TABLE ballot
     ADD COLUMN editorialStatus VARCHAR(32) NOT NULL DEFAULT ''approved'' AFTER details,
     ADD COLUMN rejectionReason TEXT NULL AFTER editorialStatus,
     ADD COLUMN internalNotes TEXT NULL AFTER rejectionReason,
     ADD COLUMN startDate TIMESTAMP NULL AFTER internalNotes,
     ADD COLUMN reviewedAt TIMESTAMP NULL AFTER startDate,
     ADD COLUMN reviewedByAdminID INT NULL AFTER reviewedAt,
     ADD COLUMN submittedByPoliticianID INT NULL AFTER reviewedByAdminID,
     ADD KEY idx_ballot_editorial (editorialStatus)',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @fk := (
  SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'ballot'
    AND CONSTRAINT_NAME = 'fk_ballot_review_admin'
);
SET @sql := IF(@fk = 0,
  'ALTER TABLE ballot ADD CONSTRAINT fk_ballot_review_admin FOREIGN KEY (reviewedByAdminID) REFERENCES admins(adminID) ON UPDATE CASCADE ON DELETE SET NULL',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @fk := (
  SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'ballot'
    AND CONSTRAINT_NAME = 'fk_ballot_submitted_pol'
);
SET @sql := IF(@fk = 0,
  'ALTER TABLE ballot ADD CONSTRAINT fk_ballot_submitted_pol FOREIGN KEY (submittedByPoliticianID) REFERENCES politicianAccount(politicianID) ON UPDATE CASCADE ON DELETE SET NULL',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

UPDATE ballot
SET editorialStatus = 'approved'
WHERE ballotKind = 'CONSULTATION' AND (editorialStatus IS NULL OR editorialStatus = '');

CREATE TABLE IF NOT EXISTS consultationStatusHistory (
    historyID BIGINT AUTO_INCREMENT PRIMARY KEY,
    ballotID INT NOT NULL,
    status VARCHAR(32) NOT NULL,
    note TEXT NULL,
    changedByAdminID INT NULL,
    changedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_consult_hist_ballot (ballotID),
    CONSTRAINT fk_consult_hist_ballot FOREIGN KEY (ballotID)
        REFERENCES ballot(ballotID) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_consult_hist_admin FOREIGN KEY (changedByAdminID)
        REFERENCES admins(adminID) ON UPDATE CASCADE ON DELETE SET NULL
);

-- ---------------------------------------------------------------------------
-- ballotFavourites — consultation/poll favourites (exact casing for Linux)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ballotFavourites (
    userID INT NOT NULL,
    ballotID INT NOT NULL,
    PRIMARY KEY (userID, ballotID),
    CONSTRAINT fk_ballot_fav_user FOREIGN KEY (userID)
        REFERENCES users(userID) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_ballot_fav_ballot FOREIGN KEY (ballotID)
        REFERENCES ballot(ballotID) ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Compatibility views (questionPoll / survey) — safe refresh
-- ---------------------------------------------------------------------------
DROP VIEW IF EXISTS questionPollVotes;
DROP VIEW IF EXISTS questionPollLocations;
DROP VIEW IF EXISTS questionPoll;
DROP VIEW IF EXISTS surveyVotes;
DROP VIEW IF EXISTS survey;

SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ballot' AND COLUMN_NAME = 'editorialStatus'
);
SET @sql := IF(@col > 0,
  'CREATE VIEW questionPoll AS
   SELECT ballotID AS questionPollID, titleText AS QuestionText, picture,
          creationDate AS creationdate, endDate AS enddate,
          resultsPublic, seeResultsBeforeVoting AS seeResultsbeforeVoting,
          isActive, details,
          editorialStatus, rejectionReason, internalNotes,
          startDate, reviewedAt, reviewedByAdminID, submittedByPoliticianID
   FROM ballot WHERE ballotKind = ''CONSULTATION''',
  'CREATE VIEW questionPoll AS
   SELECT ballotID AS questionPollID, titleText AS QuestionText, picture,
          creationDate AS creationdate, endDate AS enddate,
          resultsPublic, seeResultsBeforeVoting AS seeResultsbeforeVoting,
          isActive, details
   FROM ballot WHERE ballotKind = ''CONSULTATION''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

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
