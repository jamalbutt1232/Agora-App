-- Translate remaining English survey / consultation copy to Italian (idempotent).

UPDATE survey SET questionText = 'Come valuti il sistema fognario nella tua zona?'
WHERE questionText = 'How would you rate the sewerage system in your area?';

UPDATE survey SET surveyText = 'Sondaggio'
WHERE LOWER(TRIM(surveyText)) = 'survey';

-- Compatibility view / legacy table
UPDATE questionPoll SET QuestionText = 'Sostieni un maggiore finanziamento per la manutenzione stradale e la riparazione delle buche?'
WHERE QuestionText = 'Do you support increased funding for local road maintenance and pothole repairs?';

UPDATE questionPoll SET QuestionText = 'Sostieni l''ampliamento dell''accesso ai servizi sanitari di base nel tuo comune?'
WHERE QuestionText = 'Do you support expanding access to primary healthcare services in your municipality?';

UPDATE questionPoll SET QuestionText = 'Sostieni il miglioramento della frequenza e dell''affidabilità dei trasporti pubblici?'
WHERE QuestionText = 'Do you support improving public transport frequency and reliability?';

UPDATE questionPoll SET QuestionText = 'Sostieni maggiori investimenti nelle scuole locali e nei programmi di formazione professionale?'
WHERE QuestionText = 'Do you support investing more in local schools and vocational training programs?';

UPDATE questionPoll SET QuestionText = 'Sostieni servizi comunali più efficaci di raccolta rifiuti e pulizia delle strade?'
WHERE QuestionText = 'Do you support stronger municipal waste collection and street sanitation services?';

UPDATE questionPoll SET QuestionText = 'Sostieni fondi aggiuntivi per la polizia locale e le iniziative di sicurezza pubblica?'
WHERE QuestionText = 'Do you support additional funding for local police and public safety initiatives?';

UPDATE questionPoll SET QuestionText = 'Sostieni la modernizzazione della rete elettrica comunale e la riduzione dei blackout?'
WHERE QuestionText = 'Do you support modernizing the municipal electricity grid and reducing outages?';

UPDATE questionPoll SET QuestionText = 'Sostieni interventi sull''infrastruttura idrica e la prevenzione delle perdite?'
WHERE QuestionText = 'Do you support upgrades to water supply infrastructure and leak prevention?';

UPDATE questionPoll SET QuestionText = 'Sostieni nuovi spazi verdi, piantumazioni e misure di tutela ambientale locale?'
WHERE QuestionText = 'Do you support new green spaces, tree planting, and local environmental protection measures?';

UPDATE questionPoll SET QuestionText = 'Sostieni programmi locali per creare posti di lavoro e sostenere le piccole imprese?'
WHERE QuestionText = 'Do you support local programs to create jobs and support small businesses?';

-- Unified ballot table (Schema V2)
UPDATE ballot SET titleText = 'Sostieni un maggiore finanziamento per la manutenzione stradale e la riparazione delle buche?'
WHERE ballotKind = 'CONSULTATION'
  AND titleText = 'Do you support increased funding for local road maintenance and pothole repairs?';

UPDATE ballot SET titleText = 'Sostieni l''ampliamento dell''accesso ai servizi sanitari di base nel tuo comune?'
WHERE ballotKind = 'CONSULTATION'
  AND titleText = 'Do you support expanding access to primary healthcare services in your municipality?';

UPDATE ballot SET titleText = 'Sostieni il miglioramento della frequenza e dell''affidabilità dei trasporti pubblici?'
WHERE ballotKind = 'CONSULTATION'
  AND titleText = 'Do you support improving public transport frequency and reliability?';

UPDATE ballot SET titleText = 'Sostieni maggiori investimenti nelle scuole locali e nei programmi di formazione professionale?'
WHERE ballotKind = 'CONSULTATION'
  AND titleText = 'Do you support investing more in local schools and vocational training programs?';

UPDATE ballot SET titleText = 'Sostieni servizi comunali più efficaci di raccolta rifiuti e pulizia delle strade?'
WHERE ballotKind = 'CONSULTATION'
  AND titleText = 'Do you support stronger municipal waste collection and street sanitation services?';

UPDATE ballot SET titleText = 'Sostieni fondi aggiuntivi per la polizia locale e le iniziative di sicurezza pubblica?'
WHERE ballotKind = 'CONSULTATION'
  AND titleText = 'Do you support additional funding for local police and public safety initiatives?';

UPDATE ballot SET titleText = 'Sostieni la modernizzazione della rete elettrica comunale e la riduzione dei blackout?'
WHERE ballotKind = 'CONSULTATION'
  AND titleText = 'Do you support modernizing the municipal electricity grid and reducing outages?';

UPDATE ballot SET titleText = 'Sostieni interventi sull''infrastruttura idrica e la prevenzione delle perdite?'
WHERE ballotKind = 'CONSULTATION'
  AND titleText = 'Do you support upgrades to water supply infrastructure and leak prevention?';

UPDATE ballot SET titleText = 'Sostieni nuovi spazi verdi, piantumazioni e misure di tutela ambientale locale?'
WHERE ballotKind = 'CONSULTATION'
  AND titleText = 'Do you support new green spaces, tree planting, and local environmental protection measures?';

UPDATE ballot SET titleText = 'Sostieni programmi locali per creare posti di lavoro e sostenere le piccole imprese?'
WHERE ballotKind = 'CONSULTATION'
  AND titleText = 'Do you support local programs to create jobs and support small businesses?';
