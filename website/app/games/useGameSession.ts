import { createContext, useContext, useEffectEvent, useLayoutEffect, useRef, type RefObject } from "react";
import { useBlocker, useLocation, useNavigate } from "react-router";
import { gameNavigation, losesProgress, updateSession, type GamePosition, type Progress, type Session } from "./gameNavigation";

export const SessionScope = createContext<RefObject<Session> | null>(null);

// Some games determine the outcome inside their board, below the screen
// that owns setup. Report it without duplicating the score or the win rules.
export function useGameFinished(finished: boolean) {
  const scope = useContext(SessionScope);
  useLayoutEffect(() => {
    if (!scope || !finished) return;
    const session = scope.current;
    updateSession(session, { finished: true });
    return () => updateSession(session, { finished: false });
  }, [scope, finished]);
}

export function useGameProgress(progress: Progress) {
  const scope = useContext(SessionScope);
  useLayoutEffect(() => {
    // An embedded daily puzzle has no standalone game route.
    const session = scope?.current ?? { progress: "idle", finished: false };
    updateSession(session, { progress });
    return () => updateSession(session, { progress: "idle" });
  }, [scope, progress]);
}

export function useGameExit() {
  const scope = useContext(SessionScope);
  return useBlocker(({ currentLocation, nextLocation }) => {
    const session = scope?.current;
    return !!session && !session.finished &&
      losesProgress(session.progress, currentLocation.pathname, nextLocation);
  });
}

// One extra history entry for the entire session. Never put a deal, answer,
// score or other private game state in history or in a shared link.
export function useGameSession(active: boolean | number, returnHome: (level: number) => void,
  progress: Progress = active ? "live" : "idle") {
  const { pathname, search, hash, state, mask } = useLocation();
  const navigate = useNavigate();
  const screen = Number(active);
  const entry = state?.gameSession === pathname ? state.gameLevel ?? 1 : 0;
  const last = useRef<GamePosition | null>(null);
  const reset = useEffectEvent(returnHome);
  useGameProgress(progress);
  useLayoutEffect(() => {
    // A masked Scripture reader owns its own Back step above the game.
    if (mask) return;
    const current = { screen, entry };
    const action = gameNavigation(last.current, current);
    last.current = current;
    switch (action) {
      case "back":
        reset(entry);
        break;
      case "push":
        void navigate({ pathname, search, hash }, {
          state: { gameSession: pathname, gameLevel: screen }, preventScrollReset: true, replace: false,
        });
        break;
      case "expired":
        void navigate(window.navigation?.canGoForward ? 1 : screen - entry);
        break;
      case "unwind":
        void navigate(screen - entry);
        break;
    }
  }, [screen, entry, hash, mask, navigate, pathname, search]);
  // Secondary Back and Settings controls take the same guarded path.
  return () => void navigate(-1);
}
