import { buildVocabularyModel, type AlphabetGuide, type ContextBlank, type GreekCourse, type GreekUsage } from "./greek-learning-course";
import { getPreviewEdition, getStrongsDictionary, readPinnedJson } from "./preview";

const directory = "scripture/strongs/greek-vocabulary/v1/";
const coursePin = "aa115c3ecf1649668cb0046e3fc1e11b1b9d57560696afcce70ea1ea93c803ea";
const alphabetPin = "29f8ac8b9a9f52e67095ceb5c41e505408942625b754bb691a23c3659317fede";

async function loadVocabulary() {
  const [course, alphabet, dictionary, edition] = await Promise.all([
    readPinnedJson(directory + "course.json", coursePin) as Promise<GreekCourse>,
    readPinnedJson(directory + "alphabet.json", alphabetPin) as Promise<AlphabetGuide>,
    getStrongsDictionary("greek"),
    getPreviewEdition("kjv"),
  ]);
  if (course.format !== 1 || course.readingRevision !== edition.lookup.revision) throw new Error("Greek vocabulary revision mismatch");
  const { path, sha256 } = course.sources.greekUsage;
  const usage = await readPinnedJson(path, sha256) as GreekUsage;
  const model = buildVocabularyModel(course, dictionary, usage);
  const available = new Set([...model.terms.values()].flatMap(term => term.books));
  const books = edition.bookOrder.filter(book => available.has(book)).map(id => ({ id, name: edition.bookNames.get(id) ?? id }));
  return { model, alphabet, books };
}

let pending: ReturnType<typeof loadVocabulary> | undefined;
export function getGreekVocabulary() {
  pending ??= loadVocabulary().catch((error: unknown) => { pending = undefined; throw error; });
  return pending;
}

export type VocabularyData = Awaited<ReturnType<typeof getGreekVocabulary>>;

export async function getBlankText(blank: ContextBlank) {
  const { lookup, bookNames } = await getPreviewEdition("kjv");
  const result = await lookup.getVerse(blank.reference);
  if (!result.ok || blank.end > result.value.verse.text.length || blank.start >= blank.end) {
    throw new Error("Could not verify the KJV example");
  }
  const { book, chapter, verse } = result.value;
  return { before: verse.text.slice(0, blank.start), after: verse.text.slice(blank.end),
    reference: (bookNames.get(book) ?? book) + " " + chapter + ":" + verse.label };
}
