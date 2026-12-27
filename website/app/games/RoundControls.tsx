import { useEffect, useRef, type ReactNode } from "react";

export function Step({ title, children }: { title: string; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const node = heading.current;
    if (document.activeElement !== document.body && !node?.parentElement?.contains(document.activeElement)) return;
    node?.focus({ preventScroll: true });
    node?.scrollIntoView({ block: "nearest" });
  }, [title]);
  return (
    <>
      <h2 tabIndex={-1} ref={heading}>{title}</h2>
      {children}
    </>
  );
}

export function Script({ say, note }: { say: string; note: string }) {
  return (
    <>
      <div className="round__speech">
        <strong>Read aloud</strong>
        <p>“{say}”</p>
      </div>
      <p className="round__note"><strong>Host only</strong> {note}</p>
    </>
  );
}

export function Seats({ seats, selected, select }: {
  seats: number[]; selected: number[]; select: (seat: number) => void;
}) {
  return (
    <div className="round__seats">
      {seats.map(seat => (
        <button key={seat} type="button" aria-pressed={selected.includes(seat)}
          onClick={() => select(seat)}>Seat {seat}</button>
      ))}
    </div>
  );
}

export function Next({ children, onClick, disabled = false }: {
  children: ReactNode; onClick: () => void; disabled?: boolean;
}) {
  return (
    <button className="deal__primary" type="button" disabled={disabled}
      onClick={event => { if (event.detail <= 1) onClick(); }}>
      {children}
    </button>
  );
}
