// Book IDs, titles, and aliases from SHK legacy commit edea985a24579a83a653c79b929478d743ed7626.
// Sections follow the owner-approved SHK book groupings from December 20, 2026.

export const bibleBookSections = [
  {
    testament: "old",
    name: "Torah (Pentateuch)",
    books: [
      { id: "GEN", name: "Genesis", aliases: ["Gen", "Ge", "Gn"] },
      { id: "EXO", name: "Exodus", aliases: ["Exod", "Ex", "Exo"] },
      { id: "LEV", name: "Leviticus", aliases: ["Lev", "Lv"] },
      { id: "NUM", name: "Numbers", aliases: ["Num", "Nm", "Nb"] },
      { id: "DEU", name: "Deuteronomy", aliases: ["Deut", "Dt", "Deu"] },
    ],
  },
  {
    testament: "old",
    name: "Historical Books",
    books: [
      { id: "JOS", name: "Joshua", aliases: ["Josh", "Jos"] },
      { id: "JDG", name: "Judges", aliases: ["Judg", "Jdg"] },
      { id: "RUT", name: "Ruth", aliases: ["Rth", "Ru"] },
      { id: "1SA", name: "1 Samuel", aliases: ["1Sam", "1 Sa", "1Sm", "I Sam", "1Samuel"] },
      { id: "2SA", name: "2 Samuel", aliases: ["2Sam", "2 Sa", "2Sm", "II Sam", "2Samuel"] },
      { id: "1KI", name: "1 Kings", aliases: ["1Kgs", "1Ki", "I Kgs"] },
      { id: "2KI", name: "2 Kings", aliases: ["2Kgs", "2Ki", "II Kgs"] },
      { id: "1CH", name: "1 Chronicles", aliases: ["1Chr", "1Ch"] },
      { id: "2CH", name: "2 Chronicles", aliases: ["2Chr", "2Ch"] },
      { id: "EZR", name: "Ezra", aliases: ["Ezr"] },
      { id: "NEH", name: "Nehemiah", aliases: ["Neh", "Ne"] },
      { id: "EST", name: "Esther", aliases: ["Est", "Es"] },
    ],
  },
  {
    testament: "old",
    name: "Poetry and Wisdom",
    books: [
      { id: "JOB", name: "Job", aliases: ["Jb"] },
      { id: "PSA", name: "Psalms", aliases: ["Ps", "Psa", "Psm", "Pss", "Psalm"] },
      { id: "PRO", name: "Proverbs", aliases: ["Prov", "Pr", "Prv"] },
      { id: "ECC", name: "Ecclesiastes", aliases: ["Eccl", "Ecc", "Qoheleth"] },
      { id: "SNG", name: "Song of Solomon", aliases: ["Song", "Sng", "Cant"] },
    ],
  },
  {
    testament: "old",
    name: "Major Prophets",
    books: [
      { id: "ISA", name: "Isaiah", aliases: ["Isa", "Is"] },
      { id: "JER", name: "Jeremiah", aliases: ["Jer", "Je", "Jr"] },
      { id: "LAM", name: "Lamentations", aliases: ["Lam", "La"] },
      { id: "EZK", name: "Ezekiel", aliases: ["Ezek", "Eze", "Ez"] },
      { id: "DAN", name: "Daniel", aliases: ["Dan", "Da", "Dn"] },
    ],
  },
  {
    testament: "old",
    name: "Minor Prophets",
    books: [
      { id: "HOS", name: "Hosea", aliases: ["Hos", "Ho"] },
      { id: "JOL", name: "Joel", aliases: ["Jl", "Joe"] },
      { id: "AMO", name: "Amos", aliases: ["Am"] },
      { id: "OBA", name: "Obadiah", aliases: ["Obad", "Ob"] },
      { id: "JON", name: "Jonah", aliases: ["Jon", "Jnh"] },
      { id: "MIC", name: "Micah", aliases: ["Mic", "Mc"] },
      { id: "NAM", name: "Nahum", aliases: ["Nah", "Na"] },
      { id: "HAB", name: "Habakkuk", aliases: ["Hab", "Hb"] },
      { id: "ZEP", name: "Zephaniah", aliases: ["Zeph", "Zep", "Zp"] },
      { id: "HAG", name: "Haggai", aliases: ["Hag", "Hg"] },
      { id: "ZEC", name: "Zechariah", aliases: ["Zech", "Zec", "Zc"] },
      { id: "MAL", name: "Malachi", aliases: ["Mal", "Ml"] },
    ],
  },
  {
    testament: "new",
    name: "Gospels",
    books: [
      { id: "MAT", name: "Matthew", aliases: ["Matt", "Mt", "Mat"] },
      { id: "MRK", name: "Mark", aliases: ["Mrk", "Mk", "Mr"] },
      { id: "LUK", name: "Luke", aliases: ["Lk", "Lu"] },
      { id: "JHN", name: "John", aliases: ["Jn", "Jhn"] },
    ],
  },
  {
    testament: "new",
    name: "Acts",
    books: [
      { id: "ACT", name: "Acts", aliases: ["Ac"] },
    ],
  },
  {
    testament: "new",
    name: "Pauline Epistles",
    books: [
      { id: "ROM", name: "Romans", aliases: ["Rom", "Ro", "Rm"] },
      { id: "1CO", name: "1 Corinthians", aliases: ["1Cor", "1 Co", "I Cor"] },
      { id: "2CO", name: "2 Corinthians", aliases: ["2Cor", "2 Co", "II Cor"] },
      { id: "GAL", name: "Galatians", aliases: ["Gal", "Ga"] },
      { id: "EPH", name: "Ephesians", aliases: ["Eph", "Ephes", "Ep"] },
      { id: "PHP", name: "Philippians", aliases: ["Phil", "Php", "Pp"] },
      { id: "COL", name: "Colossians", aliases: ["Col", "Co"] },
      { id: "1TH", name: "1 Thessalonians", aliases: ["1Thess", "1 Th", "I Thes"] },
      { id: "2TH", name: "2 Thessalonians", aliases: ["2Thess", "2 Th", "II Thes"] },
      { id: "1TI", name: "1 Timothy", aliases: ["1Tim", "1 Ti", "I Tim"] },
      { id: "2TI", name: "2 Timothy", aliases: ["2Tim", "2 Ti", "II Tim"] },
      { id: "TIT", name: "Titus", aliases: ["Tit", "Ti"] },
      { id: "PHM", name: "Philemon", aliases: ["Phlm", "Phm", "Pm"] },
    ],
  },
  {
    testament: "new",
    name: "Hebrews and the General Epistles",
    books: [
      { id: "HEB", name: "Hebrews", aliases: ["Heb", "He"] },
      { id: "JAS", name: "James", aliases: ["Jas", "Jm"] },
      { id: "1PE", name: "1 Peter", aliases: ["1Pet", "1 Pe", "I Pet"] },
      { id: "2PE", name: "2 Peter", aliases: ["2Pet", "2 Pe", "II Pet"] },
      { id: "1JN", name: "1 John", aliases: ["1Jn", "1 Jn", "I Jn"] },
      { id: "2JN", name: "2 John", aliases: ["2Jn", "2 Jn", "II Jn"] },
      { id: "3JN", name: "3 John", aliases: ["3Jn", "3 Jn", "III Jn"] },
      { id: "JUD", name: "Jude", aliases: ["Jud"] },
    ],
  },
  {
    testament: "new",
    name: "Revelation",
    books: [
      { id: "REV", name: "Revelation", aliases: ["Rev", "Re", "Apocalypse"] },
    ],
  },
] as const;

