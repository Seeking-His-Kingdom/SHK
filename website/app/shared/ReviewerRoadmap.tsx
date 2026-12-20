import { useEffect, useRef, useState } from "react";
import { future, targets, updated, type Candidate, type Work } from "./reviewerSnapshot";

function progress(rows: Work[], unit: string) {
  return rows.filter(row => row.state === "Complete").length + "/" + rows.length + " " + unit;
}

function Candidates({ items, level }: { items: Candidate[]; level: string }) {
  return (
    <details className="roadmap-history">
      <summary>Original {level} candidates ({items.length})</summary>
      <ul>
        {items.map(item => (
          <li key={item.letter}>
            <strong>{item.letter} · {item.title}</strong>
            <span>{item.outcome ?? "Provisional"}</span>
            {item.steps && <Candidates level="step" items={item.steps} />}
          </li>
        ))}
      </ul>
    </details>
  );
}

const levels = ["phase", "step", "work package"];

function Scope({ rows, depth, history = [] }: { rows: Work[]; depth: number; history?: Candidate[] }) {
  const candidates = history.concat(rows.flatMap(row => row.from
    ? [{ letter: row.from, title: row.title, outcome: "Promoted → " + row.id }]
    : [])).sort((a, b) => a.letter.localeCompare(b.letter));

  return (
    <div className="roadmap-scope">
      {rows.map(row => {
        const { id, children, state, revisions } = row;
        const heading = (
          <>
            <span className="roadmap-copy">
              <strong>{id}</strong> {row.title}
              {children && <small>{progress(children, levels[depth + 1] + (children.length === 1 ? "" : "s"))}</small>}
              {revisions && <small>{revisions.length} revisions</small>}
            </span>
            <span className="roadmap-status" data-state={state}>{state}</span>
          </>
        );
        return children || revisions ? (
          <details key={id} open={state === "In progress"} className="roadmap-node">
            <summary>{heading}</summary>
            {children && <Scope rows={children} history={row.history} depth={depth + 1} />}
            {revisions && <ol>{revisions.map((title, i) => <li key={title}>R{i + 1} · {title}</li>)}</ol>}
          </details>
        ) : <div key={id} className="roadmap-leaf">{heading}</div>;
      })}
      {!!candidates.length && <Candidates items={candidates} level={levels[depth] ?? "work"} />}
    </div>
  );
}

interface RoadmapProps {
  trigger: HTMLButtonElement;
  onClose: () => void;
}

export function ReviewerRoadmap({ trigger, onClose }: RoadmapProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(targets.slice(0, 1).map(target => target.version));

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
          <p>Updated {updated}</p>
        </div>
        <button type="button" aria-label="Close roadmap" onClick={onClose}>×</button>
      </header>
      <div className="roadmap-body" tabIndex={0} role="region" aria-label="Roadmap details">
        <div className="roadmap-targets">
          {targets.map(({ version, title, focus, phases }) => (
            <button key={version} type="button" aria-expanded={expanded.includes(version)}
              aria-controls={"target-" + version}
              onClick={() => setExpanded(prev => prev.includes(version)
                ? prev.filter(id => id !== version) : [...prev, version])}>
              <span>{version} · Active</span>
              <strong>{title}</strong>
              <small>{progress(phases, phases.length === 1 ? "phase" : "phases")} complete</small>
              <small>{focus}</small>
            </button>
          ))}
        </div>
        {targets.map(({ version, title, phases, history, note }) => (
          <section key={version} hidden={!expanded.includes(version)} id={"target-" + version}>
            <h3>{version} · {title}</h3>
            <Scope rows={phases} history={history} depth={0} />
            {note && <p>{note}</p>}
          </section>
        ))}
        <h3>Future candidates</h3>
        {future.map(item => (
          <details key={item.letter} className="roadmap-node">
            <summary><span className="roadmap-copy"><strong>{item.letter}</strong> {item.title}</span>
              {item.milestone && <span className="roadmap-status" data-state="Current">Milestone</span>}
            </summary>
            <p>{item.description}</p>
          </details>
        ))}
      </div>
    </dialog>
  );
}
