DELIMITER //
drop procedure addVote//
create PROCEDURE addVote(
	in userID_ int,
    in figureID_ int,
    in vote_ bit(1),
	in isGoldenVote_ int,
    out stat int
)
BEGIN
	declare vote_time timestamp;
    declare remaining_votes int;
    declare isgoldenVoteAvailable int;
    
	select dailyVotes from users
	where userID = userID_
	into remaining_votes;
	
	if remaining_votes = 0  then
		set stat = -1;
	elseif exists(
			select voteTime from publicFigureVotes
			where userID = userID_ and figureID = figureID_
			) then
		set stat = -2;
	elseif isGoldenVote_ = 1 then
		
		select goldenVoteAvailable from users
		where userID = userID_
		into isgoldenVoteAvailable;
		if isgoldenVoteAvailable = 0 then
			set stat = -3 ;
		
 		else
 			insert into publicFigureVotes(userID, figureID, answer, isGoldenvote)
 			values(userID_ , figureID_, vote_, 1);
 			
			update users
 			set goldenVoteAvailable = 0, dailyVotes = remaining_votes - 1
 			where userID = userID_;
			set stat = remaining_votes-1;
		end if;
	else
				
		insert into publicFigureVotes(userID, figureID, answer, isGoldenvote)
		values(userID_ , figureID_, vote_, 0);
		
		update users
		set dailyVotes = remaining_votes - 1
		where userID = userID_;
		set stat = remaining_votes-1;
		
	end if;
END //
DELIMITER ;

DELIMITER //

create PROCEDURE addFigure(
	in PFname_in nvarchar(90),
    in picture_in nvarchar(500),
    in designation_in nvarchar(100),
	in cityID_in int,
	out figureID int
)
BEGIN
	insert into publicFigure(PFname, picture, designation, cityID)
    values (PFname_in, picture_in, designation_in, cityID_in); 
	select last_insert_id() into figureID;  
END //
DELIMITER ;

DELIMITER //

create PROCEDURE addQuestion(
	in QuestionText_ nvarchar(2000),
    in picture_ nvarchar(500),
	in endDate_ timestamp,
    in resultsPublic_ bit(1),
    in seeResultsBeforeVoting_ bit(1),
    in isActive_ bit(1),
	in details_ varchar(2000),
    out questionID int
)
BEGIN
	insert into questionPoll(QuestionText, picture, endDate, resultsPublic, seeResultsBeforeVoting, isActive, details)
    values (QuestionText_, picture_, endDate_, resultsPublic_, seeResultsBeforeVoting_, isActive_, details_);
    select last_insert_id() into questionID;  
END //
DELIMITER ;


-- call voteOnQuestion(1, 6, 1, @ou);
-- select @ou

DELIMITER //
drop procedure voteOnQuestion//
create PROCEDURE voteOnQuestion(
	in userID_ int,
    in questionID_ int,
    in vote_ bit(1),
    out stat int
)
BEGIN
	if not exists(
			select endDate from questionPoll
            where isActive = 1 and questionPollID = questionID_ and endDate > CURRENT_TIMESTAMP()
			) then
		set stat = -1;
    elseif exists (
			select * from questionPollVotes where userID = userID_ and questionPollID = questionID_
		) then
        set stat = -2;
	else
		insert into questionPollVotes(userID, questionPollID, answer)
		values(userID_ , questionID_, vote_);
        set stat = 1;
	end if;
END //
DELIMITER ;



DELIMITER //
drop procedure voteSurvey//
create PROCEDURE voteSurvey(
	in userID_ int,
    in sID_ int,
    in vote_ bit(1),
    out stat int
)
BEGIN
	if not exists(
			select endDate from survey
            where isActive = 1 and surveyID = sID_ and endDate > CURRENT_TIMESTAMP()
			) then
		set stat = -1;
    elseif exists (
			select * from surveyVotes where userID = userID_ and surveyID = sID_
		) then
        set stat = -2;
	else
		insert into surveyVotes(userID, surveyID, answer)
		values(userID_ , sID_, vote_);
        set stat = 1;
	end if;
END //
DELIMITER ;

