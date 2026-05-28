-- drop database voterApp;
DROP DATABASE IF EXISTS voterApp;
-- create database voterApp;
CREATE DATABASE IF NOT EXISTS voterApp;
USE voterApp;


create table province(
	provinceID int AUTO_INCREMENT PRIMARY KEY,
    provinceName nvarchar(100) not null
);

create table city(
    cityID int AUTO_INCREMENT PRIMARY KEY,
	provinceID int,
    foreign key (provinceID) references province(provinceID)
		on update cascade on delete cascade,
	cityName nvarchar(100)
);

create table users(
    userID int AUTO_INCREMENT PRIMARY KEY,
	Uname nvarchar(90),
    email nvarchar(200),
    gender char(2),
    cityID int,
    provinceID int,
    age int,
    passwordHash char(60),
    vCode int,
    verified bit(1) default 0,
    premiumUser bit(1) default 0,
    signupDate timestamp default current_timestamp,
    dailyVotes int default 5,
    goldenVoteAvailable bit(1) default 1,
    stripeCustomerID varchar(255),
    googleID varchar(255),
    authProvider varchar(30) default 'local',
    picture varchar(500),
    foreign key (provinceID) references province(provinceID) on update cascade on delete cascade,
    foreign key (cityID) references city(cityID) on update cascade on delete cascade,
	unique(email),
    unique(googleID)
);   

create table admins(
    Uname nvarchar(90),
    email nvarchar(200),
    passwordHash char(60)
);
INSERT INTO admins (Uname, email, passwordHash)
VALUES (
  'Local Admin',
  'admin@test.com',
  '$2b$12$PASTE_YOUR_GENERATED_HASH_HERE'
);

create table publicFigure(
    figureID int primary key AUTO_INCREMENT,
    PFname nvarchar(90),
    picture nvarchar(500),
    designation nvarchar(100),
    cityID int,
    foreign key (cityID) references city(cityID) on update cascade on delete cascade
);


create table publicFigureVotes(
    userID int,
    figureID int,
    answer bit(1),
    isGoldenvote bit(1) default 0,
    voteTime timestamp default current_timestamp,
    foreign key (userID) references users(userID) on update cascade on delete cascade,
    foreign key (figureID) references publicFigure(figureID) on update cascade on delete cascade,
    primary key (userID, figureID)
);

create table questionPoll(
    questionPollID  int primary key AUTO_INCREMENT,
    QuestionText nvarchar(2000),
    picture nvarchar(500),
    creationDate timestamp default current_timestamp,
    endDate timestamp,
    resultsPublic bit(1),
    seeResultsBeforeVoting bit(1),
    isActive bit(1),
    details varchar(2000)
);

create table questionPollLocations(
    questionPollID int,
    cityID int,
	foreign key (questionPollID) references questionPoll(questionPollID) on update cascade on delete cascade,
    foreign key (cityID) references city(cityID) on update cascade on delete cascade,
    primary Key (questionPollID, cityID)
);

create table questionPollVotes(
    userID int,
    questionPollID int,
    answer bit(1),
    voteTime timestamp default current_timestamp,
    foreign key (userID) references users(userID) on update cascade on delete cascade,
    foreign key (questionPollID) references questionPoll(questionPollID) on update cascade on delete cascade,
    primary key (userID, questionPollID)
);


create table voteHistory(
	figureID int not null, 
    answer bit(1) not null,
    frequency int not null,
	recordDate DATE not null,
    primary key (figureID, answer, frequency, recordDate),
	foreign key (figureID) references publicFigure(figureID) on update cascade on delete cascade
);

create table suggestions(
	suggestionID int auto_increment primary key,
    pfName varchar(90),
    picture nvarchar(500),
    designation nvarchar (100),
    cityID int,
    foreign key (cityID) references city(cityID) on update cascade on delete cascade
);
    

create table complaints(
	complaintID int auto_increment primary key,
    pfID int, 
    userID int, 
    complaintText nvarchar(1000),
    foreign key (pfID) references publicFigure(figureID) on update cascade on delete cascade,
    foreign key (userID) references users(userID) on update cascade on delete cascade
);

create table publicFigureFavourites(
    userID int,
    figureID int,
    foreign key (userID) references users(userID) on update cascade on delete cascade,
    foreign key (figureID) references publicFigure(figureID) on update cascade on delete cascade,
    primary key (userID, figureID)
);


create table publicFigureVotingHistory(
    userID int,
    figureID int,
    answer bit(1),
    isGoldenvote bit(1) default 0,
    voteTime timestamp default current_timestamp,
    foreign key (userID) references users(userID) on update cascade on delete cascade,
    foreign key (figureID) references publicFigure(figureID) on update cascade on delete cascade,
    primary key (userID, figureID)
);

create table surveyTopic(
    topicID int auto_increment primary key,
    slug varchar(64) not null,
    sortOrder int not null default 0,
    nameKey varchar(128) not null,
    unique key uq_survey_topic_slug (slug)
);

create table survey(
    surveyID int auto_increment primary key,
    surveyText nvarchar(2000),
    questionText nvarchar(500),
    topicID int,
    responseType varchar(32) not null default 'BINARY_NULLABLE',
    picture nvarchar(500),
    creationDate timestamp default current_timestamp,
    endDate timestamp,
    resultsPublic bit(1),
    seeResultsBeforeVoting bit(1),
    isActive bit(1),
    details varchar(2000),
    foreign key (topicID) references surveyTopic(topicID) on update cascade on delete set null
);

create table surveyVotes(
    userID int,
    surveyID int,
    answer tinyint null comment '1-5 scale, 0/1 binary, NULL=dont know',
    voteTime timestamp default current_timestamp,
    updatedAt timestamp null on update current_timestamp,
    foreign key (userID) references users(userID) on update cascade on delete cascade,
    foreign key (surveyID) references survey(surveyID) on update cascade on delete cascade,
    primary key (userID, surveyID)
);

create table premiumSubscription(
    userID int,
    subscriptionID varchar(100),
    subscriptiondate datetime,
    enddate datetime,
    type int,
    
    foreign key (userID) references users(userID) on update cascade on delete cascade,
    primary key (userID, subscriptionID)
);