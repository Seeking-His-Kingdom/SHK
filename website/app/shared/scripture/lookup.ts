export type ScriptureDataReader = (relativePath: string) => Promise<Uint8Array>;

type Identity = {
  readonly edition: string;
  readonly revision: string;
};

type ChapterIdentity = Identity & {
  readonly book: string;
  readonly chapter: number;
};

type Footnote = { readonly at: number; readonly marker: string; readonly usfm: string };
type InlineStyle = { readonly start: number; readonly end: number; readonly marker: string };

type ReadingMarkup = {
  readonly notes?: readonly Footnote[];
  readonly styles?: readonly InlineStyle[];
};

export type ScriptureVerse = ReadingMarkup & {
  readonly label: string;
  readonly covers: readonly string[];
  readonly text: string;
};

export type ScriptureChapter = ChapterIdentity & {
  readonly verses: readonly ScriptureVerse[];
  readonly structure: readonly (ReadingMarkup & {
    readonly marker: string;
    readonly label?: string;
    readonly text?: string;
  })[];
};

export type LocatedVerse = ChapterIdentity & { readonly verse: ScriptureVerse };

export type StrongsSpan = {
  readonly start: number;
  readonly end: number;
  readonly ids: readonly string[];
};

export type StrongsChapter = ChapterIdentity & {
  readonly offsetUnit: "utf16";
  readonly chapterSha256: string;
  readonly verses: Readonly<Record<string, readonly StrongsSpan[]>>;
  readonly structure: Readonly<Record<string, readonly StrongsSpan[]>>;
};

type UnavailableReason = "missing-verse" | "note-only" | "empty-verse" | "empty-edition";
type FailureStatus = "invalid-reference" | "outside-coverage" | "load-failed"
  | "data-mismatch" | "annotations-unavailable" | "invalid-draw";

type Failure =
  | { readonly ok: false; readonly status: FailureStatus }
  | { readonly ok: false; readonly status: "unavailable-text"; readonly reason: UnavailableReason };

export type ScriptureResult<T> = { readonly ok: true; readonly value: T } | Failure;

export type PassageRequest =
  | { readonly kind: "chapter"; readonly reference: string }
  | { readonly kind: "verse"; readonly reference: string }
  | { readonly kind: "range"; readonly start: string; readonly end: string };

export type RandomVerseScope = { readonly book: string; readonly chapter?: number };

type PassageReading = ScriptureChapter | LocatedVerse | readonly LocatedVerse[];

export type VerifiedPassageAlignment = {
  readonly source: Identity & { readonly request: PassageRequest };
  readonly target: Identity;
} & (
  | { readonly kind: "equivalent"; readonly request: PassageRequest }
  | { readonly kind: "different" }
);

export type TranslationSwitch =
  | { readonly kind: "equivalent"; readonly request: PassageRequest }
  | {
      readonly kind: "chapter-only";
      readonly reference: string;
      readonly reason: "unverified" | "known-difference" | "partial-reading";
    };

type Asset = { readonly path: string; readonly sha256: string };
export type ChapterAnnotationAssets = Readonly<Record<string, (Asset & { readonly chapterSha256: string }) | undefined>>;
type ChapterAsset = Asset & {
  readonly number: number;
  readonly readableRecords: number;
  readonly strongs?: Asset;
};

type EditionManifest = Identity & {
  readonly format: 1;
  readonly label: string;
  readonly bookOrder: readonly string[];
  readonly books: Readonly<Record<string, { readonly chapters: readonly ChapterAsset[] }>>;
};

type Reference = { readonly book: string; readonly chapter: number; readonly verse?: string };
type IndexedChapter = { readonly book: string; readonly entry: ChapterAsset; readonly end: number };

const bookPattern = /^[0-9A-Z]{3}$/;
const versePattern = /^[1-9]\d*[a-z]*(?:-[1-9]\d*[a-z]*)?$/;
const referencePattern = /^([0-9A-Z]{3})\.([1-9]\d*)(?:\.([1-9]\d*[a-z]*(?:-[1-9]\d*[a-z]*)?))?$/;
const checksumPattern = /^[0-9a-f]{64}$/;
const pathPartPattern = /^[A-Za-z0-9][A-Za-z0-9_.-]*$/;

function ok<T>(value: T): ScriptureResult<T> {
  return { ok: true, value };
}

