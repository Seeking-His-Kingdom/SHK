import type { PortableEntry } from "../shared/site-map/projection";

// Shared by the local game hubs and Site Map. Only register playable previews.
function preview<Id extends string>(category: string, id: Id, name: string, parent = category + "-games",
  url = "/games" + (category ? "/" + category : "") + "?preview=" + id) {
  return {
    id, name, parent_id: parent, url,
    type: "page", navigation_visibility: "visible", searchable: true, aliases: [], keywords: [],
  } as const;
}

// Insertion order drives both the illustrated collection and the Site Map rail.
export const anytimeGames = {
  // Picture games A–Z, then reading games A–Z. Keep the original coloring link.
  dress: /* @__PURE__ */ preview("", "dress-up", "Dress Up", "childrens-games"),
  joy: /* @__PURE__ */ preview("", "joyful-noise", "Joyful Noise", "childrens-games"),
  memory: /* @__PURE__ */ preview("", "memory-match", "Memory Match", "childrens-games"),
  pieces: /* @__PURE__ */ preview("", "pieces-of-light", "Pieces of Light", "childrens-games"),
  light: /* @__PURE__ */ preview("", "a-window-of-light", "Windows of Light", "childrens-games"),

  guess: /* @__PURE__ */ preview("", "guess-the-animal", "Guess the Animal", "childrens-games"),
  shuffle: /* @__PURE__ */ preview("", "story-shuffle", "Story Shuffle", "childrens-games"),
  satchel: /* @__PURE__ */ preview("", "whose-satchel", "Whose Satchel?", "childrens-games"),
};

export const bibleStoryGames = {
  creationBook: /* @__PURE__ */ preview("", "the-creation-book", "The Creation Book", "childrens-games"),
  homes: /* @__PURE__ */ preview("", "creation-homes", "Creation Homes", "childrens-games"),
  ark: /* @__PURE__ */ preview("", "ark-pairs", "Ark Pairs", "childrens-games"),
  rainbow: /* @__PURE__ */ preview("", "rainbow-of-promise", "Rainbow of Promise", "childrens-games"),
  mend: /* @__PURE__ */ preview("", "mend-the-net", "Mend the Net", "childrens-games"),
  nets: /* @__PURE__ */ preview("", "fill-the-nets", "Fill the Nets", "childrens-games"),
  mail: /* @__PURE__ */ preview("", "letters-on-the-move", "Letters on the Move", "childrens-games"),
};

// The rail is disabled in the ordinary build. Keep the entire registration
// removable there, including the grouped children's entries.
export const previews = /* @__PURE__ */ Object.assign({
  children: /* @__PURE__ */ preview("", "childrens-games", "Children’s Games", "games"),
}, anytimeGames, bibleStoryGames, {
  disciples: /* @__PURE__ */ preview("group", "bible-mafia", "Disciples and Pharisees"),
  questions: /* @__PURE__ */ preview("group", "twenty-questions", "Twenty Questions"),
  passphrase: /* @__PURE__ */ preview("group", "passphrase", "Passphrase"),
  order: /* @__PURE__ */ preview("quiz", "book-order", "Book Order Quiz"),
  trivia: /* @__PURE__ */ preview("quiz", "trivia", "Trivia"),
  scriptle: /* @__PURE__ */ preview("quiz", "scriptle", "Scriptle"),
  mentioned: /* @__PURE__ */ preview("quiz", "most-mentioned", "Most Mentioned"),
  distribution: /* @__PURE__ */ preview("quiz", "bible-reference-distribution", "Bible Reference Distribution"),
  timeline: /* @__PURE__ */ preview("quiz", "timeline-links", "Timeline Links"),
  hangman: /* @__PURE__ */ preview("word", "hangman", "Hangman"),
  verse: /* @__PURE__ */ preview("word", "verse-unscramble", "Verse Unscramble"),
  search: /* @__PURE__ */ preview("word", "word-search", "Word Search"),
  color: /* @__PURE__ */ preview("miscellaneous", "bible-in-color", "Bible in Color", "misc-games", "/games/bible-in-color"),
  dailyScriptle: /* @__PURE__ */ preview("daily", "daily-scriptle", "Scriptle"),
  dailyTrivia: /* @__PURE__ */ preview("daily", "daily-trivia", "Trivia"),
});

// The hub cards and Site Map read the same ordered list for each category.
export function gamesFor(hub: string) {
  return Object.values(previews).filter(game => game.parent_id === hub);
}

// Insert previews beside their parents, keeping the published map untouched.
export function withGamePreviews(entries: readonly PortableEntry[]): PortableEntry[] {
  return entries.flatMap(entry => {
    if (entry.id === "games") return [entry, previews.children, ...gamesFor(previews.children.id)];
    if (entry.parent_id === "games") return [entry, ...gamesFor(entry.id)];
    return [entry];
  });
}
