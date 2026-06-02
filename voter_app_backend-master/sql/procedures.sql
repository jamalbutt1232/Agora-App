-- Stored procedures for voterApp (Schema V2). Safe to re-run.
-- Requires: schema.sql, views.sql (totalVotes)

USE voterApp;

DELIMITER //

DROP PROCEDURE IF EXISTS addVote//
CREATE PROCEDURE addVote(
    IN userID_ INT,
    IN figureID_ INT,
    IN vote_ TINYINT,
    IN isGoldenVote_ INT,
    OUT stat INT
)
BEGIN
    DECLARE remaining_votes INT;
    DECLARE daily_limit INT;
    DECLARE used_today INT;
    DECLARE is_premium BIT(1);
    DECLARE cur_golden BIT(1);
    DECLARE has_existing TINYINT DEFAULT 0;
    DECLARE active_golden_elsewhere TINYINT DEFAULT 0;

    SET stat = -4;

    IF NOT EXISTS (SELECT 1 FROM users WHERE userID = userID_) THEN
        SET stat = -4;
    ELSE
        SELECT COALESCE(premiumUser, 0) INTO is_premium FROM users WHERE userID = userID_;
        SET daily_limit = IF(is_premium = 1, 30, 250);

        SELECT COUNT(*) INTO used_today FROM publicFigureVotes
        WHERE userID = userID_
          AND DATE(voteTime) = CURDATE()
          AND isGoldenvote = 0;

        SET remaining_votes = daily_limit - used_today;

        SELECT COUNT(*) INTO has_existing FROM publicFigureVotes
        WHERE userID = userID_ AND figureID = figureID_;

        IF has_existing > 0 THEN
            SELECT COALESCE(isGoldenvote, 0) INTO cur_golden
            FROM publicFigureVotes
            WHERE userID = userID_ AND figureID = figureID_
            LIMIT 1;

            IF isGoldenVote_ = 1 AND cur_golden = 0 THEN
                SELECT COUNT(*) INTO active_golden_elsewhere FROM publicFigureVotes
                WHERE userID = userID_
                  AND isGoldenvote = 1
                  AND figureID <> figureID_;

                IF active_golden_elsewhere > 0 THEN
                    SET stat = -3;
                ELSE
                    UPDATE publicFigureVotes
                    SET answer = vote_ & 1,
                        isGoldenvote = 1,
                        voteTime = CURRENT_TIMESTAMP
                    WHERE userID = userID_ AND figureID = figureID_;
                    SET stat = remaining_votes;
                END IF;
            ELSE
                UPDATE publicFigureVotes
                SET answer = vote_ & 1,
                    voteTime = CURRENT_TIMESTAMP,
                    isGoldenvote = IF(isGoldenVote_ = 1, 1, 0)
                WHERE userID = userID_ AND figureID = figureID_;
                SET stat = remaining_votes;
            END IF;
        ELSEIF remaining_votes <= 0 THEN
            SET stat = -1;
        ELSEIF isGoldenVote_ = 1 THEN
            IF EXISTS (
                SELECT 1 FROM publicFigureVotes
                WHERE userID = userID_ AND isGoldenvote = 1
            ) THEN
                SET stat = -3;
            ELSE
                INSERT INTO publicFigureVotes (userID, figureID, answer, isGoldenvote)
                VALUES (userID_, figureID_, vote_ & 1, 1);
                SET stat = remaining_votes - 1;
            END IF;
        ELSE
            INSERT INTO publicFigureVotes (userID, figureID, answer, isGoldenvote)
            VALUES (userID_, figureID_, vote_ & 1, 0);
            SET stat = remaining_votes - 1;
        END IF;
    END IF;
END //

DROP PROCEDURE IF EXISTS addFigure//
CREATE PROCEDURE addFigure(
    IN PFname_in NVARCHAR(90),
    IN picture_in NVARCHAR(500),
    IN designation_in NVARCHAR(100),
    IN cityID_in INT,
    OUT figureID INT
)
BEGIN
    INSERT INTO publicFigure (PFname, picture, designation, cityID)
    VALUES (PFname_in, picture_in, designation_in, cityID_in);
    SELECT LAST_INSERT_ID() INTO figureID;
END //

