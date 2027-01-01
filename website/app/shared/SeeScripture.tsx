import { lazy, Suspense, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { createPath, Link, useLocation, useNavigate } from "react-router";
import { NavigationIcon } from "./NavigationIcon";
import { parseCitations, type Selection } from "./scripture/citation";
import { citationEditionName, citationReaderEnabled, fullReaderUrl, readCitations } from "./scripture/citationChapter";
import { excerptVerse } from "./scripture/reader-location";
import { useExcerptSelection } from "./scripture/VerseSelection";
import "./see-scripture.css";

declare const __SHK_CONTENT__: boolean;

const BibleReader = (import.meta.env.DEV || __SHK_CONTENT__) ? lazy(() => import("./scripture/BibleReader")) : null;

type Reading = Awaited<ReturnType<typeof readCitations>>;
type Props = {
  /** Printed reference in the cited edition, e.g. "Matthew 2:1–2, 9–10" or "Psalm 23". */
  source: string;
  edition?: string;
  variant?: "card" | "compact";
  label?: string;
  className?: string;
  /** Optional non-interactive content for a custom trigger. The reader stays the same. */
  children?: ReactNode;
};

export function SeeScripture({ edition = "KJV", ...props }: Props) {
  const selections = parseCitations(props.source, edition);
  if (!citationReaderEnabled || !selections) return <span>{props.source} · {edition}</span>;
  return <ReadingDialog key={edition + ":" + props.source} {...props} selections={selections} />;
}

function CitationVerses({ reading, chapter, onExpand }: {
  reading: Reading;
  chapter: string | null;
  onExpand: (group: number, chapter: string, button: HTMLButtonElement) => void;
}) {
  const current = chapter ? reading.chapters.get(chapter) : undefined;
  const groups = chapter && current ? [{ chapter, heading: current.title, verses: current.verses }] : reading.groups;
  const verses = groups.flatMap(group => group.verses.map(row => excerptVerse(group.chapter + "." + row.label, row.text)));
  const renderVerse = useExcerptSelection(verses, reading.catalog);
  if (current) return current.verses.map(({ label, text, cited }, index) =>
    <div key={label}>{renderVerse(index, <><sup>{label}</sup>{" "}{text}</>, cited)}</div>);

  // A chapter may contain several disjoint ranges. Offer context once, after the last one.
  const chapterEnds = new Map(groups.map((group, index) => [group.chapter, index]));
  let offset = 0;
  return groups.map(({ heading, chapter, verses }, index) => {
    const start = offset;
    offset += verses.length;
    return <div className="scripture-reading__passage" key={heading + index}>
      {groups.length > 1 && <h4>{heading}</h4>}
      {verses.map(({ label, text }, position) =>
        <div key={label}>{renderVerse(start + position, <><sup>{label}</sup>{" "}{text}</>)}</div>)}
      {chapterEnds.size > 1 && chapterEnds.get(chapter) === index &&
        <button type="button" data-group={index} onClick={event => onExpand(index, chapter, event.currentTarget)}>
          See all of {reading.chapters.get(chapter)?.title}
        </button>}
    </div>;
  });
}

function ReadingDialog({ source, selections, variant = "card", label, children, className }: Props & { selections: Selection[] }) {
  const citation = selections[0]!;
  const chapterOnly = selections.length === 1 && citation.first === undefined;
  const [open, setOpen] = useState(false);
  const title = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const chapterOrigin = useRef<{ group: number; offset: number } | null>(null);
  const [reading, setReading] = useState<Reading | "loading" | "error">("loading");
  const [chapter, setChapter] = useState<string | null>(null);
  const current = chapter && typeof reading !== "string" ? reading.chapters.get(chapter) : undefined;

  async function load() {
    setReading("loading");
    try {
      setReading(await readCitations(selections));
    } catch {
      setReading("error");
    }
  }

  function show() {
    setOpen(true);
    if (typeof reading === "string") void load();
  }

  useLayoutEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
  }, [open]);

  useLayoutEffect(() => {
    const page = body.current;
    if (!open || !page || typeof reading === "string") return;
    // Anchor to a verse, not a pixel offset. Wrapping can change dramatically on rotation.
    const rows = Array.from(page.querySelectorAll<HTMLElement>("h4, .scripture-excerpt, button[data-group]"));
    let place = current ? page.querySelector<HTMLElement>(".scripture-excerpt[data-cited]") : null;
    let width = page.clientWidth;
    const align = () => {
      page.scrollTop = place ? Math.max(0, place.offsetTop - 4) : 0;
    };
    align();
    const remember = () => {
      if (page.clientWidth !== width) return;
      const top = page.scrollTop + 6;
      place = rows.find(row => row.offsetTop + row.offsetHeight > top) ?? place;
    };
    // Returning from a later chapter should not restart a long reading.
    // Anchor to the original button so even a rotation keeps it in view.
    const origin = chapterOrigin.current;
    if (origin && current) page.focus({ preventScroll: true });
    if (origin && !current) {
      const button = page.querySelector<HTMLButtonElement>('button[data-group="' + origin.group + '"]');
      if (button) {
        const bottom = Math.max(0, page.clientHeight - button.offsetHeight);
        page.scrollTop = button.offsetTop - Math.max(0, Math.min(origin.offset, bottom));
        button.focus({ preventScroll: true });
        remember();
      }
      chapterOrigin.current = null;
    }
    const resize = new ResizeObserver(() => {
      if (page.clientWidth && page.clientWidth !== width) {
        width = page.clientWidth;
        align();
      }
    });
    resize.observe(page);
    page.addEventListener("scroll", remember);
    return () => {
      page.removeEventListener("scroll", remember);
      resize.disconnect();
    };
  }, [open, current, reading]);

  const heading = current && selections.length === 1 && !citation.endChapter ? source.split(":")[0] : current?.title ?? source;
  const identifier = source + " · " + citation.edition;
  const action = label ?? (typeof children === "string" ? children : "See Scripture");
  return <>
    <button type="button" className={["see-scripture", className].filter(Boolean).join(" ")}
      data-variant={variant} ref={trigger} onClick={show} aria-haspopup="dialog"
      aria-label={action + " " + identifier}>
      {children ?? (variant === "compact" ? label ?? source : <>
        <span><NavigationIcon name="bible" />{action}</span>
        <strong>{identifier}</strong>
      </>)}
    </button>
    {/* Keep the reader out of the host's text layout and any surrounding Help dialog. */}
    {open && createPortal(
      <dialog className="scripture-reading" ref={dialog} aria-labelledby={title}
        onKeyDown={event => { if (event.key === "Escape") event.stopPropagation(); }}
        onClose={event => {
          event.stopPropagation();
          if (event.target !== event.currentTarget) return;
          chapterOrigin.current = null;
          setOpen(false);
          setChapter(null);
          trigger.current?.focus({ preventScroll: true });
        }}>
        <div className="scripture-reading__head">
          <div>
            <small>{citationEditionName(citation.edition)}</small>
            <h3 id={title} aria-live="polite">{heading}</h3>
          </div>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close Scripture">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22">
              <path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="scripture-reading__body" ref={body} tabIndex={0} role="region"
          aria-label={chapterOnly ? "Entire chapter" : current ? "Entire chapter, highlighting " + source : "Cited passage"}>
          {reading === "loading" ? <div role="status">Loading Scripture…</div>
            : reading === "error" ? <div role="alert">This passage couldn’t load. Please try again.</div>
            : <CitationVerses key={chapter} reading={reading} chapter={chapter} onExpand={(group, key, button) => {
                chapterOrigin.current = { group, offset: button.offsetTop - (body.current?.scrollTop ?? 0) };
                setChapter(key);
              }} />}
        </div>
        {reading !== "loading" && <div className="scripture-reading__actions">
          {reading === "error"
            ? <button type="button" onClick={load}>Try again</button>
            : current ? <button type="button" onClick={() => setChapter(null)}>
                {reading.groups.length > 1 ? "Back to passages" : "Back to " + source}
              </button>
            : !chapterOnly && reading.chapters.size === 1 && <button type="button"
                onClick={() => setChapter(reading.groups[0]!.chapter)}>See entire chapter</button>}
          {BibleReader && reading !== "error"
            ? <ReaderLink to={fullReaderUrl(reading.query)} reference={identifier} />
            : <button type="button" onClick={() => dialog.current?.close()}>Close</button>}
        </div>}
      </dialog>,
      document.fullscreenElement ?? document.body,
    )}
  </>;
}

