import { reviewGames, reviewImage } from "./reviewGames.ts";
import staged from "../../staging-assets/games/memory.v1.json" with { type: "json" };
import { useId, useRef, useState } from "react";
import { ModalCloseButton, ModalDialog } from "../shared/ModalDialog";
import { NavigationIcon } from "../shared/NavigationIcon";
import { ChildrenGame, useChildrenSession, RoundEnd } from "./ChildrenGame";
import { useKidsSound } from "./KidsSounds";
import { useCelebrationDelay } from "./usePictureRounds";
import { previews } from "./previews";
import { CreatureArt } from "./CreationArt";
import { InstrumentArt } from "./JoyArt";
import { Portrait } from "./DressArt";
import { ObjectArt } from "./SatchelArt";
import { characters, coverMiss, deal, flip, memoryCatalog, outcome, sizes,
  type Board, type Character, type MemoryPreview, type Picture, type PlayerIcons, type Players, type Size } from "./memoryRound";
import { MemoryCover, Star } from "./MemoryArt";

async function localPictures() {
  const files = import.meta.glob<MemoryPreview>("../../local-preview/memory.v1.json", { import: "default" });
  return Object.values(files)[0]?.();
}

const local = import.meta.env?.DEV ? await localPictures() : undefined;
const catalog = memoryCatalog(local ?? (reviewGames ? staged as MemoryPreview : undefined));
const pictureUrl = (path: string) => reviewImage(path, !!local);

function Face({ picture }: { picture: Picture }) {
  switch (picture.kind) {
    case "animal": return <CreatureArt animal={picture.name} />;
    case "instrument": return <InstrumentArt name={picture.name} />;
    case "portrait": return <Portrait child={picture.name} />;
    case "illustration": return <img src={pictureUrl(picture.image)} alt="" draggable={false} />;
    case "object": return <ObjectArt item={picture.name} />;
  }
}

function SizeIcon({ size }: { size: Size }) {
  const columns = size === 6 ? 3 : size === 12 ? 4 : 5;
  const width = 10 * columns;
  return <svg viewBox={`0 0 ${width} ${10 * size / columns}`} aria-hidden="true" fill="currentColor">
    {Array.from({ length: size }, (_, i) => <rect key={i} x={i % columns * 10 + 1}
      y={Math.floor(i / columns) * 10 + 1} width="8" height="8" rx="1.6" />)}
  </svg>;
}

function CharacterIcon({ name }: { name: Character }) {
  return name === "Girl" || name === "Boy" ? <Portrait child={name} /> : <CreatureArt animal={name} />;
}

function CharacterPicker({ icons, change }: { icons: PlayerIcons; change: (icons: PlayerIcons) => void }) {
  const [player, setPlayer] = useState<0 | 1>();
  const id = useId();
  const close = () => setPlayer(undefined);
  return <>
    <div className="memory-players" role="group" aria-label="Choose characters">
      {([0, 1] as const).map(i => <button type="button" key={i} id={id + i}
        aria-haspopup="dialog" aria-label={"Player " + (i + 1) + ", " + icons[i] + ", choose character"}
        onClick={() => setPlayer(i)}>
        <CharacterIcon name={icons[i]} />
        <span>Player {i + 1}</span>
        <NavigationIcon name="chevron" />
      </button>)}
    </div>
    {player !== undefined && <ModalDialog className="memory-picker" titleId={id} returnFocusId={id + player} onClose={close}>
      <header>
        <h2 id={id}>Player {player + 1} · Pick a character</h2>
        <ModalCloseButton label="Close character picker" onClose={close} />
      </header>
      <div className="memory-characters">
        {characters.map(name => {
          const selected = icons[player] === name;
          const taken = icons[1 - player] === name;
          return <button key={name} type="button" title={name} aria-label={name}
            disabled={taken} aria-pressed={selected} onClick={() => {
              change(player === 0 ? [name, icons[1]] : [icons[0], name]);
              close();
            }}>
            <CharacterIcon name={name} />
            {(taken || selected) && <span aria-hidden="true">{taken ? "P" + (2 - player) : "✓"}</span>}
          </button>;
        })}
      </div>
    </ModalDialog>}
  </>;
}

