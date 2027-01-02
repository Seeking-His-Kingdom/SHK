import type { Progress } from "./gameNavigation";
import { useGameSession } from "./useGameSession";
import { SoundButton, useKidsSound } from "./KidsSounds";
import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router";
import { SeeScripture } from "../shared/SeeScripture";
import { GamePage, GameTool } from "./GamePage";
import { NavigationIcon } from "../shared/NavigationIcon";
import { boardsPerGame } from "./children";
import { previews } from "./previews";

export function useChildrenSession(active: boolean | number, home: (level: number) => void, progress?: Progress) {
  const { stop } = useKidsSound();
  return useGameSession(active, level => { stop(); home(level); }, progress);
}

const collection = { title: previews.children.name, to: previews.children.url };

interface Props {
  title: string;
  help: ReactNode;
  parentNote: ReactNode;
  parentReading?: string;
  backToPictures?: () => void;
  backToBook?: () => void;
  backToSetup?: () => void;
  children: ReactNode;
}

export function ChildrenGame({ title, help, parentNote, parentReading, backToPictures, backToSetup, backToBook, children }: Props) {
  const note = <>
    {parentNote}
    {parentReading && <p><ParentReading source={parentReading} /></p>}
  </>;
  const parent = backToBook ? { title: "Book", back: backToBook } :
    backToPictures ? { title: "Pictures", back: backToPictures } :
    backToSetup ? { title: "Setup", back: backToSetup } : collection;
  return <GamePage title={title} help={help} parentNote={note} parent={parent}
    shortcut={<Link className="kids-back" to={collection.to} aria-label="Back to Games" title="Back to Games">
      <NavigationIcon name="chevron" /><NavigationIcon name="gamepad" /><span>Games</span>
    </Link>}>
    <GameTool><SoundButton /></GameTool>
    <section className="kids-play" aria-label={title}>{children}</section>
  </GamePage>;
}

export function ShuffleStories({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return <label className="kids-parent-option">
    <input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} />
    Shuffle upcoming stories
  </label>;
}

export function ParentReading({ source, label }: { source: string; label?: string }) {
  return <SeeScripture source={source} label={label} edition="BBE" variant="compact" className="kids-reading">
    <NavigationIcon name="bible" />
    <span>{source.split(/(\S+–\S+)/u).map((part, i) =>
      part.includes("–") ? <span className="kids-range" key={i}>{part}</span> : part
    )} · BBE</span>
  </SeeScripture>;
}

export function RoundBar({ number, complete, hint }: {
  number: number; complete: boolean; hint?: () => void;
}) {
  return <PictureBar hint={hint}>
    <div className="kids-steps" role="img" aria-label={"Round " + number + " of " + boardsPerGame + (complete ? ", complete" : "")}>
      {Array.from({ length: boardsPerGame }, (_, i) => {
        const done = i + 1 < number || (i + 1 === number && complete);
        return <span key={i} data-step={done ? "done" : i + 1 === number ? "current" : "next"}>
          {done && "✓"}
        </span>;
      })}
    </div>
  </PictureBar>;
}

export function PictureBar({ children, hint, hintPressed, back, action }: {
  children: ReactNode; hint?: () => void; hintPressed?: boolean; back?: ReactNode; action?: ReactNode;
}) {
  const tip = hint && <button type="button" onClick={hint} title="Hint" aria-label="Hint" aria-pressed={hintPressed}>
      <svg viewBox="0 0 28 28" aria-hidden="true" fill="currentColor" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M10 19c0-3-3-3-3-8a7 7 0 0 1 14 0c0 5-3 5-3 8Z" stroke="none" />
        <path d="M11 22h6m-5 3h4M1 11h2m22 0h2M4 3l2 2m16 0 2-2M4 18l-2 2m22-2 2 2" />
      </svg><span>Hint</span>
    </button>;
  const hintTool = <GameTool inlineUntilExpanded>{tip}</GameTool>;
  return <div className="kids-bar">
    {back}
    {children}
    {action ? <div className="kids-bar-actions">{action}{hintTool}</div> : hintTool}
  </div>;
}

export function BoardCelebration({ message }: { message: string }) {
  return <div className="kids-next" aria-live="polite">
    <span aria-hidden="true">✓</span>{message}
  </div>;
}

export function RoundEnd({ message, replay, changeMode, children }: {
  message: string; replay: () => void; changeMode?: () => void; children?: ReactNode;
}) {
  const { stop } = useKidsSound();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus({ preventScroll: true }); }, []);
  return <div className="kids-finish">
    <h2 tabIndex={-1} ref={title}><span aria-hidden="true">✦</span> {message} <span aria-hidden="true">✦</span></h2>
    {children}
    <div className="kids-actions">
      <button type="button" className="kids-gold" onClick={() => { stop(); replay(); }}>
        <svg aria-hidden="true" viewBox="0 0 32 32" fill="currentColor">
          <path d="M6 9a12 12 0 1 1-1 12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M2 3v11l10-2ZM13 10v12l10-6Z" />
        </svg>Play Again
      </button>
      {changeMode && <button type="button" onClick={() => { stop(); changeMode(); }}>
        <NavigationIcon name="shuffle" />Change Mode
      </button>}
    </div>
  </div>;
}

export function GuideHand() {
  return <svg viewBox="0 0 40 44" className="kids-hand" aria-hidden="true">
    <path fill="#fffdf0" stroke="#3a364f" strokeWidth="2.5" strokeLinejoin="round"
      d="M12 24V6a4 4 0 0 1 8 0v10a4 4 0 0 1 7 1 4 4 0 0 1 7 3 3 3 0 0 1 5 3l-2 11-5 8H15L3 28c-4-6 2-9 9-4Z" />
  </svg>;
}

export function ModeChoice<T extends string>({ modes, picture, onChoose }: {
  modes: readonly T[]; picture: (mode: T) => ReactNode; onChoose: (mode: T) => void;
}) {
  return <div className="kids-choose">
    <h2>Choose how to play</h2>
    <div className="kids-options">
      {modes.map(mode => <button className="kids-option" key={mode} type="button" onClick={() => onChoose(mode)}>
        {picture(mode)}
        <span className="kids-mode-label">{mode}<span aria-hidden="true">▶</span></span>
      </button>)}
    </div>
  </div>;
}