// Keep the real game route and its dialogs mounted. Only the visible URL changes.
// A copied link still opens the regular Bible page, with no game-specific state.
function ReaderLink({ to, reference }: { to: { pathname: string; search: string }; reference: string }) {
  const location = useLocation();
  const navigate = useNavigate();
  const id = useId();
  const view = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLAnchorElement>(null);
  const mask = location.mask;
  const showing = mask?.pathname === to.pathname && location.state?.citationId === id;
  const origin = createPath(location);

  useLayoutEffect(() => {
    const panel = view.current;
    if (!showing || !panel) return;
    const action = trigger.current;
    panel.showModal();
    return () => {
      panel.close();
      action?.focus({ preventScroll: true });
    };
  }, [showing]);

  function back() {
    void navigate(-1);
  }

  function changePassage(search: string) {
    void navigate(origin, { mask: { pathname: to.pathname, search }, state: location.state,
      replace: true, preventScrollReset: true });
  }

  return <>
    <Link to={origin} ref={trigger} mask={to} replace={false} preventScrollReset
      state={{ readerOriginKey: location.key, citationId: id }} aria-haspopup="dialog"
      aria-label={"Open in Bible, " + reference}>Open in Bible</Link>
    {showing && BibleReader && createPortal(
      <dialog ref={view} className="citation-bible" aria-label="Immersive Bible"
        onClose={event => event.stopPropagation()}
        onCancel={event => {
          if (event.target !== event.currentTarget) return;
          event.preventDefault();
          back();
        }}>
        <div className="citation-bible__page content-page">
          <header>
            <button type="button" onClick={back}>
              <NavigationIcon name="chevron" />Back to {reference}
            </button>
          </header>
          <Suspense fallback={<p role="status">Loading the Bible Reader…</p>}>
            <BibleReader overlay={{ search: mask.search, onChange: changePassage }} />
          </Suspense>
        </div>
      </dialog>,
      document.fullscreenElement ?? document.body,
    )}
  </>;
}
