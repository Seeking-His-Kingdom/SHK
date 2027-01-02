import { createPortal } from "react-dom";
import { createContext, useContext, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { PageBackLink } from "../shared/PageHeading";
import { NavigationIcon } from "../shared/NavigationIcon";
import { ShareLinkButton } from "../shared/ShareLinkButton";
import { useFullScreen } from "./useFullScreen";
import { useGameExit } from "./useGameSession";
import "./game-page.css";

type Destination = { title: string; to: string };

type GamePageProps = {
  /** The host page supplies its own heading, navigation and share link. */
  embedded?: boolean;
  width?: "narrow" | "standard" | "wide";
  title: string;
  parent: Destination | { title: string; back: () => void };
  help: ReactNode;
  shortcut?: ReactNode;
  /** Keep a stable toolbar mount across game views. Active views can host the settings in their own menu. */
  primaryTools?: "active" | "idle";
  children: ReactNode;
} & (
  | { instructions: ReactNode; parentNote?: never; related: readonly { name: string; url: string; artwork?: ReactNode }[] }
  | { parentNote: ReactNode; instructions?: never; related?: never }
);

const PlayTools = createContext<{ tools: HTMLDivElement | null; expanded: boolean; settings?: ReactNode }>({
  tools: null, expanded: false,
});

export function useGameExpanded() {
  return useContext(PlayTools).expanded;
}

// On a narrow toolbar the game provides a home for the general settings.
export function useCompactGameSettings() {
  return useContext(PlayTools).settings;
}

// Keep the control connected to its game state while showing it in the common row.
export function GameTool({ children, inlineUntilExpanded = false }: {
  children: ReactNode; inlineUntilExpanded?: boolean;
}) {
  const { tools, expanded } = useContext(PlayTools);
  if (inlineUntilExpanded && !expanded) return children;
  return tools && createPortal(children, tools);
}

function Guide({ label, children, showLabel }: { showLabel?: boolean; label: "Help" | "Instructions" | "For parents"; children: ReactNode }) {
  const panel = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const heading = useId();

  function openGuide() {
    const dialog = panel.current;
    if (!dialog) return;
    dialog.showModal();
    // Focusing the first link or the final Close button can skip the opening text.
    title.current?.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  }

  return (
    <>
      <button type="button" ref={trigger} aria-label={label} title={label} aria-haspopup="dialog" onClick={openGuide}>
        <NavigationIcon name={label === "Help" ? "question" : label === "For parents" ? "info" : "bible"} />{showLabel && <span>{label}</span>}
      </button>
      <dialog ref={panel} aria-labelledby={heading} onClose={() => trigger.current?.focus()}>
        <h2 id={heading} ref={title} tabIndex={-1}>{label}</h2>
        {children}
        <button type="button" onClick={() => panel.current?.close()}>Close</button>
      </dialog>
    </>
  );
}

function LeaveGameDialog() {
  const exit = useGameExit();
  const panel = useRef<HTMLDialogElement>(null);
  const title = useId();
  const message = useId();
  const blocked = exit.state === "blocked";
  useLayoutEffect(() => {
    const dialog = panel.current;
    if (!blocked || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [blocked]);
  if (exit.state !== "blocked") return null;
  return <dialog ref={panel} className="game-exit" aria-labelledby={title} aria-describedby={message}
    onCancel={event => { event.preventDefault(); exit.reset(); }}>
    <h2 id={title}>Leave this game?</h2>
    <p id={message}>Your progress won’t be saved.</p>
    <div>
      <button type="button" onClick={exit.reset}>Keep playing</button>
      <button type="button" onClick={exit.proceed}>Leave game</button>
    </div>
  </dialog>;
}

export function GamePage({
  title, parent, help, shortcut, instructions, parentNote, children, related, width = "standard", primaryTools, embedded,
}: GamePageProps) {
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  const session = !embedded && state?.gameSession === pathname;
  const destination = session ? {
    title: "back" in parent ? parent.title : title,
    back: () => void navigate(-1),
  } : parent;
  const { page, expanded, toggle, changeView } = useFullScreen();
  const [tools, setTools] = useState<HTMLDivElement | null>(null);
  const [day, setDay] = useState(false);
  const hasToolbar = primaryTools !== undefined;
  const priority = expanded && hasToolbar;
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const frame = page.current;
    if (!expanded || !hasToolbar || !frame) return;
    // Use the width inside safe-area insets, including on landscape phones.
    const observer = new ResizeObserver(([entry]) => setNarrow(entry!.contentRect.width < 600));
    observer.observe(frame);
    return () => observer.disconnect();
  }, [expanded, hasToolbar, page]);
  const compact = priority && primaryTools === "active" && narrow;
  const guides = <>
    <Guide showLabel={compact} label="Help">{help}</Guide>
    {parentNote !== undefined ? <Guide showLabel={compact} label="For parents">{parentNote}</Guide> :
      <Guide showLabel={compact} label="Instructions">{instructions}</Guide>}
  </>;
  const light = expanded && <button type="button" className="game-page__light" aria-label="Light appearance"
    aria-pressed={day} title={day ? "Use dark appearance" : "Use light appearance"} onClick={() => setDay(!day)}>
    <NavigationIcon name="sun" />{compact && <span>{day ? "Dark appearance" : "Light appearance"}</span>}
  </button>;
  const viewLabel = expanded ? "Exit full screen" : "Full screen";
  const share = !embedded && <ShareLinkButton compact path={pathname} title={title} />;
  const back = "back" in destination ?
    <button className="page-back" type="button" onClick={destination.back}
      aria-label={"Back to " + destination.title} title={"Back to " + destination.title}>
      <NavigationIcon name="chevron" />
    </button> : <PageBackLink {...destination} />;
  const controls = (
    <div className="game-page__guides" role="group" aria-label="Game controls">
      {!embedded && <LeaveGameDialog />}
      {expanded && session && back}
      {!expanded && !session && shortcut}
      {!compact && guides}
      {!hasToolbar && <div className="game-page__tools" ref={setTools} />}
      {!compact && light}
      {expanded && (!priority || !narrow) && share}
      <button ref={toggle} className="game-page__expand" type="button"
        aria-label={viewLabel} title={viewLabel} onClick={changeView}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={expanded ? "M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3" : "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"} />
        </svg>
      </button>
    </div>
  );

  return (
    <div ref={page} className="game-page" data-priority-tools={priority || undefined} data-content-width={width}
      data-expanded={expanded || undefined} data-day={(expanded && day) || undefined}>
      {!embedded && <title>{title + " | Seeking His Kingdom"}</title>}
      {embedded ? expanded && <div className="game-page__heading"><strong>{title}</strong></div> :
      <div className="game-page__heading">
        {!expanded && back}
        <h1 tabIndex={-1}>{title}</h1>
        {!expanded && share}
      </div>}
      {hasToolbar ? <div className="game-page__bar">
        <div className="game-page__tools" ref={setTools} />
        {controls}
      </div> : controls}
      <PlayTools.Provider value={{ tools, expanded, settings: compact ? <>{guides}{light}</> : null }}>
        <div className="game-page__play">{children}</div>
      </PlayTools.Provider>
      {!embedded && related && related.length > 0 && (
        <nav className="game-page__related" aria-label="Related Games">
          <h2>Related Games</h2>
          <div>
            {related.map(({ name, url, artwork }) => (
              <Link key={url} to={url}>
                {artwork && <span className="game-page__thumb" aria-hidden="true">{artwork}</span>}
                <span>{name}</span>
                <NavigationIcon name="chevron" />
              </Link>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
