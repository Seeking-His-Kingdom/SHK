import { useEffect, useRef, useState } from "react";
import { ChildrenGame, useChildrenSession, GuideHand, ModeChoice, PictureBar, RoundEnd } from "./ChildrenGame";
import { CreatureArt } from "./CreationArt";
import { useKidsSound } from "./KidsSounds";
import { animalSets } from "./animalSets";
import { advance, guess, modes, questionsPerGame, startQuiz, type Mode, type Quiz } from "./guessAnimalRound";
import type { Creature } from "./homesRound";
import { previews } from "./previews";
import { useCelebrationDelay } from "./usePictureRounds";
import "./guess-animal.css";

function Habitat({ sea = false }: { sea?: boolean }) {
  return <svg className="guess-landscape" viewBox="0 0 360 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    {sea ? <>
      <path fill="#ffffff27" d="M31 0h28l111 200h-69ZM66 0h12l122 200h-19ZM240 0h40l-41 200h-65Z" />
      <g stroke="#d3ffff" strokeWidth="2" fill="#ffffff40">
        <circle cx="65" cy="64" r="11" /><circle cx="76" cy="39" r="5" />
        <circle cx="279" cy="115" r="8" /><circle cx="272" cy="94" r="4" /><circle cx="300" cy="53" r="13" />
      </g>
      <path fill="#18778d" d="M0 124Q45 110 130 172T360 100V200H0Z" />
      <path fill="#1b9996" d="M295 190Q286 129 334 76Q338 136 312 163Q341 131 360 136V200H278Q260 158 264 122Q287 142 295 190" />
      <path stroke="#ff927b" strokeWidth="12" fill="none" strokeLinecap="round" d="M61 190Q36 140 64 104M50 150Q25 150 24 126M55 166Q89 157 86 135" />
      <path fill="#ffe2a0" d="M0 177Q55 163 143 182T360 170V200H0Z" />
    </> : <>
      <circle fill="#ffed9a" cx="280" cy="47" r="30" />
      <path fill="#fffcf0" d="M3 58Q6 42 25 43C28 17 65 17 68 40Q98 35 101 58ZM252 75Q253 61 270 62Q279 39 303 55Q326 50 332 75Z" />
      <path fill="#67b997" d="M0 97Q74 66 186 150Q286 70 360 97V200H0Z" />
      <path fill="#b5d968" d="M0 131Q136 162 255 123Q304 106 360 116V200H0Z" />
      <path fill="#83c55f" d="M0 145Q87 132 212 168T360 143V200H0Z" />
      <path fill="#51a660" d="M0 174Q18 151 36 181Q49 169 74 200H0ZM360 154Q337 139 328 169Q307 144 300 181Q271 166 259 200H360Z" />
      {[36, 73, 281, 325].map((x,i) => <g key={x} transform={`translate(${x} ${i % 2 ? 164 : 183})`}>
        <path d="M0 0v14" stroke="#438448" strokeWidth="3" />
        {[0,60,120].map(angle => <ellipse key={angle} rx="3.5" ry="9" transform={`rotate(${angle})`} fill="#fffcde" />)}
        <circle r="3.5" fill="#ffad34" />
      </g>)}
    </>}
  </svg>;
}

function Animal({ name }: { name: Creature }) {
  return <span className="guess-animal"><CreatureArt animal={name} /></span>;
}

export function GuessAnimalCover() {
  return <span className="guess-scene guess-cover" aria-hidden="true">
    <Habitat />
    <Animal name="Giraffe" /><Animal name="Owl" /><Animal name="Zebra" />
    <span className="guess-bubble">?</span>
  </span>;
}

function sample(mode: Mode) {
  return <span className="guess-scene guess-sample" aria-hidden="true">
    <Habitat />
    {mode === "Pick the Picture" ? <>
      <span className="guess-label">Panda</span>
      <span className="guess-examples"><Animal name="Lion" /><Animal name="Panda" /><Animal name="Rabbit" /></span>
    </> : <>
      <Animal name="Owl" />
      <span className="guess-label">Owl</span>
    </>}
  </span>;
}

