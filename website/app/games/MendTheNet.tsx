import { useRef, useState, type PointerEvent } from "react";
import { BoardCelebration, ChildrenGame, useChildrenSession, GuideHand, RoundBar, RoundEnd } from "./ChildrenGame";
import { FishingLake, LittleFish } from "./FishingArt";
import { celebration } from "./kidsAudio";
import { useKidsSound } from "./KidsSounds";
import { PieceArt, RepairNet } from "./MendArt";
import { choose, dropHole, guide, mended, newRepair, type Piece, type Repair, type Shape } from "./mendRound";
import { Scenery } from "./SceneArt";
import { previews } from "./previews";
import { usePictureRounds } from "./usePictureRounds";
import "./mend.css";

type Drag = { shape: Shape; x: number; y: number; over?: Shape };

function same(a: Piece | undefined, b: Piece) {
  return a?.kind === b.kind && a.shape === b.shape;
}

function Workshop({ board, update, complete, finished }: {
  board: Repair; update: (value: Repair) => void; complete: boolean; finished: boolean;
}) {
  const scene = useRef<HTMLDivElement>(null);
  const origin = useRef<{ id: number; x: number; y: number } | null>(null);
  const [drag, setDrag] = useState<Drag>();
  const { picked, sewn, retry, hint } = board;
  const point = hint || (!sewn.length && !retry) ? guide(board) : undefined;
  const cue = complete ? "" : retry ? "Try another shape" :
    drag || picked?.kind === "patch" ? "Find the matching hole" :
    picked ? "Find the matching patch" : "Pick a patch";

  function apply(next: Repair) {
    if (next === board) return;
    update(next);
    if (next.sewn.length > sewn.length && !mended(next)) {
      requestAnimationFrame(() => scene.current?.querySelector<HTMLButtonElement>(".mend-patch:enabled")?.focus({ preventScroll: true }));
    }
  }

  function start(e: PointerEvent<HTMLButtonElement>) {
    if (e.button !== 0 || !e.isPrimary || origin.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    origin.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }

  function track(e: PointerEvent<HTMLButtonElement>, shape: Shape) {
    const from = origin.current;
    if (!from || from.id !== e.pointerId || !scene.current) return;
    const x = e.clientX, y = e.clientY;
    if (Math.hypot(x - from.x, y - from.y) < 7) {
      setDrag(undefined);
      return;
    }
    const boxes = Array.from(scene.current.querySelectorAll(".mend-hole"), el => el.getBoundingClientRect());
    const over = board.holes[dropHole(x, y, boxes)];
    const rect = scene.current.getBoundingClientRect();
    const move = { shape, x: x - rect.left, y: y - rect.top, over };
    setDrag(move);
    return move;
  }

  function clear() {
    origin.current = null;
    setDrag(undefined);
  }

  function release(e: PointerEvent<HTMLButtonElement>, patch: Piece) {
    if (origin.current?.id !== e.pointerId) return;
    const move = track(e, patch.shape);
    clear();
    if (!move) apply(choose(board, patch));
    else if (move.over && !sewn.includes(move.over)) {
      apply(choose({ ...board, picked: patch, retry: undefined }, { kind: "hole", shape: move.over }));
    }
  }

  function piece(kind: Piece["kind"], shape: Shape, index: number) {
    const item = { kind, shape };
    const patch = kind === "patch";
    const done = sewn.includes(shape);
    const pointing = !drag && same(point, item);
    const active = !done && (drag ? (patch ? drag.shape : drag.over) === shape : same(picked, item));
    return <button key={kind + shape} type="button" disabled={done}
      className={"mend-" + kind} data-place={index} data-done={done}
      data-missed={!drag && same(retry, item)} aria-pressed={active}
      aria-label={shape + " " + kind + (done ? ", mended" : pointing ? ", hint" : "")}
      onClick={e => { if (!patch || e.detail === 0) apply(choose(board, item)); }}
      onPointerDown={patch ? start : undefined}
      onPointerMove={patch ? e => track(e, shape) : undefined}
      onPointerUp={patch ? e => release(e, item) : undefined}
      onLostPointerCapture={patch ? clear : undefined} onPointerCancel={patch ? clear : undefined}>
      <PieceArt shape={shape} filled={patch || done}/>
      {pointing && <GuideHand/>}
      {!drag && same(retry, item) && <span aria-hidden="true" className="mend-retry">↺</span>}
    </button>;
  }

  return <div data-board="">
    <div className="mend-lake" ref={scene} role="group" aria-label="Fishing net">
      <Scenery setting="lake" />
      <FishingLake/>
      <svg className="mend-long-lines" viewBox="0 0 600 67" preserveAspectRatio="none" aria-hidden="true">
        <path d="M180 0 39 67M420 0 561 67" fill="none" stroke="#623726" strokeWidth="10"/>
        <path d="M180 0 39 67M420 0 561 67" fill="none" stroke="#ffda7d" strokeWidth="6"/>
      </svg>
      <RepairNet/>
      <span className="mend-shelf" aria-hidden="true"/>
      {board.patches.map((shape, i) => piece("patch", shape, i))}
      {board.holes.map((shape, i) => piece("hole", shape, i))}
      {drag && <span className="mend-carry" style={{ left: drag.x, top: drag.y }}><PieceArt shape={drag.shape} filled/></span>}
      {complete && <span className="mend-fish"><LittleFish kind="orange stripes"/></span>}
      {complete && !finished && <BoardCelebration message="All patched up!"/>}
    </div>
    {!finished && <div className="kids-caption" role="status" aria-atomic="true">
      {cue}
      <span className="mend-voice"> {sewn.length} of {board.holes.length} holes mended.
        {point && " Choose the " + point.shape + " " + point.kind + "."}</span>
    </div>}
  </div>;
}

export function MendTheNet() {
  const { panel, round, setRound, number, complete, last, finished, replay } = usePictureRounds(newRepair, mended, { keepHeadingOnOpen: true });
  const { play } = useKidsSound();
  function update(next: Repair) {
    if (mended(next)) play(celebration(last));
    else if (next.sewn.length > round.sewn.length) play("pop");
    else if (next.retry) play("retry");
    setRound(next);
  }
  function hint() {
    setRound({ ...round, retry: undefined, hint: true });
  }
  useChildrenSession(number > 1 || !!round.sewn.length || !!round.retry, replay);
  return <ChildrenGame title={previews.mend.name}
    help={<>
      <p>Tap a patch, then tap the hole with the same shape. You can also drag the patch onto the hole.</p>
      <p>Tap Hint and follow the hand. You can try as many times as you like.</p>
      <p>Fix three nets to finish. The next net comes down on its own.</p>
    </>}
    parentNote={<p>Help the fishermen mend their nets. Your child can match shapes by their outlines. Try tracing a hole with your finger, then look for a patch with the same edges.</p>}>
    <div ref={panel} className="mend-session kids-session kids-scene" data-finished={finished}>
      {!finished && <RoundBar number={number} complete={complete} hint={complete ? undefined : hint}/>}
      <Workshop key={number} board={round} update={update} complete={complete} finished={finished}/>
      {finished && <RoundEnd message="Three nets mended!" replay={replay}/>}
    </div>
  </ChildrenGame>;
}
