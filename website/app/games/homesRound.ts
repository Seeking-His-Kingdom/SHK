export const habitats = ["Sky", "Land", "Sea"] as const;
export type Habitat = typeof habitats[number];

const residents = {
  Sky: ["Bluebird", "Parrot", "Dove"],
  Land: ["Rabbit", "Lion", "Elephant"],
  Sea: ["Striped fish", "Spotted fish", "Diamond fish"],
} as const;

export type Creature = (typeof residents)[Habitat][number];
export interface HomesRound {
  order: Habitat[];
  animals: Record<Habitat, Creature>;
  placed: number;
  hint?: boolean;
  missed?: Habitat;
}

export function newScene(previous?: HomesRound, earlier?: HomesRound, random = Math.random): HomesRound {
  // This game starts immediately, so server and browser must agree on the
  // demonstration. Subsequent boards and Play Again have a previous scene.
  if (!previous) return {
    order: ["Land", "Sky", "Sea"],
    animals: { Land: "Lion", Sky: "Bluebird", Sea: "Striped fish" },
    placed: 0,
  };
  const pick = (home: Habitat) => {
    const choices = residents[home].filter(animal =>
      animal !== previous.animals[home] && animal !== earlier?.animals[home]);
    return choices[Math.floor(random() * choices.length)]!;
  };
  const order: Habitat[] = [...habitats];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  if (order.every((h, i) => h === previous.order[i])) order.push(order.shift()!);
  return { order, animals: { Sky: pick("Sky"), Land: pick("Land"), Sea: pick("Sea") }, placed: 0 };
}

export function chooseHome(round: HomesRound, home: Habitat): HomesRound {
  const current = round.order[round.placed];
  if (!current) return round;
  if (current !== home) return { ...round, missed: home };
  return { order: round.order, animals: round.animals, placed: round.placed + 1 };
}

// Fractional board coordinates match the painted horizon. Dropping back on
// the starting circle or outside the scene cancels without marking a mistake.
export function dropHome(x: number, y: number, aspect = 1): Habitat | undefined {
  if (x < 0 || y < 0 || x > 1 || y > 1) return;
  // The starting disk is 30% of the shorter side, even after rotation.
  const dx = (x - .5) * Math.max(1, aspect);
  const dy = (y - .46) * Math.max(1, 1 / aspect);
  if (Math.hypot(dx, dy) <= .15) return;
  if (y < .43) return "Sky";
  return x < .5 ? "Land" : "Sea";
}
