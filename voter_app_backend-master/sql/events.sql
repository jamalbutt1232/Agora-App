-- Scheduled MySQL events. Safe to re-run (drops and recreates).
-- Requires: procedures.sql, triggers.sql
-- Server: SET GLOBAL event_scheduler = ON;

USE voterApp;

DROP EVENT IF EXISTS resetVotes;
DROP EVENT IF EXISTS managePublicFigureVotes;
DROP EVENT IF EXISTS deleteOldVotes;
DROP EVENT IF EXISTS insertIntoVotingHistory;

CREATE EVENT resetVotes
ON SCHEDULE EVERY 1 DAY
STARTS (TIMESTAMP(CURRENT_DATE) + INTERVAL 1 DAY + INTERVAL 1 MINUTE)
DO CALL resetDailyVotes();

CREATE EVENT managePublicFigureVotes
ON SCHEDULE EVERY 1 DAY
STARTS (TIMESTAMP(CURRENT_DATE) + INTERVAL 1 DAY + INTERVAL 1 MINUTE)
DO CALL updateTrendTable();

CREATE EVENT deleteOldVotes
ON SCHEDULE EVERY 1 DAY
STARTS (TIMESTAMP(CURRENT_DATE) + INTERVAL 1 DAY + INTERVAL 5 MINUTE)
DO
    DELETE FROM publicFigureVotes
    WHERE voteTime < NOW() - INTERVAL 7 DAY
      AND userID != 0;
