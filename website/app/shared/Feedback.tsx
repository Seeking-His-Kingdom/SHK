import type { ReactNode } from "react";

// Crown group from shk-cross-icon-full.svg, centered at (50, 43).
function Crown() {
  return (
    <svg className="feedback-crown" aria-hidden="true" viewBox="17 10 66 66"
      fill="none" stroke="black" strokeLinecap="round" strokeLinejoin="round">
      <path d="M50 21C62 20 72 30 72 43C73 55 62 65 50 65C37 66 27 56 28 43C27 30 37 21 50 21Z" strokeWidth="2.15"/>
      <path d="M49 23C62 20 74 36 69 48C66 62 47 68 36 59C24 49 28 32 39 25C42 23 46 22 49 23Z" strokeWidth="1.55"/>
      <path d="M29.46 35.12L26.10 27.48L31.14 31.67M37.70 24.76L39.32 16.58L41.05 22.90M62.93 25.20L71.18 23.93L65.83 27.72M71.97 44.15L77.53 50.38L71.44 47.95M65.28 58.83L65.10 67.17L62.30 61.24M41.40 63.25L33.65 66.35L38.02 61.45M29.90 51.95L22.12 48.93L28.65 48.32" strokeWidth="1.5"/>
    </svg>
  );
}

type FeedbackState =
  | { kind: "loading"; message: string; size: "page" | "section" }
  | { kind: "empty" | "unavailable" | "error"; message: string; action?: ReactNode }
  | { kind: "ready"; message?: string };

// Keep this mounted next to the affected content, outside any aria-busy region.
// The caller owns data, input, recovery actions and approved wording.
export function Feedback({ state }: { state: FeedbackState }) {
  return (
    <div className="feedback" data-state={state.kind}>
      {state.kind === "loading" && (
        <div className="feedback-loader" data-size={state.size}><Crown /></div>
      )}
      <div role="status" aria-atomic="true">{state.message}</div>
      {"action" in state && state.action}
    </div>
  );
}

type ActionProps = {
  label: string;
  busy: boolean;
  busyMessage: string;
  onAction: () => void;
};

export function FeedbackAction({ label, busy, busyMessage, onAction }: ActionProps) {
  return (
    <>
      <button type="button" className="feedback-action" aria-disabled={busy}
        onClick={() => { if (!busy) onAction(); }}>
        <span>{label}</span>
        {busy && <Crown />}
      </button>
      <span role="status" className="feedback-announcement">{busy && busyMessage}</span>
    </>
  );
}

export function UnavailablePage({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section>
      <title>{heading}</title>
      <h1>{heading}</h1>
      {children}
    </section>
  );
}
