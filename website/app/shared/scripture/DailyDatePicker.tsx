import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { NavigationIcon } from "../NavigationIcon";
import { shiftDay, shiftMonth } from "./daily-navigation";

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const longDate = new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeZone: "UTC" });
const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const firstDate = "1000-01-01"; // Same four-digit year range as devotional links.

export function DailyDatePicker({ date, today, onChange }: {
  date: string;
  today: string;
  onChange: (date: string) => void;
}) {
  const [cursor, setCursor] = useState<string | null>(null);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const calendar = useRef<HTMLDivElement>(null);
  const currentDay = useRef<HTMLButtonElement>(null);
  const open = cursor !== null;
  const month = (cursor ?? date).slice(0, 7);
  const start = month + "-01";
  const count = new Date(shiftDay(shiftMonth(start, 1), -1)).getUTCDate();

  useEffect(() => {
    if (!open) return;
    function dismiss(event: Event) {
      if (!container.current?.contains(event.target as Node)) setCursor(null);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);

  useLayoutEffect(() => {
    // Respect the fixed header and phone tabs, including months that need six rows.
    if (!calendar.current) return;
    const before = window.scrollY;
    calendar.current.scrollIntoView({ block: "nearest" });
    const shifted = window.scrollY;
    return () => {
      if (shifted !== before && window.scrollY === shifted) window.scrollTo({ top: before });
    };
  }, [open, month]);

  useEffect(() => {
    if (cursor) currentDay.current?.focus();
  }, [cursor]);

  function close() {
    setCursor(null);
    trigger.current?.focus({ preventScroll: true });
  }

  function choose(day: string) {
    if (open || day === today || day === firstDate) close();
    onChange(day);
  }

  function move(day: string) {
    setCursor(day < firstDate ? firstDate : day > today ? today : day);
  }

  function dayKey(event: KeyboardEvent) {
    if (!cursor) return;
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const offset = offsets[event.key];
    if (offset) move(shiftDay(cursor, offset));
    else if (event.key === "PageUp" || event.key === "PageDown") move(shiftMonth(cursor, event.key === "PageUp" ? -1 : 1));
    else if (event.key === "Home") move(start);
    else if (event.key === "End") move(shiftDay(start, count - 1));
    else return;
    event.preventDefault();
  }

  return <div className="daily-dates" role="group" aria-label="Daily readings by date" ref={container}
    onKeyDown={event => {
      if (open && event.key === "Escape") {
        event.preventDefault();
        close();
      }
    }}>
    {date > firstDate && <button type="button" className="daily-dates__previous" aria-label="Previous day"
      onClick={() => choose(shiftDay(date, -1))}><NavigationIcon name="chevron" /></button>}
    <button type="button" ref={trigger} className="daily-dates__date" aria-haspopup="dialog"
      aria-label={"Choose date, " + (date === today ? "today, " : "") + longDate.format(new Date(date))}
      aria-expanded={open} onClick={() => setCursor(open ? null : date)}>
      <NavigationIcon name="calendar" />
      <span aria-live="polite">{date === today && "Today · "}<time dateTime={date}>{shortDate.format(new Date(date))}</time></span>
      <NavigationIcon name="chevron" />
    </button>
    {date < today && <button type="button" aria-label="Next day" onClick={() => choose(shiftDay(date, 1))}>
      <NavigationIcon name="chevron" />
    </button>}
    {cursor && <div ref={calendar} className="daily-calendar" role="dialog" aria-label="Choose a Daily reading">
      <div className="daily-calendar__month">
        <button type="button" className="daily-dates__previous" aria-label="Previous month" disabled={start === firstDate}
          onClick={() => move(shiftMonth(cursor, -1))}><NavigationIcon name="chevron" /></button>
        <strong aria-live="polite">{monthLabel.format(new Date(start))}</strong>
        <button type="button" aria-label="Next month" disabled={month === today.slice(0, 7)}
          onClick={() => move(shiftMonth(cursor, 1))}><NavigationIcon name="chevron" /></button>
      </div>
      <div className="daily-calendar__days" onKeyDown={dayKey}>
        {weekdays.map(name => <span aria-hidden="true" key={name}>{name}</span>)}
        {Array.from({ length: count }, (_, index) => {
          const day = shiftDay(start, index);
          return <button key={day} type="button" disabled={day > today} aria-pressed={day === date}
            aria-current={day === today ? "date" : undefined} aria-label={longDate.format(new Date(day))}
            tabIndex={day === cursor ? 0 : -1} ref={day === cursor ? currentDay : null}
            style={index === 0 ? { gridColumnStart: new Date(start).getUTCDay() + 1 } : undefined}
            onClick={() => choose(day)}>{index + 1}</button>;
        })}
      </div>
      <button type="button" className="daily-calendar__today" onClick={() => choose(today)}>Today</button>
    </div>}
  </div>;
}
