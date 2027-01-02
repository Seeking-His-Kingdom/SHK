import { celebration } from "./kidsAudio";
import { useKidsSound } from "./KidsSounds";
import { useEffect, useRef, useState } from "react";
import { usePictureRounds } from "./usePictureRounds";
import { AnimalArt, ArkScene } from "./ArkArt";
import { pairsPerTrip, chooseAnimal, deal, showPair, type Round } from "./arkRound";
import { ChildrenGame, useChildrenSession, GuideHand, BoardCelebration, RoundBar, RoundEnd } from "./ChildrenGame";
import { Scenery } from "./SceneArt";
import { previews } from "./previews";
import "./ark.css";

function plural(animal: Round["cards"][number]) {
  return animal === "Brachiosaurus" ? "Brachiosauruses" : animal + "s";
}

function cue(round: Round, example: boolean) {
  if (example) return "Tap the two " + plural(round.cards[0]!).toLowerCase();
  if (round.hint) return round.selected === undefined ? "Tap both " + plural(round.hint).toLowerCase() : "Tap the other " + round.hint.toLowerCase();
  if (round.mismatch) return "Different animals. Try again!";
  if (round.selected !== undefined) return "Find the other " + round.cards[round.selected]!.toLowerCase();
  const last = round.aboard.at(-1);
  return last ? plural(last) + " aboard!" : "Tap two that match";
}

function Play() {
  const { play } = useKidsSound();
  const { panel, round, setRound, number, complete, last, finished, replay } = usePictureRounds<Round>(
    (previous, earlier) => deal(previous, Math.random, earlier), board => board.aboard.length === pairsPerTrip,
    { keepHeadingOnOpen: true },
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
    const next = chooseAnimal(example ? { ...round, hint: round.cards[0] } : round, index);
    setExample(false);
    setRound(next);
    if (next.mismatch) play("retry");
    else if (next.aboard.length > round.aboard.length) {
      play(next.aboard.length === pairsPerTrip ? celebration(last) : "pop");
    }
    if (next.aboard.length > round.aboard.length && next.aboard.length < pairsPerTrip) focusAvailable();
  }

  function hint() {
    setExample(false);
    setRound(showPair(round));
  }

  useChildrenSession(number > 1 || !!round.aboard.length || round.selected !== undefined || !!round.mismatch, () => {
    replay();
    setExample(true);
  });
  return <div className="ark-round kids-session kids-scene" ref={panel} data-finished={finished}>
    {!finished && <RoundBar number={number} complete={complete} hint={complete ? undefined : hint} />}
    <div className="ark-picture" data-board="" ref={board}>
      <Scenery setting="meadow" aboard={round.aboard} />
      <ArkScene aboard={round.aboard} />
      {!complete && <div className="ark-grid" role="group" aria-label="Meadow">
        {round.cards.map((animal, i) => {
          if (round.aboard.includes(animal)) return <span key={i} className="ark-spot ark-empty" />;
          const selected = round.selected === i;
          const missed = round.mismatch?.includes(i);
          const guide = animal === (example ? round.cards[0] : round.hint) && !selected;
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
    {finished ? <RoundEnd message="All aboard!" replay={replay} /> :
      <div className="kids-caption" aria-live="polite" aria-atomic="true">
        {!complete ? cue(round, example) : last ? "Three trips complete!" : "More animals are coming!"}
      </div>}
  </div>;
}

export function ArkPairs() {
  return <ChildrenGame title={previews.ark.name}
    help={<>
      <p>Tap an animal, then tap its twin. Each pair will peek out of a window on the ark.</p>
      <p>Tap the same animal to let it go. If two animals are different, try again or choose Hint to see a pair.</p>
      <p>Three sets of animals take turns boarding. A new set appears on its own. Tap the arrow beside the game controller to leave at any time.</p>
    </>}
    parentReading="Genesis 7:9"
    parentNote={<p>Your child matches three pairs of animals as they board Noah’s ark. The pictures let children explore the story before they can read.</p>}>
    <Play />
  </ChildrenGame>;
}