DELIMITER //
-- drop procedure updateVoteHistory//
create PROCEDURE updateVoteHistory()
BEGIN
    INSERT INTO voteHistory
	select * from totalVotes;
END //
DELIMITER ;

DELIMITER //
-- drop procedure resetDailyVotes//
create PROCEDURE resetDailyVotes()
BEGIN
	update users
    set dailyVotes = 250
    where premiumUser = 0;
END //
DELIMITER ;

DELIMITER //
-- drop procedure addVote//
create PROCEDURE updateTrendTable()
BEGIN
	insert into voteHistory
	select * from totalVotes;
END //
DELIMITER ;

DELIMITER //
drop procedure filteredPublicFigureVotes//
create PROCEDURE filteredPublicFigureVotes(
    in figureID_ int,
    in filterCity int, 
    in cityIDs varchar(10000),
    in minAge int, 
    in maxAge int,
    in filterGender int,
    in gender_ char(2)
)
BEGIN
	if filterCity = 0 then
		if filterGender = 0 then
			select publicFigureVotes.figureID, answer, count(answer) as frequency from publicFigureVotes
			join users on users.userID = publicFigureVotes.userID
			where publicFigureVotes.figureID = figureID_ and age >= minAge and age <= maxAge
			group by publicFigureVotes.figureID, answer;
		else
			select publicFigureVotes.figureID, answer, count(answer) as frequency from publicFigureVotes
			join users on users.userID = publicFigureVotes.userID
			where publicFigureVotes.figureID = figureID_ and age >= minAge and age <= maxAge and gender = gender_
			group by publicFigureVotes.figureID, answer;
        end if;
	else
		if filterGender = 0 then
			select publicFigureVotes.figureID, answer, count(answer) as frequency from publicFigureVotes
			join users on users.userID = publicFigureVotes.userID
			where publicFigureVotes.figureID = figureID_ and age >= minAge and age <= maxAge and find_in_set(cityID, cityIDs) > 0
			group by publicFigureVotes.figureID, answer;
		else
			select publicFigureVotes.figureID, answer, count(answer) as frequency from publicFigureVotes
			join users on users.userID = publicFigureVotes.userID
			where publicFigureVotes.figureID = figureID_ and age >= minAge and age <= maxAge and find_in_set(cityID, cityIDs) > 0 and gender = gender_
			group by publicFigureVotes.figureID, answer;
        end if;
    end if;
END //
DELIMITER ;


DELIMITER //
-- drop procedure filteredQuestionPollVotes//
create PROCEDURE filteredQuestionPollVotes(
    in qID int,
    in filterCity int, 
    in cityIDs varchar(10000),
    in minAge int, 
    in maxAge int,
    in filterGender int,
    in gender_ char(2)
)
BEGIN
	if filterCity = 0 then
		if filterGender = 0 then
			select questionPollVotes.questionPollID, answer, count(answer) as frequency from questionPollVotes
			join users on users.userID = questionPollVotes.userID
			where questionPollVotes.questionPollID = qID and age >= minAge and age <= maxAge
			group by questionPollVotes.questionPollID, answer;

		else
			select questionPollVotes.questionPollID, answer, count(answer) as frequency from questionPollVotes
			join users on users.userID = questionPollVotes.userID
			where questionPollVotes.questionPollID = qID and age >= minAge and age <= maxAge and  gender = gender_
			group by questionPollVotes.questionPollID, answer;
			
        end if;
	else
		if filterGender = 0 then
			select questionPollVotes.questionPollID, answer, count(answer) as frequency from questionPollVotes
			join users on users.userID = questionPollVotes.userID
			where questionPollVotes.questionPollID = qID and age >= minAge and age <= maxAge and find_in_set(cityID, cityIDs) > 0
			group by questionPollVotes.questionPollID, answer;

		else
			select questionPollVotes.questionPollID, answer, count(answer) as frequency from questionPollVotes
			join users on users.userID = questionPollVotes.userID
			where questionPollVotes.questionPollID = qID and age >= minAge and age <= maxAge and find_in_set(cityID, cityIDs) > 0 and gender = gender_
			group by questionPollVotes.questionPollID, answer;
        end if;
    end if;
END //
DELIMITER ;