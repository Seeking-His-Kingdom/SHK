import { animalSets, prehistoric, type AnimalSet } from "./animalSets.ts";

export const habitats = ["Sky", "Land", "Sea"] as const;
export type Habitat = typeof habitats[number];
export type Creature = AnimalSet[Habitat];

export interface HomesRound {
  order: Habitat[];
  animals: { [H in Habitat]: AnimalSet[H] };
  unseen: readonly Creature[];
  demonstration?: true;
  placed: number;
  hint?: boolean;
  missed?: Habitat;
}

export function newScene(previous?: HomesRound, earlier?: HomesRound, random = Math.random): HomesRound {
  // This game starts immediately, so server and browser must agree on the
  // demonstration. Subsequent boards and Play Again have a previous scene.
  // Play Again carries the remaining animals across the three-round boundary.
  const pool = previous?.unseen.length ? previous.unseen : animalSets.flatMap(set => Object.values(set));
  const pick = <H extends Habitat>(home: H): AnimalSet[H] => {
    if (!previous) return animalSets[0][home];
    // The land draw decides when the prehistoric trio comes out together.
    const choices = animalSets.filter(set => home === "Land" || set !== prehistoric)
      .map(set => set[home]).filter(a => pool.includes(a) &&
        a !== previous.animals[home] && a !== earlier?.animals[home]);
    return choices[Math.floor(random() * choices.length)]!;
  };
  function draw() {
    if (!previous) return animalSets[0];
    if (previous.demonstration) return prehistoric;
    const land = pick("Land");
    if (land === prehistoric.Land) return prehistoric;
    return { Land: land, Sky: pick("Sky"), Sea: pick("Sea") };
  }
  const animals = draw();
  const unseen = pool.filter(a => !Object.values(animals).includes(a));
  if (!previous) return { order: ["Land", "Sky", "Sea"], animals, unseen, placed: 0, demonstration: true };
  const order: Habitat[] = [...habitats];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  if (order.every((h, i) => h === previous.order[i])) order.push(order.shift()!);
  return { order, animals, unseen, placed: 0 };
}

export function chooseHome(round: HomesRound, home: Habitat): HomesRound {
  const current = round.order[round.placed];
  if (!current) return round;
  if (current !== home) return { ...round, missed: home };
  return { ...round, missed: undefined, hint: undefined, placed: round.placed + 1 };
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
