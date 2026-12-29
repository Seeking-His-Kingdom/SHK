import { useId, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { ChildrenGame, ParentReading } from "./ChildrenGame";
import { useKidsSound } from "./KidsSounds";
import { GlassArt, Inlays } from "./GlassArt";
import { colors, type Drawing } from "./glass";
import { pictures as originals, type Picture } from "./glassScenes";
import { dealPieces, fitPiece, puzzleDrop, measureWindow, pieceHint, puzzlePicture, selectPiece, windowArch, type Puzzle } from "./glassPuzzle";
import { previews } from "./previews";
import { NavigationIcon } from "../shared/NavigationIcon";
import { GlassBar, GlassFinish } from "./GlassNavigation";
import "./pieces.css";

const pictures = originals.map(puzzlePicture);

function Piece({ picture, index, view }: { picture: Picture; index: number; view: string }) {
  const id = useId();
  const pane = picture.panes[index]!;
  return <svg className="shard" viewBox={view} aria-hidden="true">
    <defs>
      <clipPath id={id+"frame"}><path d={windowArch} /></clipPath>
      <mask id={id+"cut"} maskUnits="userSpaceOnUse" x="-4" y="-4" width="368" height="408">
        <path d={pane.path} fill="white" />
        {picture.panes.slice(index + 1).map(p => <path key={p.name} d={p.path} fill="black" stroke="black" strokeWidth="3" />)}
      </mask>
      <linearGradient id={id+"glass"} x2=".72" y2="1">
        <stop stopColor="#fff" stopOpacity=".6" /><stop offset=".47" stopColor="#fff" stopOpacity="0" />
        <stop offset=".5" stopColor="#fff" stopOpacity=".26" /><stop offset="1" stopColor="#132352" stopOpacity=".16" />
      </linearGradient>
    </defs>
    <g clipPath={"url(#"+id+"frame)"} mask={"url(#"+id+"cut)"}>
      <path d={pane.path} fill={colors[pane.sample]!.bright} />
      <path d={pane.path} fill={"url(#"+id+"glass)"} stroke="#182841" strokeWidth="5" />
      <Inlays scene={picture.detail} />
    </g>
  </svg>;
}

function drawingFor(picture: Picture, placed: number[]): Drawing {
  return { panes: picture.panes.map((p, i) => placed.includes(i) ? p.sample : null), tone: "bright", undo: [] };
}

export function PiecesCover() {
  const boat = pictures.find(p => p.detail === "boat")!;
  const sail = boat.panes.findIndex(p => p.name === "Large sail");
  const placed = boat.panes.map((_, i) => i).filter(i => i !== sail);
  return <span className="pieces-cover" aria-hidden="true">
    <GlassArt picture={boat} drawing={drawingFor(boat, placed)} puzzle />
    <Piece picture={boat} index={sail} view="35 55 143 180" />
    <NavigationIcon name="arrow-right" />
  </span>;
}

type Board = { picture: Picture; glass: ReturnType<typeof measureWindow>; game: Puzzle };
type Held = { id: number; piece: number; x: number; y: number; moved: boolean };
type Drag = { piece: number; lift: number; x: number; y: number; fits: boolean };

export function PiecesOfLight() {
  const { play, stop } = useKidsSound();
  const [boards, setBoards] = useState<Record<string, Board>>({});
  const [current, setCurrent] = useState<Picture>();
  const [drag, setDrag] = useState<Drag>();
  const grab = useRef<Held | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const previous = useRef<Picture>(undefined);
  const board = current && boards[current.detail];
  const game = board?.game;
  const done = !!current && game?.placed.length === current.panes.length;

  useLayoutEffect(() => {
    if (!previous.current && !current) return;
    const el = panel.current;
    if (current) {
      el?.querySelector<HTMLElement>(".kids-bar h2")?.focus({ preventScroll: true });
    } else {
      const index = pictures.indexOf(previous.current!);
      el?.querySelectorAll<HTMLButtonElement>(".light-pictures button")[index]?.focus({ preventScroll: true });
    }
    el?.scrollIntoView({ block: "start", behavior: "instant" });
    previous.current = current;
  }, [current, done]);

  function choose(picture: Picture, replay = false) {
    const saved = boards[picture.detail];
    if (!saved || replay) {
      setBoards({ ...boards, [picture.detail]: {
        picture, glass: saved?.glass ?? measureWindow(picture), game: dealPieces(picture),
      } });
    }
    setCurrent(picture);
  }
  function update(next: Puzzle) {
    if (board) setBoards({ ...boards, [board.picture.detail]: { ...board, game: next } });
  }
  function cancel() {
    grab.current = null;
    setDrag(undefined);
  }
  function back() {
    cancel();
    stop();
    setCurrent(undefined);
  }
  function place(piece: number, fits: boolean) {
    if (!board) return;
    const next = fitPiece(board.game, piece, fits);
    if (next === board.game) return;
    play(!fits ? "retry" : next.placed.length === board.picture.panes.length ? "finish" : "pop");
    update(next);
  }
  function select(piece: number) {
    if (game) update(selectPiece(game, piece));
  }
  function hint() {
    if (game) update(pieceHint(game));
  }
  function hit(piece: number, x: number, y: number, lift = 0) {
    return puzzleDrop(board!.glass, piece, windowRef.current!.getBoundingClientRect(), x, y, lift);
  }
  function track(e: PointerEvent<HTMLButtonElement>) {
    const held = grab.current;
    if (!held || held.id !== e.pointerId) return;
    const { clientX: x, clientY: y } = e;
    if (!held.moved && Math.hypot(x-held.x, y-held.y) < 6) return;
    held.moved = true;
    // Use the same measured offset to position the preview and test its landing.
    const lift = ghost.current!.getBoundingClientRect().height * .7;
    const drop = hit(held.piece, x, y, lift);
    const rect = panel.current!.getBoundingClientRect();
    setDrag({ piece: held.piece, lift, x: x-rect.left, y: y-rect.top, fits: drop.fits });
    return drop;
  }
  function release(e: PointerEvent<HTMLButtonElement>) {
    const held = grab.current;
    if (!held || held.id !== e.pointerId) return;
    const drop = track(e);
    cancel();
    if (drop?.inside) place(held.piece, drop.fits);
  }
  const highlight = drag ? drag.fits ? drag.piece : undefined : game?.hint ? game.selected ?? undefined : undefined;
  return <ChildrenGame title={previews.pieces.name} backToPictures={current ? back : undefined}
    help={<>
      <p>Choose a window. Drag a piece to the opening with the same shape, or tap the piece and then its opening.</p>
      <p>Tap the light bulb to see where a piece goes. Fill the window to make it shine!</p>
    </>}
    parentNote={<>
      <p>Try matching an edge or a corner together. You can switch pictures without losing your progress until you leave the game.</p>
      <ul className="light-readings">{pictures.map(p => <li key={p.name}><strong>{p.name}</strong>
        <ParentReading source={p.reference} /></li>)}</ul>
    </>}>
    <div className="light-studio pieces-studio kids-session" ref={panel} onKeyDown={e => { if (e.key === "Escape") cancel(); }}>
      {!current && <GlassBar />}
      {!current || !board || !game ? <div className="light-picker">
        <div className="light-pictures">
          {pictures.map(p => <button key={p.name} type="button" aria-label={p.name} onClick={() => choose(p)}>
            <GlassArt picture={p} />
            <span>{p.name}<span aria-hidden="true">{boards[p.detail]?.game.placed.length === p.panes.length ? "✓" : "▶"}</span></span>
          </button>)}
        </div>
      </div> : done ? <GlassFinish message="Your window shines!" back={back} play={() => choose(current, true)}>
        <GlassArt picture={current} drawing={drawingFor(current, game.placed)} puzzle />
      </GlassFinish> : <>
        <GlassBar hint={hint} back={back}>{current.name}</GlassBar>
        <div className="light-workspace">
          <div className="light-window" ref={windowRef} onClick={e => {
            if (grab.current || !e.detail) return;
            if (game.selected === null) hint();
            else place(game.selected, hit(game.selected, e.clientX, e.clientY).fits);
          }}>
            <GlassArt picture={current} drawing={drawingFor(current, game.placed)} puzzle highlight={highlight}
              onFill={i => {
                if (grab.current) return;
                if (game.selected === null) hint();
                else place(game.selected, i === game.selected);
              }} />
          </div>
          <div className="pieces-tools">
            <div className="pieces-tray" role="group" aria-label="Glass pieces">
              {game.tray.map((piece, slot) => piece === null ? <span className="pieces-empty" key={slot}>✓</span> :
                <button type="button" key={slot} className="pieces-choice" data-guide={game.hint && game.selected === piece}
                  aria-label={current.panes[piece]!.name + " piece"} aria-pressed={game.selected === piece}
                  onPointerDown={e => {
                    if (!e.isPrimary || e.button !== 0 || grab.current) return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    grab.current = { id: e.pointerId, piece, x: e.clientX, y: e.clientY, moved: false };
                    select(piece);
                  }}
                  onPointerMove={track} onPointerUp={release} onPointerCancel={cancel} onLostPointerCapture={cancel}
                  onClick={e => { if (!e.detail) select(piece); }}>
                  <Piece picture={current} index={piece} view={board.glass.views[piece]!} />
                </button>)}
            </div>
            <p role="status">{game.hint ? game.retry ? "Try the golden space!" : "Look for the golden space!" :
              game.selected !== null ? "Tap the matching space" : "Drag a piece or tap to match"}</p>
            <strong className="light-count">{current.panes.length - game.placed.length} left</strong>
          </div>
        </div>
        <span ref={ghost} className="pieces-ghost" aria-hidden="true"
          style={drag ? { left: drag.x, top: drag.y - drag.lift } : undefined}>
          {drag && <Piece picture={current} index={drag.piece} view={board.glass.views[drag.piece]!} />}
        </span>
        {drag && <span className="pieces-pointer" aria-hidden="true" style={{ left: drag.x, top: drag.y }} />}
      </>}
    </div>
  </ChildrenGame>;
}
