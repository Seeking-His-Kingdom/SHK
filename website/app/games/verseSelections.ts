import mapped from "../data/verse-key-addresses.v1.json" with { type: "json" };
import keyScripture from "../data/key-scripture.v1.json" with { type: "json" };
import counts from "../data/verse-word-counts.v1.json" with { type: "json" };

export const translations = {
  kjv: "King James Version (KJV)",
  web: "World English Bible Updated (WEB)",
  asv: "American Standard Version (ASV)",
  bsb: "Berean Standard Bible (BSB)",
  bbe: "Bible in Basic English (BBE)",
  lxx2012: "LXX2012 English Septuagint",
  wlc: "Westminster Leningrad Codex (WLC)",
  grctr: "Greek Textus Receptus",
  grclxx: "Greek Septuagint (Brenton)",
} as const;
export type Edition = keyof typeof translations;
export const difficulties = {
  All: [3,35], Easy: [3,10], Medium: [11,20], Hard: [21,35],
} as const;
export type Difficulty = keyof typeof difficulties;
export type Source = "Key Verses" | "All Verses";
export type Selection = { id: string; count: number };
export const revision = (edition: Edition) => counts[edition].revision;

export function defaultEdition(preference: string | null): Edition {
  return preference && Object.hasOwn(translations,preference) ? preference as Edition : "kjv";
}

export function address(id: string) {
  const [book,chapter,span] = id.split(".") as [string,string,string];
  const [first,last] = span.split("-");
  return {book,chapter:Number(chapter),verse:Number(first),endVerse:last ? Number(last) : undefined};
}

export const editionDetails = {
  kjv: {language:"en", short:"KJV"},
  web: {language:"en-US", short:"WEB"},
  asv: {language:"en", short:"ASV"},
  bsb: {language:"en", short:"BSB"},
  bbe: {language:"en-GB", short:"BBE"},
  lxx2012: {language:"en-US", short:"LXX2012", detail:"Septuagint · 54 books"},
  wlc: {language:"he", short:"WLC", detail:"Hebrew Bible · 39 books"},
  grctr: {language:"grc", short:"Greek TR", detail:"New Testament · 27 books"},
  grclxx: {language:"grc", short:"Greek LXX", detail:"Septuagint · 52 books"},
} as const;
export const editionChoices = (Object.keys(translations) as Edition[]).map(id=>({
  id, label:translations[id], ...editionDetails[id],
}));

function verifiedKeys(edition: Edition): string[] | undefined {
  if (!(edition in mapped.editions)) return undefined;
  const profile=mapped.editions[edition as keyof typeof mapped.editions];
  if (mapped.referencesSha256!==keyScripture.referencesSha256 || revision(edition)!==profile.revision) return undefined;
  return edition==="kjv" ? keyScripture.references : profile.references;
}

export function supportsKeys(edition: Edition) {
  return Boolean(verifiedKeys(edition)?.length);
}

export function selections(edition: Edition, source: Source, difficulty: Difficulty) {
  const [min,max] = difficulties[difficulty];
  const books: Record<string,string[]> = counts[edition].books;
  const list: Selection[] = [];
  if (source==="Key Verses") {
    for (const id of verifiedKeys(edition)??[]) {
      const {book,chapter,verse,endVerse}=address(id);
      const row = books[book]?.[chapter-1];
      if (!row) continue;
      // A curated range must fit as a whole, never silently split or truncate it.
      let count = 0;
      for (let v=verse; v<=(endVerse??verse); v++) {
        const size = parseInt(row[v-1]??"0",36);
        if (!size) { count=0; break; }
        count+=size;
      }
      if (count>=min && count<=max) list.push({id,count});
    }
  } else {
    for (const [book,chapters] of Object.entries(books)) {
      chapters.forEach((row,i)=>{
        for (let n=0; n<row.length; n++) {
          const count = parseInt(row[n]!,36);
          if (count>=min && count<=max) list.push({id:book+"."+(i+1)+"."+(n+1), count});
        }
      });
    }
  }
  return list;
}

// Draw uniformly without replacement. Store only played indices, even for the full Bible.
export function createDeck(pool: readonly Selection[], random = Math.random) {
  const swaps = new Map<number,number>();
  let left = pool.length;
  let last = -1;
  return () => {
    if (!pool.length) throw new Error("Empty verse pool");
    if (!left) { left=pool.length; swaps.clear(); }
    const avoid = left===pool.length && last>=0 && left>1;
    let slot = Math.floor(random()*(left-Number(avoid)));
    if (avoid && slot>=last) slot++;
    last = swaps.get(slot)??slot;
    left--;
    swaps.set(slot,swaps.get(left)??left);
    swaps.delete(left);
    return pool[last]!;
  };
}
