import { celebration } from "./kidsAudio";
import { useKidsSound } from "./KidsSounds";
import { useEffect, useRef, useState } from "react";
import { usePictureRounds } from "./usePictureRounds";
import { AnimalArt, ArkScene } from "./ArkArt";
import { animals, chooseAnimal, deal, showPair, type Mode, type Round } from "./arkRound";
import { ChildrenGame, GuideHand, ModeChoice, BoardCelebration, RoundBar, RoundEnd } from "./ChildrenGame";
import { Scenery } from "./SceneArt";
import { previews } from "./previews";
import "./ark.css";

const modes: Mode[] = ["Animal Cards", "Meadow"];
const sample = ["Lion", "Elephant", "Rabbit", "Rabbit", "Lion", "Elephant"] as const;

function picture(mode: Mode) {
  return <span className="ark-picture" aria-hidden="true">
    <ArkScene />
    <span className="ark-grid" data-mode={mode}>
      {sample.map((animal, i) => <span key={i} className="ark-spot"><AnimalArt animal={animal} /></span>)}
    </span>
  </span>;
}

function cue(round: Round, example: boolean) {
  if (example) return "Tap the two lions";
  if (round.hint) return round.selected === undefined ? "Tap both " + round.hint.toLowerCase() + "s" : "Tap the other " + round.hint.toLowerCase();
  if (round.mismatch) return "Different animals. Try again!";
  if (round.selected !== undefined) return "Find the other " + round.cards[round.selected]!.toLowerCase();
  const last = round.aboard.at(-1);
  return last ? last + "s aboard!" : "Tap two that match";
}

function Play({ mode, changeMode }: { mode: Mode; changeMode: () => void }) {
  const { play } = useKidsSound();
  const { panel, round, setRound, number, complete, last, finished, replay } = usePictureRounds<Round>(
    previous => deal(previous), board => board.aboard.length === animals.length,
  );
  const [example, setExample] = useState(true);
  const board = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // The example points at a real pair, never plays a move for the child.
    if (!example) return;
    const id = window.setTimeout(() => setExample(false), 4500);
    return () => window.clearTimeout(id);
  }, [example]);

  function focusAvailable() {
    requestAnimationFrame(() => board.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true }));
  }

  function pick(index: number) {
    const next = chooseAnimal(example ? { ...round, hint: "Lion" } : round, index);
    setExample(false);
    setRound(next);
    if (next.mismatch) play("retry");
    else if (next.aboard.length > round.aboard.length) {
      play(next.aboard.length === animals.length ? celebration(last) : "pop");
    }
    if (next.aboard.length > round.aboard.length && next.aboard.length < animals.length) focusAvailable();
  }

  function hint() {
    setExample(false);
    setRound(showPair(round));
  }

  return <div className="ark-round kids-session kids-scene" ref={panel} data-finished={finished}>
    {!finished && <RoundBar number={number} complete={complete} hint={complete ? undefined : hint} />}
    <div className="ark-picture" data-board="" ref={board}>
      <Scenery setting="meadow" aboard={round.aboard} />
      <ArkScene aboard={round.aboard} />
      {!complete && <div className="ark-grid" data-mode={mode} role="group" aria-label={mode}>
        {round.cards.map((animal, i) => {
          if (round.aboard.includes(animal)) return <span key={i} className="ark-spot ark-empty" />;
          const selected = round.selected === i;
          const missed = round.mismatch?.includes(i);
          const guide = animal === (example ? "Lion" : round.hint) && !selected;
          const second = example && round.cards.indexOf(animal) !== i;
          return <button className="ark-spot" key={i} type="button"
            aria-label={animal + ", " + (i+1) + (guide ? ", hint" : "")}
            aria-pressed={selected} data-missed={missed || undefined}
            data-guide={guide ? (second ? "second" : "first") : undefined}
            onClick={() => pick(i)}>
            <AnimalArt animal={animal} />
            {guide && <GuideHand />}
            {(selected || missed) && <span className="ark-marker" aria-hidden="true">{selected ? "✓" : "↺"}</span>}
          </button>;
        })}
      </div>}
      {complete && !finished && <BoardCelebration message="All aboard!" />}
    </div>
    {finished ? <RoundEnd message="All aboard!" changeMode={changeMode} replay={replay} /> :
      <div className="kids-caption" aria-live="polite" aria-atomic="true">
        {!complete ? cue(round, example) : last ? "Three trips complete!" : "More animals are coming!"}
      </div>}
  </div>;
}

export function ArkPairs() {
  const [mode, setMode] = useState<Mode | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  function switchTo(next: Mode | null) {
    setMode(next);
    if (next === null) requestAnimationFrame(() => {
      const el = panel.current;
      el?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
      if (el && el.getBoundingClientRect().bottom > window.innerHeight - 60) {
        el.closest(".kids-play")?.scrollIntoView({ block: "start" });
      }
    });
  }
  return <ChildrenGame title={previews.ark.name}
    help={<>
      <p>Tap an animal, then tap its twin. Each pair will peek out of a window on the ark.</p>
      <p>Tap the same animal to let it go. If two animals are different, try again or choose Hint to see a pair.</p>
      <p>Three sets of animals take turns boarding. A new set appears on its own. Tap the arrow beside the game controller to leave at any time.</p>
    </>}
    parentReading="Genesis 7:9"
    parentNote={<p>Your child matches three pairs of animals as they board Noah’s ark. The pictures let children explore the story before they can read.</p>}>
    <div ref={panel}>
      {mode === null ? <ModeChoice modes={modes} picture={picture} onChoose={switchTo} /> :
        <Play mode={mode} changeMode={() => switchTo(null)} />}
    </div>
  </ChildrenGame>;
}
