// Local delivery key for SHK #52. The city is a destination, the people are
// the recipients. Pictures and clues are teaching aids, not historic postmarks.
export const routes = {
  PHP: {
    book: "Philippians", city: "Philippi", label: "Paul and Silas sang in prison here.",
    note: "Take this to the city where Paul and Silas sang at midnight.",
    hint: "Both names start with Phil. Look for musical notes.",
    recipient: "Philippians was written to believers in Philippi.",
    detail: "The other prisoners heard Paul and Silas singing to God.",
    address: "Philippians 1:1", source: "Acts 16:12, 23–26",
  },
  "1CO": {
    book: "1 Corinthians", city: "Corinth", label: "Paul made tents with friends here.",
    note: "Find the city where Paul worked with two friends who made tents.",
    hint: "Look for a city starting with Cor. Look for a tent.",
    recipient: "1 Corinthians was sent to the church in Corinth.",
    detail: "Paul made tents with Aquila and Priscilla there.",
    address: "1 Corinthians 1:2", source: "Acts 18:1–3",
  },
  ROM: {
    book: "Romans", city: "Rome", label: "A soldier guarded Paul here.",
    note: "Find the city where a soldier guarded Paul while he welcomed visitors.",
    hint: "Look for a city starting with Rom. Look for the soldier.",
    recipient: "Romans was written to believers in Rome.",
    detail: "Paul welcomed visitors into the home he rented there.",
    address: "Romans 1:7", source: "Acts 28:16, 30–31",
  },
  EPH: {
    book: "Ephesians", city: "Ephesus", label: "Paul taught in a school here.",
    note: "Take this to the city where Paul taught each day in a place for learning.",
    hint: "Look for a city starting with Eph. Find the school.",
    recipient: "Ephesians greets believers in Ephesus.",
    detail: "Paul taught in the school of Tyrannus there.",
    address: "Ephesians 1:1", source: "Acts 19:1, 9–10",
  },
  COL: {
    book: "Colossians", city: "Colossae", label: "Paul asked this church to share its letter.",
    note: "This church was asked to pass its letter on and read one from another church.",
    hint: "Both names start with Coloss. Look for two envelopes.",
    recipient: "Colossians was sent to believers in Colossae.",
    detail: "They were asked to exchange letters with the church in Laodicea.",
    address: "Colossians 1:2", source: "Colossians 4:16",
  },
  "1TH": {
    book: "1 Thessalonians", city: "Thessalonica", label: "Paul taught here on three Sabbaths, or days of rest.",
    note: "Find the city where Paul explained Scripture on three weekly days of rest.",
    hint: "A Sabbath is a day of rest. Look for a city starting with Thess.",
    recipient: "1 Thessalonians was sent to the church in Thessalonica.",
    detail: "Paul used Scripture to explain why Jesus had to suffer and rise again.",
    address: "1 Thessalonians 1:1", source: "Acts 17:1–3",
  },
} as const;

export type Letter = keyof typeof routes;
const letters = Object.keys(routes) as Letter[];

export type Delivery = {
  letter: Letter;
  choices: Letter[];
  delivered: Letter[];
  hint: boolean;
  missed?: Letter;
};

function mix(values: Letter[], draw: () => number) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(draw() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

// A deterministic first letter keeps the server and browser in agreement.
export function firstLetter(): Delivery {
  return {
    letter: "PHP", choices: ["1CO", "PHP", "ROM", "EPH", "1TH", "COL"], delivered: [],
    hint: false,
  };
}

// Commit the delivery and deal the next clue together. The last entry in
// delivered remains the reading source, independent of hints or retries.
export function deliver(board: Delivery, id: Letter, draw = Math.random): Delivery {
  if (board.delivered.includes(id) || !board.choices.includes(id)) return board;
  if (id !== board.letter) return { ...board, missed: id };
  const delivered = [...board.delivered, id];
  const available = board.choices.filter(city => !delivered.includes(city));
  const letter = available.length ? available[Math.floor(draw() * available.length)]! : id;
  return { letter, delivered, choices: board.choices, hint: false };
}

export function replayLetters(draw = Math.random): Delivery {
  const choices = mix(letters, draw);
  const letter = letters[Math.floor(draw() * letters.length)]!;
  return { letter, delivered: [], choices, hint: false };
}

type Slot = { left: number; top: number; right: number; bottom: number };

// Use the whole destination, including its label. A small margin handles
// near misses. In the gap between two destinations, use the nearer one.
export function dropSlot(x: number, y: number, slots: Slot[]) {
  let nearest = -1;
  let distance = 19;
  slots.forEach((rect, i) => {
    const d = Math.hypot(Math.max(rect.left - x, 0, x - rect.right), Math.max(rect.top - y, 0, y - rect.bottom));
    if (d < distance) {
      nearest = i;
      distance = d;
    }
  });
  return nearest;
}
