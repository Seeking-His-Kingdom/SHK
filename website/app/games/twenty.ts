import type { Subject } from "./gameSubjects.ts";

export function drawSubject(entries: Subject[], random = Math.random) {
  return entries[Math.floor(random() * entries.length)];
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
