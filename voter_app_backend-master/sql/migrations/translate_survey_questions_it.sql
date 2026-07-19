-- Translate English demo survey questions to Italian (QA 4.1).
-- Safe to re-run: updates only matching English placeholders.

USE voterApp;

UPDATE survey SET questionText = 'Come valuti le condizioni delle strade nella tua zona?'
WHERE questionText = 'How would you rate road conditions in your area?';

UPDATE survey SET questionText = 'Come valuti i trasporti pubblici nella tua città?'
WHERE questionText = 'How would you rate public transport in your city?';

UPDATE survey SET questionText = 'Come valuti la sicurezza pubblica nella tua zona?'
WHERE questionText = 'How would you rate public safety in your area?';

UPDATE survey SET questionText = 'Come valuti i parchi e gli spazi verdi nella tua zona?'
WHERE questionText IN (
  'How would you rate parks and green spaces?',
  'How would you rate parks and green spaces in your area?'
);

UPDATE survey SET questionText = 'Come valuti la raccolta rifiuti e i servizi di riciclo?'
WHERE questionText IN (
  'How would you rate waste collection and cleanliness?',
  'How would you rate waste collection and recycling services?'
);

UPDATE survey SET questionText = 'Come valuti l''illuminazione stradale nella tua zona?'
WHERE questionText IN (
  'How would you rate street lighting?',
  'How would you rate street lighting in your area?'
);

UPDATE survey SET questionText = 'Come valuti i servizi sociali e il supporto alla comunità?'
WHERE questionText IN (
  'How would you rate local social services?',
  'How would you rate local social services and community support?'
);

UPDATE survey SET questionText = 'Come valuti le scuole e le strutture scolastiche nella tua zona?'
WHERE questionText IN (
  'How would you rate schools and education facilities?',
  'How would you rate schools and education facilities in your area?'
);

UPDATE survey SET questionText = 'Come valuti l''accesso alla sanità nella tua zona?'
WHERE questionText IN (
  'How would you rate access to healthcare?',
  'How would you rate healthcare access in your area?'
);

UPDATE survey SET questionText = 'Come valuti i negozi e l''attività commerciale locale?'
WHERE questionText IN (
  'How would you rate local shops and commerce?',
  'How would you rate local shops and business activity?'
);

UPDATE survey SET questionText = 'Sostieni questo sondaggio di prova?'
WHERE questionText = 'Do you support this test survey?';
