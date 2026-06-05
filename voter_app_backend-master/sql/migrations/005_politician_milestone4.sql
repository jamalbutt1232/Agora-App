-- Milestone 4: politician self-registration, verification workflow, publicFigure.isVerified
-- Run on existing voterApp DBs after 001–004. Skip on fresh install from schema.sql.

-- publicFigure: verification + politician link
SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'publicFigure' AND COLUMN_NAME = 'isVerified'
);
SET @sql := IF(@col = 0,
  'ALTER TABLE publicFigure ADD COLUMN isVerified BIT(1) NOT NULL DEFAULT 0 AFTER cityID',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'publicFigure' AND COLUMN_NAME = 'organization'
);
SET @sql := IF(@col = 0,
  'ALTER TABLE publicFigure ADD COLUMN organization NVARCHAR(200) NULL AFTER designation',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'publicFigure' AND COLUMN_NAME = 'territoryType'
);
SET @sql := IF(@col = 0,
  'ALTER TABLE publicFigure ADD COLUMN territoryType VARCHAR(32) NULL AFTER organization',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'publicFigure' AND COLUMN_NAME = 'territoryLabel'
);
SET @sql := IF(@col = 0,
  'ALTER TABLE publicFigure ADD COLUMN territoryLabel NVARCHAR(200) NULL AFTER territoryType',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'publicFigure' AND COLUMN_NAME = 'politicianID'
);
SET @sql := IF(@col = 0,
  'ALTER TABLE publicFigure ADD COLUMN politicianID INT NULL AFTER territoryLabel',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Legacy admin-created figures remain visible to citizens
UPDATE publicFigure SET isVerified = 1 WHERE politicianID IS NULL;

CREATE TABLE IF NOT EXISTS politicianAccount (
    politicianID INT AUTO_INCREMENT PRIMARY KEY,
    fullName NVARCHAR(120) NOT NULL,
    email NVARCHAR(200) NOT NULL,
    passwordHash CHAR(60) NOT NULL,
    role NVARCHAR(80) NOT NULL,
    organization NVARCHAR(200) NOT NULL,
    territoryType VARCHAR(32) NOT NULL,
    territoryLabel NVARCHAR(200) NOT NULL,
    territoryCityID INT NULL,
    officialSourceUrl NVARCHAR(500) NULL,
    accountStatus VARCHAR(32) NOT NULL DEFAULT 'payment_pending',
    paymentStatus VARCHAR(32) NOT NULL DEFAULT 'unpaid',
    stripeCustomerID VARCHAR(255) NULL,
    stripePaymentIntentID VARCHAR(255) NULL,
    stripeCheckoutSessionID VARCHAR(255) NULL,
    figureID INT NULL,
    submittedAt TIMESTAMP NULL,
    decisionAt TIMESTAMP NULL,
    slaDueAt TIMESTAMP NULL,
    decidedByAdminID INT NULL,
    internalNotes TEXT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_politician_email (email),
    KEY idx_politician_status (accountStatus),
    KEY idx_politician_payment (paymentStatus),
    CONSTRAINT fk_politician_city FOREIGN KEY (territoryCityID)
        REFERENCES city(cityID) ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_politician_figure FOREIGN KEY (figureID)
        REFERENCES publicFigure(figureID) ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_politician_admin FOREIGN KEY (decidedByAdminID)
        REFERENCES admins(adminID) ON UPDATE CASCADE ON DELETE SET NULL
);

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
