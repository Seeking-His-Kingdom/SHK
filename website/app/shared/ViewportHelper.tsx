import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { destinations, feedbackFormUrl } from "./navigation";
import { mobileLayout } from "./useHeaderVisibility";
import { DevelopmentNotes, type NotesRequest } from "./DevelopmentNotes";
import { ReviewerRoadmap } from "./ReviewerRoadmap";
import { PassagePicker } from "./scripture/PassagePicker";
import {
  developmentBibleTranslations,
  readBibleTranslationPreference,
  setBibleTranslationPreference,
} from "./bible-translation-preference";
import { readThemePreference, setThemePreference } from "./theme";
import styles from "./viewport-helper.css?inline";

function measure() {
  const { innerWidth: width, innerHeight: height } = window;
  if (width <= 0 || height <= 0) return null;
  // Compare the reference shapes exactly. Round only the displayed ratio.
  const range = width * 800 < height * 343 ? "Narrower"
    : width * 800 > height * 450 ? "Wider" : "In range";
  const layout = window.matchMedia(mobileLayout).matches ? "Mobile" : "Desktop";
  return { width, height, range, layout };
}

export function ViewportHelper() {
  const [hidden, setHidden] = useState(false);
  const [notes, setNotes] = useState<NotesRequest | null>(null);
  const [roadmap, setRoadmap] = useState<HTMLButtonElement | null>(null);
  const [passage, setPassage] = useState<HTMLButtonElement | null>(null);
  if (hidden) return null;
  return (
    <>
      <Readout onHide={() => setHidden(true)} dialogOpen={!!notes || !!roadmap || !!passage}
        onRoadmap={setRoadmap} onNotes={setNotes} onPassage={setPassage} />
      {roadmap && <ReviewerRoadmap trigger={roadmap} onClose={() => setRoadmap(null)} />}
      {notes && <DevelopmentNotes request={notes} onClose={() => setNotes(null)} />}
      {passage && <PassagePicker trigger={passage} onClose={() => setPassage(null)} />}
    </>
  );
}

function ThemePicker() {
  const [theme, setTheme] = useState(readThemePreference);
  const [saved, setSaved] = useState(true);
  return (
    <fieldset className="viewport-theme">
      <legend>Theme</legend>
      <div>
        {(["system", "light", "dark"] as const).map((choice) => (
          <button key={choice} type="button" aria-pressed={theme === choice}
            onClick={() => {
              setSaved(setThemePreference(choice));
              setTheme(choice);
            }}>
            {choice.charAt(0).toUpperCase() + choice.slice(1)}
          </button>
        ))}
      </div>
      {!saved && <small role="status">Applied for this page only. Browser storage is unavailable.</small>}
    </fieldset>
  );
}