function Scores({ board, icons }: { board: Board; icons: PlayerIcons }) {
  return <div className="memory-scores">
    {board.scores.map((score, i) => <span key={i} data-current={!outcome(board) && board.turn === i}>
      <span role="img" aria-label={icons[i]}><CharacterIcon name={icons[i]!} /></span>
      <span>P<span className="memory-player-word">layer </span>{i + 1}</span>
      <strong aria-label={score + (score === 1 ? " pair" : " pairs")}>{score}</strong>
    </span>)}
  </div>;
}

export function MemoryMatch() {
  const { play, stop } = useKidsSound();
  const [players, setPlayers] = useState<Players>(1);
  const [icons, setIcons] = useState<PlayerIcons>(["Lion", "Panda"]);
  const [size, setSize] = useState<Size>(6);
  const [board, setBoard] = useState<Board>();
  const [finished, setFinished] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const result = board && outcome(board, icons);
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
    const next = deal(size, players, board, Math.random, catalog);
    // Warm only this board's pairs before the brief reveal on a miss.
    for (const card of new Set(next.deck)) {
      if (card.kind === "illustration") new Image().src = pictureUrl(card.image);
    }
    setBoard(next);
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

  const turn = board && players === 2 ? icons[board.turn] : "";
  const message = result || (missed ? "Remember these pictures" :
    turn ? turn + (board?.open.length ? " · Pick one more" : "’s turn") :
    board?.open.length ? "Find its twin" : "Turn over two cards");

  const back = useChildrenSession(!!board, setup, result ? "idle" : undefined);
  return <ChildrenGame title={previews.memory.name} backToSetup={board ? setup : undefined}
    help={<>
      <p>Choose how many players and cards you want. Tap Play, then turn over two cards.</p>
      <p>Playing together? Tap Player 1 or Player 2 to pick a character. The gold box shows whose turn it is.</p>
      <p>Matching pictures stay face up. If they’re different, look closely before they turn back over.</p>
      <p>With two players, turn over two cards, then pass the device even if you found a pair. Each pair earns one point. Whoever finds the most pairs wins.</p>
    </>}
    parentNote={<p>Try six cards together first. Say each picture’s name as it turns over and see who remembers where its twin is. There’s no timer. Play Again deals new pictures and switches who starts in a two-player game.</p>}>
    <div className="memory kids-session" ref={panel}>
      {!board ? <div className="memory-setup">
        <div className="memory-intro">
          <MemoryCover />
        </div>
        <div className="memory-choices">
          <h2>Who’s playing?</h2>
          <div className="memory-options" role="group" aria-label="Players">
            {([1, 2] as const).map(n => <button type="button" key={n} onClick={() => setPlayers(n)} aria-pressed={n === players}>
              <span>{n === 1 ? <CreatureArt animal="Lion" /> : icons.map(name => <CharacterIcon key={name} name={name} />)}</span>
              {n === 1 ? "Solo" : "2 Players"}
            </button>)}
          </div>
          {players === 2 && <CharacterPicker icons={icons} change={setIcons} />}
          <h2>How many cards?</h2>
          <div className="memory-options" role="group" aria-label="Cards">
            {sizes.map(n => <button type="button" key={n} aria-label={n + " cards"} onClick={() => setSize(n)}
              aria-pressed={size === n}><SizeIcon size={n} />{n}</button>)}
          </div>
          <button type="button" className="memory-start" onClick={start}><span aria-hidden="true">▶</span> Play</button>
        </div>
      </div> : finished && result ? <RoundEnd message={result} replay={start} changeMode={setup}>
        {players === 2 && <Scores board={board} icons={icons} />}
      </RoundEnd> : <div className="memory-play" data-size={size}>
        <div className="memory-status">
          <button type="button" className="memory-return" aria-label="Back to setup" title="Back to setup" onClick={back}>
            <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M13 8L5 16L13 24M5 16H26" />
            </svg>
          </button>
          {players === 2 ? <Scores board={board} icons={icons} /> :
            <span className="memory-count"><span aria-hidden="true">✓</span> {board.found.length} / {size / 2} pairs</span>}
        </div>
        <div className="memory-grid" role="group" aria-label="Matching cards">
          {board.deck.map((card, index) => {
            const matched = board.found.includes(card.id);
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
