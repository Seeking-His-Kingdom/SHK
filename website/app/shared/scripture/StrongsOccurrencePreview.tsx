import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPath } from "react-router";
import { ContextualLink } from "../ContextualLink";
import { parseCitations } from "./citation";
import { fullReaderUrl, readCitations } from "./citationChapter";

type Reading = Awaited<ReturnType<typeof readCitations>>;

export function StrongsOccurrencePreview({ id, reference }: { id: string; reference: string }) {
  const [reading, setReading] = useState<Reading | "loading" | "error">("loading");
  const [showChapter, setShowChapter] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const textRegion = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const selections = parseCitations(reference, "KJV");
        if (!selections) throw new Error("Invalid Scripture reference");
        const result = await readCitations(selections);
        if (active) setReading(result);
      } catch {
        if (active) setReading("error");
      }
    }
    void load();
    return () => { active = false; };
  }, [reference, attempt]);

  useLayoutEffect(() => {
    const region = textRegion.current;
    if (!region) return;
    const firstCited = showChapter ? region.querySelector<HTMLElement>("[data-cited]") : null;
    region.scrollTop = firstCited ? Math.max(0, firstCited.offsetTop - 8) : 0;
  }, [showChapter, reading]);

  const chapters = typeof reading === "string" ? [] : [...reading.chapters.values()];
  return <div id={id} className="strongs-catalog__occurrence-preview">
    {reading === "loading" ? <p role="status">Loading Scripture…</p>
      : reading === "error" ? <>
        <p role="alert">This passage couldn’t load.</p>
        <button type="button" onClick={() => { setReading("loading"); setAttempt(value => value + 1); }}>Try again</button>
      </> : <>
        <div className="strongs-catalog__occurrence-actions">
          <button type="button" onClick={() => setShowChapter(value => !value)}>
            {showChapter ? "Back to " + reference : chapters.length === 1 ? "See full chapter" : "See full chapters"}
          </button>
          <ContextualLink to={createPath(fullReaderUrl(reading.query))}>Open in Immersive Bible</ContextualLink>
        </div>
        <div className="strongs-catalog__occurrence-text" ref={textRegion} data-chapter={showChapter ? "" : undefined}
          role={showChapter ? "region" : undefined} aria-label={showChapter ? "Chapter context for " + reference + " (KJV)" : undefined}
          tabIndex={showChapter ? 0 : undefined}>
          {showChapter ? chapters.map(({ title, verses }) => <div key={title}>
            {chapters.length > 1 && <h3>{title}</h3>}
            {verses.map(({ label, text, cited }) => <p key={label} data-cited={cited ? "" : undefined}>
              <sup>{label}</sup>{" "}{text}
            </p>)}
          </div>) : reading.groups.map(({ heading, verses }, index) => <div key={index}>
            {reading.groups.length > 1 && <h3>{heading}</h3>}
            {verses.map(({ label, text }) => <p key={label}><sup>{label}</sup>{" "}{text}</p>)}
          </div>)}
        </div>
      </>}
  </div>;
}
