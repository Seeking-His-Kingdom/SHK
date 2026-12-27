import { useId, useRef, type ReactNode } from "react";
import { Link } from "react-router";
import { NavigationIcon } from "../shared/NavigationIcon";
import "./game-page.css";

type Destination = { title: string; to: string };

type GamePageProps = {
  width?: "narrow" | "standard" | "wide";
  title: string;
  parent: Destination;
  help: ReactNode;
  guideControl?: ReactNode;
  children: ReactNode;
} & (
  | { instructions: ReactNode; parentNote?: never; related: readonly (Destination & { playable: boolean })[] }
  | { parentNote: ReactNode; instructions?: never; related?: never }
);

function Guide({ label, children }: { label: "Help" | "Instructions" | "For parents"; children: ReactNode }) {
  const panel = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const heading = useId();

  return (
    <>
      <button type="button" ref={trigger} aria-haspopup="dialog" onClick={() => panel.current?.showModal()}>
        <NavigationIcon name={label === "Help" ? "question" : label === "For parents" ? "info" : "bible"} />
        {label}
      </button>
      <dialog ref={panel} aria-labelledby={heading} onClose={() => trigger.current?.focus()}>
        <h2 id={heading}>{label}</h2>
        {children}
        <button type="button" onClick={() => panel.current?.close()}>Close</button>
      </dialog>
    </>
  );
}

export function GamePage({
  title, parent, help, guideControl, instructions, parentNote, children, related, width = "standard",
}: GamePageProps) {
  const links = related?.filter((game) => game.playable);

  return (
    <div className="game-page" data-content-width={width}>
      <title>{title + " | Seeking His Kingdom"}</title>
      <div className="game-page__heading">
        <Link className="game-page__back" to={parent.to} aria-label={parent.title} title={parent.title}>
          <NavigationIcon name="chevron" />
        </Link>
        <h1 tabIndex={-1}>{title}</h1>
      </div>
      <div className="game-page__guides">
        <Guide label="Help">{help}</Guide>
        {parentNote !== undefined ? <Guide label="For parents">{parentNote}</Guide> :
          <Guide label="Instructions">{instructions}</Guide>}
        {guideControl}
      </div>
      <div className="game-page__play">{children}</div>
      {links && (links.length > 0 || import.meta.env.DEV) && (
        <section className="game-page__related">
          <h2>Related Games</h2>
          {links.length === 0 && <small>[Preview placeholder]</small>}
          {links.map((game) => (
            <Link key={game.to} to={game.to}>{game.title}<NavigationIcon name="chevron" /></Link>
          ))}
        </section>
      )}
    </div>
  );
}
