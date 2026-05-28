CREATE EVENT resetVotes
  ON SCHEDULE
    EVERY 1 DAY
    STARTS (TIMESTAMP(CURRENT_DATE) + INTERVAL 1 DAY + INTERVAL 1 MINUTE)
  DO
	call resetDailyVotes();

create event deleteOldVotes
  ON SCHEDULE
    EVERY 1 DAY
    STARTS (TIMESTAMP(CURRENT_DATE) + INTERVAL 1 DAY + INTERVAL 1 MINUTE)
  DO
	call deleteOldPublicFigureVotes();
    
    
create event updateTrendTable
  ON SCHEDULE
    EVERY 1 DAY
    STARTS (TIMESTAMP(CURRENT_DATE) + INTERVAL 1 DAY + INTERVAL 2 MINUTE)
  DO
	call updateTrendTable();    




    
