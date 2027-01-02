import { celebration } from "./kidsAudio";
import { useKidsSound } from "./KidsSounds";
import { useRef, useState, type PointerEvent } from "react";
import { BoardCelebration, ChildrenGame, useChildrenSession, GuideHand, RoundBar, RoundEnd } from "./ChildrenGame";
import { CreatureArt, Landscape } from "./CreationArt";
import { chooseHome, dropHome, habitats, newScene, type Habitat, type HomesRound } from "./homesRound";
import { Scenery } from "./SceneArt";
import { previews } from "./previews";
import { usePictureRounds } from "./usePictureRounds";
import "./homes.css";

export function HomesCover() {
  return <span className="homes-cover" aria-hidden="true">
    <Landscape cover />
    <span><CreatureArt animal="Bluebird" /></span>
    <span><CreatureArt animal="Lion" /></span>
    <span><CreatureArt animal="Striped fish" /></span>
  </span>;
}

function HomeMark({ home }: { home: Habitat }) {
  return <svg viewBox="0 0 80 60" aria-hidden="true" fill="currentColor">
    {home === "Sky" ? <path d="M18 49C-3 49 1 21 20 24C20 2 54 1 56 21C78 14 84 49 62 49Z" /> :
      home === "Land" ? <path d="M40 56V27M38 54Q6 57 6 24Q35 22 38 49M42 40Q43 8 74 7Q75 40 42 40"
        stroke="currentColor" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" /> :
        <path d="M6 17q9-7 17 0t17 0t17 0t17 0M6 32q9-7 17 0t17 0t17 0t17 0M6 47q9-7 17 0t17 0t17 0t17 0"
          stroke="currentColor" strokeWidth="7" strokeLinecap="round" fill="none" />}
  </svg>;
}

type Move = { x: number; y: number; over?: Habitat };
type Grab = { id: number; x: number; y: number; moved: boolean };

function Scene({ round, change, demonstrate }: {
  round: HomesRound; change: (next: HomesRound) => void; demonstrate: boolean;
}) {
  const board = useRef<HTMLDivElement>(null);
  const grab = useRef<Grab | null>(null);
  const [move, setMove] = useState<Move>();
  const current = round.order[round.placed];
  const guide = round.hint || (demonstrate && !round.placed && !round.missed);

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary || grab.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    grab.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
  }

  function cancel() {
    grab.current = null;
    setMove(undefined);
  }

  function track(event: PointerEvent<HTMLButtonElement>) {
    const origin = grab.current;
    if (!origin || event.pointerId !== origin.id || !board.current) return;
    if (!origin.moved && Math.hypot(event.clientX - origin.x, event.clientY - origin.y) < 6) return;
    origin.moved = true;
    const rect = board.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const over = dropHome(x, y, rect.width / rect.height);
    setMove({ x: x * 100, y: y * 100, over });
    return over;
  }

  function release(event: PointerEvent<HTMLButtonElement>) {
    const origin = grab.current;
    if (!origin || origin.id !== event.pointerId) return;
    const home = track(event);
    cancel();
    if (home) change(chooseHome(round, home));
    else if (!origin.moved) change({ ...round, hint: true, missed: undefined });
  }

  return <div className="homes-scene" ref={board} data-board="" role="group"
    aria-label={current ? "Find a home for the " + round.animals[current].toLowerCase() : "All three animals are home"}>
    <Scenery setting="homes" />
    <Landscape />
    {round.order.slice(0, round.placed + 1).map(home => {
      const active = current === home;
      const dragging = active && move;
      return <button key={home} type="button" disabled={!active} className="homes-piece"
        data-home={active ? "middle" : home} data-moving={!!dragging}
        style={dragging ? { left: move.x + "%", top: move.y + "%" } : undefined}
        onPointerDown={start} onPointerMove={track} onPointerUp={release}
        onPointerCancel={cancel} onLostPointerCapture={cancel}
        onClick={e => {
          // Touch and mouse taps were handled on release. Also support a keyboard click.
          if (e.detail === 0) change({ ...round, hint: true, missed: undefined });
        }}
        aria-label={round.animals[home] + (active ? ", show a hint" : ", at home")}>
        <CreatureArt animal={round.animals[home]} />
      </button>;
    })}
    {habitats.map(home => {
      const occupied = round.order.indexOf(home) < round.placed;
      const point = guide && current === home && !move;
      const missed = !move && home === round.missed;
      return <button type="button" className="homes-place" data-home={home} key={home}
        disabled={!current} data-over={move?.over === home} data-guide={point}
        aria-label={home + (point ? ", hint" : "") + (occupied ? ", " + round.animals[home] + " is home" : "")}
        onClick={() => { if (!grab.current) change(chooseHome(round, home)); }}>
        <span className="homes-mark" data-occupied={occupied}>
          {!occupied && <HomeMark home={home} />}
          {point && <GuideHand />}
          {missed && <span className="homes-retry" aria-hidden="true">↺</span>}
        </span>
      </button>;
    })}
    {!current && <BoardCelebration message="All home!" />}
  </div>;
}

function prompt(round: HomesRound) {
  const home = round.order[round.placed];
  if (!home) return "Every animal found a home!";
  if (round.missed) return "Try a different place";
  if (round.hint) return "Tap the place by the hand";
  const animal = round.animals[home].toLowerCase();
  if (home === "Sky") return "Where can the " + animal + " fly?";
  if (home === "Sea") return "Where can the " + animal + " swim?";
  return "Where can the " + animal + (animal === "rabbit" ? " hop?" : " walk?");
}

export function CreationHomes() {
  const { play } = useKidsSound();
  const { panel, round, setRound, number, complete, last, finished, replay } = usePictureRounds(
    newScene, board => board.placed === habitats.length, { keepHeadingOnOpen: true },
  );

  function place(next: HomesRound) {
    if (next.missed) play("retry");
    else if (next.placed > round.placed) play(next.placed === habitats.length ? celebration(last) : "pop");
    setRound(next);
  }

  useChildrenSession(number > 1 || round.placed > 0 || !!round.missed, replay);
  return <ChildrenGame title={previews.homes.name}
    help={<>
      <p>Look at the animal in the middle. Tap where it can fly, walk, hop or swim. You can also drag it there.</p>
      <p>Tap the animal or the light bulb for a hint. If the animal comes back, try another place.</p>
      <p>Find a home for all three animals. Three new friends arrive each round. Use the arrow by the game controller to leave early.</p>
    </>}
    parentReading="Genesis 1:20–25"
    parentNote={<p>Your child sorts flying creatures, land animals and sea creatures into a picture of creation. Showing one animal at a time lets children choose where it moves without reading.</p>}>
    <div ref={panel} className="homes-round kids-session kids-scene" data-finished={finished}>
      {!finished && <RoundBar number={number} complete={complete}
        hint={complete ? undefined : () => setRound({ ...round, hint: true, missed: undefined })} />}
      <Scene key={number} round={round} change={place} demonstrate={number === 1} />
      {finished ? <RoundEnd message="Everyone’s home!" replay={replay} /> :
        <div className="kids-caption" aria-live="polite" aria-atomic="true">{prompt(round)}</div>}
    </div>
  </ChildrenGame>;
}
