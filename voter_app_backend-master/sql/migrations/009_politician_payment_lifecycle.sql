-- Politician payment lifecycle: paidAt timestamp + backfill NULL paymentStatus.
-- paymentStatus values: unpaid (default) | paid | failed

SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'politicianAccount'
    AND COLUMN_NAME = 'paidAt'
);
SET @sql := IF(@col = 0,
  'ALTER TABLE politicianAccount ADD COLUMN paidAt TIMESTAMP NULL AFTER paymentStatus',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

UPDATE politicianAccount
SET paymentStatus = 'unpaid'
WHERE paymentStatus IS NULL OR TRIM(paymentStatus) = '';
