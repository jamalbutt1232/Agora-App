-- Demo seed data for local / QA testing (Schema V2).
-- Run after seed_cities.sql (requires province/city rows).
-- Safe to re-run: uses demo_seed_slug in ballot.details and unique publicFigure.PFname.
-- Inserts into physical tables only (ballot, ballotLocation, ballotOption, publicFigure).
-- Legacy views questionPoll / questionPollLocations read from these tables automatically.

USE voterApp;

-- ============================================================================
-- 1. Sample public figures (politicians)
--    Columns: PFname, picture, designation, cityID
--    One row per named figure; skipped if PFname already exists.
-- ============================================================================

INSERT INTO publicFigure (PFname, picture, designation, cityID)
SELECT 'Demo Mayor Alessandro Rossi',
       'https://api.dicebear.com/7.x/notionists/png?seed=demo-alessandro-rossi&backgroundColor=c0aede',
       'Mayor',
       (SELECT cityID FROM city WHERE cityName = 'Roma' ORDER BY cityID LIMIT 1)
WHERE NOT EXISTS (SELECT 1 FROM publicFigure WHERE PFname = 'Demo Mayor Alessandro Rossi');

INSERT INTO publicFigure (PFname, picture, designation, cityID)
SELECT 'Demo Councillor Lucia Bianchi',
       'https://api.dicebear.com/7.x/notionists/png?seed=demo-lucia-bianchi&backgroundColor=ffd5dc',
       'City Councillor',
       (SELECT cityID FROM city WHERE cityName = 'Milano' ORDER BY cityID LIMIT 1)
WHERE NOT EXISTS (SELECT 1 FROM publicFigure WHERE PFname = 'Demo Councillor Lucia Bianchi');

INSERT INTO publicFigure (PFname, picture, designation, cityID)
SELECT 'Demo MP Giuseppe Verdi',
       'https://api.dicebear.com/7.x/notionists/png?seed=demo-giuseppe-verdi&backgroundColor=d1f4d1',
       'Member of Parliament',
       (SELECT cityID FROM city WHERE cityName = 'Napoli' ORDER BY cityID LIMIT 1)
WHERE NOT EXISTS (SELECT 1 FROM publicFigure WHERE PFname = 'Demo MP Giuseppe Verdi');

INSERT INTO publicFigure (PFname, picture, designation, cityID)
SELECT 'Demo Mayor Elena Martini',
       'https://api.dicebear.com/7.x/notionists/png?seed=demo-elena-martini&backgroundColor=ffdfbf',
       'Mayor',
       (SELECT cityID FROM city WHERE cityName = 'Bologna' ORDER BY cityID LIMIT 1)
WHERE NOT EXISTS (SELECT 1 FROM publicFigure WHERE PFname = 'Demo Mayor Elena Martini');

INSERT INTO publicFigure (PFname, picture, designation, cityID)
SELECT 'Demo Councillor Marco Ferro',
       'https://api.dicebear.com/7.x/notionists/png?seed=demo-marco-ferro&backgroundColor=cce5ff',
       'City Councillor',
       (SELECT cityID FROM city WHERE cityName = 'Torino' ORDER BY cityID LIMIT 1)
WHERE NOT EXISTS (SELECT 1 FROM publicFigure WHERE PFname = 'Demo Councillor Marco Ferro');

INSERT INTO publicFigure (PFname, picture, designation, cityID)
SELECT 'Demo Senator Sara Conti',
       'https://api.dicebear.com/7.x/notionists/png?seed=demo-sara-conti&backgroundColor=e8d7ff',
       'Senator',
       (SELECT cityID FROM city WHERE cityName = 'Firenze' ORDER BY cityID LIMIT 1)
WHERE NOT EXISTS (SELECT 1 FROM publicFigure WHERE PFname = 'Demo Senator Sara Conti');