DROP PROCEDURE IF EXISTS addQuestion//
CREATE PROCEDURE addQuestion(
    IN QuestionText_ NVARCHAR(2000),
    IN picture_ NVARCHAR(500),
    IN endDate_ TIMESTAMP,
    IN resultsPublic_ BIT(1),
    IN seeResultsBeforeVoting_ BIT(1),
    IN isActive_ BIT(1),
    IN details_ VARCHAR(2000),
    OUT questionID INT
)
BEGIN
    INSERT INTO ballot (
        ballotKind, titleText, responseType,
        picture, endDate, resultsPublic, seeResultsBeforeVoting, isActive, details
    )
    VALUES (
        'CONSULTATION', QuestionText_, 'BINARY_NULLABLE',
        picture_, endDate_, resultsPublic_, seeResultsBeforeVoting_, isActive_, details_
    );
    SELECT LAST_INSERT_ID() INTO questionID;

    INSERT IGNORE INTO ballotOption (ballotID, sortOrder, optionValue, labelText)
    VALUES (questionID, 0, 0, 'No'), (questionID, 1, 1, 'Yes');
END //

DROP PROCEDURE IF EXISTS voteOnQuestion//
CREATE PROCEDURE voteOnQuestion(
    IN userID_ INT,
    IN questionID_ INT,
    IN vote_ BIT(1),
    OUT stat INT
)
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM ballot
        WHERE ballotKind = 'CONSULTATION'
          AND isActive = 1
          AND ballotID = questionID_
          AND endDate > CURRENT_TIMESTAMP()
    ) THEN
        SET stat = -1;
    ELSEIF EXISTS (
        SELECT 1 FROM ballotVote WHERE userID = userID_ AND ballotID = questionID_
    ) THEN
        UPDATE ballotVote
        SET optionValue = vote_,
            updatedAt = CURRENT_TIMESTAMP
        WHERE userID = userID_ AND ballotID = questionID_;
        SET stat = 2;
    ELSE
        INSERT INTO ballotVote (userID, ballotID, optionValue)
        VALUES (userID_, questionID_, vote_);
        SET stat = 1;
    END IF;
END //

