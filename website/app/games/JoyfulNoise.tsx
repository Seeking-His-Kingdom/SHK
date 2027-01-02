import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { useKidsSound } from "./KidsSounds";
import { band, bars, type Voice } from "./instruments";
import { BoardCelebration, ChildrenGame, useChildrenSession, GuideHand, RoundBar, RoundEnd } from "./ChildrenGame";
import { InstrumentArt, Stage } from "./JoyArt";
import { advanceCue, instruments, newPattern, repeatExample, tapInstrument, type JoyRound } from "./joyRound";
import { examples, nextBeat, toggleExample, type Beat, type Example, type Playback } from "./joyExamples";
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
function useExample(cue: number | Beat | null, onCue: () => void, advance: () => void) {
  const sound = useEffectEvent(onCue);
  const next = useEffectEvent(advance);
  useEffect(() => {
    if (cue === null) return;
    const duration = typeof cue === "number" ? 900 : cue[1];
    let timer: number | undefined;
    const paused = () => document.hidden || !!document.querySelector(".game-page dialog[open]");
    function schedule() {
      window.clearTimeout(timer);
      if (paused()) return;
      sound();
      timer = window.setTimeout(() => { if (!paused()) next(); }, duration);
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
  }, [cue]);
}

const keys = ["#fb6568", "#ff984b", "#ffd74d", "#8bdf69", "#42d9bf", "#58b6fe", "#b49bff", "#fa91cb"];

function SoundPad({ name, bar, playing, children }: { name: Voice; playing: boolean; bar?: number; children: ReactNode }) {
  const { tap } = useJoySound();
  const [hit, setHit] = useState(0);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  function play() {
    tap(name);
    setHit(previous => previous + 1);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setHit(0), 360);
  }
  return <button type="button" className={bar === undefined ? "joy-pad" : "joy-key"}
    style={bar === undefined ? undefined : { backgroundColor: keys[bar], height: (100 - bar * 4) + "%" }}
    aria-label={bar === undefined ? name : "Xylophone " + name}
    data-lit={hit > 0 || playing} data-example={playing}
    onPointerDown={event => { if (event.button === 0) play(); }}
    onClick={event => { if (event.detail === 0) play(); }}>
    {children}
    {hit > 0 && bar === undefined && <span key={hit} className="joy-note" aria-hidden="true">♪</span>}
  </button>;
}

function ExamplePicture({ example }: { example: Example }) {
  if (example.name === "Xylophone") return <svg className="joy-mini-keys" viewBox="0 0 84 48" aria-hidden="true">
    {keys.map((color, i) => <rect key={color} x={2 + 10*i} y={2 + 1.6*i} width="9" height={44 - 3.2*i}
      rx="3" fill={color} stroke="#29213a" strokeWidth="1.2" />)}
  </svg>;
  return <span className="joy-duo">
    {example.name === "Little band" ? <><InstrumentArt name="Harp" /><InstrumentArt name="Bell" /></> :
      <><InstrumentArt name="Drum" /><InstrumentArt name="Shakers" /></>}
  </span>;
}

function ExampleStrip({ example, index }: Playback) {
  return <ol className="joy-score" aria-label={example.name + " example"}>
    {example.beats.map(([name], i) => {
      const pad = band.find(p => p === name);
      const color = keys[bars.findIndex(key => key === name)];
      return <li key={i} aria-current={index === i ? "step" : undefined}
        aria-label={pad ?? "Xylophone " + name} style={{ backgroundColor: color }}>
        {pad ? <InstrumentArt name={pad} /> : name}
      </li>;
    })}
  </ol>;
}