const septuagintBookAliases = {
  TOB: ["Tobit", "Tobias"],
  JDT: ["Judith", "Jth"],
  ESG: ["Greek Esther", "Esther (Greek)"],
  WIS: ["Wisdom", "Wisdom of Solomon", "Wisd"],
  SIR: ["Sirach", "Ecclesiasticus", "Ben Sira", "Ecclus"],
  BAR: ["Baruch", "Bar"],
  LJE: ["Letter of Jeremiah", "Epistle of Jeremiah", "Epistle of Jeremy", "Let Jer"],
  SUS: ["Susanna", "Sus"],
  BEL: ["Bel and the Dragon", "Bel"],
  "1MA": ["1 Maccabees", "1 Macc", "1 Mac", "1Macc", "I Maccabees", "I Macc"],
  "2MA": ["2 Maccabees", "2 Macc", "2 Mac", "2Macc", "II Maccabees", "II Macc"],
  "3MA": ["3 Maccabees", "3 Macc", "3 Mac", "3Macc", "III Maccabees", "III Macc"],
  "4MA": ["4 Maccabees", "4 Macc", "4 Mac", "4Macc", "IV Maccabees", "IV Macc"],
  "1ES": ["1 Esdras", "I Esdras", "1 Esd", "1Esd"],
  MAN: ["Prayer of Manasseh", "Prayer of Manasses", "Pr Man"],
  DAG: ["Greek Daniel", "Daniel (Greek)"],
  S3Y: ["Prayer of Azariah", "Prayer of Azarias", "Song of the Three Young Men", "Song of the Three Holy Children"],
} as const;

export function normalizeBookName(name: string) {
  return name.replace(/\./g, "").trim().toLowerCase().replace(/\s+/g, " ");
}

const bookIds = new Map<string, string>();
for (const section of bibleBookSections) {
  for (const { id, name, aliases } of section.books) {
    for (const label of [id, name, ...aliases]) bookIds.set(normalizeBookName(label), id);
  }
}

for (const [id, aliases] of Object.entries(septuagintBookAliases)) {
  for (const label of [id, ...aliases]) bookIds.set(normalizeBookName(label), id);
}

export function resolveBibleBook(name: string) {
  return bookIds.get(normalizeBookName(name));
}
