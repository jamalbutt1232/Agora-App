-- Analytics views. Safe to re-run.
-- Requires: schema.sql (publicFigure, publicFigureVotes)

USE voterApp;

DROP VIEW IF EXISTS totalVotes;

-- Today's live vote totals per figure/answer (recordDate = CURDATE()).
-- Use CURDATE() in SELECT (not a joined alias) for ONLY_FULL_GROUP_BY compatibility.
CREATE VIEW totalVotes AS
SELECT
    pf.figureID,
    pfv.answer,
    COUNT(pfv.answer) AS frequency,
    CURDATE() AS recordDate
FROM publicFigureVotes pfv
INNER JOIN publicFigure pf ON pf.figureID = pfv.figureID
GROUP BY pf.figureID, pfv.answer;
