create view totalVotes as 
select publicFigure.figureID, answer, count(answer) as frequency,d.recordDate from publicFigureVotes
join publicFigure on publicFigure.figureID = publicFigureVotes.figureID
join (select curdate() as recordDate) as d
group by publicFigure.figureID, answer;