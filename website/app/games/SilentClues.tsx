import { useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { CardModes, CardTurnPlay, useCardTurns } from "./CardTurnPlay";
import { useTimerSound } from "./useTimerSound";
import { relatedCards } from "./GameArt";
import { GamePage } from "./GamePage";
import { eligibleSubjects } from "./gameSubjects";
import { previews } from "./previews";
import { SubjectCategories } from "./SubjectCategories";
import { useCover } from "./useCover";
import { useGameFeedback } from "./useGameFeedback";
import { useGameSession } from "./useGameSession";

const activities = {
  charades: {
    performer: "actor",
    classic: "Act it out silently",
    reverse: "Act together silently",
    casualClassic: "One person acts silently while everyone else guesses. Share one score.",
    casualReverse: "One person guesses while everyone else acts silently. Share one score.",
    teamClassic: "Teams take turns. One player acts silently for their teammates to guess.",
    teamReverse: "Teams take turns. One player guesses while their teammates act silently.",
    instructions: <>
      <p>Act without speaking, making sounds or spelling out the answer. Guessers can call out their guesses.</p>
      <p><strong>Classic.</strong> One actor reads the card privately. Tap Hide subject, set the phone down and act it out. Mark Correct or Pass while the answer stays hidden.</p>
      <p><strong>Reverse.</strong> One guesser holds the phone facing out. An actor taps Show subject. Everyone else on the guesser’s side acts together. An actor marks each card.</p>
    </>,
  },
  drawing: {
    performer: "artist",
    classic: "Draw the subject",
    reverse: "Draw together",
    casualClassic: "One draws, everyone else guesses. Share one score.",
    casualReverse: "Everyone draws for one guesser. Share one score.",
    teamClassic: "Teams take turns. One draws, teammates guess.",
    teamReverse: "Teams take turns. One guesses, teammates draw.",
    instructions: <>
      <p>Get paper and pencils or a whiteboard and markers. Draw without speaking, acting or writing words, letters or numbers. Guessers can call out their guesses.</p>
      <p><strong>Classic.</strong> Only the artist looks at the card. Tap Hide subject, set the phone down and draw. Mark Correct or Pass while the answer stays hidden.</p>
      <p><strong>Reverse.</strong> One guesser holds the phone facing out. An artist taps Show subject. The other players on that side draw on separate sheets or share one board. An artist marks each card.</p>
      <p>Start a fresh sketch for each card. With the optional sketch timer, tap Show subject when you’re ready to start each drawing. Take as long as you need to prepare between sketches.</p>
    </>,
  },
};

export function SilentClues({ activity }: { activity: keyof typeof activities }) {
  const clues = activities[activity];
  const { search } = useLocation();
  const [reverse, setReverse] = useState(() => new URLSearchParams(search).get("mode") === "reverse");
  const [teams, setTeams] = useState(false);
  const [allowed, setAllowed] = useState(["People", "Things", "Events"]);
  const panel = useRef<HTMLElement>(null);
  const { feedback, tool } = useGameFeedback();
  const turns = useCardTurns(feedback, activity === "drawing" ? "sketch" : "turn");
  const { game, act } = turns;
  const clock = game?.clock;
  const sound = useTimerSound("warnings", clock?.duration ?? 60, clock?.deadline, clock?.seconds === 0);
  const leave = useGameSession(!!game, turns.reset, game?.stage === "finished" ? "idle" : undefined);

  function start() {
    const prompts = eligibleSubjects("passphrase", allowed).map(subject => subject.name);
    turns.start(prompts, teams, reverse ? "outward" : "private");
  }

  useCover(panel, () => { if (game?.stage === "showing") act("cover"); });
  const stage = game?.stage;
  useLayoutEffect(() => {
    if (stage && !document.querySelector("dialog[open]")) {
      panel.current?.querySelector("h2")?.focus({ preventScroll: stage === "hidden" });
    }
  }, [stage]);

  return <GamePage title={previews[activity].name} parent={{ title: "Group Games", to: "/games/group" }}
    related={relatedCards(activity)}
    instructions={<>
      {clues.instructions}
      {activity === "charades" && <p>Choose a number of cards or a time limit per turn. If you choose Time, show the first subject to start the clock. Act out as many cards as you can before time runs out.</p>}
      <p>Keep the same {clues.performer} or guesser for the whole turn. Correct earns a point. Pass uses a card without scoring. Hand the covered phone to the next player when the turn ends.</p>
    </>}
    help={<>
      <p><strong>Casual.</strong> Take turns and share one score. Finish after any turn to see how many cards you guessed together.</p>
      <p><strong>Two teams.</strong> Only the active team plays. After both teams have had a turn, play another round or finish. The higher score wins. You can also finish with a tie.</p>
      <p>Opening Help or switching away covers the card. In Classic, tap Show again for another look. In Reverse, face the screen away from the guesser before tapping Show subject.</p>
      {activity === "charades" && <p>In timed turns, the clock keeps running while cards are hidden or Help is open. When time runs out, the unfinished card earns no points. The next player starts with a fresh clock.</p>}
      {activity === "drawing" && <p>The sketch timer keeps running while the card is hidden or Help is open. If time runs out, that card earns no points. The next card stays covered until you’re ready.</p>}
      <p>Names adapted from <a href="https://doi.org/10.5281/zenodo.19539956">BibleData 1.0</a> by Brady Stephenson, with Dan Raby and Fernando Falci, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. SHK selected and shortened labels.</p>
    </>}>
    <section className="phrase" ref={panel} data-stage={game?.stage ?? "setup"}
      onClickCapture={turns.timed ? sound.unlock : undefined}>
      {tool}
      {turns.timed && sound.button}
      {game ? <CardTurnPlay game={game} act={act} leave={leave} replay={start}
        performer={clues.performer} instruction={reverse ? clues.reverse : clues.classic} /> : <>
        <CardModes reverse={reverse} setReverse={setReverse} />
        <h2 className="phrase-choose">Play style</h2>
        <div className="phrase-pair" role="group" aria-label="Play style">
          <button aria-pressed={!teams} onClick={() => setTeams(false)}>Casual</button>
          <button aria-pressed={teams} onClick={() => setTeams(true)}>Two teams</button>
        </div>
        <p>
          {activity === "drawing" && <><strong>Grab a pencil and paper or a whiteboard.</strong><br /></>}
          {teams ? (reverse ? clues.teamReverse : clues.teamClassic) : (reverse ? clues.casualReverse : clues.casualClassic)}
        </p>
        {turns.settings}
        <SubjectCategories selected={allowed} onChange={setAllowed} />
        {!allowed.length && <p role="status">Choose at least one category.</p>}
        <button className="phrase-main" disabled={!allowed.length} onClick={start}>Start game</button>
      </>}
    </section>
  </GamePage>;
}
