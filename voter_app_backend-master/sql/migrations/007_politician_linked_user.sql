-- Link politicianAccount to citizen users (self-vote protection)
SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'politicianAccount'
    AND COLUMN_NAME = 'linkedUserID'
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