INSERT INTO publicFigure (PFname, picture, designation, cityID)
SELECT 'Demo Mayor Antonio Russo',
       'https://api.dicebear.com/7.x/notionists/png?seed=demo-antonio-russo&backgroundColor=fff4bd',
       'Mayor',
       (SELECT cityID FROM city WHERE cityName = 'Palermo' ORDER BY cityID LIMIT 1)
WHERE NOT EXISTS (SELECT 1 FROM publicFigure WHERE PFname = 'Demo Mayor Antonio Russo');

INSERT INTO publicFigure (PFname, picture, designation, cityID)
SELECT 'Demo Councillor Giulia Costa',
       'https://api.dicebear.com/7.x/notionists/png?seed=demo-giulia-costa&backgroundColor=b6e3f4',
       'City Councillor',
       (SELECT cityID FROM city WHERE cityName = 'Bari' ORDER BY cityID LIMIT 1)
WHERE NOT EXISTS (SELECT 1 FROM publicFigure WHERE PFname = 'Demo Councillor Giulia Costa');

-- Backfill portraits when demo rows were inserted earlier without pictures.
UPDATE publicFigure SET picture = 'https://api.dicebear.com/7.x/notionists/png?seed=demo-alessandro-rossi&backgroundColor=c0aede'
WHERE PFname = 'Demo Mayor Alessandro Rossi' AND (picture IS NULL OR TRIM(picture) = '');

UPDATE publicFigure SET picture = 'https://api.dicebear.com/7.x/notionists/png?seed=demo-lucia-bianchi&backgroundColor=ffd5dc'
WHERE PFname = 'Demo Councillor Lucia Bianchi' AND (picture IS NULL OR TRIM(picture) = '');

UPDATE publicFigure SET picture = 'https://api.dicebear.com/7.x/notionists/png?seed=demo-giuseppe-verdi&backgroundColor=d1f4d1'
WHERE PFname = 'Demo MP Giuseppe Verdi' AND (picture IS NULL OR TRIM(picture) = '');

UPDATE publicFigure SET picture = 'https://api.dicebear.com/7.x/notionists/png?seed=demo-elena-martini&backgroundColor=ffdfbf'
WHERE PFname = 'Demo Mayor Elena Martini' AND (picture IS NULL OR TRIM(picture) = '');

UPDATE publicFigure SET picture = 'https://api.dicebear.com/7.x/notionists/png?seed=demo-marco-ferro&backgroundColor=cce5ff'
WHERE PFname = 'Demo Councillor Marco Ferro' AND (picture IS NULL OR TRIM(picture) = '');

UPDATE publicFigure SET picture = 'https://api.dicebear.com/7.x/notionists/png?seed=demo-sara-conti&backgroundColor=e8d7ff'
WHERE PFname = 'Demo Senator Sara Conti' AND (picture IS NULL OR TRIM(picture) = '');

UPDATE publicFigure SET picture = 'https://api.dicebear.com/7.x/notionists/png?seed=demo-antonio-russo&backgroundColor=fff4bd'
WHERE PFname = 'Demo Mayor Antonio Russo' AND (picture IS NULL OR TRIM(picture) = '');

UPDATE publicFigure SET picture = 'https://api.dicebear.com/7.x/notionists/png?seed=demo-giulia-costa&backgroundColor=b6e3f4'
WHERE PFname = 'Demo Councillor Giulia Costa' AND (picture IS NULL OR TRIM(picture) = '');

-- ============================================================================
-- 2. Consultations (ballot rows, ballotKind = CONSULTATION)
--    details = demo_seed_slug:<topic> for idempotent re-runs.
--    titleText → questionPoll.QuestionText via compatibility view.
-- ============================================================================

INSERT INTO ballot (
    ballotKind, titleText, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'CONSULTATION',
    'Do you support increased funding for local road maintenance and pothole repairs?',
    'BINARY_NULLABLE',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:roads'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM ballot
    WHERE ballotKind = 'CONSULTATION' AND details = 'demo_seed_slug:roads'
);

INSERT INTO ballot (
    ballotKind, titleText, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'CONSULTATION',
    'Do you support expanding access to primary healthcare services in your municipality?',
    'BINARY_NULLABLE',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:healthcare'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM ballot
    WHERE ballotKind = 'CONSULTATION' AND details = 'demo_seed_slug:healthcare'
);

