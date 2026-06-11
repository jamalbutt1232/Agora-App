-- Local dev admin for web portal (password: admin123)
-- Safe to re-run (upsert by email).

USE voterApp;

INSERT INTO admins (Uname, email, passwordHash)
VALUES (
  'Local Admin',
  'admin@test.com',
  '$2b$12$WgNKD43nCYq4ecQ0WZOP5edIWS2m4u4OjKHbskRPIVaCvQAx1kMz.'
)
ON DUPLICATE KEY UPDATE
  Uname = VALUES(Uname),
  passwordHash = VALUES(passwordHash);
