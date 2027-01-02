// Most games have two levels (setup and play). A gallery above a book
// adds a third. Turns, answers and moves never add browser history.
export type GamePosition = { screen: number; entry: number };

// Screen depth and unsaved work are different. A finished game still has a
// Back step. A picture picker can still hold drawings that exist only in memory.
export type Progress = "idle" | "live" | "pictures" | "coloring" | "temporary";
export type Session = { progress: Progress; finished: boolean };
type Destination = { pathname: string; mask?: unknown; state?: { gameSession?: string } | null };

function warnBeforeUnload(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = true;
}

export function updateSession(session: Session, change: Partial<Session>, browser: Window = window) {
  Object.assign(session, change);
  if (session.progress !== "idle" && !session.finished) {
    browser.addEventListener("beforeunload", warnBeforeUnload);
  } else {
    browser.removeEventListener("beforeunload", warnBeforeUnload);
  }
}

export function losesProgress(progress: Progress, path: string, next: Destination) {
  // Daily guesses kept in memory survive internal links but not a reload.
  if (progress === "idle" || progress === "temporary") return false;
  if (progress === "coloring") {
    return next.pathname !== "/games/bible-in-color" && !next.pathname.startsWith("/games/bible-in-color/");
  }
  if (next.pathname !== path) return true;
  // Scripture opens over the board. Movement within the session, including
  // returning from the animal gallery, also keeps the underlying game.
  return progress !== "pictures" && !next.mask && next.state?.gameSession !== path;
}

export function gameNavigation(previous: GamePosition | null, { screen, entry }: GamePosition) {
  if (previous?.screen === screen && previous.entry === entry) return;
  if (screen > entry) {
    if (previous && previous.entry > entry) return "back";
    if (!previous || screen > previous.screen) return "push";
  }
  if (entry > screen) {
    // Forward can't restore an expired deal. Skip that entry if another
    // destination follows it. On reload, go back to the original setup.
    if (previous && entry > previous.entry && screen === previous.screen) return "expired";
    return "unwind";
  }
}
