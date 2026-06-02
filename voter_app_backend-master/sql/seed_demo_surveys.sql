-- Demo perception polls (surveys) for local / QA testing (Schema V2).
-- Run after seed_survey_topics.sql (requires surveyTopic rows).
-- Safe to re-run: details = demo_seed_slug:survey:<slug>
-- Inserts: ballot (SURVEY), ballotOption (1–5), optional ballotVote for first user.
-- Exposed via compatibility view `survey` / `surveyVotes`.

USE voterApp;

-- ============================================================================
-- 1. One active survey per surveyTopic (SATISFACTION_5 — 1–5 star rating)
--    subtitleText → survey.surveyText | titleText → survey.questionText
-- ============================================================================

INSERT INTO ballot (
    ballotKind, subtitleText, titleText, topicID, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'SURVEY',
    CONCAT('Topic: ', st.nameKey),
    'How would you rate road conditions in your area?',
    st.topicID,
    'SATISFACTION_5',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:survey:roads'
FROM surveyTopic st
WHERE st.slug = 'roads'
  AND NOT EXISTS (
      SELECT 1 FROM ballot
      WHERE ballotKind = 'SURVEY' AND details = 'demo_seed_slug:survey:roads'
  );

INSERT INTO ballot (
    ballotKind, subtitleText, titleText, topicID, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'SURVEY',
    CONCAT('Topic: ', st.nameKey),
    'How would you rate public transport in your city?',
    st.topicID,
    'SATISFACTION_5',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:survey:transport'
FROM surveyTopic st
WHERE st.slug = 'transport'
  AND NOT EXISTS (
      SELECT 1 FROM ballot
      WHERE ballotKind = 'SURVEY' AND details = 'demo_seed_slug:survey:transport'
  );

INSERT INTO ballot (
    ballotKind, subtitleText, titleText, topicID, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'SURVEY',
    CONCAT('Topic: ', st.nameKey),
    'How would you rate public safety in your area?',
    st.topicID,
    'SATISFACTION_5',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:survey:safety'
FROM surveyTopic st
WHERE st.slug = 'safety'
  AND NOT EXISTS (
      SELECT 1 FROM ballot
      WHERE ballotKind = 'SURVEY' AND details = 'demo_seed_slug:survey:safety'
  );

INSERT INTO ballot (
    ballotKind, subtitleText, titleText, topicID, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'SURVEY',
    CONCAT('Topic: ', st.nameKey),
    'How would you rate parks and green spaces in your area?',
    st.topicID,
    'SATISFACTION_5',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:survey:greenery'
FROM surveyTopic st
WHERE st.slug = 'greenery'
  AND NOT EXISTS (
      SELECT 1 FROM ballot
      WHERE ballotKind = 'SURVEY' AND details = 'demo_seed_slug:survey:greenery'
  );

INSERT INTO ballot (
    ballotKind, subtitleText, titleText, topicID, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'SURVEY',
    CONCAT('Topic: ', st.nameKey),
    'How would you rate waste collection and recycling services?',
    st.topicID,
    'SATISFACTION_5',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:survey:waste'
FROM surveyTopic st
WHERE st.slug = 'waste'
  AND NOT EXISTS (
      SELECT 1 FROM ballot
      WHERE ballotKind = 'SURVEY' AND details = 'demo_seed_slug:survey:waste'
  );

INSERT INTO ballot (
    ballotKind, subtitleText, titleText, topicID, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'SURVEY',
    CONCAT('Topic: ', st.nameKey),
    'How would you rate street lighting in your area?',
    st.topicID,
    'SATISFACTION_5',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:survey:lighting'
FROM surveyTopic st
WHERE st.slug = 'lighting'
  AND NOT EXISTS (
      SELECT 1 FROM ballot
      WHERE ballotKind = 'SURVEY' AND details = 'demo_seed_slug:survey:lighting'
  );

INSERT INTO ballot (
    ballotKind, subtitleText, titleText, topicID, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'SURVEY',
    CONCAT('Topic: ', st.nameKey),
    'How would you rate local social services and community support?',
    st.topicID,
    'SATISFACTION_5',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:survey:social-services'
FROM surveyTopic st
WHERE st.slug = 'social-services'
  AND NOT EXISTS (
      SELECT 1 FROM ballot
      WHERE ballotKind = 'SURVEY' AND details = 'demo_seed_slug:survey:social-services'
  );

INSERT INTO ballot (
    ballotKind, subtitleText, titleText, topicID, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'SURVEY',
    CONCAT('Topic: ', st.nameKey),
    'How would you rate schools and education facilities in your area?',
    st.topicID,
    'SATISFACTION_5',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:survey:school'
FROM surveyTopic st
WHERE st.slug = 'school'
  AND NOT EXISTS (
      SELECT 1 FROM ballot
      WHERE ballotKind = 'SURVEY' AND details = 'demo_seed_slug:survey:school'
  );

INSERT INTO ballot (
    ballotKind, subtitleText, titleText, topicID, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'SURVEY',
    CONCAT('Topic: ', st.nameKey),
    'How would you rate healthcare access in your area?',
    st.topicID,
    'SATISFACTION_5',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:survey:healthcare'
FROM surveyTopic st
WHERE st.slug = 'healthcare'
  AND NOT EXISTS (
      SELECT 1 FROM ballot
      WHERE ballotKind = 'SURVEY' AND details = 'demo_seed_slug:survey:healthcare'
  );

INSERT INTO ballot (
    ballotKind, subtitleText, titleText, topicID, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'SURVEY',
    CONCAT('Topic: ', st.nameKey),
    'How would you rate local shops and business activity?',
    st.topicID,
    'SATISFACTION_5',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:survey:commerce'
FROM surveyTopic st
WHERE st.slug = 'commerce'
  AND NOT EXISTS (
      SELECT 1 FROM ballot
      WHERE ballotKind = 'SURVEY' AND details = 'demo_seed_slug:survey:commerce'
  );

-- ============================================================================
-- 2. ballotOption — rating scale 1–5 (required for voteSurvey / mobile rating UI)
-- ============================================================================

INSERT IGNORE INTO ballotOption (ballotID, sortOrder, optionValue, labelText)
SELECT b.ballotID, 1, 1, '1'
FROM ballot b
WHERE b.ballotKind = 'SURVEY' AND b.details LIKE 'demo_seed_slug:survey:%';

INSERT IGNORE INTO ballotOption (ballotID, sortOrder, optionValue, labelText)
SELECT b.ballotID, 2, 2, '2'
FROM ballot b
WHERE b.ballotKind = 'SURVEY' AND b.details LIKE 'demo_seed_slug:survey:%';

INSERT IGNORE INTO ballotOption (ballotID, sortOrder, optionValue, labelText)
SELECT b.ballotID, 3, 3, '3'
FROM ballot b
WHERE b.ballotKind = 'SURVEY' AND b.details LIKE 'demo_seed_slug:survey:%';

INSERT IGNORE INTO ballotOption (ballotID, sortOrder, optionValue, labelText)
SELECT b.ballotID, 4, 4, '4'
FROM ballot b
WHERE b.ballotKind = 'SURVEY' AND b.details LIKE 'demo_seed_slug:survey:%';

INSERT IGNORE INTO ballotOption (ballotID, sortOrder, optionValue, labelText)
SELECT b.ballotID, 5, 5, '5'
FROM ballot b
WHERE b.ballotKind = 'SURVEY' AND b.details LIKE 'demo_seed_slug:survey:%';

-- ============================================================================
-- 3. Optional sample votes (so list/results show averages before you vote)
--    Uses the first user in `users` if any; skipped when table is empty.
--    One rating per demo survey; re-run safe (INSERT IGNORE on PK).
-- ============================================================================

INSERT IGNORE INTO ballotVote (userID, ballotID, optionValue)
SELECT u.userID, b.ballotID,
       CASE st.slug
           WHEN 'roads' THEN 3
           WHEN 'transport' THEN 4
           WHEN 'safety' THEN 4
           WHEN 'greenery' THEN 5
           WHEN 'waste' THEN 2
           WHEN 'lighting' THEN 3
           WHEN 'social-services' THEN 4
           WHEN 'school' THEN 5
           WHEN 'healthcare' THEN 4
           WHEN 'commerce' THEN 3
           ELSE 4
       END
FROM ballot b
INNER JOIN surveyTopic st ON st.topicID = b.topicID
CROSS JOIN (SELECT userID FROM users ORDER BY userID LIMIT 1) u
WHERE b.ballotKind = 'SURVEY'
  AND b.details LIKE 'demo_seed_slug:survey:%'
  AND u.userID IS NOT NULL;

-- ============================================================================
-- 4. Verify (optional)
-- ============================================================================
-- SELECT st.slug, s.surveyID, s.surveyText, s.questionText, s.responseType, s.isActive
-- FROM survey s
-- JOIN surveyTopic st ON st.topicID = s.topicID
-- WHERE s.details LIKE 'demo_seed_slug:survey:%'
-- ORDER BY st.sortOrder;
--
-- SELECT * FROM surveyVotes sv
-- JOIN survey s ON s.surveyID = sv.surveyID
-- WHERE s.details LIKE 'demo_seed_slug:survey:%';
