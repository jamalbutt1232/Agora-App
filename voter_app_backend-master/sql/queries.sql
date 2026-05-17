where admins.passwordHash = 'mudimudi'
select * from publicFigure join publicFigureLocations
on publicFigure.figureID = publicFigureLocations.figureID

SET SESSION group_concat_max_len = 2000000;
select publicFigure.figureID, PFname, picture, designation, GROUP_CONCAT(cityID) as cities from publicFigure join publicFigureLocations
on publicFigure.figureID = publicFigureLocations.figureID
GROUP BY publicFigure.figureID


select questionPoll.questionPollID, QuestionText, creationDate, endDate, resultsPublic, seeResultsbeforeVoting, isActive, GROUP_CONCAT(cityID) as cities from questionPoll 
join questionPollLocations on questionPoll.questionPollID = questionPollLocations.questionPollID
group by questionPoll.questionPollID
