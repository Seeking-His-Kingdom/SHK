type Props = {
  mode: "on" | "off" | "unavailable";
  toggle: () => void;
  timer?: boolean;
  answers?: boolean;
};

export function SoundToggle({ mode, toggle, timer = false, answers = false }: Props) {
  const on = mode === "on";
  const name = timer ? "Timer sound" : answers ? "Answer sounds" : "Sound";
  const retry = timer ? "Retry timer sound" : answers ? "Retry answer sounds" : "Retry sound";
  const label = mode === "unavailable" ? retry : name;
  const text = mode === "unavailable" ? retry : name + (on ? " on" : " off");
  return <button type="button" className="game-sound" aria-pressed={on}
    aria-label={label} title={text} onClick={toggle}>
    <svg viewBox="0 0 28 28" aria-hidden="true" stroke="currentColor" strokeWidth="2.5"
      strokeLinecap="round" strokeLinejoin="round" fill="none">
      {timer ? <>
        <circle cx="12" cy="16" r="9" />
        <path d="M12 16v-5m-3-8h6m-3 0v3" />
        <path d={on ? "M22 5q4 4 3 9" : "M3 4l21 21"} />
      </> : <>
        <path d="M3 10h5l6-6v20l-6-6H3Z" fill="currentColor" />
        <path d={on ? "M18 9q5 5 0 10m4-14q9 9 0 18" : "m19 11 6 6m0-6-6 6"} />
      </>}
    </svg>
    <span>{text}</span>
  </button>;
}
