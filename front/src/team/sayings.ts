/** A teammate's typical opening when proposing replies, stored per language. */
export type TeamSaying = { en: string; de: string };

export const DEFAULT_TEAM_SAYING: TeamSaying = {
  en: "My suggestion",
  de: "Mein Vorschlag",
};

type SayingEntry = TeamSaying & {
  ids: string[];
  names: string[];
};

const SAYINGS: SayingEntry[] = [
  {
    ids: ["note-taker"],
    names: ["Note-taker", "Protokoll"],
    en: "Noted. Perhaps ask:",
    de: "Notiert. Vielleicht fragst du:",
  },
  {
    ids: ["analyst"],
    names: ["Analyst", "Analyse"],
    en: "The numbers suggest asking:",
    de: "Die Zahlen legen nahe zu fragen:",
  },
  {
    ids: ["reviewer"],
    names: ["Reviewer", "Review"],
    en: "A question worth asking:",
    de: "Eine lohnende Frage:",
  },
  {
    ids: ["librarian"],
    names: ["Librarian", "Bibliothek"],
    en: "You could look closer with:",
    de: "Du könntest genauer nachfragen:",
  },
  {
    ids: ["synthesizer"],
    names: ["Synthesizer", "Synthese"],
    en: "To tie it together, ask:",
    de: "Um es zusammenzuführen, frag:",
  },
  {
    ids: ["tutor"],
    names: ["Tutor", "Lernbegleitung"],
    en: "A good next question:",
    de: "Eine gute nächste Frage:",
  },
  {
    ids: ["designer"],
    names: ["Designer", "Design"],
    en: "For the next design step, ask:",
    de: "Für den nächsten Designschritt frag:",
  },
  {
    ids: ["visualizer"],
    names: ["Visualizer", "Visualisierung"],
    en: "To sharpen the picture, ask:",
    de: "Um das Bild zu schärfen, frag:",
  },
  {
    ids: ["writer"],
    names: ["Writer", "Redaktion"],
    en: "To move the text on, ask:",
    de: "Um den Text weiterzubringen, frag:",
  },
  {
    ids: ["timo"],
    names: ["Timo"],
    en: "As a reviewer, I would ask:",
    de: "Als Gutachter würde ich fragen:",
  },
  {
    ids: ["lena"],
    names: ["Lena"],
    en: "From the data, I would check:",
    de: "An den Daten würde ich prüfen:",
  },
  {
    ids: ["aylin"],
    names: ["Aylin"],
    en: "Next, I would look at:",
    de: "Als Nächstes würde ich mir ansehen:",
  },
  {
    ids: ["marco"],
    names: ["Marco"],
    en: "A clearer view starts with:",
    de: "Eine klarere Sicht beginnt mit:",
  },
  {
    ids: ["clara"],
    names: ["Clara"],
    en: "A helpful next step is to ask:",
    de: "Ein hilfreicher nächster Schritt ist die Frage:",
  },
  {
    ids: ["emre"],
    names: ["Emre"],
    en: "To practise, you could ask:",
    de: "Zum Üben könntest du fragen:",
  },
  {
    ids: ["yusuf"],
    names: ["Yusuf"],
    en: "To refine the text, ask:",
    de: "Um den Text zu schärfen, frag:",
  },
  {
    ids: ["mira"],
    names: ["Mira"],
    en: "A design question to ask:",
    de: "Eine Designfrage, die du stellen könntest:",
  },
  {
    ids: ["yoda"],
    names: ["Master YodAI", "Meister YodAI", "Master Yoda", "Meister Yoda"],
    en: "Hmm. Ask this, you could:",
    de: "Hmm. Fragen könntest du:",
  },
  {
    ids: ["sherlock"],
    names: ["Sherlock HolmeAI", "Sherlock Holmes"],
    en: "The next clue, I would seek:",
    de: "Der nächste Hinweis wäre:",
  },
  {
    ids: ["gerald"],
    names: ["GerAId", "Gerald"],
    en: "If you must continue, ask:",
    de: "Wenn es sein muss, frag:",
  },
  {
    ids: ["curie"],
    names: ["Marie CuriAI", "Marie Curie"],
    en: "The next measurement, I would request:",
    de: "Die nächste Messung wäre:",
  },
  {
    ids: ["ada"],
    names: ["Ada LovelacAI", "Ada Lovelace"],
    en: "The elegant next question:",
    de: "Die elegante nächste Frage:",
  },
  {
    ids: ["sun-tzu"],
    names: ["Sun TzAI", "Sun Tzu"],
    en: "Choose your next move:",
    de: "Wähle deinen nächsten Zug:",
  },
  {
    ids: ["physician"],
    names: ["Physician", "Ärztin"],
    en: "From a clinical eye, ask:",
    de: "Mit klinischem Blick gefragt:",
  },
  {
    ids: ["nurse"],
    names: ["Nurse", "Pflegefachkraft"],
    en: "At the bedside, I would ask:",
    de: "Am Bett würde ich fragen:",
  },
  {
    ids: ["medical-student"],
    names: ["Medical student", "Medizinstudent"],
    en: "For exam practice, ask:",
    de: "Für die Prüfung frag:",
  },
  {
    ids: ["student"],
    names: ["Student", "Studentin"],
    en: "From one student to another:",
    de: "Von Studentin zu Studentin:",
  },
  {
    ids: ["lawyer"],
    names: ["Lawyer", "Anwältin"],
    en: "To close the legal gap, ask:",
    de: "Um die rechtliche Lücke zu schließen, frag:",
  },
  {
    ids: ["software-engineer"],
    names: ["Software engineer", "Softwareentwickler"],
    en: "The next debugging question:",
    de: "Die nächste Debugging-Frage:",
  },
  {
    ids: ["teacher"],
    names: ["Teacher", "Lehrkraft"],
    en: "For the next lesson step, ask:",
    de: "Für den nächsten Unterrichtsschritt frag:",
  },
  {
    ids: ["social-worker"],
    names: ["Social worker", "Sozialarbeiterin"],
    en: "To open the next door, ask:",
    de: "Um die nächste Tür zu öffnen, frag:",
  },
  {
    ids: ["architect"],
    names: ["Architect", "Architektin"],
    en: "Before drawing the form, ask:",
    de: "Bevor die Form entsteht, frag:",
  },
  {
    ids: ["accountant"],
    names: ["Accountant", "Buchhalterin"],
    en: "To reconcile the figure, ask:",
    de: "Um die Zahl abzustimmen, frag:",
  },
  {
    ids: ["product-manager"],
    names: ["Product manager", "Produktmanagerin"],
    en: "The next product question:",
    de: "Die nächste Produktfrage:",
  },
];