INSERT INTO ballot (
    ballotKind, titleText, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'CONSULTATION',
    'Do you support improving public transport frequency and reliability?',
    'BINARY_NULLABLE',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:transport'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM ballot
    WHERE ballotKind = 'CONSULTATION' AND details = 'demo_seed_slug:transport'
);

INSERT INTO ballot (
    ballotKind, titleText, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'CONSULTATION',
    'Do you support investing more in local schools and vocational training programs?',
    'BINARY_NULLABLE',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:education'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM ballot
    WHERE ballotKind = 'CONSULTATION' AND details = 'demo_seed_slug:education'
);

INSERT INTO ballot (
    ballotKind, titleText, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'CONSULTATION',
    'Do you support stronger municipal waste collection and street sanitation services?',
    'BINARY_NULLABLE',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:sanitation'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM ballot
    WHERE ballotKind = 'CONSULTATION' AND details = 'demo_seed_slug:sanitation'
);

INSERT INTO ballot (
    ballotKind, titleText, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'CONSULTATION',
    'Do you support additional funding for local police and public safety initiatives?',
    'BINARY_NULLABLE',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:public_safety'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM ballot
    WHERE ballotKind = 'CONSULTATION' AND details = 'demo_seed_slug:public_safety'
);

INSERT INTO ballot (
    ballotKind, titleText, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'CONSULTATION',
    'Do you support modernizing the municipal electricity grid and reducing outages?',
    'BINARY_NULLABLE',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:electricity'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM ballot
    WHERE ballotKind = 'CONSULTATION' AND details = 'demo_seed_slug:electricity'
);

INSERT INTO ballot (
    ballotKind, titleText, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'CONSULTATION',
    'Do you support upgrades to water supply infrastructure and leak prevention?',
    'BINARY_NULLABLE',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:water_supply'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM ballot
    WHERE ballotKind = 'CONSULTATION' AND details = 'demo_seed_slug:water_supply'
);

INSERT INTO ballot (
    ballotKind, titleText, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'CONSULTATION',
    'Do you support new green spaces, tree planting, and local environmental protection measures?',
    'BINARY_NULLABLE',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:environment'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM ballot
    WHERE ballotKind = 'CONSULTATION' AND details = 'demo_seed_slug:environment'
);

INSERT INTO ballot (
    ballotKind, titleText, responseType,
    endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
)
SELECT
    'CONSULTATION',
    'Do you support local programs to create jobs and support small businesses?',
    'BINARY_NULLABLE',
    DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 90 DAY),
    1, 0, 1,
    'demo_seed_slug:employment'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM ballot
    WHERE ballotKind = 'CONSULTATION' AND details = 'demo_seed_slug:employment'
);

-- ============================================================================
-- 3. ballotLocation — link each consultation to cities from seed_cities.sql
--    Exposed as questionPollLocations (questionPollID, cityID).
-- ============================================================================

INSERT IGNORE INTO ballotLocation (ballotID, cityID)
SELECT b.ballotID, c.cityID
FROM ballot b
INNER JOIN city c ON c.cityName IN ('Roma', 'Milano', 'Torino')
WHERE b.details = 'demo_seed_slug:roads' AND b.ballotKind = 'CONSULTATION';

INSERT IGNORE INTO ballotLocation (ballotID, cityID)
SELECT b.ballotID, c.cityID
FROM ballot b
INNER JOIN city c ON c.cityName IN ('Napoli', 'Bologna', 'Firenze')
WHERE b.details = 'demo_seed_slug:healthcare' AND b.ballotKind = 'CONSULTATION';

INSERT IGNORE INTO ballotLocation (ballotID, cityID)
SELECT b.ballotID, c.cityID
FROM ballot b
INNER JOIN city c ON c.cityName IN ('Milano', 'Roma', 'Bologna')
WHERE b.details = 'demo_seed_slug:transport' AND b.ballotKind = 'CONSULTATION';

