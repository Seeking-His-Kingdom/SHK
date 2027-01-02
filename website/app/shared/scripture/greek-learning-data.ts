import { buildVocabularyModel, getLinkedBlank, type AlphabetGuide, type ContextBlank, type CourseLanguage,
  type LinkedContext, type VocabularyCourse, type VocabularyModel } from "./greek-learning-course";
import { getPreviewEdition, getStrongsConcordance, getStrongsDictionary, getStrongsUsage, readPinnedJson } from "./preview";

const pins = {
  greek: {
    course: "aa115c3ecf1649668cb0046e3fc1e11b1b9d57560696afcce70ea1ea93c803ea",
    alphabet: "29f8ac8b9a9f52e67095ceb5c41e505408942625b754bb691a23c3659317fede",
  },
  hebrew: {
    course: "f32b2a5d3b1698e1e31adc1eda4d672a9755ee61402be41ea56922eb7fafb84f",
    alphabet: "52dd0e979a742dfb8e604980dcaba7adb6bef975ef1df2d3a2707f6d77acc987",
  },
};

async function loadVocabulary(language: CourseLanguage) {
  const directory = "scripture/strongs/" + language + "-vocabulary/v1/";
  const [course, alphabet, dictionary, edition, meanings] = await Promise.all([
    readPinnedJson(directory + "course.json", pins[language].course) as Promise<VocabularyCourse>,
    readPinnedJson(directory + "alphabet.json", pins[language].alphabet) as Promise<AlphabetGuide>,
    getStrongsDictionary(language),
    getPreviewEdition("kjv"),
    language === "greek" ? import("../../data/greek-learner-meanings.v1.json").then(module => module.default) : undefined,
  ]);
  if (course.format !== 1 || (course.language ?? "greek") !== language
    || alphabet.language !== language || course.readingRevision !== edition.lookup.revision) {
    throw new Error("Vocabulary revision mismatch");
  }
  const { path, sha256 } = "hebrewUsage" in course.sources ? course.sources.hebrewUsage : course.sources.greekUsage;
  const usage = await getStrongsUsage(path, sha256);
  const model = buildVocabularyModel(course, dictionary, usage, meanings);
  const available = new Set([...model.terms.values()].flatMap(term => term.books));
  const books = edition.bookOrder.filter(book => available.has(book)).map(id => ({ id, name: edition.bookNames.get(id) ?? id }));
  return { model, alphabet, books };
}

const pending: Partial<Record<CourseLanguage, ReturnType<typeof loadVocabulary>>> = {};
export function getVocabulary(language: CourseLanguage) {
  pending[language] ??= loadVocabulary(language).catch((error: unknown) => { delete pending[language]; throw error; });
  return pending[language];
}

export type VocabularyData = Awaited<ReturnType<typeof getVocabulary>>;

export async function getBlankText(blank: ContextBlank) {
  const { lookup, bookNames } = await getPreviewEdition("kjv");
  const result = await lookup.getVerse(blank.reference);
  if (!result.ok || blank.start < 0 || blank.end > result.value.verse.text.length || blank.start >= blank.end
      || (blank.text !== undefined && result.value.verse.text.slice(blank.start, blank.end) !== blank.text)) {
    throw new Error("Could not verify the KJV example");
  }
  const { book, chapter, verse } = result.value;
  return { before: verse.text.slice(0, blank.start), after: verse.text.slice(blank.end),
    reference: (bookNames.get(book) ?? book) + " " + chapter + ":" + verse.label };
}

export async function getContextText(model: VocabularyModel, question: LinkedContext) {
  const [entry, edition] = await Promise.all([
    getStrongsConcordance(model.language, question.id), getPreviewEdition("kjv"),
  ]);
  if (!entry?.verses.length || !edition.getWordLinks) return null;
  const { lookup, bookNames, getWordLinks } = edition;
  const { verses } = entry;
  const count = verses.length;
  const size = Math.min(4, count);
  const start = Number(question.id.slice(1)) * 17 + question.sample;
  // Most first choices work. Avoid loading three extra chapters and their word links.
  const candidate = async (index: number) => {
    const [book, chapter, label] = verses[(start + Math.floor(index * count / size)) % count]!;
    const address = `${book}.${chapter}`;
    if (model.terms.get(question.id)?.learner?.skip?.includes(`${address}.${label}`)) return null;
    const [reading, links] = await Promise.all([
      lookup.getVerse(`${address}.${label}`), getWordLinks(model.language, address),
    ]);
    if (!reading.ok || !links.ok) return null;
    const { verse } = reading.value;
    const blank = getLinkedBlank(model, question, verse.text, links.value.verses[verse.label] ?? []);
    if (!blank) return null;
    return { before: verse.text.slice(0, blank.start), after: verse.text.slice(blank.end),
      reference: `${bookNames.get(book) ?? book} ${chapter}:${verse.label}`, optionIds: blank.optionIds };
  };
  const first = await candidate(0);
  if (first || size === 1) return first;
  const alternatives = await Promise.all(Array.from({ length: size - 1 }, (_, i) => candidate(i + 1)));
  return alternatives.find(result => result !== null) ?? null;
}
