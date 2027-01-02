import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { useGameFinished } from "./useGameSession";
import { boardsPerGame } from "./children";

// Only completed actions advance on their own. Leave a full celebration visible
// after a child returns from Help, the parent note, or a different tab.
export function useCelebrationDelay(ready: boolean, advance: () => void) {
  const onAdvance = useEffectEvent(advance);
  useEffect(() => {
    if (!ready) return;
    let timer: number | undefined;
    const paused = () => document.hidden || !!document.querySelector(".game-page dialog[open]");
    function schedule() {
      window.clearTimeout(timer);
      if (!paused()) timer = window.setTimeout(() => {
        if (!paused()) onAdvance();
      }, 1700);
    }
    function onDialog(event: Event) {
      if (event.target instanceof HTMLDialogElement) schedule();
    }
    schedule();
    document.addEventListener("toggle", onDialog, true);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("toggle", onDialog, true);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [ready]);
}

export function usePictureRounds<T>(
  makeBoard: (previous?: T, earlier?: T) => T,
  isComplete: (board: T) => boolean,
  { keepHeadingOnOpen = false } = {},
) {
  const panel = useRef<HTMLDivElement>(null);
  const firstView = useRef(true);
  const [round, setRound] = useState<T>(() => makeBoard());
  const [previous, setPrevious] = useState<T>();
  const [number, setNumber] = useState(1);
  const complete = isComplete(round);
  const [finished, setFinished] = useState(false);
  const last = number === boardsPerGame;
  useGameFinished(complete && last);

  useCelebrationDelay(complete && !finished, () => {
    if (last) {
      setFinished(true);
      return;
    }
    setRound(makeBoard(round, previous));
    setPrevious(round);
    setNumber(number + 1);
  });

  function replay() {
    setRound(makeBoard(round));
    setPrevious(undefined);
    setNumber(1);
    setFinished(false);
  }

  // Don't steal focus from a child who has moved to the exit or a guide.
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => {
      const el = panel.current;
      if (!el) return;
      // Don't scroll the full-screen entry off a short screen on arrival.
      const keepTop = firstView.current && keepHeadingOnOpen;
      firstView.current = false;
      if (keepTop) return;
      if (!finished && document.activeElement === document.body) {
        el.querySelector<HTMLButtonElement>("[data-board] button:enabled")?.focus({ preventScroll: true });
      }
      el.scrollIntoView({ block: "nearest", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [number, finished, keepHeadingOnOpen]);

  return { panel, round, setRound, number, complete, last, finished, replay };
}
