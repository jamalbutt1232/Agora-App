-- Non-destructive migration for existing voterApp databases (run once).
-- Fresh installs already include these columns in schema.sql.

USE voterApp;

SET @db := DATABASE();

SET @col_google := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'users' AND COLUMN_NAME = 'googleID'
);
SET @sql_google := IF(
  @col_google = 0,
  'ALTER TABLE users ADD COLUMN googleID VARCHAR(255) NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql_google;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_provider := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'users' AND COLUMN_NAME = 'authProvider'
);
SET @sql_provider := IF(
  @col_provider = 0,
  "ALTER TABLE users ADD COLUMN authProvider VARCHAR(30) DEFAULT 'local'",
  'SELECT 1'
);
PREPARE stmt FROM @sql_provider;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_picture := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'users' AND COLUMN_NAME = 'picture'
);
SET @sql_picture := IF(
  @col_picture = 0,
  'ALTER TABLE users ADD COLUMN picture VARCHAR(500) NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql_picture;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @idx_google := (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'users' AND INDEX_NAME = 'googleID'
);
SET @sql_idx := IF(
  @idx_google = 0,
  'ALTER TABLE users ADD UNIQUE INDEX googleID (googleID)',
  'SELECT 1'
);
PREPARE stmt FROM @sql_idx;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
