import { useId } from "react";
import { ContextualLink } from "../ContextualLink";
import { ModalCloseButton } from "../ModalDialog";
import { NavigationIcon } from "../NavigationIcon";
import { favoriteVersesName, parallelGospelsName } from "../site-map/current";
import { ReaderModal } from "./ReaderDialog";

type Mode = "single" | "speech" | "favorites" | "split" | "devotional";

export function ReaderModes({ current, actions, splitHint, parallels, connections, onClose }: {
  current: Mode;
  actions: Record<Mode, (() => void) | undefined>;
  splitHint: string;
  parallels: string;
  connections: string;
  onClose: () => void;
}) {
  const titleId = useId();
  function option(mode: Mode, label: string, icon: Parameters<typeof NavigationIcon>[0]["name"], hint?: string) {
    const active = current === mode;
    return <button type="button" aria-pressed={active} disabled={!active && !actions[mode]}
      onClick={active ? onClose : actions[mode]}>
      <NavigationIcon name={icon} />
      <span>{label}{hint && <small>{hint}</small>}</span>
      {active && <span aria-hidden="true">✓</span>}
    </button>;
  }
  return <ReaderModal titleId={titleId} onClose={onClose} className="reader-dialog reader-modes">
    <div className="modal-heading">
      <h2 id={titleId}>Modes and tools</h2>
      <ModalCloseButton label="Close modes and tools" onClose={onClose} />
    </div>
    <h3>Reading modes</h3>
    <div className="reader-modes__group">
      {option("single", "Single View", "bible")}
      {option("split", "Split View", "columns", actions.split ? undefined : splitHint)}
      {option("speech", "Words of Jesus only", "cross", actions.speech ? undefined : "Available in KJV and WEB.")}
      {option("favorites", favoriteVersesName, "star", "KJV only")}
      {option("devotional", "Daily Devotional", "calendar", "Bible in a Year · Daily Psalm and Proverb")}
    </div>
    <h3>Study tools</h3>
    <div className="reader-modes__group">
      <ContextualLink to={parallels} returnLabel="Reader">
        <NavigationIcon name="books" />{parallelGospelsName}<NavigationIcon name="chevron" />
      </ContextualLink>
      <ContextualLink to={connections} returnLabel="Reader">
        <NavigationIcon name="connections" />Testament Connections<NavigationIcon name="chevron" />
      </ContextualLink>
    </div>
  </ReaderModal>;
}
