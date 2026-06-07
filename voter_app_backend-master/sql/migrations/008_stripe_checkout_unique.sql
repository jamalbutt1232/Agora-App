-- Unique Stripe checkout session per politician account (idempotent payment processing).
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
