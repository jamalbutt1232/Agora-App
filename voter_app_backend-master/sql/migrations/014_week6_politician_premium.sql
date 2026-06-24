-- Week 6 — Politician Premium subscription + analytics support
-- Safe to re-run. Does NOT drop tables or delete data.
-- Run after 001–013:
--   mysql -u voterapp -p voterApp < sql/migrations/014_week6_politician_premium.sql

-- premiumStatus on politicianAccount
SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'politicianAccount'
    AND COLUMN_NAME = 'premiumStatus'
);
SET @sql := IF(@col = 0,
  "ALTER TABLE politicianAccount ADD COLUMN premiumStatus VARCHAR(32) NOT NULL DEFAULT 'none' AFTER stripeCustomerID",
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'politicianAccount'
    AND COLUMN_NAME = 'premiumExpiresAt'
);
SET @sql := IF(@col = 0,
  'ALTER TABLE politicianAccount ADD COLUMN premiumExpiresAt TIMESTAMP NULL AFTER premiumStatus',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'politicianAccount'
    AND COLUMN_NAME = 'stripePremiumSubscriptionID'
);
SET @sql := IF(@col = 0,
  'ALTER TABLE politicianAccount ADD COLUMN stripePremiumSubscriptionID VARCHAR(255) NULL AFTER premiumExpiresAt',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

UPDATE politicianAccount
SET premiumStatus = 'none'
WHERE premiumStatus IS NULL OR TRIM(premiumStatus) = '';

-- Subscription history / audit
CREATE TABLE IF NOT EXISTS politicianPremiumSubscription (
    subscriptionRowID BIGINT AUTO_INCREMENT PRIMARY KEY,
    politicianID INT NOT NULL,
    stripeSubscriptionID VARCHAR(255) NOT NULL,
    plan VARCHAR(128) NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'active',
    currentPeriodStart TIMESTAMP NULL,
    currentPeriodEnd TIMESTAMP NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_pps_politician (politicianID),
    KEY idx_pps_stripe_sub (stripeSubscriptionID),
    CONSTRAINT fk_pps_politician FOREIGN KEY (politicianID)
        REFERENCES politicianAccount(politicianID)
        ON UPDATE CASCADE ON DELETE CASCADE,
    UNIQUE KEY uq_pps_stripe_sub (stripeSubscriptionID)
);

-- Analytics query performance
SET @idx := (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'publicFigureVotes'
    AND INDEX_NAME = 'idx_pfv_figure'
);
SET @sql := IF(@idx = 0,
  'ALTER TABLE publicFigureVotes ADD KEY idx_pfv_figure (figureID)',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @idx := (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'users'
    AND INDEX_NAME = 'idx_users_optout_stats'
);
SET @sql := IF(@idx = 0,
  'ALTER TABLE users ADD KEY idx_users_optout_stats (optOutStats)',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
