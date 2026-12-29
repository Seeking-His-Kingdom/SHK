import { useRef, useState } from "react";
import { Link } from "react-router";
import { BackPicture, ChildrenGame, RoundEnd } from "./ChildrenGame";
import { useKidsSound } from "./KidsSounds";
import { useCelebrationDelay } from "./usePictureRounds";
import { previews } from "./previews";
import { CreatureArt } from "./CreationArt";
import { InstrumentArt } from "./JoyArt";
import { Portrait } from "./DressArt";
import { ObjectArt } from "./SatchelArt";
import { coverMiss, deal, flip, outcome, sizes, type Board, type Picture, type Players, type Size } from "./memoryRound";
import "./memory.css";

function Face({ picture }: { picture: Picture }) {
  switch (picture.kind) {
    case "animal": return <CreatureArt animal={picture.name} />;
    case "instrument": return <InstrumentArt name={picture.name} />;
    case "portrait": return <Portrait child={picture.name} />;
    case "object": return <ObjectArt item={picture.name} />;
  }
}

function Star() {
  return <svg viewBox="0 0 100 100" aria-hidden="true">
    <path fill="#e99631" d="M44 17Q50 4 56 17L66 36 87 40Q99 42 89 53L74 68 77 86Q78 96 67 91L50 82 33 91Q22 96 23 86L26 68 11 53Q1 42 13 40L34 36Z" />
    <path fill="#ffdb64" stroke="#fff2ad" strokeWidth="3" d="M44 12Q50 1 56 12L66 32 87 35Q98 37 89 47L73 62 77 82Q79 92 67 86L50 77 33 86Q21 92 23 82L27 62 11 47Q2 37 13 35L34 32Z" />
    <path fill="none" stroke="#945125" strokeWidth="4.5" strokeLinecap="round" d="M39 48v4m22-4v4m-17 6q6 7 12 0" />
    <path fill="none" stroke="#fff9d4" strokeLinecap="round" strokeWidth="4" d="M43 30l5-11" />
  </svg>;
}

export function MemoryCover() {
  return <span className="memory-cover" aria-hidden="true">
    <span className="memory-fan">
      <span className="memory-back"><Star /></span>
      <span className="memory-face"><CreatureArt animal="Lion" /></span>
      <span className="memory-face"><CreatureArt animal="Lion" /></span>
    </span>
    <span className="memory-glints">✦</span>
  </span>;
}

function SizeIcon({ size }: { size: Size }) {
  const columns = size === 6 ? 3 : size === 12 ? 4 : 5;
  const width = 10 * columns;
  return <svg viewBox={`0 0 ${width} ${10 * size / columns}`} aria-hidden="true" fill="currentColor">
    {Array.from({ length: size }, (_, i) => <rect key={i} x={i % columns * 10 + 1}
      y={Math.floor(i / columns) * 10 + 1} width="8" height="8" rx="1.6" />)}
  </svg>;
}

function Scores({ board }: { board: Board }) {
  return <div className="memory-scores">
    {board.scores.map((score, i) => <span key={i} data-current={!outcome(board) && board.turn === i}>
      <CreatureArt animal={i === 0 ? "Lion" : "Panda"} />
      <span>P<span className="memory-player-word">layer </span>{i + 1}</span>
      <strong aria-label={score + (score === 1 ? " pair" : " pairs")}>{score}</strong>
    </span>)}
  </div>;
}

