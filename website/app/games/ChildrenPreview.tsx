import { CompactCards } from "./CompactCards";
import { KidsSounds, SoundButton } from "./KidsSounds";
import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { PageHeading } from "../shared/PageHeading";
import { NavigationIcon } from "../shared/NavigationIcon";
import { GuessAnimalCover, GuessTheAnimal } from "./GuessTheAnimal";
import { MemoryCover } from "./MemoryArt";
import { MendTheNet } from "./MendTheNet";
import { MendCover } from "./MendArt";
import { LettersOnTheMove } from "./LettersOnTheMove";
import { MailCover } from "./MailArt";
import { ShuffleCover } from "./StoryArt";
import "./story-shuffle.css";
import { SatchelCover } from "./SatchelArt";
import "./satchel.css";
import { lazyGame } from "./lazyGame";
import { DressUp } from "./DressUpGame";
import { DressCover } from "./DressArt";
import { JoyCover } from "./JoyArt";
import { JoyfulNoise } from "./JoyfulNoise";
import { RainbowCover, RainbowOfPromise } from "./RainbowOfPromise";
import { WindowCover, PiecesCover } from "./GlassCovers";
import { PiecesOfLight } from "./PiecesOfLight";
import { WindowOfLight } from "./WindowOfLight";
import { CreationBook, CreationBookCover } from "./TheCreationBook";
import { CreationHomes, HomesCover } from "./CreationHomes";
import { FillTheNets, NetsCover } from "./FillTheNets";
import { ArkPairs } from "./ArkPairs";
import { ArkScene } from "./ArkArt";
import { type ChildGame, satchelReaderAges, forReading, type ReadingFilter } from "./children";
import { anytimeGames, bibleStoryGames, previews } from "./previews";
import "./children.css";
import "./scene.css";

const StoryShuffle = lazyGame(() => import("./StoryShuffleGame").then(m => m.StoryShuffle));
const WhoseSatchel = lazyGame(() => import("./WhoseSatchel").then(m => m.WhoseSatchel));
const MemoryMatch = lazyGame(() => import("./MemoryMatch").then(m => m.MemoryMatch));

const cards = {
  [previews.joy.id]: { ages: [3, 6], reading: "picture", artwork: <JoyCover /> },
  [previews.light.id]: { ages: [3, 6], reading: "picture", artwork: <WindowCover /> },
  [previews.pieces.id]: { ages: [3, 6], reading: "picture", artwork: <PiecesCover /> },
  [previews.memory.id]: { ages: [3, 10], reading: "picture", artwork: <MemoryCover /> },
  [previews.dress.id]: { ages: [3, 10], reading: "picture", artwork: <DressCover /> },
  [previews.guess.id]: { ages: [4, 9], reading: "book", artwork: <GuessAnimalCover /> },
  [previews.satchel.id]: { ages: satchelReaderAges, reading: "book", artwork: <SatchelCover /> },
  [previews.shuffle.id]: { ages: [7, 12], reading: "book", artwork: <ShuffleCover /> },
  [previews.creationBook.id]: { ages: [3, 10], reading: "book", artwork: <CreationBookCover /> },
  [previews.homes.id]: { ages: [3, 6], reading: "picture", artwork: <HomesCover /> },
  [previews.ark.id]: { ages: [3, 6], reading: "picture", artwork: <ArkScene cover /> },
  [previews.rainbow.id]: { ages: [3, 6], reading: "picture", artwork: <RainbowCover /> },
  [previews.mend.id]: { ages: [3, 6], reading: "picture", artwork: <MendCover /> },
  [previews.nets.id]: { ages: [3, 6], reading: "picture", artwork: <NetsCover /> },
  [previews.mail.id]: { ages: [7, 12], reading: "book", artwork: <MailCover /> },
} as const;

const sections = [
  { title: "Play anytime", entries: Object.values(anytimeGames) },
  { title: "Play through the Bible", entries: Object.values(bibleStoryGames) },
].map(({ title, entries }) => ({
  title,
  games: entries.map(entry => ({ ...entry, ...cards[entry.id] })),
}));

function Cue({ reading }: { reading: ChildGame["reading"] }) {
  const picture = reading === "picture";
  return <span className="kids-cue" data-reading={reading} role="img"
    aria-label={picture ? "Little or no reading" : "Independent reading"}>
    {picture ? <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="3" width="20" height="18" rx="3" />
      <circle cx="8" cy="9" r="2" fill="currentColor" stroke="none" />
      <path d="m3 18 5-5 3 3 5-7 6 8" />
    </svg> : <NavigationIcon name="books" />}
  </span>;
}

const readingOptions = {
  all: "All Games",
  picture: "Picture Games",
  book: "Reading Games",
} as const satisfies Record<ReadingFilter, string>;

function Parents({ filter, onFilter }: { filter: ReadingFilter; onFilter: (value: ReadingFilter) => void }) {
  return <div className="kids-parent-body">
    <p>Children can play at their own pace, ask for a hint and try again as often as they like.</p>
    <div className="kids-filter" role="radiogroup" aria-label="Filter games by reading level">
      {(["all", "picture", "book"] as const).map(value => <label key={value}>
        <input type="radio" name="kids-reading" checked={filter === value} value={value}
          onChange={() => onFilter(value)} aria-label={readingOptions[value]} />
        <span>
          <strong>{readingOptions[value]}</strong>
          {value !== "all" && <small>{value === "picture" ? "Little or no reading" : "Independent reading"}</small>}
        </span>
        {value !== "all" && <Cue reading={value} />}
      </label>)}
    </div>
  </div>;
}

