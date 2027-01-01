import { ChoicePicker } from "../ChoicePicker";
import { displayPassage } from "./PassageBookOptions";
import { PassageVerses, type PassageVerse } from "./PassageVerses";
import type { PassageReference } from "./preview-references";
import { parseReaderLocation, verseAddress } from "./reader-location";
import { changeSplitSide, type SplitCell, type SplitPair } from "./split-verse-pairs";
import { splitLabel, type SplitReading } from "./split-view-readings";

type Props = {
  reading: SplitReading;
  redLetter: boolean;
  followCrossReference: (reference: PassageReference, edition: string) => void;
  onChange: (pair: SplitPair, side: keyof SplitPair) => void;
};

export function SplitViewReading({ reading, redLetter, followCrossReference, onChange }: Props) {
  const { passage, catalog, rows, choices, pair, headings } = reading;
  const sides = ["left", "right"] as const;
  const format = (ref: string) => displayPassage(parseReaderLocation(ref)!, catalog);

  function verseText(row: PassageVerse, edition: SplitReading["left"], showAddress: boolean) {
    const ref = verseAddress(row);
    return <div key={ref}>
      {showAddress && <span className="split-reading__native">{format(ref)}</span>}
      <PassageVerses verses={[row]} bookNames={catalog.bookNames} language={edition.language}
        direction={edition.direction === "rtl" ? "rtl" : "ltr"} redLetter={redLetter} hideVerseNumber
        followCrossReference={target => followCrossReference(target, edition.id)} />
    </div>;
  }

  function cell(side: keyof SplitPair, item: SplitCell, anchor: string) {
    const edition = reading[side];
    return <div key={side} className="split-reading__cell" role="group" aria-label={edition.label}>
      <span className="split-reading__mobile-label" aria-hidden="true">{splitLabel(edition.id)}</span>
      {item.gap && !item.readings.length && <p className="split-reading__gap">
        {item.gap === "marker-only" ? "Editorial marker only." : "No corresponding verse."}
      </p>}
      {item.readings.map(row => verseText(row, edition, item.readings.length > 1 || verseAddress(row) !== anchor))}
      {item.shared && <p className="split-reading__gap">Shared by {item.shared.map(format).join(" and ")}.</p>}
      {item.context && <p className="split-reading__gap">The opening clause appears at the end of {format(item.context)}.</p>}
    </div>;
  }

  return <div className="split-reading" aria-label="Split View">
    <header className="split-reading__columns">
      {sides.map(side => <ChoicePicker key={side} label={side === "left" ? "First translation" : "Second translation"}
        value={pair[side]} choices={choices.map(({ id, label }) => ({ id, label, shortLabel: id === "wlc" ? "WLC" : splitLabel(id) }))}
        onChange={id => onChange(changeSplitSide(pair, side, id), side)} />)}
    </header>
    {headings.length > 0 && <div className="split-reading__headings">
      <strong>Hebrew Psalm heading</strong>
      {headings.map(row => verseText(row, reading.left.id === "wlc" ? reading.left : reading.right, true))}
    </div>}
    {rows.map(row => {
      const address = [passage.book, passage.chapter, row.label].join(".");
      const selected = row.label === passage.verse || undefined;
      return <section className="split-reading__row" key={address} aria-label={"Verse " + row.label}
        data-verse-address={address} data-selected={selected} tabIndex={selected ? -1 : undefined}>
        <bdi className="split-reading__number">{row.label}</bdi>
        {cell("left", row.left, address)}
        {cell("right", row.right, address)}
      </section>;
    })}
  </div>;
}
