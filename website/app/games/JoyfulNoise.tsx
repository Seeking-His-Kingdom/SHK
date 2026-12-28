import { useEffect, useEffectEvent } from "react";
import { BoardCelebration, ChildrenGame, GuideHand, RoundBar, RoundEnd } from "./ChildrenGame";
import { InstrumentArt, Stage } from "./JoyArt";
import { advanceCue, instruments, newPattern, repeatExample, tapInstrument, type JoyRound } from "./joyRound";
import { previews } from "./previews";
import { celebration } from "./kidsAudio";
import { useJoySound } from "./useJoySound";
import { usePictureRounds } from "./usePictureRounds";
import "./joy.css";

function Pattern({ round }: { round: JoyRound }) {
  return <ol className="joy-strip" aria-label="Instrument order">
    {round.pattern.map((name, i) => {
      const done = i < round.matched;
      return <li key={i} data-done={done}
        aria-current={i === (round.showing ?? round.matched) ? "step" : undefined}
        aria-label={name + (done ? ", matched" : "")}>
        <InstrumentArt name={name} />
        {done && <span aria-hidden="true">✓</span>}
      </li>;
    })}
  </ol>;
}

// Only the example has a clock. Keep the current cue visible for its full
// duration when returning from a guide or another tab.
function useExample(index: number | null, onCue: () => void, advance: () => void) {
  const sound = useEffectEvent(onCue);
  const next = useEffectEvent(advance);
  useEffect(() => {
    if (index === null) return;
    let timer: number | undefined;
    const paused = () => document.hidden || !!document.querySelector(".game-page dialog[open]");
    function schedule() {
      window.clearTimeout(timer);
      if (paused()) return;
      sound();
      timer = window.setTimeout(() => { if (!paused()) next(); }, 900);
    }
    function guide(event: Event) {
      if (event.target instanceof HTMLDialogElement) schedule();
    }
    schedule();
    document.addEventListener("visibilitychange", schedule);
    document.addEventListener("toggle", guide, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
      document.removeEventListener("toggle", guide, true);
    };
  }, [index]);
}

export function JoyfulNoise() {
  const { panel, round, setRound, number, complete, last, finished, replay } = usePictureRounds(
    newPattern, board => board.matched === board.pattern.length, { keepHeadingOnOpen: true },
  );
  const sound = useJoySound();
  const showing = round.showing !== null;
  const target = round.pattern[round.showing ?? round.matched];
  const guide = round.hint || (number === 1 && !round.matched && !round.missed);
  useExample(round.showing, () => { if (target) sound.instrument(target); }, () => setRound(advanceCue));

  return <ChildrenGame title={previews.joy.name}
    help={<>
      <p>Watch the instruments light up. When the lights stop, tap the big instruments in the order shown above them.</p>
      <p>Follow the gold ring. A check means you got that tap right. You can try again as often as you like.</p>
      <p>Replay shows the pattern again and keeps your checks. Tap the light bulb to see where to tap next.</p>
    </>}
    parentReading="Psalm 100:1"
    parentNote={<>
      <p>Psalm 100 opens with an invitation for all the earth to make a joyful noise to the Lord. Try clapping along with your child.</p>
      <p>Each of the three rounds has three taps. Take as long as you like. The pictures show the whole pattern even with sound off. The arrow beside the game controller takes you back to the collection.</p>
    </>}>
    <div className="joy kids-session" ref={panel} data-finished={finished}>
      {!finished && <>
        <RoundBar number={number} complete={complete} hint={complete ? undefined : () =>
          setRound({ ...round, showing: null, hint: true, missed: undefined })} />
        <Pattern round={round} />
        <div className="joy-prompt" role="status" aria-atomic="true">
          {complete ? "All three!" : showing ? "Watch" : round.hint ? "Tap by the hand" :
            round.missed ? "Try again" : "Your turn"}
          {target && <span className="joy-spoken">{showing ? " the " : ". Tap the "}{target.toLowerCase()}.</span>}
        </div>
      </>}
      <div className="joy-stage" data-board="" role="group" aria-label="Instruments">
        <Stage />
        {instruments.map(name => {
          const point = target === name && !showing && guide;
          const lit = complete || (showing && target === name) || point;
          return <button key={name} type="button" className="joy-pad" data-lit={lit}
            aria-label={name} aria-disabled={showing || complete} disabled={finished}
            onClick={() => {
              if (complete || showing) return;
              const next = tapInstrument(round, name);
              if (next.missed) sound.play("retry");
              else sound.instrument(name, next.matched === next.pattern.length ? celebration(last) : undefined);
              setRound(next);
            }}>
            <InstrumentArt name={name} />
            {point && <GuideHand />}
            {round.missed === name && <span className="joy-retry" aria-hidden="true">↺</span>}
            {!showing && !round.missed && round.pattern[round.matched - 1] === name &&
              <span key={round.matched} className="joy-note" aria-hidden="true">♫</span>}
          </button>;
        })}
        {complete && !finished && <BoardCelebration message="Well played!" />}
      </div>
      {finished ? <RoundEnd message="What a joyful noise!" replay={replay} /> :
        <div className="joy-tools">
          <button type="button" aria-disabled={showing || complete} onClick={() => setRound(repeatExample)}>
            <svg aria-hidden="true" viewBox="0 0 28 28" fill="currentColor">
              <path d="M5 10a10 10 0 1 1 0 9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <path d="M2 3v10l10-2Zm9 6v11l9-5.5Z" />
            </svg>Replay
          </button>
        </div>}
    </div>
  </ChildrenGame>;
}
