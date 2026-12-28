import { KidsSounds, SoundButton } from "./KidsSounds";
import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { PageHeading } from "../shared/PageHeading";
import { NavigationIcon } from "../shared/NavigationIcon";
import { MendTheNet } from "./MendTheNet";
import { MendCover } from "./MendArt";
import { LettersOnTheMove } from "./LettersOnTheMove";
import { MailCover } from "./MailArt";
import { ShuffleCover, StoryShuffle } from "./StoryShuffleGame";
import { SatchelCover, WhoseSatchel } from "./WhoseSatchel";
import { readerAges } from "./satchelRound";
import { DressUp } from "./DressUpGame";
import { DressCover } from "./DressArt";
import { JoyCover } from "./JoyArt";
import { JoyfulNoise } from "./JoyfulNoise";
import { RainbowCover, RainbowOfPromise } from "./RainbowOfPromise";
import { WindowOfLight, WindowCover } from "./WindowOfLight";
import { CreationHomes, HomesCover } from "./CreationHomes";
import { FillTheNets, NetsCover } from "./FillTheNets";
import { ArkPairs } from "./ArkPairs";
import { ArkScene } from "./ArkArt";
import { type ChildGame, forAge, suggestedAges } from "./children";
import { anytimeGames, bibleStoryGames, previews } from "./previews";
import "./children.css";
import "./scene.css";

const cards = {
  [previews.joy.id]: { ages: [3, 6], reading: "picture", artwork: <JoyCover /> },
  [previews.light.id]: { ages: [3, 6], reading: "picture", artwork: <WindowCover /> },
  [previews.dress.id]: { ages: [3, 10], reading: "picture", artwork: <DressCover /> },
  [previews.satchel.id]: { ages: readerAges, reading: "book", artwork: <SatchelCover /> },
  [previews.shuffle.id]: { ages: [7, 12], reading: "book", artwork: <ShuffleCover /> },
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

function Parents({ age, onAge }: { age: number | null; onAge: (age: number | null) => void }) {
  return <div className="kids-parent-body">
    <p>Children can play at their own pace, ask for a hint and try again as often as they like.
      Pick an age to see suggestions, or let your child choose a picture.</p>
    <div className="kids-key">
      <span><Cue reading="picture" />Little or no reading</span>
      <span><Cue reading="book" />Independent reading</span>
    </div>
    <div className="kids-filter">
      <label>Suggested age
        <select value={age ?? ""} onChange={e => onAge(Number(e.target.value) || null)}>
          <option value="">All ages</option>
          {suggestedAges.map(age => <option key={age} value={age}>{age}</option>)}
        </select>
      </label>
      <button type="button" onClick={() => onAge(null)}>Show All</button>
    </div>
  </div>;
}

// Both views live on the local Games route. Retain collection context in this
// component only, so a fresh visit never needs a profile or a stored age.
export default function ChildrenPreview({ page }: { page: string }) {
  return <KidsSounds page={page}><Collection page={page} /></KidsSounds>;
}

function Collection({ page }: { page: string }) {
  const [age, setAge] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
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

  if (page === previews.ark.id) return <ArkPairs />;
  if (page === previews.nets.id) return <FillTheNets />;
  if (page === previews.homes.id) return <CreationHomes />;
  if (page === previews.light.id) return <WindowOfLight />;
  if (page === previews.rainbow.id) return <RainbowOfPromise />;
  if (page === previews.dress.id) return <DressUp />;
  if (page === previews.joy.id) return <JoyfulNoise />;
  if (page === previews.satchel.id) return <WhoseSatchel />;
  if (page === previews.shuffle.id) return <StoryShuffle />;
  if (page === previews.mend.id) return <MendTheNet />;
  if (page === previews.mail.id) return <LettersOnTheMove />;
  const visible = sections.map(({ title, games }) => ({ title, games: forAge(games, age) }))
    .filter(section => section.games.length);
  return <div className="kids-collection games-hub" data-content-width="standard">
    <title>Children’s Games | Seeking His Kingdom</title>
    <PageHeading parent={{ to: "/games", title: "Games" }}>{previews.children.name}</PageHeading>
    <div className="kids-parents">
      <button type="button" aria-expanded={expanded} aria-controls="kids-adults" onClick={() => setExpanded(!expanded)}>
        <NavigationIcon name="info" /> For parents <NavigationIcon name="chevron" />
      </button>
      <SoundButton />
      <div id="kids-adults" hidden={!expanded}>
        <Parents age={age} onAge={setAge} />
      </div>
    </div>
    <div ref={grid}>
      {visible.map(({ title, games }) => <section key={title} className="kids-shelf">
        <h2>{title}</h2>
        <div className="kids-grid">
          {games.map(game => <Link to={game.url} key={game.id} data-game={game.id}
            onClick={() => { origin.current = { id: game.id, top: window.scrollY }; }}>
            {game.artwork}
            <Cue reading={game.reading} />
            <span className="kids-strip">{game.name}<span aria-hidden="true">▶</span></span>
          </Link>)}
        </div>
      </section>)}
    </div>
    {!visible.length && <div className="kids-empty">
      <p role="status">No games for this age yet.</p>
      <button type="button" onClick={() => setAge(null)}>Show All</button>
    </div>}
  </div>;
}
