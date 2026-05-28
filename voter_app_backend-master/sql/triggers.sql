CREATE EVENT resetVotes
  ON SCHEDULE
    EVERY 1 DAY
    STARTS (TIMESTAMP(CURRENT_DATE) + INTERVAL 1 DAY + INTERVAL 1 MINUTE)
  DO
	call resetDailyVotes();


create event managePublicFigureVotes
  ON SCHEDULE
    EVERY 1 DAY
    STARTS (TIMESTAMP(CURRENT_DATE) + INTERVAL 1 DAY + INTERVAL 1 MINUTE)
  DO
  call updateTrendTable();


  create event deleteOldVotes
  ON SCHEDULE
    EVERY 1 DAY
    STARTS (TIMESTAMP(CURRENT_DATE) + INTERVAL 1 DAY + INTERVAL 5 MINUTE)
  DO
	delete from publicFigureVotes where voteTime < now() - interval 7 day and userID != 0;

  create event insertIntoVotingHistory
  ON SCHEDULE
    EVERY 1 DAY
    STARTS (TIMESTAMP(CURRENT_DATE) + INTERVAL 1 DAY + INTERVAL 3 MINUTE)
  DO
	insert into publicFigureVotingHistory select * from publicFigureVotes

