// Label-only local preview subset of SHK_GAME_SUBJECTS_PILOT.json.
// People adapted from BibleData 1.0 (CC BY 4.0). Credits in Group Games Help.
export const subjects = {
  People: ["Paul", "Saul (king of Israel)", "Joseph (son of Jacob)", "Joseph (husband of Mary)",
    "David", "Noah", "Abraham", "Sarah", "Moses", "Miriam", "Ruth", "Esther", "Daniel",
    "Jonah", "John the Baptist", "Peter", "Mary (mother of Jesus)", "Mary Magdalene", "Martha", "Lydia"],
  Places: ["Bethlehem", "Valley of Elah"],
  Things: ["Manger", "Sling"],
  Ideas: ["Faith", "Prayer"],
  Events: ["The birth of Jesus", "David and Goliath"],
};

export type Entry = { category: string; name: string };
export function catalog(categories: string[], books: string[]): Entry[] {
  return Object.entries({...subjects, "Bible books": books})
    .filter(([category]) => categories.includes(category))
    .flatMap(([category, titles]) => titles.map(name => ({ category, name })));
}

export function turn(teams: boolean, index: number) {
  const side = index % 2 === 0 ? "A" : "B";
  return {
    answerer: teams ? "Team " + side + " · Player " + (Math.floor(index/2)+1) : "Player " + (index+1),
    guessing: teams ? (side === "A" ? "Team B" : "Team A") : "Group",
  };
}

export function score(count: number, solved: boolean) {
  if (!Number.isInteger(count) || count < 1 || count > 20) throw new RangeError("Invalid question number");
  return solved ? count : 20;
}

export function totals(scores: number[]) {
  const a = scores.reduce((sum,n,i) => sum + (i%2 ? n : 0),0);
  const b = scores.reduce((sum,n,i) => sum + (i%2 ? 0 : n),0);
  return { a, b, result: a === b ? "Tie game" : a < b ? "Team A wins!" : "Team B wins!" };
}
