-- Milestone 3: thematic surveys (1-5), response types, upsert votes
-- Run against your voter DB after backup. Idempotent where possible.

-- ---------------------------------------------------------------------------
-- 0) Optional: fix legacy column typo (uncomment if information_schema shows surveryID)
-- ---------------------------------------------------------------------------
-- ALTER TABLE survey CHANGE COLUMN surveryID surveyID INT AUTO_INCREMENT;
-- ALTER TABLE surveyVotes CHANGE COLUMN surveryID surveyID INT NOT NULL;

-- ---------------------------------------------------------------------------
-- 1.1 surveyTopic + seed
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS surveyTopic (
    topicID INT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(64) NOT NULL,
    sortOrder INT NOT NULL DEFAULT 0,
    nameKey VARCHAR(128) NOT NULL COMMENT 'i18n key under surveys.topics',
    UNIQUE KEY uq_survey_topic_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO surveyTopic (slug, sortOrder, nameKey) VALUES
    ('roads', 1, 'surveys.topics.roads'),
    ('transport', 2, 'surveys.topics.transport'),
    ('safety', 3, 'surveys.topics.safety'),
    ('greenery', 4, 'surveys.topics.greenery'),
    ('waste', 5, 'surveys.topics.waste'),
    ('lighting', 6, 'surveys.topics.lighting'),
    ('social-services', 7, 'surveys.topics.socialServices'),
    ('school', 8, 'surveys.topics.school'),
    ('healthcare', 9, 'surveys.topics.healthcare'),
    ('commerce', 10, 'surveys.topics.commerce')
ON DUPLICATE KEY UPDATE
    sortOrder = VALUES(sortOrder),
    nameKey = VALUES(nameKey);

-- ---------------------------------------------------------------------------
-- 1.2 Extend survey
-- ---------------------------------------------------------------------------
SET @has_topic := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'survey' AND COLUMN_NAME = 'topicID'
);
SET @sql_topic := IF(
    @has_topic = 0,
    'ALTER TABLE survey ADD COLUMN topicID INT NULL AFTER surveyID, ADD CONSTRAINT fk_survey_topic FOREIGN KEY (topicID) REFERENCES surveyTopic(topicID) ON UPDATE CASCADE ON DELETE SET NULL',
    'SELECT 1'
);
PREPARE stmt FROM @sql_topic;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_rt := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'survey' AND COLUMN_NAME = 'responseType'
);
SET @sql_rt := IF(
    @has_rt = 0,
    "ALTER TABLE survey ADD COLUMN responseType VARCHAR(32) NOT NULL DEFAULT 'BINARY_NULLABLE' AFTER topicID",
    'SELECT 1'
);
PREPARE stmt FROM @sql_rt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_qt := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'survey' AND COLUMN_NAME = 'questionText'
);
SET @sql_qt := IF(
    @has_qt = 0,
    'ALTER TABLE survey ADD COLUMN questionText NVARCHAR(500) NULL AFTER surveyText',
    'SELECT 1'
);
PREPARE stmt FROM @sql_qt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Legacy rows: keep binary type
UPDATE survey SET responseType = 'BINARY_NULLABLE' WHERE responseType IS NULL OR responseType = '';

-- ---------------------------------------------------------------------------
-- 1.3 surveyVotes: TINYINT NULL answer + updatedAt
-- ---------------------------------------------------------------------------
ALTER TABLE surveyVotes
    MODIFY COLUMN answer TINYINT NULL COMMENT '1-5 scale, 0/1 binary, NULL=dont know';

SET @has_upd := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'surveyVotes' AND COLUMN_NAME = 'updatedAt'
);
SET @sql_upd := IF(
    @has_upd = 0,
    'ALTER TABLE surveyVotes ADD COLUMN updatedAt TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP AFTER voteTime',
    'SELECT 1'
);
PREPARE stmt FROM @sql_upd;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ---------------------------------------------------------------------------
-- 1.4 voteSurvey — upsert + per-type validation
-- ---------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS voteSurvey;

