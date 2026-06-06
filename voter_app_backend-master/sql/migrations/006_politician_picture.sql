-- Politician profile photo (copied to publicFigure.picture on admin approval)
SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'politicianAccount' AND COLUMN_NAME = 'picture'
);
SET @sql := IF(@col = 0,
  'ALTER TABLE politicianAccount ADD COLUMN picture NVARCHAR(500) NULL AFTER officialSourceUrl',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Backfill publicFigure.picture from politicianAccount for already-verified profiles
UPDATE publicFigure pf
INNER JOIN politicianAccount pa ON pa.politicianID = pf.politicianID
SET pf.picture = pa.picture
WHERE pa.picture IS NOT NULL
  AND TRIM(pa.picture) <> ''
  AND (pf.picture IS NULL OR TRIM(pf.picture) = '' OR TRIM(pf.picture) = 'null');