DROP PROCEDURE IF EXISTS voteSurvey//
CREATE PROCEDURE voteSurvey(
    IN userID_ INT,
    IN sID_ INT,
    IN answer_ TINYINT,
    OUT stat INT
)
BEGIN
    DECLARE rt VARCHAR(32) DEFAULT NULL;

    SELECT responseType INTO rt
    FROM ballot
    WHERE ballotKind = 'SURVEY'
      AND isActive = 1
      AND ballotID = sID_
      AND endDate > CURRENT_TIMESTAMP()
    LIMIT 1;

    IF rt IS NULL THEN
        SET stat = -1;
    ELSEIF rt IN ('SATISFACTION_5', 'LIKERT_5') THEN
        IF answer_ IS NULL OR answer_ < 1 OR answer_ > 5 THEN
            SET stat = -3;
        ELSE
            INSERT INTO ballotVote (userID, ballotID, optionValue, voteTime, updatedAt)
            VALUES (userID_, sID_, answer_, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON DUPLICATE KEY UPDATE
                optionValue = answer_,
                updatedAt = CURRENT_TIMESTAMP;
            SET stat = 1;
        END IF;
    ELSEIF rt = 'BINARY_NULLABLE' THEN
        IF answer_ IS NOT NULL AND answer_ NOT IN (0, 1) THEN
            SET stat = -3;
        ELSE
            INSERT INTO ballotVote (userID, ballotID, optionValue, voteTime, updatedAt)
            VALUES (userID_, sID_, answer_, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON DUPLICATE KEY UPDATE
                optionValue = answer_,
                updatedAt = CURRENT_TIMESTAMP;
            SET stat = 1;
        END IF;
    ELSE
        SET stat = -3;
    END IF;
END //

DROP PROCEDURE IF EXISTS updateVoteHistory//
CREATE PROCEDURE updateVoteHistory()
BEGIN
    INSERT INTO voteHistory (figureID, answer, frequency, recordDate)
    SELECT figureID, answer, frequency, recordDate FROM totalVotes
    ON DUPLICATE KEY UPDATE frequency = VALUES(frequency);
END //

DROP PROCEDURE IF EXISTS resetDailyVotes//
CREATE PROCEDURE resetDailyVotes()
BEGIN
    SELECT 1;
END //

DROP PROCEDURE IF EXISTS updateTrendTable//
CREATE PROCEDURE updateTrendTable()
BEGIN
    INSERT INTO voteHistory (figureID, answer, frequency, recordDate)
    SELECT figureID, answer, frequency, recordDate FROM totalVotes
    ON DUPLICATE KEY UPDATE frequency = VALUES(frequency);
END //

DROP PROCEDURE IF EXISTS filteredPublicFigureVotes//
CREATE PROCEDURE filteredPublicFigureVotes(
    IN figureID_ INT,
    IN filterCity INT,
    IN cityIDs VARCHAR(10000),
    IN minAge INT,
    IN maxAge INT,
    IN filterGender INT,
    IN gender_ CHAR(2)
)
BEGIN
    IF filterCity = 0 THEN
        IF filterGender = 0 THEN
            SELECT publicFigureVotes.figureID, answer, COUNT(answer) AS frequency
            FROM publicFigureVotes
            JOIN users ON users.userID = publicFigureVotes.userID
            WHERE publicFigureVotes.figureID = figureID_
              AND age >= minAge AND age <= maxAge
            GROUP BY publicFigureVotes.figureID, answer;
        ELSE
            SELECT publicFigureVotes.figureID, answer, COUNT(answer) AS frequency
            FROM publicFigureVotes
            JOIN users ON users.userID = publicFigureVotes.userID
            WHERE publicFigureVotes.figureID = figureID_
              AND age >= minAge AND age <= maxAge AND gender = gender_
            GROUP BY publicFigureVotes.figureID, answer;
        END IF;
    ELSE
        IF filterGender = 0 THEN
            SELECT publicFigureVotes.figureID, answer, COUNT(answer) AS frequency
            FROM publicFigureVotes
            JOIN users ON users.userID = publicFigureVotes.userID
            WHERE publicFigureVotes.figureID = figureID_
              AND age >= minAge AND age <= maxAge
              AND FIND_IN_SET(cityID, cityIDs) > 0
            GROUP BY publicFigureVotes.figureID, answer;
        ELSE
            SELECT publicFigureVotes.figureID, answer, COUNT(answer) AS frequency
            FROM publicFigureVotes
            JOIN users ON users.userID = publicFigureVotes.userID
            WHERE publicFigureVotes.figureID = figureID_
              AND age >= minAge AND age <= maxAge
              AND FIND_IN_SET(cityID, cityIDs) > 0 AND gender = gender_
            GROUP BY publicFigureVotes.figureID, answer;
        END IF;
    END IF;
END //

DROP PROCEDURE IF EXISTS filteredQuestionPollVotes//
CREATE PROCEDURE filteredQuestionPollVotes(
    IN qID INT,
    IN filterCity INT,
    IN cityIDs VARCHAR(10000),
    IN minAge INT,
    IN maxAge INT,
    IN filterGender INT,
    IN gender_ CHAR(2)
)
BEGIN
    IF filterCity = 0 THEN
        IF filterGender = 0 THEN
            SELECT questionPollVotes.questionPollID, answer, COUNT(answer) AS frequency
            FROM questionPollVotes
            JOIN users ON users.userID = questionPollVotes.userID
            WHERE questionPollVotes.questionPollID = qID
              AND age >= minAge AND age <= maxAge
            GROUP BY questionPollVotes.questionPollID, answer;
        ELSE
            SELECT questionPollVotes.questionPollID, answer, COUNT(answer) AS frequency
            FROM questionPollVotes
            JOIN users ON users.userID = questionPollVotes.userID
            WHERE questionPollVotes.questionPollID = qID
              AND age >= minAge AND age <= maxAge AND gender = gender_
            GROUP BY questionPollVotes.questionPollID, answer;
        END IF;
    ELSE
        IF filterGender = 0 THEN
            SELECT questionPollVotes.questionPollID, answer, COUNT(answer) AS frequency
            FROM questionPollVotes
            JOIN users ON users.userID = questionPollVotes.userID
            WHERE questionPollVotes.questionPollID = qID
              AND age >= minAge AND age <= maxAge
              AND FIND_IN_SET(cityID, cityIDs) > 0
            GROUP BY questionPollVotes.questionPollID, answer;
        ELSE
            SELECT questionPollVotes.questionPollID, answer, COUNT(answer) AS frequency
            FROM questionPollVotes
            JOIN users ON users.userID = questionPollVotes.userID
            WHERE questionPollVotes.questionPollID = qID
              AND age >= minAge AND age <= maxAge
              AND FIND_IN_SET(cityID, cityIDs) > 0 AND gender = gender_
            GROUP BY questionPollVotes.questionPollID, answer;
        END IF;
    END IF;
END //

DELIMITER ;
