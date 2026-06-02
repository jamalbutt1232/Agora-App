-- Row triggers for voterApp. Safe to re-run.
-- Requires: schema.sql (publicFigureVotingHistory with PRIMARY KEY historyID)

USE voterApp;

DROP TRIGGER IF EXISTS tr_pf_vote_hist_ins;
DROP TRIGGER IF EXISTS tr_pf_vote_hist_upd;

DELIMITER //

CREATE TRIGGER tr_pf_vote_hist_ins
AFTER INSERT ON publicFigureVotes
FOR EACH ROW
BEGIN
    INSERT INTO publicFigureVotingHistory (userID, figureID, answer, isGoldenvote, voteTime)
    VALUES (NEW.userID, NEW.figureID, NEW.answer, NEW.isGoldenvote, NEW.voteTime);
END//

CREATE TRIGGER tr_pf_vote_hist_upd
AFTER UPDATE ON publicFigureVotes
FOR EACH ROW
BEGIN
    INSERT INTO publicFigureVotingHistory (userID, figureID, answer, isGoldenvote, voteTime)
    VALUES (NEW.userID, NEW.figureID, NEW.answer, NEW.isGoldenvote, NEW.voteTime);
END//

DELIMITER ;
