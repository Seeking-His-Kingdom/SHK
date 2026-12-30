import { NavigationIcon } from "../NavigationIcon";

export function ChapterButton({ direction, destination, onClick, labeled = false, marked = false }: {
  direction: "previous" | "next";
  destination?: string;
  onClick: () => void;
  labeled?: boolean;
  marked?: boolean;
}) {
  const label = (direction === "previous" ? "Previous" : "Next") + (marked ? " marked chapter" : " chapter");
  return (
    <button type="button" className={`reader__arrow reader__arrow--${direction}`} disabled={!destination}
      aria-label={destination ? `${label}, ${destination}` : label} onClick={onClick}>
      <NavigationIcon name="arrow-right" />{labeled && <span>{label}</span>}
    </button>
  );
}