// Keep the reading filter during play and return, but start a fresh visit with all games.
export default function ChildrenPreview({ page }: { page: string }) {
  return <KidsSounds page={page}><Collection page={page} /></KidsSounds>;
}

const layoutKey = "shk.children.compactCards";

function Collection({ page }: { page: string }) {
  const [filter, setFilter] = useState<ReadingFilter>("all");
  const [expanded, setExpanded] = useState(false);
  const [compact, setCompact] = useState(() => {
    try { return localStorage.getItem(layoutKey) === "on"; }
    catch { return false; }
  });

  function toggleCompact() {
    setCompact(!compact);
    try {
      if (compact) localStorage.removeItem(layoutKey);
      else localStorage.setItem(layoutKey, "on");
    } catch { /* The switch still works while browsing this collection. */ }
  }

  const grid = useRef<HTMLDivElement>(null);
  const origin = useRef<{ id: string; top: number } | null>(null);
  const inGame = page !== previews.children.id;
  const previous = useRef(page);

  useLayoutEffect(() => {
    const last = previous.current;
    previous.current = page;
    if (last === page) return;
    if (inGame) {
      document.querySelector<HTMLElement>("main .game-page h1")?.focus({ preventScroll: true });
      return;
    }
    const frame = requestAnimationFrame(() => {
      const saved = origin.current;
      const card = grid.current?.querySelector<HTMLAnchorElement>('[data-game="' + last + '"]');
      card?.focus({ preventScroll: true });
      if (saved?.id === last) window.scrollTo({ top: saved.top, behavior: "instant" });
      else card?.scrollIntoView({ block: "nearest" });
    });
    return () => cancelAnimationFrame(frame);
  }, [inGame, page]);

  if (page === previews.guess.id) return <GuessTheAnimal />;
  if (page === previews.memory.id) return <MemoryMatch />;
  if (page === previews.ark.id) return <ArkPairs />;
  if (page === previews.nets.id) return <FillTheNets />;
  if (page === previews.creationBook.id) return <CreationBook />;
  if (page === previews.homes.id) return <CreationHomes />;
  if (page === previews.light.id) return <WindowOfLight />;
  if (page === previews.pieces.id) return <PiecesOfLight />;
  if (page === previews.rainbow.id) return <RainbowOfPromise />;
  if (page === previews.dress.id) return <DressUp />;
  if (page === previews.joy.id) return <JoyfulNoise />;
  if (page === previews.satchel.id) return <WhoseSatchel />;
  if (page === previews.shuffle.id) return <StoryShuffle />;
  if (page === previews.mend.id) return <MendTheNet />;
  if (page === previews.mail.id) return <LettersOnTheMove />;
  const visible = sections.map(({ title, games }) => ({ title, games: forReading(games, filter) }))
    .filter(section => section.games.length);
  return <div className="kids-collection games-hub" data-content-width="standard">
    <title>Children’s Games | Seeking His Kingdom</title>
    <PageHeading parent={{ to: "/games", title: "Games" }} share={{ path: previews.children.url }}>{previews.children.name}</PageHeading>
    <div className="kids-parents">
      <button type="button" aria-expanded={expanded} aria-controls="kids-adults" onClick={() => setExpanded(!expanded)}>
        <NavigationIcon name="info" /> For parents <NavigationIcon name="chevron" />
      </button>
      <CompactCards compact={compact} onToggle={toggleCompact} />
      <SoundButton />
      {!expanded && filter !== "all" && <div className="kids-active-filter">
        <button type="button" onClick={() => setFilter("all")} aria-label={"Clear " + readingOptions[filter] + " filter"}>
          {readingOptions[filter]} <span aria-hidden="true">×</span>
        </button>
      </div>}
      <div id="kids-adults" hidden={!expanded}>
        <Parents filter={filter} onFilter={setFilter} />
      </div>
    </div>
    <div ref={grid}>
      {visible.map(({ title, games }) => <section key={title} className={compact ? "kids-shelf hub__group kids-compact" : "kids-shelf"}>
        <h2>{title}</h2>
        <ul className={compact ? undefined : "kids-grid"}>
          {games.map(game => <li key={game.id}>
            <Link to={game.url} data-game={game.id}
              onClick={() => { origin.current = { id: game.id, top: window.scrollY }; }}>
              {/* Keep the same illustration mounted when only its frame changes. */}
              <span className={compact ? "hub__artwork" : "kids-cover-wrap"} aria-hidden="true">
                <span className={compact ? "kids-thumbnail" : "kids-cover-wrap"}>{game.artwork}</span>
              </span>
              <Cue reading={game.reading} />
              {compact ? <>
                <span>{game.name}</span>
                <NavigationIcon name="arrow-right" />
              </> : <span className="kids-strip">{game.name}<span aria-hidden="true">▶</span></span>}
            </Link>
          </li>)}
        </ul>
      </section>)}
    </div>
    {!visible.length && <div className="kids-empty">
      <p role="status">No games match this filter yet.</p>
      <button type="button" onClick={() => setFilter("all")}>All Games</button>
    </div>}
  </div>;
}
