-- Fix getPublicFigureTrend 500: totalVotes view incompatible with ONLY_FULL_GROUP_BY.
-- Safe to re-run (same as sql/views.sql).

USE voterApp;

DROP VIEW IF EXISTS totalVotes;

CREATE VIEW totalVotes AS
SELECT
    pf.figureID,
    pfv.answer,
    COUNT(pfv.answer) AS frequency,
    CURDATE() AS recordDate
FROM publicFigureVotes pfv
INNER JOIN publicFigure pf ON pf.figureID = pfv.figureID
GROUP BY pf.figureID, pfv.answer;