INSERT IGNORE INTO ballotLocation (ballotID, cityID)
SELECT b.ballotID, c.cityID
FROM ballot b
INNER JOIN city c ON c.cityName IN ('Firenze', 'Bologna', 'Torino')
WHERE b.details = 'demo_seed_slug:education' AND b.ballotKind = 'CONSULTATION';

INSERT IGNORE INTO ballotLocation (ballotID, cityID)
SELECT b.ballotID, c.cityID
FROM ballot b
INNER JOIN city c ON c.cityName IN ('Palermo', 'Bari', 'Napoli')
WHERE b.details = 'demo_seed_slug:sanitation' AND b.ballotKind = 'CONSULTATION';

INSERT IGNORE INTO ballotLocation (ballotID, cityID)
SELECT b.ballotID, c.cityID
FROM ballot b
INNER JOIN city c ON c.cityName IN ('Torino', 'Genova', 'Milano')
WHERE b.details = 'demo_seed_slug:public_safety' AND b.ballotKind = 'CONSULTATION';

INSERT IGNORE INTO ballotLocation (ballotID, cityID)
SELECT b.ballotID, c.cityID
FROM ballot b
INNER JOIN city c ON c.cityName IN ('Catania', 'Napoli', 'Palermo')
WHERE b.details = 'demo_seed_slug:electricity' AND b.ballotKind = 'CONSULTATION';

INSERT IGNORE INTO ballotLocation (ballotID, cityID)
SELECT b.ballotID, c.cityID
FROM ballot b
INNER JOIN city c ON c.cityName IN ('Bari', 'Roma', 'Bologna')
WHERE b.details = 'demo_seed_slug:water_supply' AND b.ballotKind = 'CONSULTATION';

INSERT IGNORE INTO ballotLocation (ballotID, cityID)
SELECT b.ballotID, c.cityID
FROM ballot b
INNER JOIN city c ON c.cityName IN ('Genova', 'Firenze', 'Torino')
WHERE b.details = 'demo_seed_slug:environment' AND b.ballotKind = 'CONSULTATION';

INSERT IGNORE INTO ballotLocation (ballotID, cityID)
SELECT b.ballotID, c.cityID
FROM ballot b
INNER JOIN city c ON c.cityName IN ('Milano', 'Palermo', 'Bari', 'Bologna')
WHERE b.details = 'demo_seed_slug:employment' AND b.ballotKind = 'CONSULTATION';

-- ============================================================================
-- 4. ballotOption — Yes (1) / No (0) for each demo consultation
--    Matches addQuestion procedure and voteOnQuestion (0/1).
-- ============================================================================

INSERT IGNORE INTO ballotOption (ballotID, sortOrder, optionValue, labelText)
SELECT b.ballotID, 0, 0, 'No'
FROM ballot b
WHERE b.ballotKind = 'CONSULTATION'
  AND b.details LIKE 'demo_seed_slug:%';

INSERT IGNORE INTO ballotOption (ballotID, sortOrder, optionValue, labelText)
SELECT b.ballotID, 1, 1, 'Yes'
FROM ballot b
WHERE b.ballotKind = 'CONSULTATION'
  AND b.details LIKE 'demo_seed_slug:%';

UPDATE publicFigure SET isVerified = 1 WHERE PFname LIKE 'Demo %';

-- ============================================================================
-- 5. Sanity check (optional; comment out for automated pipelines)
-- ============================================================================
-- SELECT COUNT(*) AS demo_figures FROM publicFigure WHERE PFname LIKE 'Demo %';
-- SELECT COUNT(*) AS demo_consultations FROM ballot WHERE details LIKE 'demo_seed_slug:%';
-- SELECT b.details, COUNT(bl.cityID) AS cities
-- FROM ballot b
-- LEFT JOIN ballotLocation bl ON bl.ballotID = b.ballotID
-- WHERE b.details LIKE 'demo_seed_slug:%'
-- GROUP BY b.ballotID, b.details;
