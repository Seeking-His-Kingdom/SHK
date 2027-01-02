import { shuffle } from "./bookOrder.ts";
import type { Subject } from "./gameSubjects.ts";

export const circleSizes = Array.from({ length: 11 }, (_, i) => i + 2);

type Classic = {
  mode: "classic";
  deck: Subject[];
  index: number;
  stage: "covered" | "showing";
};

type Circle = {
  mode: "circle";
  ownDevice: boolean;
  deck: Subject[];
  index: number;
  solved: boolean[];
  stage: "covered" | "showing" | "confirm" | "finished";
};

export type Round = Classic | Circle;
export type Action = "show" | "cover" | "got" | "next" | "end" | "cancel" | "reveal";

export function dealClassic(subjects: Subject[], previous?: Subject): Classic {
  if (!subjects.length) throw new RangeError("Choose a category");
  const deck = shuffle(subjects);
  // A reshuffle should never give consecutive players the same card.
  if (deck.length > 1 && deck[0]!.id === previous?.id) {
    const other = 1 + Math.floor(Math.random() * (deck.length - 1));
    [deck[0], deck[other]] = [deck[other]!, deck[0]!];
  }
  return { mode: "classic", deck, index: 0, stage: "covered" };
}

export function dealCircle(subjects: Subject[], players: number | "own", previous?: Subject): Circle {
  // With separate devices each phone manages just its own card. The group takes turns aloud.
  const ownDevice = players === "own";
  const size = ownDevice ? 1 : players;
  if ((!ownDevice && !circleSizes.includes(size)) || size > subjects.length) throw new RangeError("Invalid group size");
  const deck = dealClassic(subjects, previous).deck.slice(0, size);
  return { mode: "circle", ownDevice, deck, solved: deck.map(() => false), index: 0, stage: "covered" };
}

export function visibleCard(round: Round) {
  if (round.stage === "showing") return round.deck[round.index];
}

export function changeRound(round: Round, action: Action): Round {
  const { stage, deck, index } = round;
  if (stage === "covered" && action === "show") return { ...round, stage: "showing" };
  if (stage === "showing" && action === "cover") return { ...round, stage: "covered" };

  if (round.mode === "classic") {
    if (stage !== "showing" || action !== "next") return round;
    if (index + 1 === deck.length) return dealClassic(deck, deck[index]);
    return { ...round, index: index + 1, stage: "covered" };
  }

  if (stage === "covered" && action === "end") return { ...round, stage: "confirm" };
  if (stage === "confirm" && action === "cancel") return { ...round, stage: "covered" };
  if (stage === "confirm" && action === "reveal") return { ...round, stage: "finished" };
  if (stage !== "showing" || (action !== "next" && action !== "got")) return round;

  if (round.ownDevice && action === "next") return round;

  // Each seat keeps the same subject. Only the active seat changes on a pass.
  const solved = action === "got" ? round.solved.map((done, i) => done || i === index) : round.solved;
  if (solved.every(Boolean)) return { ...round, solved, stage: "finished" };
  let next = (index + 1) % deck.length;
  while (solved[next]) next = (next + 1) % deck.length;
  return { ...round, solved, index: next, stage: "covered" };
}
