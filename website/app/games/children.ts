export type ChildGame = {
  ages: readonly [number, number];
  reading: "picture" | "book";
};

export type ReadingFilter = "all" | ChildGame["reading"];

export function forReading<T extends ChildGame>(games: readonly T[], filter: ReadingFilter) {
  return games.filter(game => filter === "all" || game.reading === filter);
}

export const boardsPerGame = 3;
export const satchelReaderAges = [7, 12] as const;
