import { useEffect, useRef } from "react";

// Review this repository-safe snapshot at Step closure or a material plan change.
// Only accepted Steps count as complete. Keep tentative ideas outside the total.
const phases = [
  {
    title: "Website design",
    summary: "The visual and interaction standards for the site.",
    steps: [
      "Visual identity and themes",
      "Interface and interaction",
      "Layouts, templates and components",
    ],
    completed: 3,
  },
  {
    title: "React foundation",
    summary: "The shared site frame, Home page and review tools.",
    steps: [
      "Conversion setup",
      "React setup",
      "Shared visual styles",
      "Site frame and navigation",
      "Home page",
      "Development review tools",
    ],
    completed: 5,
  },
];

const future = [
  "Search and shared page layouts",
  "More website pages and reusable content",
  "Tools, language features, Daily and Games",
  "Bible Reader",
  "Integration and launch preparation",
];

function isComplete(phase: typeof phases[number]) {
  return phase.completed === phase.steps.length;
}

interface RoadmapProps {
  trigger: HTMLButtonElement;
  onClose: () => void;
}

export function ReviewerRoadmap({ trigger, onClose }: RoadmapProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const current = phases.findIndex((phase) => !isComplete(phase));

  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => {
      node.close();
      trigger.focus({ preventScroll: true });
    };
  }, [trigger]);

  return (
    <dialog ref={dialog} className="review-roadmap" aria-labelledby="roadmap-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <header>
        <div>
          <h2 id="roadmap-title">Development roadmap</h2>
          <p>{phases.filter(isComplete).length} of {phases.length} phases complete</p>
        </div>
        <button type="button" aria-label="Close roadmap" onClick={onClose}>×</button>
      </header>
      <div className="roadmap-body" tabIndex={0} role="region" aria-label="Roadmap details">
        <h3>v0.2.0 · React conversion</h3>
        <ol>
          {phases.map((phase, index) => {
            const active = index === current;
            const status = isComplete(phase) ? "Complete" : active ? "In progress" : "Planned";
            return (
              <li key={phase.title} className="roadmap-phase">
                <div className="roadmap-heading">
                  <span className="roadmap-number">{index + 1}</span>
                  <h4>{phase.title}</h4>
                  <span className="roadmap-status" data-state={status}>{status}</span>
                </div>
                <p>{phase.summary}</p>
                <details open={active}>
                  <summary aria-label={phase.title + " steps"}>Steps · {phase.completed} of {phase.steps.length} complete</summary>
                  <ol>
                    {phase.steps.map((step, i) => {
                      const state = i < phase.completed ? "Complete"
                        : active && i === phase.completed ? "In progress" : "Planned";
                      return (
                        <li key={step}>
                          <span>{step}</span>
                          <span className="roadmap-status" data-state={state}>{state}</span>
                        </li>
                      );
                    })}
                  </ol>
                </details>
              </li>
            );
          })}
        </ol>
        <h3>Future ideas · Tentative</h3>
        <ul>{future.map((item) => <li key={item}>{item}</li>)}</ul>
      </div>
    </dialog>
  );
}