function FreePlay() {
  const { mode, stop } = useKidsSound();
  const { tap } = useJoySound();
  const [player, setPlayer] = useState<Playback | null>(null);
  const beat = player && player.index !== null ? player.example.beats[player.index] : undefined;
  useExample(beat ?? null, () => {
    if (beat) tap(beat[0]);
  }, () => {
    if (player) setPlayer(nextBeat(player));
  });

  return <div className="joy-free kids-session">
    <div className="kids-bar">
      {player ? <ExampleStrip {...player} /> :
        <p role="status">{mode === "on" ? "Play a tune or tap below!" :
          mode === "off" ? "Sound is off. Tap the speaker above." : "Tap the speaker to try sound again."}</p>}
    </div>
    <div className="joy-examples" role="group" aria-label="Play along">
      {examples.map(example => {
        const active = player?.example === example && player.index !== null;
        const label = (active ? "Stop " : "Play ") + example.name + " example";
        return <button type="button" key={example.name} title={label} aria-label={label} data-playing={active}
          onClick={() => {
            if (beat) stop();
            setPlayer(toggleExample(player, example));
          }}>
          <svg className="joy-switch" viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
            {active ? <rect x="3" y="3" width="14" height="14" rx="2" /> : <path d="M4 2 18 10 4 18Z" />}
          </svg>
          <ExamplePicture example={example} />
        </button>;
      })}
    </div>
    <div className="joy-stage joy-band" role="group" aria-label="Play the instruments">
      <Stage />
      {band.map(name => <SoundPad key={name} name={name} playing={beat?.[0] === name}><InstrumentArt name={name} /></SoundPad>)}
    </div>
    <div className="joy-keys" role="group" aria-label="Xylophone">
      {bars.map((name, i) => <SoundPad key={name} name={name} playing={beat?.[0] === name} bar={i}>
        <span aria-hidden="true">{name.at(-1)}</span>
      </SoundPad>)}
    </div>
  </div>;
}

export function JoyfulNoise() {
  const [free, setFree] = useState(false);
  const [started, setStarted] = useState(false);
  const [session, setSession] = useState(0);
  const { stop } = useKidsSound();
  function change(next: boolean) {
    if (free === next) return;
    stop();
    setStarted(false);
    setFree(next);
  }

  useChildrenSession(free || started, () => {
    setFree(false);
    setStarted(false);
    setSession(n => n + 1);
  }, started ? "live" : "idle");
  return <ChildrenGame title={previews.joy.name}
    help={<>
      <p>In Free Play, tap any instrument or any colored bar on the xylophone. Turn on the speaker to hear them. You can play as long as you like.</p>
      <p>Tap a play arrow to hear a short example. Follow the lights or try the pictures in order afterward. Tap the square to stop, or the arrow to play it again.</p>
      <p>In Copy Me, watch the instruments light up. When the lights stop, tap the big instruments in the order shown above them.</p>
      <p>Follow the gold ring. A check means you got that tap right. You can try again as often as you like.</p>
      <p>Replay shows the pattern again and keeps your checks. Tap the light bulb to see where to tap next.</p>
    </>}
    parentReading="Psalm 100:1"
    parentNote={<>
      <p>Psalm 100 opens with an invitation for all the earth to make a joyful noise to the Lord. Try clapping along with your child.</p>
      <p>Switching modes starts Copy Me over. Each of the three rounds has three taps. Take as long as you like. The pictures show the whole pattern even with sound off. The arrow beside the game controller takes you back to the collection.</p>
    </>}>
    <div className="joy-room">
      <div className="kids-modes" role="group" aria-label="Music mode">
        <button type="button" aria-pressed={!free} onClick={() => change(false)}>
          <b aria-hidden="true">♫</b> Copy Me
        </button>
        <button type="button" aria-pressed={free} onClick={() => change(true)}>
          <b aria-hidden="true">♪</b> Free Play
        </button>
      </div>
      {free ? <FreePlay /> : <CopyMe key={session} played={() => setStarted(true)} />}
    </div>
  </ChildrenGame>;
}

function CopyMe({ played }: { played: () => void }) {
  const { panel, round, setRound, number, complete, last, finished, replay } = usePictureRounds(
    newPattern, board => board.matched === board.pattern.length, { keepHeadingOnOpen: true },
  );
  const sound = useJoySound();
  const showing = round.showing !== null;
  const target = round.pattern[round.showing ?? round.matched];
  const guide = round.hint || (number === 1 && !round.matched && !round.missed);
  useExample(round.showing, () => { if (target) sound.instrument(target); }, () => setRound(advanceCue));

  return <div className="joy kids-session" ref={panel} data-finished={finished}>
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
            played();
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
  </div>;
}
