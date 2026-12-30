// Local paraphrases from SHK_GAME_STORY_SHUFFLE_PILOT.json (#48).
// The pilot scene IDs are the story ID plus the one-based, two-digit position.
// Each tuple keeps its own illustration, caption and reading together.
export const stories = [
  {
    id: "shk-story-0001", title: "In the garden",
    scenes: [
      ["garden", "God puts Adam in the garden of Eden.", "Genesis 2:7–15"],
      ["eve", "God makes Eve.", "Genesis 2:21–23"],
      ["fruit", "The serpent tricks Eve. She and Adam eat the fruit.", "Genesis 3:1–6"],
      ["hide", "Adam and Eve hide among the trees.", "Genesis 3:8–10"],
      ["east", "God sends them out of the garden.", "Genesis 3:23–24"],
    ],
  },
  {
    id: "shk-story-0002", title: "Noah’s ark",
    scenes: [
      ["call", "God tells Noah to build an ark.", "Genesis 6:13–16"],
      ["build", "Noah builds the ark as God told him.", "Genesis 6:17–22"],
      ["enter", "Noah, his family and the animals go inside.", "Genesis 7:7–16"],
      ["flood", "The flood covers even the mountains.", "Genesis 7:17–24"],
      ["dove", "A dove brings Noah an olive leaf.", "Genesis 8:6–12"],
      ["bow", "They leave the ark. God gives a rainbow as a sign of his promise.", "Genesis 8:15–19, 9:8–17"],
    ],
  },
  {
    id: "shk-story-0003", title: "Jacob and Esau",
    scenes: [
      ["bless", "Jacob tricks his father into giving him Esau’s blessing.", "Genesis 27:18–29"],
      ["flee", "Esau plans to kill Jacob, so Jacob runs away.", "Genesis 27:41–45, 28:1–5"],
      ["sheep", "Jacob works for his uncle Laban for twenty years.", "Genesis 29:15–30, 31:38–41"],
      ["wrestle", "Jacob wrestles until dawn and gets a new name, Israel.", "Genesis 31:3, 32:22–32"],
      ["hug", "Esau runs to hug Jacob.", "Genesis 33:1–4"],
    ],
  },
  {
    id: "shk-story-0004", title: "Joseph and his brothers",
    scenes: [
      ["dream", "Joseph dreams that his brothers’ bundles of grain bow to his.", "Genesis 37:5–11"],
      ["pit", "His brothers take his robe and throw him into a pit.", "Genesis 37:23–24"],
      ["egypt", "Joseph is sold and taken to Egypt.", "Genesis 37:25–28"],
      ["rule", "Joseph explains Pharaoh’s dreams. Pharaoh puts him in charge.", "Genesis 41:14–45"],
      ["grain", "His brothers come to buy grain and bow without recognizing him.", "Genesis 42:1–8"],
      ["reveal", "Joseph tells his brothers who he is.", "Genesis 45:1–15"],
    ],
  },
  {
    id: "shk-story-0005", title: "Moses and the Exodus",
    scenes: [
      ["bush", "God calls Moses from a burning bush.", "Exodus 3:1–12"],
      ["refuse", "Pharaoh refuses to let God’s people go.", "Exodus 5:1–2"],
      ["plagues", "God sends ten plagues on Egypt.", "Exodus 7:14–12:30"],
      ["depart", "Pharaoh lets the Israelites leave.", "Exodus 12:31–36"],
      ["chase", "Pharaoh changes his mind. His army chases them.", "Exodus 14:5–9"],
      ["sea", "God parts the Red Sea. The people cross on dry ground.", "Exodus 14:21–31, 15:4"],
      ["calf", "At Mount Sinai the people worship a gold calf made by Aaron.", "Exodus 31:18, 32:1–8"],
    ],
  },
  {
    id: "shk-story-0006", title: "David becomes king",
    scenes: [
      ["oil", "Samuel pours oil on David, a young shepherd.", "1 Samuel 16:1–13"],
      ["sling", "David defeats Goliath with a sling and a stone.", "1 Samuel 17:4, 17:40–50"],
      ["spear", "King Saul grows jealous and tries to kill David.", "1 Samuel 18:6–12, 19:1–10"],
      ["king", "David becomes king over all Israel.", "2 Samuel 5:1–5"],
      ["order", "David sends an order that gets Uriah killed.", "2 Samuel 11:14–27"],
      ["nathan", "Nathan speaks to David. David admits his sin. God forgives him.", "2 Samuel 12:1–13"],
    ],
  },
  {
    id: "shk-story-0007", title: "Daniel in the lions’ den",
    scenes: [
      ["law", "The king signs a law. People may pray only to him for 30 days.", "Daniel 6:4–9"],
      ["pray", "Daniel keeps praying to God.", "Daniel 6:10–11"],
      ["den", "Daniel is thrown into the lions’ den.", "Daniel 6:16–17"],
      ["angel", "God’s angel shuts the lions’ mouths. Daniel comes out safe.", "Daniel 6:19–23"],
      ["praise", "The king tells his people to honor Daniel’s God.", "Daniel 6:25–27"],
    ],
  },
  {
    id: "shk-story-0008", title: "The birth of Jesus",
    scenes: [
      ["mary", "Gabriel tells Mary she will have a son named Jesus.", "Luke 1:26–38"],
      ["manger", "Jesus is born in Bethlehem. Mary lays him in a manger.", "Luke 2:1–7"],
      ["visit", "Shepherds hear the good news and visit Jesus.", "Luke 2:8–20"],
      ["gifts", "Wise men follow the star and bring gifts to Jesus.", "Matthew 2:1–12"],
      ["escape", "An angel warns Joseph. The family escapes to Egypt.", "Matthew 2:13–15"],
      ["home", "After Herod dies, the family settles in Nazareth.", "Matthew 2:19–23"],
    ],
  },
  {
    id: "shk-story-0009", title: "Jesus rises again",
    scenes: [
      ["supper", "Jesus shares the Last Supper with his disciples.", "Matthew 26:17–30"],
      ["gethsemane", "Jesus prays in the garden of Gethsemane.", "Matthew 26:36–46"],
      ["arrest", "Judas betrays Jesus and Jesus is arrested.", "Matthew 26:47–56"],
      ["trial", "Jesus is questioned, hurt and sentenced to die.", "Matthew 26:57–68, 27:1–2, 27:11–31"],
      ["cross", "Jesus dies on the cross. His body is laid in a tomb.", "Matthew 27:32–61"],
      ["risen", "Jesus rises on the third day and appears to his followers.", "Matthew 28:1–10; Luke 24:36–49"],
      ["heaven", "After appearing over forty days, Jesus is taken up to heaven.", "Acts 1:1–11"],
    ],
  },
  {
    id: "shk-story-0010", title: "Saul, also called Paul",
    scenes: [
      ["prison", "Saul puts followers of Jesus in prison.", "Acts 8:1–3"],
      ["road", "On the road to Damascus, Saul hears Jesus and loses his sight.", "Acts 9:1–9"],
      ["lead", "The men with Saul lead him by the hand into Damascus.", "Acts 9:8–9"],
      ["sight", "Ananias lays hands on Saul. Saul can see again and is baptized.", "Acts 9:10–19"],
      ["preach", "In Damascus, Saul teaches that Jesus is the Son of God.", "Acts 9:19–22"],
      ["cyprus", "Saul and Barnabas sail to Cyprus. Saul is also called Paul.", "Acts 13:1–13"],
      ["travel", "Paul and Barnabas visit towns and help churches grow.", "Acts 14:21–28"],
    ],
  },
] as const;

