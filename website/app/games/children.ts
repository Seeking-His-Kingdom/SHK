export type ChildGame = {
  ages: readonly [number, number];
  reading: "picture" | "book";
};

export const suggestedAges = Array.from({ length: 10 }, (_, i) => i + 3);

export function forAge<T extends Pick<ChildGame, "ages">>(games: readonly T[], age: number | null) {
  return games.filter(({ ages }) => age === null || (ages[0] <= age && age <= ages[1]));
}

export const boardsPerGame = 3;