function BibleTranslationPicker() {
  const [preference, setPreference] = useState(readBibleTranslationPreference);
  const [saved, setSaved] = useState(true);

  return (
    <div className="viewport-translation">
      <label htmlFor="viewport-bible-translation">Default Bible Translation</label>
      <select
        id="viewport-bible-translation"
        value={preference ?? ""}
        onChange={(event) => {
          const choice = developmentBibleTranslations.find(({ id }) => id === event.currentTarget.value);
          const nextPreference = choice?.id ?? null;
          const persisted = setBibleTranslationPreference(nextPreference);
          if (persisted) setPreference(nextPreference);
          setSaved(persisted);
        }}
      >
        <option value="">Use development default (KJV)</option>
        {developmentBibleTranslations.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select>
      {!saved && <small role="status">Browser storage is unavailable. The translation preference could not be saved.</small>}
    </div>
  );
}

interface ReadoutProps {
  onHide: () => void;
  dialogOpen: boolean;
  onRoadmap: (trigger: HTMLButtonElement) => void;
  onNotes: (request: NotesRequest) => void;
  onPassage: (trigger: HTMLButtonElement) => void;
}

function Readout({ onHide, dialogOpen, onRoadmap, onNotes, onPassage }: ReadoutProps) {
  const [viewport, setViewport] = useState<ReturnType<typeof measure>>(null);
  const [expanded, setExpanded] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const query = window.matchMedia(mobileLayout);
    const update = () => setViewport(measure());
    update();
    window.addEventListener("resize", update);
    query.addEventListener("change", update);
    return () => {
      window.removeEventListener("resize", update);
      query.removeEventListener("change", update);
    };
  }, []);

  // Yield to footer links and keyboard focus without moving the page.
  useEffect(() => {
    const panel = box.current;
    if (!panel) return;
    const footer = document.querySelector(".site-footer");
    const controls = Array.from(document.querySelectorAll(".site-footer :is(a, button)"));
    const header = document.querySelector(".site-header");
    function checkOverlap() {
      if (!panel) return;
      const bounds = panel.getBoundingClientRect();
      if (!bounds.height) return;
      // Test the original bottom-right position, not the adjusted position.
      const bottom = bounds.bottom - parseFloat(panel.style.getPropertyValue("--lift") || "0");
      const relevant = controls.map((control) => control.getBoundingClientRect())
        .filter((rect) => rect.right > bounds.left && rect.left < bounds.right);
      const collision = relevant.some((rect) =>
        rect.bottom > bottom - bounds.height && rect.top < bottom);
      const clearance = header?.getBoundingClientRect().height ?? 0;
      const footerTop = footer?.getBoundingClientRect().top ?? 0;
      const top = footerTop > bounds.height + clearance + 12
        ? footerTop : Math.min(...relevant.map((rect) => rect.top));
      const lift = collision && top > bounds.height + clearance + 12
        ? Math.ceil(bottom - top + 8) : 0;
      panel.style.setProperty("--lift", -lift + "px");
      const focus = document.activeElement;
      const rect = focus?.matches("a:focus-visible, button:focus-visible, summary:focus-visible")
        ? focus.getBoundingClientRect() : null;
      const overlaps = rect && rect.right > bounds.left && rect.left < bounds.right &&
        rect.bottom > bottom - lift - bounds.height && rect.top < bottom - lift;
      panel.toggleAttribute("data-yield", !!overlaps && !panel.contains(focus));
    }
    const observer = new ResizeObserver(checkOverlap);
    observer.observe(panel);
    if (footer) observer.observe(footer);
    observer.observe(document.body);
    checkOverlap();
    window.addEventListener("scroll", checkOverlap);
    document.addEventListener("focusin", checkOverlap);
    document.addEventListener("focusout", checkOverlap);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", checkOverlap);
      document.removeEventListener("focusin", checkOverlap);
      document.removeEventListener("focusout", checkOverlap);
    };
  }, [viewport, expanded]);

  if (!viewport) return null;
  const { width, height, range, layout } = viewport;
  const ratio = (width / height).toFixed(3);
  const label = range === "In range" ? "In" : range === "Narrower" ? "Narrow" : "Wide";
  const details = `Quick Access, ${width} × ${height}, ${ratio}, ${range}, ${layout}`;
  return (
    <div
      className="viewport-helper"
      ref={box}
      onBlur={(event) => {
        if (!dialogOpen && !event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && expanded) {
          setExpanded(false);
          toggle.current?.focus({ preventScroll: true });
        }
      }}
    >
      <style>{styles}</style>
      <button
        type="button"
        ref={toggle}
        aria-expanded={expanded}
        aria-controls="viewport-details"
        title={details}
        aria-label={expanded ? "Close " + details : details}
        data-match={range === "In range"}
        onClick={() => setExpanded(!expanded)}
      >
        <span>{ratio}</span>
        <span className="viewport-range">{expanded ? "Close" : label}</span>
      </button>
      <div id="viewport-details" hidden={!expanded}>
        <strong>Quick Access</strong>
        <button className="viewport-scripture" type="button" aria-haspopup="dialog"
          onClick={(event) => onPassage(event.currentTarget)}>Scripture Preview</button>
        <ThemePicker />
        <BibleTranslationPicker />
        <dl>
          <dt>SHK layout</dt><dd>{layout}</dd>
          <dt>CSS pixels</dt><dd>{width} × {height}</dd>
          <dt>Ratio</dt><dd>{ratio} · {range}</dd>
          <dt>Phone range</dt><dd>0.429–0.563</dd>
        </dl>
        <div className="viewport-note-actions">
          <Link to={destinations.help.path} onClick={() => setExpanded(false)}>
            {destinations.help.label}
          </Link>
          <a href={feedbackFormUrl} target="_blank" rel="noopener noreferrer"
            aria-label="Feedback (opens in a new tab)">
            Feedback <span aria-hidden="true">↗</span>
          </a>
          <button type="button" onClick={(event) => onNotes({
            trigger: event.currentTarget,
            context: { path: window.location.pathname, width, height, layout },
          })}>Add Note</button>
          <button type="button" onClick={(event) => onNotes({
            trigger: event.currentTarget,
          })}>View Notes</button>
          <button type="button" aria-haspopup="dialog" onClick={(event) => onRoadmap(event.currentTarget)}>Roadmap</button>
        </div>
        <button type="button" onClick={() => {
          document.getElementById("main-content")?.focus({ preventScroll: true });
          onHide();
        }}>Hide until reload</button>
      </div>
    </div>
  );
}
