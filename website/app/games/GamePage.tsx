import { createPortal } from "react-dom";
import { createContext, useContext, useId, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { PageBackLink } from "../shared/PageHeading";
import { NavigationIcon } from "../shared/NavigationIcon";
import { ShareLinkButton } from "../shared/ShareLinkButton";
import { previews } from "./previews";
import { useFullScreen } from "./useFullScreen";
import "./game-page.css";

type Destination = { title: string; to: string };

type GamePageProps = {
  width?: "narrow" | "standard" | "wide";
  title: string;
  parent: Destination | { title: string; back: () => void };
  help: ReactNode;
  children: ReactNode;
} & (
  | { instructions: ReactNode; parentNote?: never; related: readonly (Destination & { playable: boolean })[] }
  | { parentNote: ReactNode; instructions?: never; related?: never }
);

const PlayTools = createContext<{ tools: HTMLDivElement | null; expanded: boolean }>({
  tools: null, expanded: false,
});

// Keep the control connected to its game state while showing it in the common row.
export function GameTool({ children, inlineUntilExpanded = false }: {
  children: ReactNode; inlineUntilExpanded?: boolean;
}) {
  const { tools, expanded } = useContext(PlayTools);
  if (inlineUntilExpanded && !expanded) return children;
  return tools && createPortal(children, tools);
}

function Guide({ label, children }: { label: "Help" | "Instructions" | "For parents"; children: ReactNode }) {
  const panel = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const heading = useId();

  return (
    <>
      <button type="button" ref={trigger} aria-label={label} title={label} aria-haspopup="dialog" onClick={() => panel.current?.showModal()}>
        <NavigationIcon name={label === "Help" ? "question" : label === "For parents" ? "info" : "bible"} />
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
  title, parent, help, instructions, parentNote, children, related, width = "standard",
}: GamePageProps) {
  const { pathname, search } = useLocation();
  const previewId = new URLSearchParams(search).get("preview");
  const gameSharePath = previewId === null ? pathname : Object.values(previews).find(({ id, url }) =>
    id === previewId && url === `${pathname}?preview=${id}`)?.url;
  const { page, expanded, toggle, changeView } = useFullScreen();
  const [tools, setTools] = useState<HTMLDivElement | null>(null);
  const [day, setDay] = useState(false);
  const viewLabel = expanded ? "Exit full screen" : "Full screen";
  const links = related?.filter((game) => game.playable);

  return (
    <div ref={page} className="game-page" data-content-width={width}
      data-expanded={expanded || undefined} data-day={(expanded && day) || undefined}>
      <title>{title + " | Seeking His Kingdom"}</title>
      <div className="game-page__heading">
        {"back" in parent ?
          <button className="page-back" type="button" onClick={parent.back}
            aria-label={"Back to " + parent.title} title={"Back to " + parent.title}>
            <NavigationIcon name="chevron" />
          </button> : <PageBackLink {...parent} />}
        <h1 tabIndex={-1}>{title}</h1>
      </div>
      <div className="game-page__guides" role="group" aria-label="Game controls">
        <Guide label="Help">{help}</Guide>
        {parentNote !== undefined ? <Guide label="For parents">{parentNote}</Guide> :
          <Guide label="Instructions">{instructions}</Guide>}
        <div className="game-page__tools" ref={setTools} />
        {expanded && <button type="button" className="game-page__light" aria-label="Light appearance"
          aria-pressed={day} title={day ? "Use dark appearance" : "Use light appearance"} onClick={() => setDay(!day)}>
          <NavigationIcon name="sun" />
        </button>}
        {gameSharePath && <ShareLinkButton compact path={gameSharePath} title={title} />}
        <button ref={toggle} className="game-page__expand" type="button"
          aria-label={viewLabel} title={viewLabel} onClick={changeView}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={expanded ? "M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3" : "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"} />
          </svg>
        </button>
      </div>
      <PlayTools.Provider value={{ tools, expanded }}>
        <div className="game-page__play">{children}</div>
      </PlayTools.Provider>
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
