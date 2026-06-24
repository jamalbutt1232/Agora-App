-- =============================================================================
-- 016_premium_subscription_column_align.sql
-- Align premiumSubscription with citizen_stripe.py / user_subscriptions.py
--
-- NEEDS MANUAL REVIEW: local DB may still have legacy columns
--   (subscriptiondate, enddate, type) while code expects:
--   subscriptionStart, subscriptionEnd, subscriptionStatus, plan, repeatableStripeCustomerID
--
-- This script ADDs missing columns only — does not drop legacy columns.
-- Run inspect + backup before apply.
-- =============================================================================

USE voterApp;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'premiumSubscription'
    AND COLUMN_NAME = 'subscriptionStart');
SET @sql := IF(@col = 0,
  'ALTER TABLE premiumSubscription ADD COLUMN subscriptionStart DATETIME NULL AFTER subscriptionID',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'premiumSubscription'
    AND COLUMN_NAME = 'subscriptionEnd');
SET @sql := IF(@col = 0,
  'ALTER TABLE premiumSubscription ADD COLUMN subscriptionEnd DATETIME NULL AFTER subscriptionStart',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'premiumSubscription'
    AND COLUMN_NAME = 'subscriptionStatus');
SET @sql := IF(@col = 0,
  'ALTER TABLE premiumSubscription ADD COLUMN subscriptionStatus VARCHAR(32) NULL DEFAULT ''active'' AFTER subscriptionEnd',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'premiumSubscription'
    AND COLUMN_NAME = 'plan');
SET @sql := IF(@col = 0,
  'ALTER TABLE premiumSubscription ADD COLUMN plan VARCHAR(128) NULL AFTER subscriptionStatus',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'premiumSubscription'
    AND COLUMN_NAME = 'repeatableStripeCustomerID');
SET @sql := IF(@col = 0,
  'ALTER TABLE premiumSubscription ADD COLUMN repeatableStripeCustomerID VARCHAR(255) NULL AFTER plan',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Backfill from legacy column names if present
SET @has_legacy := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'premiumSubscription'
    AND COLUMN_NAME = 'subscriptiondate');
SET @sql := IF(@has_legacy > 0,
  'UPDATE premiumSubscription SET subscriptionStart = COALESCE(subscriptionStart, subscriptiondate) WHERE subscriptionStart IS NULL',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql := IF(@has_legacy > 0,
  'UPDATE premiumSubscription SET subscriptionEnd = COALESCE(subscriptionEnd, enddate) WHERE subscriptionEnd IS NULL',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SELECT '016_premium_subscription_column_align complete' AS result;