export function MemoryMatch() {
  const { play, stop } = useKidsSound();
  const [players, setPlayers] = useState<Players>(1);
  const [size, setSize] = useState<Size>(6);
  const [board, setBoard] = useState<Board>();
  const [finished, setFinished] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const result = board && outcome(board);
  const missed = board?.open.length === 2;

  useCelebrationDelay(missed, () => setBoard(current => current && coverMiss(current)));
  useCelebrationDelay(!!result && !finished, () => setFinished(true));

  function focusPanel() {
    requestAnimationFrame(() => {
      const el = panel.current;
      el?.querySelector<HTMLButtonElement>("button[aria-pressed=true], .memory-card")?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: "nearest", behavior: "instant" });
    });
  }

  function setup() {
    stop();
    setBoard(undefined);
    setFinished(false);
    focusPanel();
  }

  function start() {
    stop();
    setBoard(deal(size, players, board));
    setFinished(false);
    focusPanel();
  }

  function choose(index: number) {
    if (!board) return;
    const next = flip(board, index);
    if (next === board) return;
    setBoard(next);
    if (next.open.length === 2) play("retry");
    if (next.found.length > board.found.length) play(outcome(next) ? "finish" : "pop");
  }

  const turn = board && players === 2 ? "Player " + (board.turn + 1) : "";
  const message = result || (missed ? "Remember these pictures" :
    turn ? turn + (board?.open.length ? " · Pick one more" : "’s turn") :
    board?.open.length ? "Find its twin" : "Turn over two cards");

  return <ChildrenGame title={previews.memory.name} backToSetup={board ? setup : undefined}
    help={<>
      <p>Choose how many players and cards you want. Tap Play, then turn over two cards.</p>
      <p>Matching pictures stay face up. If they’re different, look closely before they turn back over.</p>
      <p>With two players, turn over two cards, then pass the device even if you found a pair. Each pair earns one point. Whoever finds the most pairs wins.</p>
    </>}
    parentNote={<p>Try six cards together first. Say each picture’s name as it turns over and see who remembers where its twin is. There’s no timer. Play Again deals new pictures and switches who starts in a two-player game.</p>}>
    <div className="memory kids-session" ref={panel}>
      {!board ? <div className="memory-setup">
        <div className="memory-intro">
          <Link to={previews.children.url} aria-label="Back to Games"><BackPicture /></Link>
          <MemoryCover />
        </div>
        <div className="memory-choices">
          <h2>Who’s playing?</h2>
          <div className="memory-options" role="group" aria-label="Players">
            {([1, 2] as const).map(n => <button type="button" key={n} onClick={() => setPlayers(n)} aria-pressed={n === players}>
              <span><CreatureArt animal="Lion" />{n === 2 && <CreatureArt animal="Panda" />}</span>
              {n === 1 ? "Solo" : "2 Players"}
            </button>)}
          </div>
          <h2>How many cards?</h2>
          <div className="memory-options" role="group" aria-label="Cards">
            {sizes.map(n => <button type="button" key={n} aria-label={n + " cards"} onClick={() => setSize(n)}
              aria-pressed={size === n}><SizeIcon size={n} />{n}</button>)}
          </div>
          <button type="button" className="memory-start" onClick={start}><span aria-hidden="true">▶</span> Play</button>
        </div>
      </div> : finished && result ? <RoundEnd message={result} replay={start} changeMode={setup}>
        {players === 2 && <Scores board={board} />}
      </RoundEnd> : <div className="memory-play" data-size={size}>
        <div className="memory-status">
          <button type="button" className="memory-return" aria-label="Back to setup" title="Back to setup" onClick={setup}>
            <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M13 8L5 16L13 24M5 16H26" />
            </svg>
          </button>
          {players === 2 ? <Scores board={board} /> :
            <span className="memory-count"><span aria-hidden="true">✓</span> {board.found.length} / {size / 2} pairs</span>}
        </div>
        <div className="memory-grid" role="group" aria-label="Matching cards">
          {board.deck.map((card, index) => {
            const matched = board.found.includes(card.name);
            const visible = matched || board.open.includes(index);
            const name = visible ? card.name + (matched ? ", matched" : "") : "face down";
            return <button key={index} type="button" onClick={() => choose(index)}
              aria-label={"Card " + (index + 1) + ", " + name} aria-disabled={visible || missed}
              className="memory-card" data-found={matched} data-visible={visible}>
              {visible ? <span className="memory-face"><Face picture={card} />
                {matched && <span className="memory-check" aria-hidden="true">✓</span>}
              </span> : <span className="memory-back"><Star /></span>}
            </button>;
          })}
        </div>
        <div className="memory-cue" role="status">{message}</div>
      </div>}
    </div>
  </ChildrenGame>;
}
