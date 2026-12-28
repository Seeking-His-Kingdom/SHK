import { useLayoutEffect, useRef, useState } from "react";
import { ChildrenGame, ParentReading, RoundBar, RoundEnd, ShuffleStories } from "./ChildrenGame";
import { boardsPerGame } from "./children";
import { useKidsSound } from "./KidsSounds";
import { celebration } from "./kidsAudio";
import { previews } from "./previews";
import { firstSatchel, guess, nextSatchel, stories, type Person } from "./satchelRound";
import { ObjectArt, Valley } from "./SatchelArt";
import "./satchel.css";

export function SatchelCover() {
  return <span className="satchel-scene satchel-cover" aria-hidden="true">
    <Valley />
    {stories.David.clues.map(([item]) =>
      <span className="satchel-object" key={item}><ObjectArt item={item} /></span>)}
  </span>;
}

export function WhoseSatchel() {
  const [board, setBoard] = useState(firstSatchel);
  const { play, stop } = useKidsSound();
  const [mix, setMix] = useState(true);
  const { person, choices, clue, hint, missed, solved } = board;
  const story = stories[person];
  const [item, prompt] = story.clues[clue]!;
  const number = board.played.length;
  const last = number === boardsPerGame;
  const panel = useRef<HTMLDivElement>(null);
  const [extra, setExtra] = useState(false);
  const moveFocus = useRef(false);

  useLayoutEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    const el = panel.current;
    if (!el) return;
    el.querySelector<HTMLElement>(solved ? "h2" : ".satchel-object")?.focus({ preventScroll: true });
    el.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [number, solved]);

  function inspect(index: number) {
    setExtra(false);
    setBoard({ ...board, clue: index, missed: undefined });
  }

  function choose(name: Person) {
    const result = guess(board, name);
    if (result === board) return;
    moveFocus.current = result.solved;
    play(result.solved ? celebration(last) : "retry");
    setBoard(result);
  }

  function advance() {
    stop();
    moveFocus.current = true;
    setExtra(false);
    setBoard(nextSatchel(board, last, mix));
  }

  return <ChildrenGame title={previews.satchel.name}
    help={<>
      <p>Three objects tell one person’s story. Tap a picture to read its clue. You can also use the arrows or tap the bag.</p>
      <p>Choose a name when you’re ready. If you’re unsure, tap Hint for an extra clue. You can try as often as you like.</p>
      <p>After each answer, see how the objects fit together. Choose Next satchel when you’re ready to go on.</p>
    </>}
    parentNote={<>
      <p>This game is for independent readers. Try reading the clues aloud together and asking which object helped most.</p>
      <p>The bag is make-believe. Its pictures bring together moments from a person’s life. The clues are retellings in our own words. Bible references appear with each answer.</p>
      <p>Take as long as you like with each of the three satchels. Play Again gives you three different stories.</p>
      <ShuffleStories checked={mix} onChange={setMix} />
    </>}>
    <div className="satchel kids-session" ref={panel}>
      <RoundBar number={number} complete={solved} hint={solved ? undefined :
        () => {
          setExtra(!extra);
          setBoard({ ...board, hint: true, missed: undefined });
        }} />
      {solved ? <>
        <div className="satchel-story">
          <h2 tabIndex={-1}><span aria-hidden="true">✦</span> It’s {person}! <span aria-hidden="true">✦</span></h2>
          <ul>
            {story.clues.map(([name, , detail, ref]) =>
              <li key={name}>
                <ObjectArt item={name} />
                <div>{detail}</div>
                <ParentReading source={ref} label={"See Scripture for " + name + ","} />
              </li>)}
          </ul>
          {hint && <p>Extra clue <ParentReading source={story.hintRef} label="See Scripture for the extra clue," /></p>}
        </div>
        {last ? <RoundEnd message="Three satchels solved!" replay={advance} /> :
          <div className="kids-actions">
            <button type="button" className="kids-gold" onClick={advance}>Next satchel <span aria-hidden="true">→</span></button>
          </div>}
      </> : <>
        <div className="satchel-scene" role="group" aria-label="Tap an object to read its clue">
          <Valley />
          {story.clues.map(([name], index) =>
            <button key={name} type="button" className="satchel-object" aria-pressed={!extra && clue === index}
              aria-label={"Clue " + (index + 1) + ", " + name} onClick={() => inspect(index)}>
              <ObjectArt item={name} />
            </button>)}
          <button type="button" className="satchel-bag" aria-label="Look in the satchel for the next clue"
            onClick={() => inspect((clue + 1) % story.clues.length)} />
        </div>
        <div className="satchel-clue">
          <button type="button" aria-label="Previous clue" onClick={() => inspect((clue + 2) % 3)}>‹</button>
          <div aria-live="polite" aria-atomic="true">
            <strong>{extra ? "Extra clue" : "Clue " + (clue + 1) + " · " + item}</strong>
            <p>{extra ? story.hint : prompt}</p>
          </div>
          <button type="button" aria-label="Next clue" onClick={() => inspect((clue + 1) % 3)}>›</button>
        </div>
        <h2 aria-live="polite">{missed ? "Try again!" : "Who am I?"}</h2>
        <div className="satchel-answers">
          {choices.map(name =>
            <button type="button" key={name} data-retry={missed === name} onClick={() => choose(name)}>
              {name}{missed === name && <span aria-hidden="true"> ↺</span>}
            </button>)}
        </div>
      </>}
    </div>
  </ChildrenGame>;
}