function failure(status: FailureStatus): Failure {
  return { ok: false, status };
}

function unavailable(reason: UnavailableReason): Failure {
  return { ok: false, status: "unavailable-text", reason };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isVerseLabel(value: unknown): value is string {
  return typeof value === "string" && versePattern.test(value);
}

function isAsset(value: unknown): value is Asset {
  return isRecord(value) && typeof value.path === "string"
    && value.path.split("/").every((part) => pathPartPattern.test(part))
    && typeof value.sha256 === "string" && checksumPattern.test(value.sha256);
}

function isChapterAsset(value: unknown): value is ChapterAsset {
  return isRecord(value) && isCount(value.number) && value.number > 0
    && isCount(value.readableRecords)
    && (value.strongs === undefined || isAsset(value.strongs))
    && isAsset(value);
}

function isManifest(value: unknown): value is EditionManifest {
  if (!isRecord(value) || value.format !== 1 || typeof value.edition !== "string"
    || !value.edition || typeof value.revision !== "string" || !value.revision
    || typeof value.label !== "string" || !value.label
    || !Array.isArray(value.bookOrder) || !isRecord(value.books)) return false;
  const books = value.books;
  if (new Set(value.bookOrder).size !== value.bookOrder.length
    || Object.keys(books).length !== value.bookOrder.length) return false;

  return value.bookOrder.every((book: unknown) => {
    if (typeof book !== "string" || !bookPattern.test(book) || !Object.hasOwn(books, book)) return false;
    const item = books[book];
    if (!isRecord(item) || !Array.isArray(item.chapters)) return false;
    let previous = 0;
    for (const entry of item.chapters) {
      if (!isChapterAsset(entry) || entry.number <= previous) return false;
      previous = entry.number;
    }
    return true;
  });
}

function isMarkup(value: Record<string, unknown>, text: string): boolean {
  if (value.notes !== undefined && (!Array.isArray(value.notes) || !value.notes.every(
    (note: unknown) => isRecord(note) && isCount(note.at) && note.at <= text.length
      && typeof note.marker === "string" && typeof note.usfm === "string",
  ))) return false;
  return value.styles === undefined || (Array.isArray(value.styles) && value.styles.every(
    (style: unknown) => isRecord(style) && isCount(style.start) && isCount(style.end)
      && style.start <= style.end && style.end <= text.length && typeof style.marker === "string",
  ));
}

function hasIdentity(value: Record<string, unknown>, expected: ChapterIdentity): boolean {
  return value.edition === expected.edition && value.revision === expected.revision
    && value.book === expected.book && value.chapter === expected.chapter;
}

function isChapter(value: unknown, identity: ChapterIdentity): value is ScriptureChapter {
  if (!isRecord(value) || !hasIdentity(value, identity) || !Array.isArray(value.verses)
    || !Array.isArray(value.structure)) return false;

  const usedAddresses = new Set<string>();
  for (const verse of value.verses) {
    if (!isRecord(verse) || !isVerseLabel(verse.label) || typeof verse.text !== "string"
      || !Array.isArray(verse.covers) || !verse.covers.length
      || !verse.covers.every(isVerseLabel) || !isMarkup(verse, verse.text)) return false;
    if (new Set(verse.covers).size !== verse.covers.length) return false;
    for (const label of new Set([verse.label, ...verse.covers])) {
      if (usedAddresses.has(label)) return false;
      usedAddresses.add(label);
    }
  }
  return value.structure.every((event: unknown) => isRecord(event) && typeof event.marker === "string"
    && (event.label === undefined || isVerseLabel(event.label))
    && (event.text === undefined || typeof event.text === "string")
    && isMarkup(event, typeof event.text === "string" ? event.text : ""));
}

function splitsSurrogate(text: string, at: number): boolean {
  const current = text.charCodeAt(at);
  const previous = text.charCodeAt(at - 1);
  return current >= 0xdc00 && current <= 0xdfff && previous >= 0xd800 && previous <= 0xdbff;
}

function validSpanMap(value: unknown, textByKey: (key: string) => string | undefined): boolean {
  if (!isRecord(value)) return false;
  return Object.entries(value).every(([key, spans]) => {
    const text = textByKey(key);
    return text !== undefined && Array.isArray(spans) && spans.every((span: unknown) =>
      isRecord(span) && isCount(span.start) && isCount(span.end)
      && span.start < span.end && span.end <= text.length
      && !splitsSurrogate(text, span.start) && !splitsSurrogate(text, span.end)
      && Array.isArray(span.ids) && span.ids.length > 0
      && span.ids.every((id: unknown) => typeof id === "string" && /^[HG]\d+$/.test(id)));
  });
}

function isStrongs(value: unknown, chapter: ScriptureChapter, checksum: string): value is StrongsChapter {
  if (!isRecord(value) || !hasIdentity(value, chapter) || value.offsetUnit !== "utf16"
    || value.chapterSha256 !== checksum) return false;
  return validSpanMap(value.verses, (label) => chapter.verses.find((verse) => verse.label === label)?.text)
    && validSpanMap(value.structure, (index) => /^(0|[1-9]\d*)$/.test(index)
      ? chapter.structure[Number(index)]?.text
      : undefined);
}

function parseReference(reference: string): Reference | null {
  const match = referencePattern.exec(reference);
  if (!match?.[1]) return null;
  const chapter = Number(match[2]);
  if (!Number.isSafeInteger(chapter)) return null;
  return { book: match[1], chapter, verse: match[3] };
}

function locate(chapter: ScriptureChapter, verse: ScriptureVerse): LocatedVerse {
  return { edition: chapter.edition, revision: chapter.revision,
    book: chapter.book, chapter: chapter.chapter, verse };
}

function isReadable(verse: ScriptureVerse): boolean {
  return verse.text.trim().length > 0;
}

function resolveVerse(chapter: ScriptureChapter, label: string): ScriptureResult<ScriptureVerse> {
  const verse = chapter.verses.find((candidate) => candidate.label === label || candidate.covers.includes(label));
  if (!verse) return unavailable("missing-verse");
  if (!isReadable(verse)) return unavailable(verse.notes?.length ? "note-only" : "empty-verse");
  return ok(verse);
}

async function readVerified(reader: ScriptureDataReader, asset: Asset): Promise<ScriptureResult<unknown>> {
  try {
    const bytes = Uint8Array.from(await reader(asset.path));
    const digest = new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", bytes));
    const hex = Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
    if (hex !== asset.sha256) return failure("data-mismatch");
    const parsed: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    return ok(parsed);
  } catch {
    return failure("load-failed");
  }
}

function readCached<T>(
  cache: Map<ChapterAsset, Promise<ScriptureResult<T>>>,
  key: ChapterAsset,
  load: () => Promise<ScriptureResult<T>>,
): Promise<ScriptureResult<T>> {
  const found = cache.get(key);
  if (found) return found;
  const pending = load().then((result) => {
    if (!result.ok) cache.delete(key);
    return result;
  });
  cache.set(key, pending);
  return pending;
}

/** One lookup pins an edition revision and shares its own chapter and annotation caches. */
export function createScriptureLookup(
  manifest: unknown,
  readData: ScriptureDataReader,
  annotationAssets?: ChapterAnnotationAssets,
) {
  if (!isManifest(manifest)) throw new TypeError("Invalid Scripture edition manifest");

  const { edition, revision, label } = manifest;
  const books = new Map<string, ReadonlyMap<number, ChapterAsset>>();
  const indexed: IndexedChapter[] = [];
  let totalReadable = 0;
  for (const book of manifest.bookOrder) {
    const chapters = new Map<number, ChapterAsset>();
    for (const entry of manifest.books[book]?.chapters ?? []) {
      // Keep cache and random-count entries pinned even if the caller reuses its manifest object.
      const extra = annotationAssets?.[book + "." + entry.number];
      if (extra && (!isAsset(extra) || extra.chapterSha256 !== entry.sha256 || entry.strongs)) {
        throw new TypeError("Supplemental annotations do not match the Scripture chapter");
      }
      const strongs = entry.strongs ?? extra;
      const pinned = { ...entry, strongs: strongs && { ...strongs } };
      chapters.set(entry.number, pinned);
      if (entry.readableRecords > 0) {
        totalReadable += entry.readableRecords;
        if (!Number.isSafeInteger(totalReadable)) throw new TypeError("Scripture manifest has too many verse records");
        indexed.push({ book, entry: pinned, end: totalReadable });
      }
    }
    books.set(book, chapters);
  }

  const chapters = new Map<ChapterAsset, Promise<ScriptureResult<ScriptureChapter>>>();
  const annotations = new Map<ChapterAsset, Promise<ScriptureResult<StrongsChapter>>>();

  function chapterResult(book: string, entry: ChapterAsset) {
    return readCached(chapters, entry, async () => {
      const result = await readVerified(readData, entry);
      if (!result.ok) return result;
      const identity = { edition, revision, book, chapter: entry.number };
      if (!isChapter(result.value, identity)
        || result.value.verses.filter(isReadable).length !== entry.readableRecords) return failure("data-mismatch");
      return ok(result.value);
    });
  }

  async function getChapter(reference: string): Promise<ScriptureResult<ScriptureChapter>> {
    const address = parseReference(reference);
    if (!address || address.verse) return failure("invalid-reference");
    const entry = books.get(address.book)?.get(address.chapter);
    return entry ? chapterResult(address.book, entry) : failure("outside-coverage");
  }

  async function getVerse(reference: string): Promise<ScriptureResult<LocatedVerse>> {
    const address = parseReference(reference);
    if (!address?.verse) return failure("invalid-reference");
    const entry = books.get(address.book)?.get(address.chapter);
    if (!entry) return failure("outside-coverage");
    const chapter = await chapterResult(address.book, entry);
    if (!chapter.ok) return chapter;
    const verse = resolveVerse(chapter.value, address.verse);
    return verse.ok ? ok(locate(chapter.value, verse.value)) : verse;
  }

  async function getRange(start: string, end: string): Promise<ScriptureResult<readonly LocatedVerse[]>> {
    const first = parseReference(start);
    const last = parseReference(end);
    if (!first?.verse || !last?.verse || first.book !== last.book
      || first.chapter > last.chapter) return failure("invalid-reference");

    const covered = Array.from(books.get(first.book)?.values() ?? [])
      .filter(({ number }) => number >= first.chapter && number <= last.chapter);
    if (covered.length !== last.chapter - first.chapter + 1) return failure("outside-coverage");

    const loaded = await Promise.all(covered.map((entry) => chapterResult(first.book, entry)));
    const ordered: ScriptureChapter[] = [];
    for (const chapter of loaded) {
      if (!chapter.ok) return chapter;
      ordered.push(chapter.value);
    }

    const startChapter = ordered[0];
    const endChapter = ordered.at(-1);
    if (!startChapter || !endChapter) return failure("outside-coverage");
    const startVerse = resolveVerse(startChapter, first.verse);
    const endVerse = resolveVerse(endChapter, last.verse);
    if (!startVerse.ok) return startVerse;
    if (!endVerse.ok) return endVerse;
    const startIndex = startChapter.verses.indexOf(startVerse.value);
    const endIndex = endChapter.verses.indexOf(endVerse.value);
    if (startChapter === endChapter) {
      if (startIndex > endIndex) return failure("invalid-reference");
      if (startIndex === endIndex) {
        const startAddress = startVerse.value.covers.indexOf(first.verse);
        const endAddress = startVerse.value.covers.indexOf(last.verse);
        if (endAddress >= 0 && startAddress > endAddress) return failure("invalid-reference");
      }
    }
    return ok(ordered.flatMap((chapter) =>
      chapter.verses.slice(chapter === startChapter ? startIndex : 0,
        chapter === endChapter ? endIndex + 1 : undefined).map((verse) => locate(chapter, verse))));
  }

  function getPassage(request: PassageRequest): Promise<ScriptureResult<PassageReading>> {
    switch (request.kind) {
      case "chapter": return getChapter(request.reference);
      case "verse": return getVerse(request.reference);
      case "range": return getRange(request.start, request.end);
    }
  }

  function getPassages(requests: readonly PassageRequest[]) {
    return Promise.all(requests.map(getPassage));
  }

  async function getRandomVerse(draw = Math.random(), scope?: RandomVerseScope): Promise<ScriptureResult<LocatedVerse>> {
    if (!Number.isFinite(draw) || draw < 0 || draw >= 1) return failure("invalid-draw");
    if (scope) {
      const coverage = books.get(scope.book);
      if (!coverage || (scope.chapter !== undefined && !coverage.has(scope.chapter))) return failure("outside-coverage");
    }
    // The indexed chapters for a book are contiguous, so the scope is a slice of the same weighted draw.
    const candidates = scope ? indexed.filter(({ book, entry }) =>
      book === scope.book && (scope.chapter === undefined || entry.number === scope.chapter)) : indexed;
    const first = candidates[0];
    const last = candidates.at(-1);
    if (!first || !last) return unavailable("empty-edition");
    const start = first.end - first.entry.readableRecords;
    const ordinal = start + Math.floor(draw * (last.end - start));
    const item = candidates.find(({ end }) => ordinal < end);
    if (!item) return failure("data-mismatch");
    const chapter = await chapterResult(item.book, item.entry);
    if (!chapter.ok) return chapter;
    const verse = chapter.value.verses.filter(isReadable)[ordinal - (item.end - item.entry.readableRecords)];
    return verse ? ok(locate(chapter.value, verse)) : failure("data-mismatch");
  }

  async function getStrongs(reference: string): Promise<ScriptureResult<StrongsChapter>> {
    const address = parseReference(reference);
    if (!address || address.verse) return failure("invalid-reference");
    const entry = books.get(address.book)?.get(address.chapter);
    if (!entry) return failure("outside-coverage");
    const asset = entry.strongs;
    if (!asset) return failure("annotations-unavailable");
    return readCached(annotations, entry, async () => {
      const chapter = await chapterResult(address.book, entry);
      if (!chapter.ok) return chapter;
      const result = await readVerified(readData, asset);
      if (!result.ok) return result;
      return isStrongs(result.value, chapter.value, entry.sha256) ? ok(result.value) : failure("data-mismatch");
    });
  }

  return { edition, revision, label, getChapter, getVerse, getRange, getPassage, getPassages, getRandomVerse, getStrongs };
}

type ScriptureLookup = ReturnType<typeof createScriptureLookup>;

function sameEdition(left: Identity, right: Identity): boolean {
  return left.edition === right.edition && left.revision === right.revision;
}

function samePassage(left: PassageRequest, right: PassageRequest): boolean {
  if (left.kind === "range") return right.kind === "range" && left.start === right.start && left.end === right.end;
  return right.kind !== "range" && left.kind === right.kind && left.reference === right.reference;
}

function coversWholeRecords(request: PassageRequest, reading: PassageReading): boolean {
  if (request.kind === "chapter") return true;
  if (request.kind === "verse") {
    return "verse" in reading && reading.verse.label === parseReference(request.reference)?.verse;
  }
  if (!("length" in reading)) return false;
  const first = reading[0]?.verse;
  const last = reading.at(-1)?.verse;
  const start = parseReference(request.start)?.verse;
  const end = parseReference(request.end)?.verse;
  return !!first && !!last && !!start && !!end
    && (start === first.label || start === first.covers[0])
    && (end === last.label || end === last.covers.at(-1));
}

/** Only use alignment evidence approved for this exact pair of edition revisions and selection. */
export async function resolveTranslationSwitch(
  source: ScriptureLookup,
  target: ScriptureLookup,
  request: PassageRequest,
  alignment?: VerifiedPassageAlignment,
): Promise<ScriptureResult<TranslationSwitch>> {
  const current = await source.getPassage(request);
  if (!current.ok) return current;
  if (sameEdition(source, target)) return ok({ kind: "equivalent", request });

  const applicable = alignment && sameEdition(source, alignment.source) && sameEdition(target, alignment.target)
    && samePassage(request, alignment.source.request) ? alignment : undefined;

  let reason: Extract<TranslationSwitch, { kind: "chapter-only" }>["reason"] =
    applicable?.kind === "different" ? "known-difference" : "unverified";
  if (applicable?.kind === "equivalent") {
    const destination = applicable.request;
    if ((request.kind === "chapter") !== (destination.kind === "chapter")) return failure("data-mismatch");
    const reading = await target.getPassage(destination);
    if (!reading.ok) return reading;
    if (coversWholeRecords(request, current.value) && coversWholeRecords(destination, reading.value)) {
      return ok({ kind: "equivalent", request: destination });
    }
    reason = "partial-reading";
  }

  const address = parseReference(request.kind === "range" ? request.start : request.reference);
  if (!address) return failure("invalid-reference");
  const reference = address.book + "." + address.chapter;
  const chapter = await target.getChapter(reference);
  return chapter.ok ? ok({ kind: "chapter-only", reference, reason }) : chapter;
}
