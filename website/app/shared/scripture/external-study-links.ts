import type { LocatedVerse } from "./lookup";

export type SelectedStudyVerse = Pick<LocatedVerse, "book" | "chapter" | "verse">;
export type StudyAddress = { book: string; chapter: number; verse: number };
type StudyRange = StudyAddress & { end: number };
type StudyLink = { label: string; href: string };
type StudyProvider = { name: string; edition: string; links: StudyLink[]; unverified?: boolean };
type KjvFallback = { addresses: readonly StudyAddress[]; unverified: boolean };

// Keep these explicit until the edition catalogue grows. See daily-providers.md.
// WEBUS and Gateway WEB differ from our Updated text. BLB WEB means Webster's.
const gatewayEditions = new Map([["kjv", "KJV"], ["asv", "ASV"]]);
const blueLetterEditions = new Map([["kjv", "KJV"], ["asv", "ASV"], ["bbe", "BBE"]]);
const youVersionEditions = new Map([
  ["kjv", { version: 1, code: "KJV" }],
  ["asv", { version: 12, code: "ASV" }],
  ["bsb", { version: 3034, code: "BSB" }],
]);

export function devotionalProviders(edition: string) {
  // The devotional has already been checked against the KJV plan addresses.
  // Ad hoc study links below must map their addresses before falling back.
  return {
    gateway: gatewayEditions.get(edition) ?? "KJV",
    blueLetter: blueLetterEditions.get(edition) ?? "KJV",
    youVersion: youVersionEditions.get(edition) ?? youVersionEditions.get("kjv")!,
  };
}

export function studyAddresses(verses: readonly SelectedStudyVerse[]): StudyAddress[] {
  const addresses = verses.flatMap(({ book, chapter, verse }) => verse.text
    ? verse.covers.map(label => ({ book, chapter, verse: /^[1-9]\d*$/u.test(label) ? Number(label) : NaN }))
    : [{ book, chapter, verse: NaN }]);
  return addresses.some(({ verse }) => !Number.isSafeInteger(verse)) ? [] : addresses;
}

function studyRanges(addresses: readonly StudyAddress[]): StudyRange[] {
  const byChapter = new Map<string, { book: string; chapter: number; verses: Set<number> }>();
  for (const { book, chapter, verse } of addresses) {
    const key = `${book}.${chapter}`;
    const group = byChapter.get(key) ?? { book, chapter, verses: new Set<number>() };
    group.verses.add(verse);
    byChapter.set(key, group);
  }
  const ranges: StudyRange[] = [];
  for (const { book, chapter, verses } of byChapter.values()) {
    for (const verse of [...verses].sort((left, right) => left - right)) {
      const preceding = ranges.at(-1);
      if (preceding?.book === book && preceding.chapter === chapter && preceding.end + 1 === verse) preceding.end = verse;
      else ranges.push({ book, chapter, verse, end: verse });
    }
  }
  return ranges;
}

function numberRange({ verse, end }: StudyRange) {
  return verse === end ? String(verse) : `${verse}-${end}`;
}

export async function externalStudyLinks(
  edition: string, addresses: readonly StudyAddress[], bookName: (book: string) => string,
  mapToKjv: (addresses: readonly StudyAddress[]) => Promise<KjvFallback | null>,
): Promise<StudyProvider[]> {
  if (!addresses.length) return [];
  const gateway = gatewayEditions.get(edition);
  const blueLetter = blueLetterEditions.get(edition);
  const youVersion = youVersionEditions.get(edition);
  const original = studyRanges(addresses);
  const kjv = gateway && blueLetter && youVersion ? null : await mapToKjv(addresses);
  const fallback = kjv ? studyRanges(kjv.addresses) : [];
  const label = (range: StudyRange) => `${bookName(range.book)} ${range.chapter}:${numberRange(range)}`;

  function combined(
    name: string, version: string | undefined, makeHref: (reference: string, code: string, multiple: boolean) => string,
  ): StudyProvider {
    const ranges = version ? original : fallback;
    const reference = ranges.map(label).join("; ");
    const code = version ?? "KJV";
    const href = reference ? makeHref(reference, code, ranges.length > 1) : "";
    return { name, edition: code, unverified: !version && kjv?.unverified,
      links: href && href.length <= 2000 ? [{ label: name, href }] : [] };
  }

  const youVersionRanges = youVersion ? original : fallback;
  const version = youVersion ?? { version: 1, code: "KJV" };
  return [
    combined("Bible Gateway", gateway, (search, version) =>
      `https://www.biblegateway.com/passage/?${new URLSearchParams({ search, version })}`),
    combined("Blue Letter Bible", blueLetter, (reference, t, multiple) =>
      multiple
        ? `https://www.blueletterbible.org/tools/MultiVerse.cfm?${new URLSearchParams({ mvText: reference, t })}`
        : `https://www.blueletterbible.org/search/preSearch.cfm?${new URLSearchParams({ Criteria: reference, t })}`),
    {
      name: "YouVersion", edition: version.code, unverified: !youVersion && kjv?.unverified,
      links: youVersionRanges.map(range => ({
        label: youVersionRanges.length === 1 ? "YouVersion" : label(range),
        href: `https://www.bible.com/bible/${version.version}/${range.book}.${range.chapter}.${numberRange(range)}.${version.code}`,
      })),
    },
  ];
}
