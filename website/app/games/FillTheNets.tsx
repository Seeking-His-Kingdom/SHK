import { celebration } from "./kidsAudio";
import { useKidsSound } from "./KidsSounds";
import { type CSSProperties, useRef, useState } from "react";
import { useCelebrationDelay, usePictureRounds } from "./usePictureRounds";
import { ChildrenGame, useChildrenSession, GuideHand, ModeChoice, BoardCelebration, RoundBar, RoundEnd } from "./ChildrenGame";
import { FishingLake, LittleFish, Net } from "./FishingArt";
import { cast, catchFish, full, haul, nextFish, type Mode, type NetRound } from "./netRound";
import { Scenery } from "./SceneArt";
import { previews } from "./previews";
import "./nets.css";

const modes: Mode[] = ["Match", "Count"];
const depth = 42.5;
const lift = 12;

function slot(index: number, total: number) {
  return 50 + (index - (total - 1) / 2) * (total === 5 ? 16.5 : 19);
}

function Rig({ round }: { round: NetRound }) {
  const { pattern, caught, target } = round;
  return <span className="nets-rig" aria-hidden="true">
    <span className="nets-goal">
      {pattern ? <LittleFish kind={pattern} /> : target}
    </span>
    <span className="nets-bag">
      <Net />
      {Array.from({ length: target }, (_, i) =>
        <span key={i} className="nets-slot" style={{ left: slot(i, target) + "%" }} data-filled={i < caught.length}>
          {i < caught.length ? <span>✓</span> :
            <svg viewBox="0 0 100 60">
              <path d="M4 8 27 22C55-19 95 9 98 30 95 51 55 79 27 38L4 52Q12 30 4 8Z" fill="currentColor" />
            </svg>}
        </span>)}
    </span>
  </span>;
}

export function NetsCover() {
  return <span className="nets-cover" aria-hidden="true">
    <FishingLake />
    <span><LittleFish kind="orange stripes" /></span>
    <span><LittleFish kind="purple spots" /></span>
    <span><LittleFish kind="yellow diamond" /></span>
  </span>;
}

function example(mode: Mode) {
  const match = mode === "Match";
  return <span className="nets-water nets-example" aria-hidden="true">
    <FishingLake />
    <Rig round={{ mode, school: [], target: 3, pattern: match ? "orange stripes" : undefined, caught: [], hauled: false }} />
    <span><LittleFish kind="orange stripes" /></span>
    <span><LittleFish kind={match ? "orange stripes" : "purple spots"} /></span>
    <span><LittleFish kind="yellow diamond" /></span>
  </span>;
}

function prompt(round: NetRound) {
  if (full(round)) return "The net is full!";
  if (round.missed !== undefined) return "Try another fish";
  if (round.hint !== undefined) return "Tap the fish by the hand";
  switch (round.pattern) {
    case "orange stripes": return "Find the striped fish";
    case "purple spots": return "Find the spotted fish";
    case "yellow diamond": return "Find fish with a diamond";
    default: return "Catch " + round.target + " fish";
  }
}