export function GuessTheAnimal() {
  const { play, stop } = useKidsSound();
  const [quiz, setQuiz] = useState<Quiz>();
  const [finished, setFinished] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const last = quiz?.number === questionsPerGame;
  const pictures = quiz?.mode === "Pick the Picture";
  const correct = quiz?.correct;
  const sea = quiz && animalSets.some(set => set.Sea === quiz.animal);

  useCelebrationDelay(!!correct && !finished, () => {
    if (last) setFinished(true);
    else setQuiz(current => current && advance(current));
  });

  const number = quiz?.number;
  useEffect(() => {
    if (!number || finished) return;
    const el = panel.current;
    if (document.activeElement === document.body || el?.contains(document.activeElement)) {
      el?.querySelector<HTMLElement>(".guess-question")?.focus({ preventScroll: true });
    }
    el?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [number, finished]);

  function start(mode: Mode) {
    stop();
    setFinished(false);
    setQuiz(startQuiz(mode, quiz));
  }

  function setup() {
    stop();
    setQuiz(undefined);
    setFinished(false);
    requestAnimationFrame(() => panel.current?.querySelector<HTMLButtonElement>(".kids-option")?.focus());
  }

  function choose(name: Creature) {
    if (!quiz || correct) return;
    const next = guess(quiz, name);
    setQuiz(next);
    play(next.correct ? last ? "finish" : "pop" : "retry");
  }

  const back = useChildrenSession(!!quiz, setup, finished ? "idle" : undefined);
  return <ChildrenGame title={previews.guess.name} backToSetup={quiz ? setup : undefined}
    help={<>
      <p>Pick the Picture shows a name. Tap the animal that goes with it.</p>
      <p>Pick the Name shows an animal. Tap its name.</p>
      <p>Try again as often as you like. Tap the light bulb for a hint. Find seven animals to finish.</p>
    </>}
    parentNote={<p>For a child who’s learning to read, start with Pick the Picture and read the name aloud. Then try Pick the Name together. Use Play Again twice to meet all 21 animals.</p>}>
    <div className="guess-game kids-session" ref={panel}>
      {!quiz ? <>
        <ModeChoice modes={modes} picture={sample} onChoose={start} />
      </> : finished ? <RoundEnd message="All seven!" replay={() => start(quiz.mode)} changeMode={setup}>
        <div className="guess-last"><Animal name={quiz.animal} /></div>
      </RoundEnd> : <>
        <PictureBar back={<button type="button" className="guess-back" onClick={back} title="Change Mode" aria-label="Change Mode">
          <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 8L5 16L13 24M5 16H26" />
          </svg>
        </button>} hint={correct ? undefined : () => setQuiz({ ...quiz, hint: true, missed: undefined })}>
          <span className="guess-progress" aria-label={`Animal ${quiz.number} of ${questionsPerGame}`}>
            {quiz.number} / {questionsPerGame}
          </span>
        </PictureBar>
        <div className="guess-board" data-pictures={pictures}>
          <div className="guess-scene guess-question" role="heading" aria-level={2} tabIndex={-1}
            aria-label={pictures ? "Find the " + quiz.animal.toLowerCase() : "What is this animal called?"} data-sea={!pictures && sea}>
            <Habitat sea={!pictures && sea} />
            {pictures ? <span className="guess-label"><small>Find the</small>{quiz.animal}</span> :
              <Animal name={quiz.animal} />}
          </div>
          <div className="guess-answers" role="group" aria-label={quiz.mode}>
            {quiz.choices.map(name => {
              const target = name === quiz.animal;
              const right = correct && target;
              const wrong = quiz.missed === name;
              return <button key={name} type="button" aria-label={name}
                data-result={right ? "right" : wrong ? "retry" : undefined}
                onClick={() => choose(name)} aria-disabled={!!correct}>
                {pictures ? <Animal name={name} /> : name}
                {quiz.hint && target && <GuideHand />}
                {(wrong || right) && <span className="guess-mark" aria-hidden="true">{right ? "✓" : "↻"}</span>}
              </button>;
            })}
          </div>
          <div className="guess-status" role="status" aria-label={quiz.hint && !quiz.missed ? "Hint: " + quiz.animal : undefined}>
            {correct ? "✓ " + quiz.animal : quiz.missed ? "Try again!" :
              quiz.hint ? "Follow the hand" : pictures ? "Tap the picture" : "What’s my name?"}
          </div>
        </div>
      </>}
    </div>
  </ChildrenGame>;
}