DELIMITER //
CREATE PROCEDURE voteSurvey(
    IN userID_ INT,
    IN sID_ INT,
    IN answer_ TINYINT,
    OUT stat INT
)
BEGIN
    DECLARE rt VARCHAR(32) DEFAULT NULL;

    SELECT responseType INTO rt
    FROM survey
    WHERE isActive = 1
      AND surveyID = sID_
      AND endDate > CURRENT_TIMESTAMP()
    LIMIT 1;

    IF rt IS NULL THEN
        SET stat = -1;
    ELSEIF rt IN ('SATISFACTION_5', 'LIKERT_5') THEN
        IF answer_ IS NULL OR answer_ < 1 OR answer_ > 5 THEN
            SET stat = -3;
        ELSE
            INSERT INTO surveyVotes (userID, surveyID, answer, voteTime, updatedAt)
            VALUES (userID_, sID_, answer_, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON DUPLICATE KEY UPDATE
                answer = answer_,
                updatedAt = CURRENT_TIMESTAMP;
            SET stat = 1;
        END IF;
    ELSEIF rt = 'BINARY_NULLABLE' THEN
        IF answer_ IS NOT NULL AND answer_ NOT IN (0, 1) THEN
            SET stat = -3;
        ELSE
            INSERT INTO surveyVotes (userID, surveyID, answer, voteTime, updatedAt)
            VALUES (userID_, sID_, answer_, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON DUPLICATE KEY UPDATE
                answer = answer_,
                updatedAt = CURRENT_TIMESTAMP;
            SET stat = 1;
        END IF;
    ELSE
        SET stat = -3;
    END IF;
END //
DELIMITER ;

-- ---------------------------------------------------------------------------
-- 1.5 Seed 10 thematic surveys (SATISFACTION_5), 90-day window
-- ---------------------------------------------------------------------------
INSERT INTO survey (
    surveyText, questionText, topicID, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    CONCAT('Topic: ', st.nameKey),
    qt.questionText,
    st.topicID,
    'SATISFACTION_5',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1,
    0,
    1,
    'Milestone 3 thematic perception survey'
FROM surveyTopic st
INNER JOIN (
    SELECT 'roads' AS slug, 'How would you rate road conditions in your area?' AS questionText
    UNION ALL SELECT 'transport', 'How would you rate public transport in your city?'
    UNION ALL SELECT 'safety', 'How would you rate public safety in your area?'
    UNION ALL SELECT 'greenery', 'How would you rate parks and green spaces?'
    UNION ALL SELECT 'waste', 'How would you rate waste collection and cleanliness?'
    UNION ALL SELECT 'lighting', 'How would you rate street lighting?'
    UNION ALL SELECT 'social-services', 'How would you rate local social services?'
    UNION ALL SELECT 'school', 'How would you rate schools and education facilities?'
    UNION ALL SELECT 'healthcare', 'How would you rate access to healthcare?'
    UNION ALL SELECT 'commerce', 'How would you rate local shops and commerce?'
) qt ON qt.slug = st.slug
WHERE NOT EXISTS (
    SELECT 1 FROM survey s
    WHERE s.topicID = st.topicID AND s.responseType = 'SATISFACTION_5'
);

-- ---------------------------------------------------------------------------
-- 1.6 Optional analytics view (satisfaction averages by topic)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_survey_satisfaction_by_topic AS
SELECT
    st.topicID,
    st.slug,
    s.surveyID,
    AVG(sv.answer) AS avg_rating,
    COUNT(sv.answer) AS rated_count,
    SUM(CASE WHEN sv.answer IS NULL THEN 1 ELSE 0 END) AS null_count
FROM survey s
JOIN surveyTopic st ON st.topicID = s.topicID
LEFT JOIN surveyVotes sv ON sv.surveyID = s.surveyID
WHERE s.responseType = 'SATISFACTION_5'
  AND (sv.answer IS NULL OR sv.answer BETWEEN 1 AND 5)
GROUP BY st.topicID, st.slug, s.surveyID;
