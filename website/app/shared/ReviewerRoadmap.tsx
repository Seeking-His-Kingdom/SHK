import { useEffect, useRef, useState } from "react";
import { ModalCloseButton } from "./ModalDialog";
import { future, targets, updated, type Candidate, type FutureTarget, type Target, type Work } from "./reviewerSnapshot";

function progress(rows: Work[], unit: string) {
  const complete = rows.filter(row => row.state === "Complete").length;
  const cancelled = rows.filter(row => row.state === "Cancelled").length;
  return cancelled
    ? `${complete} ${unit} complete · ${cancelled} cancelled`
    : `${complete}/${rows.length} ${unit}`;
}

const levels = ["phase", "step", "work package"];

function Candidates({ items, depth, original = false }: { items: Candidate[]; depth: number; original?: boolean }) {
  const level = levels[depth];
  return (
    <details className="roadmap-history">
      <summary>
        {original ? `Original ${level} candidates` : `Provisional ${level}${items.length === 1 ? "" : "s"}`} ({items.length})
      </summary>
      <ul>
        {items.map(item => (
          <li key={item.letter}>
            <strong>{item.letter} · {item.title}</strong>
            <span>{item.outcome ?? "Provisional"}</span>
            {!!item.children?.length && <Candidates depth={depth + 1} items={item.children} />}
          </li>
        ))}
      </ul>
    </details>
  );
}

function Scope({ rows, depth, history = [] }: { rows: Work[]; depth: number; history?: Candidate[] }) {
  const candidates = history.concat(rows.flatMap(row => row.from
    ? [{ letter: row.from, title: row.title, outcome: "Promoted → " + row.id + (row.state === "Cancelled" ? " · Cancelled" : "") }]
    : [])).sort((a, b) => a.letter.localeCompare(b.letter));

  return (
    <div className="roadmap-scope">
      {rows.map(row => {
        const { id, children, state, revisions } = row;
        const proposals = row.history?.filter(item => !item.outcome).length ?? 0;
        const heading = (
          <>
            <span className="roadmap-copy">
              <strong>{id}</strong> {row.title}
              {children && <small>{progress(children, levels[depth + 1] + (children.length === 1 ? "" : "s"))}</small>}
              {proposals > 0 && (
                <small>{proposals} provisional {levels[depth + 1]}{proposals === 1 ? "" : "s"}</small>
              )}
              {revisions && <small>{revisions.length} revisions</small>}
            </span>
            <span className="roadmap-status" data-state={state}>{state}</span>
          </>
        );
        return children || revisions || row.history?.length ? (
          <details key={id} open={state === "In progress"} className="roadmap-node">
            <summary>{heading}</summary>
            {(children || row.history) && <Scope rows={children ?? []} history={row.history} depth={depth + 1} />}
            {revisions && <ol>{revisions.map((title, i) => <li key={title}>R{i + 1} · {title}</li>)}</ol>}
          </details>
        ) : <div key={id} className="roadmap-leaf">{heading}</div>;
      })}
      {!!candidates.length && <Candidates items={candidates} depth={depth} original />}
    </div>
  );
}

const active = targets.filter(target => target.state === "Active");
const archived = targets.filter(target => target.state === "Complete").reverse();

type RoadmapEntry = Target | FutureTarget;

function targetLabel(target: RoadmapEntry) {
  return "letter" in target ? `Candidate ${target.letter}` : target.version;
}

function RoadmapTarget({ target }: { target: RoadmapEntry }) {
  const provisional = "letter" in target;
  const label = targetLabel(target);
  const [expanded, setExpanded] = useState(!provisional && target.state === "Active");
  const sectionId = "target-" + (provisional ? target.letter : target.version);

  return (
    <div className="roadmap-scope">
      <div className="roadmap-targets">
        <button type="button" aria-expanded={expanded} aria-controls={sectionId}
          onClick={() => setExpanded(current => !current)}>
          <span>{label} · {provisional ? (target.milestone ? "Milestone" : "Provisional") : target.state}</span>
          <strong>{target.title}</strong>
          {provisional ? (
            !!target.phases?.length && <small>{target.phases.length} provisional {target.phases.length === 1 ? "phase" : "phases"}</small>
          ) : (
            <>
              <small>{progress(target.phases, target.phases.length === 1 ? "phase" : "phases")} complete</small>
              <small>{target.focus}</small>
            </>
          )}
        </button>
      </div>
      <section hidden={!expanded} id={sectionId}>
        <h3>{label} · {target.title}</h3>
        {provisional ? (
          <>
            <p>{target.description}</p>
            {!!target.phases?.length && <Candidates items={target.phases} depth={0} />}
          </>
        ) : (
          <>
            <Scope rows={target.phases} history={target.history} depth={0} />
            {target.note && <p>{target.note}</p>}
          </>
        )}
      </section>
    </div>
  );
}

function RoadmapGroup({ title, entries }: { title: string; entries: RoadmapEntry[] }) {
  if (!entries.length) return null;
  return (
    <details className="roadmap-node">
      <summary><span className="roadmap-copy">{title} ({entries.length})</span></summary>
      {entries.map(target => <RoadmapTarget key={targetLabel(target)} target={target} />)}
    </details>
  );
}

interface RoadmapProps {
  trigger: HTMLButtonElement;
  onClose: () => void;
}

export function ReviewerRoadmap({ trigger, onClose }: RoadmapProps) {
  const dialog = useRef<HTMLDialogElement>(null);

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
      <header className="modal-heading">
        <div>
          <h2 id="roadmap-title">Development roadmap</h2>
          <p>Updated {updated}</p>
        </div>
        <ModalCloseButton label="Close roadmap" onClose={onClose} />
      </header>
      <div className="roadmap-body" tabIndex={0} role="region" aria-label="Roadmap details">
        {active.map(target => <RoadmapTarget key={target.version} target={target} />)}
        <hr />
        <RoadmapGroup title="Roadmap Archive" entries={archived} />
        <RoadmapGroup title="Future Roadmap" entries={future} />
      </div>
    </dialog>
  );
}
