import { shuffle } from "./bookOrder.ts";

export const handSizes = [1, 3, 5, 10] as const;
export const turnSeconds = [30, 60, 90, 120] as const;
export const sketchSeconds = [90, 60, 30] as const;
type TurnLimit = number | { seconds: number; cards?: number };
export type CardTurns = {
  teams: boolean;
  cardsPerTurn: number | null;
  clock?: { scope: "turn" | "sketch"; duration: number; seconds: number; deadline: number | null };
  view: "outward" | "private";
  deck: string[];
  index: number;
  stage: "ready" | "showing" | "hidden" | "between" | "finished";
  turn: number;
  played: number;
  correct: number;
  timedOut: number;
  scores: { A: number; B: number };
};
export type CardAction = "show" | "cover" | "correct" | "pass" | "next" | "finish" | "tick";

export function startCardTurns(prompts: string[], limit: TurnLimit, teams: boolean,
  view: CardTurns["view"] = "outward"): CardTurns {
  // A per-sketch clock coexists with the hand size. A turn clock replaces it.
  const cardsPerTurn = typeof limit === "number" ? limit : limit.cards ?? null;
  if (cardsPerTurn !== null && !handSizes.some(n => n === cardsPerTurn)) throw new RangeError("Invalid hand size");
  let clock: CardTurns["clock"];
  if (typeof limit !== "number") {
    const options = cardsPerTurn === null ? turnSeconds : sketchSeconds;
    if (!options.some(n => n === limit.seconds)) throw new RangeError("Invalid duration");
    clock = { scope: cardsPerTurn === null ? "turn" : "sketch",
      duration: limit.seconds, seconds: limit.seconds, deadline: null };
  }
  if (prompts.length < 2) throw new RangeError("Choose at least two subjects");
  return {
    teams, view, deck: shuffle(prompts), index: 0, stage: "ready",
    cardsPerTurn, clock, turn: 1, played: 0, correct: 0, timedOut: 0, scores: { A: 0, B: 0 },
  };
}

export function activeSide(game: CardTurns) {
  return game.teams && game.turn % 2 === 0 ? "B" : "A";
}

export function shownPrompt(game: CardTurns) {
  if (game.stage !== "showing") return;
  // Both sides draw from the same shuffle, even for a category smaller than a hand.
  return game.deck[game.index % game.deck.length];
}

export function canFinish(game: CardTurns) {
  return game.stage === "between" && (!game.teams || activeSide(game) === "B");
}

function resolveCard(game: CardTurns, result: "correct" | "pass" | "timeout"): CardTurns {
  const played = game.played + 1;
  const side = activeSide(game);
  const point = result === "correct" ? 1 : 0;
  const { clock } = game;
  const sketch = clock?.scope === "sketch";
  // In either drawing direction, give players time to clear the board.
  const covered = game.view === "private" || sketch;
  return {
    ...game, index: game.index + 1, played, correct: game.correct + point,
    timedOut: game.timedOut + (result === "timeout" ? 1 : 0),
    scores: { ...game.scores, [side]: game.scores[side] + point },
    clock: sketch ? { ...clock, deadline: null, seconds: result === "timeout" ? 0 : clock.duration } : clock,
    stage: played === game.cardsPerTurn ? "between" : covered ? "ready" : "showing",
  };
}

export function playCard(game: CardTurns, action: CardAction, now = Date.now()): CardTurns {
  const { clock } = game;
  // A delayed tick (e.g. a background tab) must never allow a late point.
  if (clock?.deadline != null) {
    if (now >= clock.deadline) {
      if (clock.scope === "sketch") return resolveCard(game, "timeout");
      // Retire a revealed card without counting a pass. In Classic the actor
      // may still be waiting to see the next private card when time runs out.
      const unseen = game.view === "private" && game.stage === "ready";
      return { ...game, stage: "between", index: game.index + (unseen ? 0 : 1),
        clock: { ...clock, deadline: null, seconds: 0 } };
    }
    const seconds = Math.ceil((clock.deadline - now) / 1000);
    if (seconds !== clock.seconds) game = { ...game, clock: { ...clock, seconds } };
  }
  if (action === "tick") return game;
  if ((game.stage === "ready" || game.stage === "hidden") && action === "show") {
    if (clock && clock.deadline == null) {
      return { ...game, stage: "showing", clock: { ...clock, seconds: clock.duration, deadline: now + clock.duration * 1000 } };
    }
    return { ...game, stage: "showing" };
  }
  if (game.stage === "between" && action === "next") {
    return { ...game, stage: "ready", turn: game.turn + 1, played: 0, correct: 0, timedOut: 0,
      clock: clock && { ...clock, seconds: clock.duration, deadline: null } };
  }
  if (canFinish(game) && action === "finish") return { ...game, stage: "finished" };
  // A private card may be put down and scored face down, but only after the
  // performer has seen it. A new private card always needs an explicit reveal.
  if (game.stage === "showing" && action === "cover") {
    return { ...game, stage: game.view === "private" ? "hidden" : "ready" };
  }
  if (game.stage !== "showing" && game.stage !== "hidden") return game;
  return action === "correct" || action === "pass" ? resolveCard(game, action) : game;
}
