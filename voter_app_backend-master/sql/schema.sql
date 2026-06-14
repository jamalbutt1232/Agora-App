-- voterApp — fresh database install (Schema V2)
-- Destructive: DROP DATABASE voterApp. For upgrades use sql/migrations/ instead.
-- After this file: seed_survey_topics.sql, seed_cities.sql, seed_demo_data.sql, views.sql, procedures.sql, triggers.sql, events.sql
-- See sql/README.md

DROP DATABASE IF EXISTS voterApp;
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
    stripeCustomerID varchar(255),
    googleID varchar(255),
    authProvider varchar(30) default 'local',
    picture varchar(500),
    privacyAccepted bit(1) not null default 0,
    dataProcessingConsent bit(1) not null default 0,
    termsAccepted bit(1) not null default 0,
    notificationsConsent bit(1) not null default 0,
    consentAt timestamp null,
    optOutStats bit(1) not null default 0,
    accountDeletedAt timestamp null,
    foreign key (provinceID) references province(provinceID) on update cascade on delete cascade,
    foreign key (cityID) references city(cityID) on update cascade on delete cascade,
	unique(email),
    unique(googleID)
);   

create table admins(
    adminID int AUTO_INCREMENT PRIMARY KEY,
    Uname nvarchar(90),
    email nvarchar(200),
    passwordHash char(60),
    unique(email)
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
    isVerified bit(1) not null default 0,
    organization nvarchar(200),
    territoryType varchar(32),
    territoryLabel nvarchar(200),
    politicianID int,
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

create table surveyTopic(
    topicID int auto_increment primary key,
    slug varchar(64) not null,
    sortOrder int not null default 0,
    nameKey varchar(128) not null,
    unique key uq_survey_topic_slug (slug)
);

-- Unified polls + surveys (Schema V2)
create table ballot(
    ballotID int auto_increment primary key,
    ballotKind varchar(20) not null comment 'CONSULTATION | SURVEY',
    titleText nvarchar(2000),
    subtitleText nvarchar(500),
    topicID int,
    responseType varchar(32) not null default 'BINARY_NULLABLE',
    picture nvarchar(500),
    creationDate timestamp default current_timestamp,
    endDate timestamp,
    resultsPublic bit(1),
    seeResultsBeforeVoting bit(1),
    isActive bit(1),
    details varchar(2000),
    editorialStatus varchar(32) not null default 'approved',
    rejectionReason text null,
    internalNotes text null,
    startDate timestamp null,
    reviewedAt timestamp null,
    reviewedByAdminID int null,
    submittedByPoliticianID int null,
    foreign key (topicID) references surveyTopic(topicID) on update cascade on delete set null,
    key idx_ballot_kind (ballotKind)
);

create table ballotLocation(
    ballotID int,
    cityID int,
    foreign key (ballotID) references ballot(ballotID) on update cascade on delete cascade,
    foreign key (cityID) references city(cityID) on update cascade on delete cascade,
    primary key (ballotID, cityID)
);

create table ballotOption(
    optionID int auto_increment primary key,
    ballotID int not null,
    sortOrder int not null default 0,
    optionValue tinyint not null,
    labelKey varchar(128),
    labelText nvarchar(500),
    unique key uq_ballot_option_value (ballotID, optionValue),
    foreign key (ballotID) references ballot(ballotID) on update cascade on delete cascade
);

create table ballotVote(
    userID int,
    ballotID int,
    optionValue tinyint null comment '1-5 scale, 0/1 binary, NULL=dont know',
    voteTime timestamp default current_timestamp,
    updatedAt timestamp null on update current_timestamp,
    foreign key (userID) references users(userID) on update cascade on delete cascade,
    foreign key (ballotID) references ballot(ballotID) on update cascade on delete cascade,
    primary key (userID, ballotID)
);

create table voteHistory(
	figureID int not null, 
    answer bit(1) not null,
    frequency int not null,
	recordDate DATE not null,
    primary key (figureID, answer, recordDate),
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


create table ballotFavourites(
    userID int,
    ballotID int,
    foreign key (userID) references users(userID) on update cascade on delete cascade,
    foreign key (ballotID) references ballot(ballotID) on update cascade on delete cascade,
    primary key (userID, ballotID)
);

create table publicFigureVotingHistory(
    historyID bigint AUTO_INCREMENT PRIMARY KEY,
    userID int,
    figureID int,
    answer bit(1),
    isGoldenvote bit(1) default 0,
    voteTime timestamp default current_timestamp,
    foreign key (userID) references users(userID) on update cascade on delete cascade,
    foreign key (figureID) references publicFigure(figureID) on update cascade on delete cascade,
    key idx_pfv_hist_user_figure (userID, figureID)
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

-- Milestone 4: politician portal accounts (separate from citizen users)
create table politicianAccount (
    politicianID int auto_increment primary key,
    fullName nvarchar(120) not null,
    email nvarchar(200) not null,
    passwordHash char(60) not null,
    role nvarchar(80) not null,
    organization nvarchar(200) not null,
    territoryType varchar(32) not null,
    territoryLabel nvarchar(200) not null,
    territoryCityID int,
    officialSourceUrl nvarchar(500),
    picture nvarchar(500),
    linkedUserID int,
    accountStatus varchar(32) not null default 'payment_pending',
    paymentStatus varchar(32) not null default 'unpaid',
    paidAt timestamp null,
    stripeCustomerID varchar(255),
    stripePaymentIntentID varchar(255),
    stripeCheckoutSessionID varchar(255),
    figureID int,
    submittedAt timestamp null,
    decisionAt timestamp null,
    slaDueAt timestamp null,
    decidedByAdminID int,
    internalNotes text,
    createdAt timestamp default current_timestamp,
    updatedAt timestamp default current_timestamp on update current_timestamp,
    unique key uq_politician_email (email),
    unique key uq_politician_checkout_session (stripeCheckoutSessionID),
    key idx_politician_status (accountStatus),
    key idx_politician_payment (paymentStatus),
    foreign key (territoryCityID) references city(cityID) on update cascade on delete set null,
    foreign key (figureID) references publicFigure(figureID) on update cascade on delete set null,
    foreign key (linkedUserID) references users(userID) on update cascade on delete set null,
    foreign key (decidedByAdminID) references admins(adminID) on update cascade on delete set null
);

create table politicianStatusHistory (
    historyID bigint auto_increment primary key,
    politicianID int not null,
    status varchar(32) not null,
    note text,
    changedByAdminID int,
    changedAt timestamp default current_timestamp,
    key idx_pol_hist_politician (politicianID),
    foreign key (politicianID) references politicianAccount(politicianID) on update cascade on delete cascade,
    foreign key (changedByAdminID) references admins(adminID) on update cascade on delete set null
);

-- Week 5: push notifications
create table userDeviceToken (
    tokenID bigint auto_increment primary key,
    userID int not null,
    platform varchar(16) not null default 'unknown',
    expoPushToken varchar(512) not null,
    updatedAt timestamp default current_timestamp on update current_timestamp,
    unique key uq_user_expo_token (userID, expoPushToken),
    foreign key (userID) references users(userID) on update cascade on delete cascade
);

create table userNotificationPreference (
    userID int primary key,
    pushEnabled bit(1) not null default 1,
    consultationAlerts bit(1) not null default 1,
    voteRenewalReminders bit(1) not null default 1,
    resultsAlerts bit(1) not null default 1,
    updatedAt timestamp default current_timestamp on update current_timestamp,
    foreign key (userID) references users(userID) on update cascade on delete cascade
);

create table notificationLog (
    logID bigint auto_increment primary key,
    userID int null,
    channel varchar(16) not null default 'push',
    kind varchar(64) not null,
    title nvarchar(200) null,
    body nvarchar(500) null,
    payload json null,
    sentAt timestamp default current_timestamp
);

create table consultationStatusHistory (
    historyID bigint auto_increment primary key,
    ballotID int not null,
    status varchar(32) not null,
    note text null,
    changedByAdminID int null,
    changedAt timestamp default current_timestamp,
    foreign key (ballotID) references ballot(ballotID) on update cascade on delete cascade,
    foreign key (changedByAdminID) references admins(adminID) on update cascade on delete set null
);

-- Legacy API views (read-only aliases over ballot / ballotVote)
DROP VIEW IF EXISTS questionPollVotes;
DROP VIEW IF EXISTS surveyVotes;
DROP VIEW IF EXISTS questionPollLocations;
DROP VIEW IF EXISTS questionPoll;
DROP VIEW IF EXISTS survey;

CREATE VIEW questionPoll AS
SELECT ballotID AS questionPollID, titleText AS QuestionText, picture,
       creationDate AS creationdate,
       endDate AS enddate,
       resultsPublic,
       seeResultsBeforeVoting AS seeResultsbeforeVoting,
       isActive, details,
       editorialStatus, rejectionReason, internalNotes,
       startDate, reviewedAt, reviewedByAdminID, submittedByPoliticianID
FROM ballot WHERE ballotKind = 'CONSULTATION';

CREATE VIEW survey AS
SELECT ballotID AS surveyID, subtitleText AS surveyText, titleText AS questionText,
       topicID, responseType, picture,
       creationDate AS creationdate,
       endDate AS enddate,
       resultsPublic,
       seeResultsBeforeVoting AS seeResultsbeforeVoting,
       isActive, details
FROM ballot WHERE ballotKind = 'SURVEY';

CREATE VIEW questionPollLocations AS
SELECT bl.ballotID AS questionPollID, bl.cityID
FROM ballotLocation bl
INNER JOIN ballot b ON b.ballotID = bl.ballotID AND b.ballotKind = 'CONSULTATION';

CREATE VIEW questionPollVotes AS
SELECT bv.userID, bv.ballotID AS questionPollID, bv.optionValue AS answer, bv.voteTime
FROM ballotVote bv
INNER JOIN ballot b ON b.ballotID = bv.ballotID AND b.ballotKind = 'CONSULTATION';

CREATE VIEW surveyVotes AS
SELECT bv.userID, bv.ballotID AS surveyID, bv.optionValue AS answer, bv.voteTime, bv.updatedAt
FROM ballotVote bv
INNER JOIN ballot b ON b.ballotID = bv.ballotID AND b.ballotKind = 'SURVEY';