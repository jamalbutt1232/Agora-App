-- Week 5: push notifications, GDPR consent, consultation editorial workflow
-- Run after 001–009 on existing voterApp databases.

-- ---------------------------------------------------------------------------
-- GDPR consent columns on users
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

-- Existing users: treat as consented (grandfathered local/dev accounts)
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
-- Consultation editorial workflow on ballot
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
     ADD KEY idx_ballot_editorial (editorialStatus),
     ADD CONSTRAINT fk_ballot_review_admin FOREIGN KEY (reviewedByAdminID)
         REFERENCES admins(adminID) ON UPDATE CASCADE ON DELETE SET NULL,
     ADD CONSTRAINT fk_ballot_submitted_pol FOREIGN KEY (submittedByPoliticianID)
         REFERENCES politicianAccount(politicianID) ON UPDATE CASCADE ON DELETE SET NULL',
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

-- Refresh compatibility view (includes editorial fields)
DROP VIEW IF EXISTS questionPollVotes;
DROP VIEW IF EXISTS questionPollLocations;
DROP VIEW IF EXISTS questionPoll;

CREATE VIEW questionPoll AS
SELECT ballotID AS questionPollID, titleText AS QuestionText, picture,
       creationDate AS creationdate,
       endDate AS enddate,
       resultsPublic,
       seeResultsBeforeVoting AS seeResultsbeforeVoting,
       isActive, details,
       editorialStatus, rejectionReason, internalNotes,
       startDate, reviewedAt, reviewedByAdminID, submittedByPoliticianID
FROM ballot WHERE ballotKind = 'CONSULTATION';

CREATE VIEW questionPollLocations AS
SELECT bl.ballotID AS questionPollID, bl.cityID
FROM ballotLocation bl
INNER JOIN ballot b ON b.ballotID = bl.ballotID AND b.ballotKind = 'CONSULTATION';

CREATE VIEW questionPollVotes AS
SELECT bv.userID, bv.ballotID AS questionPollID, bv.optionValue AS answer, bv.voteTime
FROM ballotVote bv
INNER JOIN ballot b ON b.ballotID = bv.ballotID AND b.ballotKind = 'CONSULTATION';
