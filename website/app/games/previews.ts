// Shared by the local game hubs and Site Map. Only register playable previews.
function preview(category: string, id: string, name: string, parent = category + "-games") {
  return {
    id, name, parent_id: parent, url: "/games" + (category ? "/" + category : "") + "?preview=" + id,
    type: "page", navigation_visibility: "visible", searchable: true, aliases: [], keywords: [],
  } as const;
}

export const previews = {
  children: /* @__PURE__ */ preview("", "childrens-games", "Children’s Games", "games"),
  ark: /* @__PURE__ */ preview("", "ark-pairs", "Ark Pairs", "childrens-games"),
  nets: /* @__PURE__ */ preview("", "fill-the-nets", "Fill the Nets", "childrens-games"),
  homes: /* @__PURE__ */ preview("", "creation-homes", "Creation Homes", "childrens-games"),
  light: /* @__PURE__ */ preview("", "a-window-of-light", "A Window of Light", "childrens-games"),
  rainbow: /* @__PURE__ */ preview("", "rainbow-of-promise", "Rainbow of Promise", "childrens-games"),
  joy: /* @__PURE__ */ preview("", "joyful-noise", "Joyful Noise", "childrens-games"),
  mend: /* @__PURE__ */ preview("", "mend-the-net", "Mend the Net", "childrens-games"),
  satchel: /* @__PURE__ */ preview("", "whose-satchel", "Whose Satchel?", "childrens-games"),
  shuffle: /* @__PURE__ */ preview("", "story-shuffle", "Story Shuffle", "childrens-games"),
  mail: /* @__PURE__ */ preview("", "letters-on-the-move", "Letters on the Move", "childrens-games"),
  disciples: /* @__PURE__ */ preview("group", "bible-mafia", "Disciples and Pharisees"),
  questions: /* @__PURE__ */ preview("group", "twenty-questions", "Twenty Questions"),
  passphrase: /* @__PURE__ */ preview("group", "passphrase", "Passphrase"),
  trivia: /* @__PURE__ */ preview("quiz", "trivia", "Trivia"),
  mentioned: /* @__PURE__ */ preview("quiz", "most-mentioned", "Most Mentioned"),
  scriptle: /* @__PURE__ */ preview("quiz", "scriptle", "Scriptle"),
  dailyScriptle: /* @__PURE__ */ preview("daily", "daily-scriptle", "Scriptle"),
  order: /* @__PURE__ */ preview("quiz", "book-order", "Book Order Quiz"),
  verse: /* @__PURE__ */ preview("word", "verse-unscramble", "Verse Unscramble"),
  hangman: /* @__PURE__ */ preview("word", "hangman", "Hangman"),
};