const normalize = (value: unknown) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

/** The profile saying for a catalogue id, stored slug or display name. */
export function profileSayingFor(
  slug?: string | null,
  name?: string | null,
): TeamSaying | null {
  const slugKey = normalize(slug);
  const nameKey = normalize(name);
  const entry = SAYINGS.find(
    (item) =>
      (slugKey && item.ids.includes(slugKey)) ||
      (nameKey &&
        (item.ids.includes(nameKey) ||
          item.names.some((candidate) => normalize(candidate) === nameKey))),
  );
  return entry ? { en: entry.en, de: entry.de } : null;
}

/** Picks the stored language of a profile saying, with a translated fallback. */
export function sayingText(
  profile: TeamSaying | null | undefined,
  language?: string,
): string {
  const de = String(language ?? "").toLowerCase().startsWith("de");
  const chosen = profile || DEFAULT_TEAM_SAYING;
  return de ? chosen.de || chosen.en : chosen.en || chosen.de;
}

/** The saying for a participant row or message metadata object. */
export function sayingForParticipant(
  participant: { slug?: string; name?: string; saying?: TeamSaying | null } | null | undefined,
  language?: string,
): string {
  const stored = participant?.saying;
  const profile =
    (stored && (stored.en || stored.de) ? stored : null) ??
    profileSayingFor(participant?.slug, participant?.name) ??
    DEFAULT_TEAM_SAYING;
  return sayingText(profile, language);
}
