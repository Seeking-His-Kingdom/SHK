export const prehistoric = { Land: "Brachiosaurus", Sky: "Pterodactyl", Sea: "Mosasaurus" } as const;

// Expand in trios. Ark Pairs shares the land column with Creation Homes.
export const animalSets = [
  { Land: "Lion", Sky: "Bluebird", Sea: "Striped fish" },
  { Land: "Elephant", Sky: "Parrot", Sea: "Spotted fish" },
  { Land: "Rabbit", Sky: "Dove", Sea: "Diamond fish" },
  { Land: "Giraffe", Sky: "Owl", Sea: "Whale" },
  { Land: "Zebra", Sky: "Butterfly", Sea: "Octopus" },
  { Land: "Panda", Sky: "Bee", Sea: "Dolphin" },
  prehistoric,
] as const;

export type AnimalSet = (typeof animalSets)[number];
