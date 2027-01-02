import { reviewGames, reviewImage } from "./reviewGames.ts";
import staged from "../../staging-assets/games/satchel.v1.json" with { type: "json" };
import { useLayoutEffect, useRef, useState } from "react";
import { ChildrenGame, useChildrenSession, ParentReading, RoundBar, RoundEnd, ShuffleStories } from "./ChildrenGame";
import { boardsPerGame } from "./children";
import { useKidsSound } from "./KidsSounds";
import { celebration } from "./kidsAudio";
import { previews } from "./previews";
import { guess, satchelGame, type SatchelClue, type SatchelPreview } from "./satchelRound";
import { AnimalArt } from "./ArkArt";
import { ObjectArt, Valley } from "./SatchelArt";
import "./satchel.css";

async function localSatchels() {
  const files = import.meta.glob<SatchelPreview>("../../local-preview/satchel.v1.json", { import: "default" });
  return Object.values(files)[0]?.();
}

const local = import.meta.env?.DEV ? await localSatchels() : undefined;
const { firstSatchel, nextSatchel } = satchelGame(local ?? (reviewGames ? staged as SatchelPreview : undefined));

function ClueArt({ clue }: { clue: SatchelClue }) {
  if ("image" in clue) {
    return <img className="satchel-art" src={reviewImage(clue.image, !!local)} alt="" draggable={false} />;
  }
  if (clue.item === "Lion") return <span className="satchel-art"><AnimalArt animal="Lion" /></span>;
  return <ObjectArt item={clue.item} />;
}

export function WhoseSatchel() {
  const [board, setBoard] = useState(firstSatchel);
  const { play, stop } = useKidsSound();
  const [mix, setMix] = useState(true);
  const { person, choices, clues, clue, missed, solved } = board;
  const { label: item, prompt } = clues[clue]!;
  const number = board.played.length;
  const last = number === boardsPerGame;
  const panel = useRef<HTMLDivElement>(null);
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
    setBoard({ ...board, clue: index, missed: undefined });
  }

  function choose(name: string) {
    const result = guess(board, name);
    if (result === board) return;
    moveFocus.current = result.solved;
    play(result.solved ? celebration(last) : "retry");
    setBoard(result);
  }

  function advance() {
    stop();
    moveFocus.current = true;
    setBoard(nextSatchel(board, last, mix));
  }

  useChildrenSession(number > 1 || solved || clue > 0 || !!missed, () => setBoard(firstSatchel()), last && solved ? "idle" : undefined);
  return <ChildrenGame title={previews.satchel.name}
    help={<>
      <p>Three objects tell one person’s story. Tap a picture to read its clue. You can also use the arrows or tap the bag.</p>
      <p>Choose a name when you’re ready. You can try as often as you like.</p>
      <p>After each answer, see how the objects fit together. Choose Next satchel when you’re ready to go on.</p>
    </>}
    parentNote={<>
      <p>This game is for independent readers. Try reading the clues aloud together and asking which object helped most.</p>
      <p>The bag is make-believe. Its pictures bring together moments from a person’s life. The clues are retellings in our own words. Bible references appear with each answer.</p>
      <p>Take as long as you like with each of the three satchels. Play Again gives you three different stories.</p>
      <ShuffleStories checked={mix} onChange={setMix} />
    </>}>
    <div className="satchel kids-session" ref={panel}>
      <RoundBar number={number} complete={solved} />
      {solved ? <>
        <div className="satchel-story">
          <h2 tabIndex={-1}><span aria-hidden="true">✦</span> It’s {person}! <span aria-hidden="true">✦</span></h2>
          <ul>
            {clues.map(card =>
              <li key={card.label}>
                <ClueArt clue={card} />
                <div>{card.detail ?? card.prompt}</div>
                <ParentReading source={card.source} label={"See Scripture for " + card.label + ","} />
              </li>)}
          </ul>
        </div>
        {last ? <RoundEnd message="Three satchels solved!" replay={advance} /> :
          <div className="kids-actions">
            <button type="button" className="kids-gold" onClick={advance}>Next satchel <span aria-hidden="true">→</span></button>
          </div>}
      </> : <>
        <div className="satchel-scene" role="group" aria-label="Tap an object to read its clue">
          <Valley />
          {clues.map((card, index) =>
            <button key={card.label} type="button" className="satchel-object" aria-pressed={clue === index}
              aria-label={"Clue " + (index + 1) + ", " + card.label} aria-description={card.description}
              onClick={() => inspect(index)}>
              <ClueArt clue={card} />
            </button>)}
          <button type="button" className="satchel-bag" aria-label="Look in the satchel for the next clue"
            onClick={() => inspect((clue + 1) % clues.length)} />
        </div>
        <div className="satchel-clue">
          <button type="button" aria-label="Previous clue" onClick={() => inspect((clue + clues.length - 1) % clues.length)}>‹</button>
          <div aria-live="polite" aria-atomic="true">
            <strong>Clue {clue + 1} · {item}</strong>
            <p>{prompt}</p>
          </div>
          <button type="button" aria-label="Next clue" onClick={() => inspect((clue + 1) % clues.length)}>›</button>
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
