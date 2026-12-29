import { PassageVerses } from "./PassageVerses";
import type { PassageReference } from "./preview-references";
import type { SplitReading } from "./split-view-readings";

export function SplitViewReading({ reading, redLetter, followCrossReference }: {
  reading: SplitReading;
  redLetter: boolean;
  followCrossReference: (reference: PassageReference) => void;
}) {
  const { passage, catalog, rows } = reading;
  const base = { book: passage.book, chapter: Number(passage.chapter) };

  return <div className="split-reading" aria-label="Split View">
    <header className="split-reading__columns">
      <h3>King James Version</h3>
      <h3>Greek Textus Receptus</h3>
    </header>
    {rows.map(row => {
      const address = [passage.book, passage.chapter, row.label].join(".");
      const selected = row.label === passage.verse || undefined;
      return <section className="split-reading__row" key={address} aria-label={"Verse " + row.label}
        data-verse-address={address} data-selected={selected} tabIndex={selected ? -1 : undefined}>
        <bdi className="split-reading__number">{row.label}</bdi>
        <div className="split-reading__cell" role="group" aria-label="King James Version">
          <span className="split-reading__mobile-label" aria-hidden="true">KJV</span>
          {row.kjv ? <PassageVerses verses={[{ ...base, verse: row.kjv }]} bookNames={catalog.bookNames}
            language="en" direction="ltr" redLetter={redLetter} hideVerseNumber followCrossReference={followCrossReference} />
            : <p className="split-reading__gap">No reading at this verse number.</p>}
        </div>
        <div className="split-reading__cell" role="group" aria-label="Greek Textus Receptus">
          <span className="split-reading__mobile-label" aria-hidden="true">Greek TR</span>
          {row.greek ? <PassageVerses verses={[{ ...base, verse: row.greek }]} bookNames={catalog.bookNames}
            language="grc" direction="ltr" hideVerseNumber followCrossReference={followCrossReference} />
            : <p className="split-reading__gap">No reading at this verse number.</p>}
        </div>
        {row.uncertain && <p className="split-reading__notice">These records have different or grouped verse boundaries.</p>}
      </section>;
    })}
  </div>;
}
