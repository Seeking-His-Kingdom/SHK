import { reviewGames, reviewImage } from "./reviewGames.ts";
import staged from "../../staging-assets/games/shuffle.v1.json" with { type: "json" };
import { useLayoutEffect, useRef, useState } from "react";
import { ChildrenGame, useChildrenSession, ParentReading, RoundBar, RoundEnd, ShuffleStories } from "./ChildrenGame";
import { boardsPerGame } from "./children";
import { useKidsSound } from "./KidsSounds";
import { celebration } from "./kidsAudio";
import { previews } from "./previews";
import { advance, changeStory, choose, complete, opening, storyCatalog, undo, type StoryPreview } from "./shuffleRound";
import { StoryArt } from "./StoryArt";
import "./story-shuffle.css";

async function localStories() {
  const files = import.meta.glob<StoryPreview>("../../local-preview/shuffle.v1.json", { import: "default" });
  return Object.values(files)[0]?.();
}

const local = import.meta.env?.DEV ? await localStories() : undefined;
const stories = storyCatalog(local ?? (reviewGames ? staged as unknown as StoryPreview : undefined));

export function StoryShuffle() {
  const [board, setBoard] = useState(() => opening(Math.random, stories));
  const { play, stop } = useKidsSound();
  const [mix, setMix] = useState(true);
  const { count, story, missed, hint, deck, finished } = board;
  const solved = complete(board);
  const number = finished.length + 1;
  const last = number === boardsPerGame;
  const panel = useRef<HTMLDivElement>(null);
  const move = useRef<"heading" | "card" | "hint" | null>(null);
  const pickable = !count;
  const title = <span>{story.title} <span aria-hidden="true">▾</span></span>;
  const message = solved ? "You put the story in order!" :
    hint ? "Try the picture with the star." :
    missed !== undefined ? "That comes later. Try again!" :
    count ? "What happens next?" : "Tap what happens first.";

  useLayoutEffect(() => {
    const point = move.current;
    move.current = null;
    if (!point || !panel.current) return;
    const selector = point === "heading" ? (solved ? "h2" : "select") :
      point === "hint" ? "[data-mark=hint]" : ".story-card:enabled";
    const target = panel.current.querySelector<HTMLElement>(selector);
    target?.focus({ preventScroll: true });
    (point === "heading" ? panel.current : target)?.scrollIntoView({
      block: point === "heading" ? "start" : "nearest", behavior: "instant",
    });
  }, [board, solved]);

  function tap(index: number, keyboard: boolean) {
    const next = choose(board, index);
    if (next === board) return;
    if (complete(next)) move.current = "heading";
    else if (keyboard && next.count > count) move.current = "card";
    play(complete(next) ? celebration(last) : next.count === count ? "retry" : "pop");
    setBoard(next);
  }

  function nextStory() {
    stop();
    move.current = "heading";
    setBoard(advance(board, last, mix));
  }

  useChildrenSession(number > 1 || count > 0 || missed !== undefined, () => setBoard(opening(Math.random, stories)), last && solved ? "idle" : undefined);
  return <ChildrenGame title={previews.shuffle.name}
    help={<>
      <p>Read the captions and tap the picture that shows what happened first. Keep choosing what came next. A number marks each scene you find.</p>
      <p>If you get ahead of the story, try again. Hint puts a star on the next picture. Undo takes back the last number.</p>
      <p>Before your first correct pick, tap the story title to choose a different story. Finish three stories to complete a game.</p>
    </>}
    parentNote={<>
      <p>These Bible stories are for independent readers. Some include difficult events, such as betrayal, death and the crucifixion. You can choose a story to read together at the start of each round.</p>
      <p>The captions are short retellings and the pictures are imagined. When the pictures line up, use the references to explore the Bible account together.</p>
      <p>There’s no time limit. Ask your child to tell the story back in their own words before you go on.</p>
      <ShuffleStories checked={mix} onChange={setMix} />
    </>}>
    <div className="story-shuffle kids-session" ref={panel}>
      <RoundBar number={number} complete={solved} hint={solved ? undefined : () => {
        move.current = "hint";
        setBoard({ ...board, hint: true, missed: undefined });
      }} />
      {pickable ? <label className="story-picker">
        {title}
        <select aria-label="Choose a story" value={story.id}
          onChange={e => setBoard(changeStory(board, e.target.value))}>
          {stories.filter(s => !finished.includes(s)).map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
      </label> : <h2 tabIndex={-1}>{title}</h2>}
      <div className="story-prompt">
        <div role="status" aria-atomic="true">
          <strong>{solved ? "✓" : count + " / " + deck.length}</strong> {message}
        </div>
        {!solved && <button type="button" disabled={!count} onClick={e => {
          if (e.detail === 0) move.current = "card";
          setBoard(undo(board));
        }}><span aria-hidden="true">↶</span> Undo</button>}
      </div>
      <div className="story-cards" role="group" aria-label={solved ? "Story in order" : "Shuffled pictures"}>
        {(solved ? story.scenes.map((_, i) => i) : deck).map(i => {
          const [art, caption, ref] = story.scenes[i]!;
          const key = typeof art === "string" ? art : art.image;
          const placed = i < count;
          const mark = placed ? "done" : hint && i === count ? "hint" : missed === i ? "retry" : undefined;
          const content = <>
            <span className="story-picture">
              {typeof art === "string" ? <StoryArt scene={art}/> :
                <img className="story-art" src={reviewImage(art.image, !!local)} width="600" height="360"
                  alt={solved ? art.description : ""} draggable={false} />}
              {mark && <b aria-hidden="true">{placed ? i + 1 : mark === "hint" ? "★" : "↺"}</b>}
            </span>
            <span className="story-text">{caption}</span>
          </>;
          return solved ? <div className="story-card" key={key} data-mark="done">
            <div className="story-scene">{content}</div>
            <ParentReading source={ref} label={"See Scripture for scene " + (i + 1) + ","} />
          </div> :
            <button className="story-card" type="button" key={key} data-mark={mark} disabled={placed}
              aria-description={typeof art === "string" ? undefined : art.description}
              aria-label={(placed ? "Scene " + (i + 1) + ". " : mark === "hint" ? "Next picture. " :
                mark === "retry" ? "Later in the story. " : "") + caption}
              onClick={e => tap(i, e.detail === 0)}>{content}</button>;
        })}
      </div>
      {solved && (last ? <RoundEnd message="Three stories complete!" replay={nextStory} /> :
        <div className="kids-actions">
          <button className="kids-gold" type="button" onClick={nextStory}>Next story <span aria-hidden="true">→</span></button>
        </div>)}
    </div>
  </ChildrenGame>;
}
