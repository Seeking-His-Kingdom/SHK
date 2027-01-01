import { lazy, Suspense, useRef, useState, type ReactNode } from "react";
import type { PassageCatalog } from "./PassageBookOptions";
import type { PassageVerse } from "./PassageVerses";
import { selectedRows, verseAddress } from "./reader-location";

// Game pages only need the study tools once someone selects Scripture.
const VerseSelectionActions = lazy(() => import("./VerseSelectionActions"));

type Selection = { scope: string; addresses: ReadonlySet<string>; anchor?: string; entry?: number };

export function useVerseSelection(scope: string, initial?: ReadonlySet<string>) {
  const [selection, setSelection] = useState<Selection>();
  const current = selection?.scope === scope ? selection : undefined;
  const addresses = current?.addresses ?? initial;
  const anchor = current?.anchor ?? addresses?.values().next().value;

  function clear() {
    setSelection({ scope, addresses: new Set() });
  }

  function toggle(address: string, entry?: number) {
    const next = new Set(addresses);
    if (next.has(address)) next.delete(address);
    else next.add(address);
    const last = next.has(address) ? address : [...next].at(-1);
    setSelection({ scope, addresses: next, anchor: last, entry: last === address ? entry : undefined });
  }

  return { current, addresses, anchor, toggle, clear };
}

export function useExcerptSelection(verses: readonly PassageVerse[], catalog: PassageCatalog) {
  const { addresses, anchor, current, toggle, clear } = useVerseSelection("excerpts");
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = selectedRows(verses, addresses);
  const activeIndex = current?.entry ?? verses.findIndex(row => verseAddress(row) === anchor);

  function renderVerse(index: number, content: ReactNode, cited = false) {
    const address = verseAddress(verses[index]!);
    return <>
      <button type="button" ref={index === activeIndex ? trigger : undefined} className="scripture-excerpt" data-cited={cited || undefined}
        aria-pressed={!!addresses?.has(address)} data-verse-address={address}
        onClick={event => {
          const selection = window.getSelection();
          if (selection && !selection.isCollapsed && selection.containsNode(event.currentTarget, true)) return;
          toggle(address, index);
        }}>{content}</button>
      {index === activeIndex && <Suspense fallback={<span role="status">Loading verse actions…</span>}>
        <VerseSelectionActions catalog={catalog} verses={selected} onClear={() => {
          trigger.current?.focus({ preventScroll: true });
          clear();
        }} />
      </Suspense>}
    </>;
  }

  return renderVerse;
}