export type Illustration = typeof stories[number]["scenes"][number][0];
type SceneArt = Illustration | { image: string; description: string };
export type Story = {
  id: string;
  title: string;
  scenes: readonly (readonly [SceneArt, string, string])[];
};

export type StoryPreview = { after: Record<string, string[]>; stories: Story[] };

export function storyCatalog(preview?: StoryPreview): readonly Story[] {
  if (!preview) return stories;
  const additions = new Map(preview.stories.map(story => [story.id, story]));
  const catalog = stories.flatMap((original): Story[] => {
    const extra = (preview.after[original.id] ?? []).map(id => {
      const story = additions.get(id);
      if (!story) throw Error("Missing Story Shuffle entry " + id);
      return story;
    });
    return [original, ...extra];
  });
  if (catalog.length !== stories.length + preview.stories.length ||
      new Set(catalog.map(s => s.id)).size !== catalog.length) {
    throw Error("Regenerate the Story Shuffle preview for the current story list");
  }
  return catalog;
}

export type Board = {
  catalog: readonly Story[];
  story: Story;
  deck: number[];
  finished: Story[];
  // Unlike the three-story score, the rotation carries over through Play Again.
  unseen: readonly Story[];
  count: number;
  hint: boolean;
  missed: number | undefined;
};

// The preview route selects the game after hydration. Deal once per visit.
export function opening(random = Math.random, catalog: readonly Story[] = stories) {
  return shuffled(catalog[Math.floor(random() * catalog.length)]!, { catalog, finished: [], unseen: catalog }, random);
}

function shuffled(story: Story, rotation: Pick<Board, "catalog" | "finished" | "unseen">, random: () => number): Board {
  const deck = story.scenes.map((_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  if (deck.every((value, i) => value === i)) deck.push(deck.shift()!);
  return { ...rotation, story, deck, count: 0, hint: false, missed: undefined };
}

export function changeStory(board: Board, id: string, random = Math.random) {
  const story = board.catalog.find(s => s.id === id);
  if (board.count || !story || story === board.story || board.finished.includes(story)) return board;
  return shuffled(story, board, random);
}

export function complete(board: Board) {
  return board.count === board.deck.length;
}

export function choose(board: Board, index: number): Board {
  if (index < board.count || !board.deck.includes(index)) return board;
  if (index !== board.count) return { ...board, missed: index };
  return { ...board, count: board.count + 1, missed: undefined, hint: false };
}

export function undo(board: Board): Board {
  if (!board.count || complete(board)) return board;
  return { ...board, count: board.count - 1, missed: undefined, hint: false };
}

export function advance(board: Board, replay: boolean, mix = true, random = Math.random) {
  if (!complete(board)) return board;
  const played = [...board.finished, board.story];
  // Count only solved stories, so changing the picker never spends a turn.
  const remaining = board.unseen.filter(story => story !== board.story);
  const { catalog } = board;
  const unseen = remaining.length ? remaining : catalog;
  const next = catalog.indexOf(board.story) + 1;
  const candidates = mix ? unseen : [...catalog.slice(next), ...catalog.slice(0, next)];
  const pool = candidates.filter(story => !played.includes(story));
  const story = pool[mix ? Math.floor(random() * pool.length) : 0]!;
  return shuffled(story, { catalog, finished: replay ? [] : played, unseen }, random);
}
