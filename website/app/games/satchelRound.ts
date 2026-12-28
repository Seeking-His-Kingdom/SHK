// The satchel is a story device. The clues are paraphrases, not quotations.
export const stories = {
  David: {
    compare: "Esther", hint: "I once looked after my father’s sheep.", hintRef: "1 Samuel 17:34",
    clues: [
      ["Crown", "A gold crown was placed on my head.", "David wore a crown set with precious stones.", "2 Samuel 12:30"],
      ["Harp", "I played music to help a king feel better.", "David played the harp for King Saul.", "1 Samuel 16:23"],
      ["Sling", "I chose five smooth stones from a brook.", "David used his sling and one stone to face Goliath.", "1 Samuel 17:23, 40–49"],
    ],
  },
  Esther: {
    compare: "David", hint: "I invited the king and Haman to a banquet.", hintRef: "Esther 5:4–5",
    clues: [
      ["Letter", "Mordecai and I wrote about a special holiday.", "Esther and Mordecai wrote a letter about Purim.", "Esther 9:29"],
      ["Crown", "The king chose me to take Vashti’s place.", "The king placed a crown on Esther and made her queen.", "Esther 2:17"],
      ["Scepter", "I reached out to touch the tip of this golden rod.", "The king held out his scepter to Esther in the court.", "Esther 5:2"],
    ],
  },
  Moses: {
    compare: "Noah", hint: "Pharaoh’s daughter gave me my name.", hintRef: "Exodus 2:10",
    clues: [
      ["Basket", "As a baby, I was hidden among plants by a river.", "A basket of reeds held baby Moses by the river.", "Exodus 2:3–10"],
      ["Staff", "When I threw my staff down, it turned into a snake!", "God told Moses to take the snake by the tail. It became a staff again.", "Exodus 4:2–4"],
      ["Stone tablets", "I carried two written stones down a mountain.", "God gave Moses two stone tablets on Mount Sinai.", "Exodus 31:18, 32:15"],
    ],
  },
  Noah: {
    compare: "Jonah", hint: "My family came aboard with me.", hintRef: "Genesis 7:7",
    clues: [
      ["Ark", "I built a boat with rooms inside it.", "Noah built the ark as God told him. The flood lifted it up.", "Genesis 6:14–22, 7:17"],
      ["Dove", "I sent a bird out to see if the water had gone down.", "At first the dove found nowhere to rest and flew back to Noah.", "Genesis 8:8–9"],
      ["Olive leaf", "One evening the bird brought me a fresh green clue.", "The olive leaf told Noah that the water was going down.", "Genesis 8:10–11"],
    ],
  },
  Jonah: {
    compare: "Noah", hint: "I paid to sail to Tarshish.", hintRef: "Jonah 1:3",
    clues: [
      ["Ship", "I went to Joppa to find a ship sailing far away.", "Jonah boarded a ship to Tarshish to run away from the Lord.", "Jonah 1:3"],
      ["Storm", "The sea grew calm when the sailors threw me in.", "A storm nearly broke the ship. The waves stopped raging when Jonah went overboard.", "Jonah 1:4, 15"],
      ["Great fish", "I prayed from inside a very big fish!", "Jonah spent three days and three nights inside the fish.", "Jonah 1:17–2:1"],
    ],
  },
  Peter: {
    compare: "Jonah", hint: "My brother’s name was Andrew.", hintRef: "Matthew 4:18",
    clues: [
      ["Fishing net", "My brother and I were fishing when Jesus called us.", "Peter and Andrew were casting a net in the Sea of Galilee.", "Matthew 4:18–19"],
      ["Coin", "Jesus told me to look inside a fish’s mouth for money.", "Jesus told Peter how to find a coin to pay for them both.", "Matthew 17:24–27"],
      ["Rooster", "I heard a rooster and remembered what Jesus had said.", "Peter said he did not know Jesus three times. Then the rooster crowed.", "Matthew 26:74–75"],
    ],
  },
} as const;

export type Person = keyof typeof stories;
export type Item = (typeof stories)[Person]["clues"][number][0];
// Order the stories, never the three answer buttons.
const people: Person[] = ["Noah", "Moses", "David", "Jonah", "Esther", "Peter"];
export const readerAges = [7, 12] as const;

export type Satchel = {
  person: Person;
  choices: Person[];
  played: Person[];
  remaining: Person[];
  clue: number;
  hint: boolean;
  missed?: Person;
  solved: boolean;
};

function pick<T>(list: T[], random: () => number) {
  return list[Math.floor(random() * list.length)]!;
}

export function firstSatchel(random = Math.random) {
  return deal(pick(people, random), people, [], random);
}

export function nextSatchel(board: Satchel, replay: boolean, mix = true, random = Math.random): Satchel {
  if (!board.solved) return board;
  // On Play Again use the other three stories before returning to this set.
  const pool = replay ? people.filter(p => !board.played.includes(p)) : board.remaining;
  const next = people.indexOf(board.person) + 1;
  const person = mix ? pick(pool, random) :
    [...people.slice(next), ...people.slice(0, next)].find(name => pool.includes(name))!;
  return deal(person, pool, replay ? [] : board.played, random);
}

function deal(person: Person, pool: Person[], played: Person[], random: () => number): Satchel {
  const compare = stories[person].compare;
  const another = pick(people.filter(p => p !== person && p !== compare), random);
  const choices: Person[] = random() < .5 ? [compare, another] : [another, compare];
  choices.splice(Math.floor(random() * 3), 0, person);
  return {
    person, choices, played: [...played, person], remaining: pool.filter(p => p !== person),
    clue: 0, hint: false, solved: false,
  };
}

export function guess(board: Satchel, name: Person): Satchel {
  if (board.solved || !board.choices.includes(name)) return board;
  return name === board.person
    ? { ...board, solved: true, missed: undefined }
    : { ...board, missed: name };
}
