/**
 * Localize seed / demo ballot copy (surveys + consultations) when the API
 * still stores English (or Italian) strings. UI chrome stays in i18n files;
 * this maps user-authored question bodies for language switching.
 */

type Lang = "it" | "en";

/** Paired EN ↔ IT strings for polls, surveys, and consultations. */
const PAIRS: ReadonlyArray<readonly [string, string]> = [
  // --- Surveys / perception ---
  [
    "How would you rate road conditions in your area?",
    "Come valuti le condizioni delle strade nella tua zona?",
  ],
  [
    "How would you rate public transport in your city?",
    "Come valuti i trasporti pubblici nella tua città?",
  ],
  [
    "How would you rate public safety in your area?",
    "Come valuti la sicurezza pubblica nella tua zona?",
  ],
  [
    "How would you rate parks and green spaces?",
    "Come valuti i parchi e gli spazi verdi?",
  ],
  [
    "How would you rate parks and green spaces in your area?",
    "Come valuti i parchi e gli spazi verdi nella tua zona?",
  ],
  [
    "How would you rate waste collection and cleanliness?",
    "Come valuti la raccolta rifiuti e la pulizia?",
  ],
  [
    "How would you rate waste collection and recycling services?",
    "Come valuti la raccolta rifiuti e i servizi di riciclo?",
  ],
  [
    "How would you rate street lighting?",
    "Come valuti l'illuminazione stradale nella tua zona?",
  ],
  [
    "How would you rate street lighting in your area?",
    "Come valuti l'illuminazione stradale nella tua zona?",
  ],
  [
    "How would you rate local social services?",
    "Come valuti i servizi sociali locali?",
  ],
  [
    "How would you rate local social services and community support?",
    "Come valuti i servizi sociali e il supporto alla comunità?",
  ],
  [
    "How would you rate schools and education facilities?",
    "Come valuti le scuole e le strutture scolastiche?",
  ],
  [
    "How would you rate schools and education facilities in your area?",
    "Come valuti le scuole e le strutture scolastiche nella tua zona?",
  ],
  [
    "How would you rate access to healthcare?",
    "Come valuti l'accesso alla sanità?",
  ],
  [
    "How would you rate healthcare access in your area?",
    "Come valuti l'accesso alla sanità nella tua zona?",
  ],
  [
    "How would you rate local shops and commerce?",
    "Come valuti i negozi e il commercio locale?",
  ],
  [
    "How would you rate local shops and business activity?",
    "Come valuti i negozi e l'attività commerciale locale?",
  ],
  [
    "How would you rate the sewerage system in your area?",
    "Come valuti il sistema fognario nella tua zona?",
  ],
  [
    "How would you rate sewerage and wastewater services in your area?",
    "Come valuti i servizi fognari e di depurazione nella tua zona?",
  ],
  ["Do you support this test survey?", "Sostieni questo sondaggio di prova?"],
  ["Survey", "Sondaggio"],
  ["survey", "Sondaggio"],
  ["Test survey for API testing", "Sondaggio di prova per i test API"],
  [
    "Milestone 3 thematic perception survey",
    "Sondaggio tematico di percezione",
  ],

  // --- Consultations (seed_demo_data + legacy) ---
  [
    "Do you support this test consultation?",
    "Sostieni questa consultazione di prova?",
  ],
  [
    "Do you support increased funding for local road maintenance and pothole repairs?",
    "Sostieni un maggiore finanziamento per la manutenzione stradale e la riparazione delle buche?",
  ],
  [
    "Do you support expanding access to primary healthcare services in your municipality?",
    "Sostieni l'ampliamento dell'accesso ai servizi sanitari di base nel tuo comune?",
  ],
  [
    "Do you support improving public transport frequency and reliability?",
    "Sostieni il miglioramento della frequenza e dell'affidabilità dei trasporti pubblici?",
  ],
  [
    "Do you support investing more in local schools and vocational training programs?",
    "Sostieni maggiori investimenti nelle scuole locali e nei programmi di formazione professionale?",
  ],
  [
    "Do you support stronger municipal waste collection and street sanitation services?",
    "Sostieni servizi comunali più efficaci di raccolta rifiuti e pulizia delle strade?",
  ],
  [
    "Do you support additional funding for local police and public safety initiatives?",
    "Sostieni fondi aggiuntivi per la polizia locale e le iniziative di sicurezza pubblica?",
  ],
  [
    "Do you support modernizing the municipal electricity grid and reducing outages?",
    "Sostieni la modernizzazione della rete elettrica comunale e la riduzione dei blackout?",
  ],
  [
    "Do you support upgrades to water supply infrastructure and leak prevention?",
    "Sostieni interventi sull'infrastruttura idrica e la prevenzione delle perdite?",
  ],
  [
    "Do you support new green spaces, tree planting, and local environmental protection measures?",
    "Sostieni nuovi spazi verdi, piantumazioni e misure di tutela ambientale locale?",
  ],
  [
    "Do you support local programs to create jobs and support small businesses?",
    "Sostieni programmi locali per creare posti di lavoro e sostenere le piccole imprese?",
  ],
  [
    "Do you support improving local road maintenance in Craco?",
    "Sostieni il miglioramento della manutenzione stradale a Craco?",
  ],
  [
    "Do you support more tourism promotion for Craco?",
    "Sostieni una maggiore promozione turistica per Craco?",
  ],
  [
    "Do you support improving road maintenance in Colobraro?",
    "Sostieni il miglioramento della manutenzione stradale a Colobraro?",
  ],
  [
    "This consultation is created to collect citizen opinions about improving road maintenance and public infrastructure in Craco.",
    "Questa consultazione raccoglie le opinioni dei cittadini sul miglioramento della manutenzione stradale e delle infrastrutture pubbliche a Craco.",
  ],
  [
    "This consultation asks citizens whether Craco should invest more in tourism promotion, visitor facilities, and cultural awareness.",
    "Questa consultazione chiede ai cittadini se Craco debba investire di più nella promozione turistica, nelle strutture per i visitatori e nella valorizzazione culturale.",
  ],
  [
    "This consultation is created to collect citizen opinions about improving roads, streets, and public infrastructure in Colobraro.",
    "Questa consultazione raccoglie le opinioni dei cittadini sul miglioramento di strade e infrastrutture pubbliche a Colobraro.",
  ],
  [
    "Test consultation for API testing",
    "Consultazione di prova per i test API",
  ],
];

function normalizeKey(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

const EN_TO_IT = new Map(PAIRS.map(([en, it]) => [normalizeKey(en), it]));
const IT_TO_EN = new Map(PAIRS.map(([en, it]) => [normalizeKey(it), en]));

function resolveLang(language: string | undefined): Lang {
  return language?.toLowerCase().startsWith("it") ? "it" : "en";
}

/** Map a single ballot/survey question or details string to the active app language. */
export function localizeBallotText(
  raw: string | null | undefined,
  language: string | undefined,
): string {
  const trimmed = normalizeKey(raw ?? "");
  if (!trimmed) return "";
  const lang = resolveLang(language);
  if (lang === "it") {
    return EN_TO_IT.get(trimmed) ?? trimmed;
  }
  return IT_TO_EN.get(trimmed) ?? trimmed;
}
