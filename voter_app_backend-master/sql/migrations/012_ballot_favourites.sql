-- User favourites for consultations and polls (ballot rows).
CREATE TABLE IF NOT EXISTS ballotFavourites (
    userID INT NOT NULL,
    ballotID INT NOT NULL,
    PRIMARY KEY (userID, ballotID),
    FOREIGN KEY (userID) REFERENCES users(userID) ON UPDATE CASCADE ON DELETE CASCADE,
    FOREIGN KEY (ballotID) REFERENCES ballot(ballotID) ON UPDATE CASCADE ON DELETE CASCADE
);
