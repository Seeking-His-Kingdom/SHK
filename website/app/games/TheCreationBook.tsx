import { useRef, useState } from "react";
import { NavigationIcon } from "../shared/NavigationIcon";
import { ChildrenGame, useChildrenSession, GuideHand, ParentReading } from "./ChildrenGame";
import { CreatureArt } from "./CreationArt";
import { CreationScene } from "./CreationBookArt";
import { useKidsSound } from "./KidsSounds";
import { animalsIn, days, opening, read, spread, type Picture } from "./creationDays";
import type { Habitat } from "./homesRound";
import { previews } from "./previews";
import "./creation-book.css";

export function CreationBookCover() {
  return <CreationScene pictures={spread({ page: 5, progress: Infinity }).pictures} daylight/>;
}

function Gallery({ habitats }: { habitats: readonly Habitat[] }) {
  const [home, setHome] = useState(habitats[0]!);
  const [index, setIndex] = useState(0);
  const animals = animalsIn(home);
  const { play } = useKidsSound();
  return <div className="genesis-gallery" data-home={home}>
    <div className="genesis-feature" aria-live="polite">
      <CreatureArt animal={animals[index]!}/>
      <strong>{animals[index]}</strong>
    </div>
    <div className="genesis-picker">
      {habitats.length > 1 && <div className="kids-modes">
        {habitats.map(h => <button type="button" key={h} aria-pressed={home === h}
          onClick={() => { setHome(h); setIndex(0); play("paint"); }}>{h}</button>)}
      </div>}
      <div className="genesis-animals">
        {animals.map((animal, i) => <button type="button" key={animal} aria-label={animal} aria-pressed={index === i}
          onClick={() => { setIndex(i); play("pop"); }}>
          <CreatureArt animal={animal}/>
        </button>)}
      </div>
    </div>
  </div>;
}

export function CreationBook() {
  const [reading, setReading] = useState(opening);
  const [inGallery, setInGallery] = useState(false);
  const { day, pictures, description, count, complete, last, gallery } = spread(reading);
  const { play } = useKidsSound();
  const activeButton = useRef<HTMLButtonElement>(null);
  const { page } = reading;

  function act(action: Picture | "back" | "forward") {
    const next = read(reading, action);
    if (reading === next) return;
    const turning = action === "back" || action === "forward";
    const done = spread(next).complete;
    setReading(next);
    play(turning ? "paint" : done ? (last ? "finish" : "round") : "pop");
    if (document.activeElement?.matches(":focus-visible")) {
      requestAnimationFrame(() => activeButton.current?.focus({ preventScroll: true }));
    }
  }

  useChildrenSession(inGallery ? 2 : Number(reading.progress > 0), level => {
    setInGallery(false);
    if (!level) setReading(opening);
  }, last && complete ? "idle" : undefined);
  return <ChildrenGame title={previews.creationBook.name}
    backToBook={inGallery ? () => setInGallery(false) : undefined}
    help={<p>Tap the gold words and watch the picture grow. When the arrow turns gold, tap it to turn the page. On Days 5 and 6, you can explore the animals after finishing the page.</p>}
    parentNote={<p>Read the story aloud and let your child tap each gold line. These are short retellings. Tap a Genesis reference for the Bible in Basic English. The sunset is a way to picture rest. The animal galleries group examples by habitat, including all fliers under Sky.</p>}>
    <div className="genesis-book">
      <div className="kids-bar genesis-bar">
        <strong aria-live="polite">{inGallery ? page === 4 ? "Sea & Sky" : "Land" : "Day " + (page + 1)}</strong>
        {gallery && <button type="button" onClick={() => { setInGallery(!inGallery); play("paint"); }}>
          {inGallery ? <><NavigationIcon name="bible"/>Book</> : <>
            <svg viewBox="0 0 28 28" aria-hidden="true" fill="currentColor">
              <ellipse cx="4" cy="11" rx="3" ry="4"/><ellipse cx="10" cy="6" rx="3" ry="4"/>
              <ellipse cx="18" cy="6" rx="3" ry="4"/><ellipse cx="24" cy="11" rx="3" ry="4"/>
              <path d="M9 15Q14 8 19 15C29 25 21 28 14 24C7 28-1 25 9 15"/>
            </svg>Animals
          </>}
        </button>}
      </div>
      {inGallery && gallery ? <Gallery habitats={gallery}/> : <div className="genesis-spread">
        <div className="genesis-picture" role="img" aria-live="polite" aria-label={description}>
          <CreationScene pictures={pictures} daylight={page >= 4}/>
        </div>
        <div className="genesis-page">
          <h2>{day.title}</h2>
          <div className="genesis-story">
            {day.intro && <p>{day.intro}</p>}
            {days[page]!.actions.map(([key, words], i) =>
              <button type="button" key={key} disabled={count !== i} data-done={i < count}
                ref={count === i ? activeButton : undefined}
                onClick={() => act(key)}>
                {count === i ? <GuideHand/> : i < count && <span aria-hidden="true">✓</span>}
                {words}
              </button>)}
            {day.closing && <p>{day.closing}</p>}
          </div>
          <ParentReading source={day.reference}/>
          <div className="genesis-turn" role="group" aria-label="Turn the page">
            <button type="button" disabled={!page} aria-label="Previous day" onClick={() => act("back")}>
              <NavigationIcon name="chevron"/>
            </button>
            <span className="genesis-progress" aria-label={"Day "+(page+1)+" of "+days.length} role="img">
              {days.map(({title},i) => <span key={title} aria-current={page === i ? "page" : undefined}
                data-done={i < page || (i === page && complete)}>{i+1}</span>)}
            </span>
            <button type="button" disabled={!complete} ref={complete ? activeButton : undefined}
              aria-label={last ? "Read again" : "Next day"} title={last ? "Read again" : "Next day"}
              onClick={() => act("forward")}>
              {last ? <span aria-hidden="true">↻</span> : <NavigationIcon name="chevron"/>}
            </button>
          </div>
        </div>
      </div>}
    </div>
  </ChildrenGame>;
}
