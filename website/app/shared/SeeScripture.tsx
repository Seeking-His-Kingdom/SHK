import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { NavigationIcon } from "./NavigationIcon";
import { parseCitation, prepareReading, type Citation } from "./scripture/citation";
import { citationEditionName, citationReaderEnabled, readCitationChapter } from "./scripture/citationChapter";
import "./see-scripture.css";

type Reading = ReturnType<typeof prepareReading>;
type Props = {
  /** Printed reference in the cited edition, e.g. "John 3:16–18" or "Psalm 23". */
  source: string;
  edition?: string;
  variant?: "card" | "compact";
  label?: string;
  className?: string;
  /** Optional non-interactive content for a custom trigger. The reader stays the same. */
  children?: ReactNode;
};

export function SeeScripture({ edition = "KJV", ...props }: Props) {
  const citation = parseCitation(props.source, edition);
  if (!citationReaderEnabled || !citation) return <span>{props.source} · {edition}</span>;
  return <ReadingDialog key={edition + ":" + props.source} {...props} citation={citation} />;
}

function ReadingDialog({ source, citation, variant = "card", label, children, className }: Props & { citation: Citation }) {
  const chapterOnly = citation.first === undefined;
  const [open, setOpen] = useState(false);
  const title = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLParagraphElement>(null);
  const [reading, setReading] = useState<Reading | "loading" | "error">("loading");
  const [whole, setWhole] = useState(false);

  async function load() {
    setReading("loading");
    try {
      setReading(prepareReading(citation, await readCitationChapter(citation)));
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
    const rows = Array.from(page.querySelectorAll("p"));
    let place = whole ? anchor.current : rows[0];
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
  }, [open, whole, reading]);

  const heading = whole ? source.split(":")[0] : source;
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
          setOpen(false);
          setWhole(false);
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
          aria-label={chapterOnly ? "Entire chapter" : whole ? "Entire chapter, highlighting " + source : "Cited passage"}>
          {reading === "loading" ? <div role="status">Loading Scripture…</div>
            : reading === "error" ? <div role="alert">This passage couldn’t load. Please try again.</div>
            : (whole ? reading.chapter : reading.passage).map(({ label, text, cited }) =>
              <p key={label} ref={Number(label) === citation.first ? anchor : undefined}
                data-cited={whole && cited ? "" : undefined}>
                <sup>{label}</sup>{" "}{text}
              </p>)}
        </div>
        {reading !== "loading" && <div className="scripture-reading__actions">
          {reading === "error"
            ? <button type="button" onClick={load}>Try again</button>
            : !chapterOnly && <button type="button" onClick={() => setWhole(!whole)}>
                {whole ? "Back to " + source : "See entire chapter"}
              </button>}
          <button type="button" onClick={() => dialog.current?.close()}>Close</button>
        </div>}
      </dialog>,
      document.fullscreenElement ?? document.body,
    )}
  </>;
}
