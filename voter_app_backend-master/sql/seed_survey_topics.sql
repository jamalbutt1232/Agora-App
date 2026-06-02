-- Default survey topics (idempotent). Run after schema.sql.

USE voterApp;

INSERT INTO surveyTopic (slug, sortOrder, nameKey) VALUES
    ('roads', 1, 'surveys.topics.roads'),
    ('transport', 2, 'surveys.topics.transport'),
    ('safety', 3, 'surveys.topics.safety'),
    ('greenery', 4, 'surveys.topics.greenery'),
    ('waste', 5, 'surveys.topics.waste'),
    ('lighting', 6, 'surveys.topics.lighting'),
    ('social-services', 7, 'surveys.topics.socialServices'),
    ('school', 8, 'surveys.topics.school'),
    ('healthcare', 9, 'surveys.topics.healthcare'),
    ('commerce', 10, 'surveys.topics.commerce')
ON DUPLICATE KEY UPDATE
    sortOrder = VALUES(sortOrder),
    nameKey = VALUES(nameKey);