function Pond({ round, update, still, toggleMotion, finished }: {
  round: NetRound; update: (round: NetRound) => void; still: boolean; toggleMotion: () => void; finished: boolean;
}) {
  const board = useRef<HTMLDivElement>(null);
  const { caught, hauled, school } = round;
  const guide = round.hint ?? (!caught.length && round.missed === undefined ? nextFish(round) : undefined);
  const filled = full(round);
  const cue = prompt(round);
  useCelebrationDelay(filled && !hauled, () => update(haul(round)));

  function pick(i: number) {
    const next = catchFish(round, i);
    update(next);
    if (next.caught.length > caught.length) {
      requestAnimationFrame(() => board.current?.querySelector<HTMLButtonElement>("button:enabled")?.focus({ preventScroll: true }));
    }
  }

  return <div ref={board} data-board="" data-hauled={hauled} data-finished={finished}>
    <div className="nets-water" data-still={still} role="group" aria-label={round.mode + ". " + cue}>
      <Scenery setting="lake" />
      <FishingLake />
      <Rig round={round} />
      {school.map((fish, i) => {
        const index = caught.indexOf(i);
        const inNet = index >= 0;
        const wrong = round.missed === i;
        const pointing = guide === i;
        const x = inNet ? slot(index, round.target) : [18, 50, 82][i % 3]!;
        const y = inNet ? depth - (hauled ? lift : 0) : (i < 3 ? 65 : 85) + (i % 2 ? 1 : -1);
        return <button key={i} type="button" className="nets-swimmer"
          style={{ "--offset": (x - 50) / 100, "--depth": y / 100 } as CSSProperties}
          data-caught={inNet} data-missed={wrong} data-guide={pointing}
          aria-label={"Fish " + (i + 1) + ", " + fish + (inNet ? ", in the net" : pointing ? ", hint" : "")}
          disabled={filled || inNet} onClick={() => pick(i)}>
          <span className="nets-drift"><LittleFish kind={fish} /></span>
          {pointing && <GuideHand />}
          {wrong && <span className="nets-again" aria-hidden="true">↺</span>}
        </button>;
      })}
      {!filled && <button className="nets-motion" type="button" onClick={toggleMotion}
        aria-label={still ? "Let fish swim" : "Pause swimming"} title={still ? "Let fish swim" : "Pause swimming"}>
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
          <path d={still ? "M6 3 21 12 6 21Z" : "M5 4H10V20H5ZM14 4H19V20H14Z"} />
        </svg>
      </button>}
      {hauled && !finished && <BoardCelebration message="What a catch!" />}
      {hauled && <span className="nets-splash" aria-hidden="true">✦</span>}
    </div>
    {!finished && <div className="kids-caption">
      <span aria-live="polite" aria-atomic="true">{cue}
        <span className="nets-voice"> {caught.length} of {round.target} fish in the net.
          {guide !== undefined && " Try fish " + (guide + 1) + "."}</span>
      </span>
      {filled && !hauled && <button type="button" className="nets-haul" onClick={() => update(haul(round))}>
        <span aria-hidden="true">↑</span> Haul in
      </button>}
    </div>}
  </div>;
}

function Play({ mode, changeMode }: { mode: Mode; changeMode: () => void }) {
  const { play } = useKidsSound();
  const { panel, round, setRound, number, complete, last, finished, replay } = usePictureRounds<NetRound>(
    (previous, earlier) => cast(mode, previous, earlier), board => board.hauled,
  );
  const [still, setStill] = useState(false);

  function update(next: NetRound) {
    if (next === round) return;
    if (next.hauled && !round.hauled) play(celebration(last));
    else if (next.missed !== undefined) play("retry");
    else if (next.caught.length > round.caught.length) play("pop");
    setRound(next);
  }

  function hint() {
    setRound({ ...round, missed: undefined, hint: nextFish(round) });
  }

  return <div ref={panel} className="nets-round kids-session kids-scene">
    {!finished && <RoundBar number={number} complete={complete} hint={full(round) ? undefined : hint} />}
    <Pond key={number} round={round} update={update} still={still}
      toggleMotion={() => setStill(!still)} finished={finished} />
    {finished && <RoundEnd message="What a catch!" replay={replay} changeMode={changeMode} />}
  </div>;
}

export function FillTheNets() {
  const [mode, setMode] = useState<Mode | null>(null);
  const menu = useRef<HTMLDivElement>(null);
  function changeMode() {
    setMode(null);
    requestAnimationFrame(() => menu.current?.querySelector("button")?.focus());
  }

  useChildrenSession(mode !== null, changeMode);
  return <ChildrenGame title={previews.nets.name} backToSetup={mode ? changeMode : undefined}
    help={<>
      <p>Look at the sign on the boat. In Match, tap fish with the same color and markings. In Count, tap any fish until every space has one.</p>
      <p>Want a clue? Tap Hint to see a fish you can catch. You can try as often as you like.</p>
      <p>The boat lifts each full net on its own. Tap Haul in to lift it sooner. Fill three nets, or tap the back arrow to leave early.</p>
    </>}
    parentReading="John 21:6–8"
    parentNote={<p>Your child helps the disciples fill their net by matching fish or counting them one at a time. The empty spaces let children count along even before they recognize numbers.</p>}>
    <div ref={menu}>
      {mode === null ? <ModeChoice modes={modes} picture={example} onChoose={setMode} /> :
        <Play mode={mode} changeMode={changeMode} />}
    </div>
  </ChildrenGame>;
}
