// The satchel is a story device. The clues are paraphrases, not quotations.
export const stories = {
  David: {
    compare: "Esther",
    clues: [
      ["Crown", "I was a shepherd before I wore the crown as king of Israel.", "God chose David to lead Israel and promised to make his name great.", "2 Samuel 7:8–9"],
      ["Harp", "I played my harp to help King Saul feel better.", "When Saul was troubled, David’s music helped him feel calm.", "1 Samuel 16:23"],
      ["Sling", "I used my sling and one stone to defeat Goliath.", "David picked five smooth stones from a stream. He needed just one to bring Goliath down.", "1 Samuel 17:23, 40–50"],
    ],
  },
  Esther: {
    compare: "David",
    clues: [
      ["Crown", "I became queen, but I kept it a secret that I was Jewish.", "The king placed a crown on Esther’s head. She kept her secret as Mordecai had asked.", "Esther 2:17, 20"],
      ["Letter", "Mordecai sent me a message that my people were in danger.", "Mordecai sent Esther a copy of the order against the Jews and asked her to speak to the king.", "Esther 4:7–9"],
      ["Scepter", "I risked my life to ask the king to save my people.", "When the king held out his golden scepter, Esther knew it was safe to come closer.", "Esther 4:11, 16, 5:1–2, 7:3–4"],
    ],
  },
  Moses: {
    compare: "Noah",
    clues: [
      ["Basket", "Pharaoh’s daughter found me in a basket by the Nile River.", "Baby Moses was hidden among the reeds. Pharaoh’s daughter saw the basket and had it brought to her.", "Exodus 2:3–10"],
      ["Burning bush", "God called my name from a burning bush.", "Moses stopped to look because the bush was on fire but didn’t burn up.", "Exodus 3:2–4"],
      ["Stone tablets", "God gave me the Ten Commandments on two stone tablets.", "On Mount Sinai, God gave Moses two stone tablets with the ten rules for his people.", "Exodus 31:18; Deuteronomy 4:13"],
    ],
  },
  Noah: {
    compare: "Jonah",
    clues: [
      ["Ark", "I built an ark, a big boat for my family and the animals.", "Noah built the ark as God told him. His family and the animals went inside with him.", "Genesis 6:14–22, 7:7–9"],
      ["Dove", "I sent out a dove to see if the water had gone down.", "At first the dove found nowhere to rest and flew back to Noah.", "Genesis 8:8–9"],
      ["Rainbow", "God put a rainbow in the clouds to show me his promise.", "The rainbow was a sign of God’s promise to Noah never to flood the whole earth again.", "Genesis 9:11–17"],
    ],
  },
  Jonah: {
    compare: "Noah",
    clues: [
      ["Ship", "God told me to go to a city, but I sailed away on a ship instead.", "God told Jonah to go to Nineveh. Jonah got on a ship going the other way.", "Jonah 1:1–3"],
      ["Shade plant", "God grew a plant to shade my head.", "Jonah was glad when God made a vine grow over him to give him shade.", "Jonah 4:6"],
      ["Great fish", "I prayed from inside a very big fish!", "Jonah spent three days and three nights inside the fish.", "Jonah 1:17–2:1"],
    ],
  },
  Peter: {
    compare: "Jonah",
    clues: [
      ["Fishing net", "My brother and I were fishing when Jesus called us.", "Peter and Andrew were casting a net in the Sea of Galilee.", "Matthew 4:18–19"],
      ["Rock", "Jesus gave me a new name that means “rock.”", "Jesus gave Simon the name Peter, which means “rock.”", "Mark 3:16; Matthew 16:18"],
      ["Rooster", "Three times I said I didn’t know Jesus. Then I heard a rooster crow.", "When the rooster crowed, Peter remembered that Jesus had told him this would happen.", "Matthew 26:69–75"],
    ],
  },
} as const;

export type Person = keyof typeof stories;
export type Item = (typeof stories)[Person]["clues"][number][0];
const originals: Person[] = ["Noah", "Moses", "David", "Jonah", "Esther", "Peter"];
export { satchelReaderAges as readerAges } from "./children.ts";

export type SatchelClue = {
  label: string;
  prompt: string;
  source: string;
  detail?: string;
  description?: string;
} & ({ item: Item | "Lion" } | { image: string });

type Round = { person: string; clues: SatchelClue[] };
type Draft = Round & { id: string; choices: string[] };

export type SatchelPreview = {
  order: string[];
  rounds: Draft[];
};

export type Satchel = {
  person: string;
  clues: SatchelClue[];
  choices: string[];
  played: string[];
  remaining: string[];
  avoid: string[];
  clue: number;
  missed?: string;
  solved: boolean;
};

function pick<T>(list: T[], random: () => number) {
  return list[Math.floor(random() * list.length)]!;
}

export function satchelGame(preview?: SatchelPreview) {
  const rounds = new Map<string, Draft | (Round & { compare: Person })>();
  for (const person of originals) {
    const { compare, clues } = stories[person];
    rounds.set(person, {
      person, compare,
      clues: clues.map(([item, prompt, detail, source]) => ({ item, label: item, prompt, detail, source })),
    });
  }
  for (const round of preview?.rounds ?? []) rounds.set(round.person, round);
  const people = preview?.order ?? originals;
  if (people.length !== rounds.size || new Set(people).size !== people.length || people.some(p => !rounds.has(p))) {
    throw Error("Regenerate the local Satchel order for the current stories");
  }

  function deal(person: string, pool: string[], played: string[], avoid: string[], random: () => number): Satchel {
    const round = rounds.get(person)!;
    // Draft distractors can be people without their own satchel. Only deal playable people.
    const choices = "choices" in round
      ? round.choices.filter(name => name !== person)
      : [round.compare, pick(originals.filter(p => p !== person && p !== round.compare), random)];
    if (random() >= .5) choices.reverse();
    choices.splice(Math.floor(random() * 3), 0, person);
    return {
      person, clues: round.clues, choices, played: [...played, person],
      remaining: pool.filter(p => p !== person), avoid, clue: 0, solved: false,
    };
  }

  function firstSatchel(random = Math.random) {
    return deal(pick(people, random), people, [], [], random);
  }

  function nextSatchel(board: Satchel, replay: boolean, mix = true, random = Math.random): Satchel {
    if (!board.solved) return board;
    // Keep the unused deck across three-satchel games. At a deck boundary, hold
    // the last trio back for one game so Play Again still gives three new people.
    const pool = board.remaining.length ? board.remaining : people;
    const avoid = replay ? (board.remaining.length ? [] : board.played) : board.avoid;
    const available = pool.filter(name => !avoid.includes(name));
    const next = people.indexOf(board.person) + 1;
    const person = mix ? pick(available, random) :
      [...people.slice(next), ...people.slice(0, next)].find(name => available.includes(name))!;
    return deal(person, pool, replay ? [] : board.played, avoid, random);
  }

  return { firstSatchel, nextSatchel };
}

export function guess(board: Satchel, name: string): Satchel {
  if (board.solved || !board.choices.includes(name)) return board;
  return name === board.person
    ? { ...board, solved: true, missed: undefined }
    : { ...board, missed: name };
}
