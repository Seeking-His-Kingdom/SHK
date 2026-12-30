import { useId, useMemo } from "react";
import { ModalCloseButton } from "../ModalDialog";
import { displayPassage, type PassageCatalog } from "./PassageBookOptions";
import { PassageVerses, type PassageVerse } from "./PassageVerses";
import type { PassageReference } from "./preview-references";
import { ReaderModal } from "./ReaderDialog";
import "./passage-picker.css";
import "./strongs-catalog.css";

export function WordStudyDialog({ selection, catalog, redLetter, onClose, onOpenReference }: {
  selection: PassageVerse;
  catalog: PassageCatalog;
  redLetter: boolean;
  onClose: () => void;
  onOpenReference: (selection: PassageReference) => void;
}) {
  const headingId = useId();
  const { book, chapter, verse } = selection;
  const reference = displayPassage({ book, chapter: String(chapter), verse: verse.label }, catalog);
  const verses = useMemo(() => [{ book, chapter, verse }], [book, chapter, verse]);

  return <ReaderModal titleId={headingId} onClose={onClose} className="passage-picker strongs-catalog strongs-catalog__dialog reader-word-study">
    <header>
      <div>
        <h2 id={headingId}>Word Study</h2>
        <p className="reader-word-study__reference">{reference} · KJV</p>
      </div>
      <ModalCloseButton label="Close Word Study" onClose={onClose} />
    </header>
    <div className="passage-picker__body">
      <PassageVerses verses={verses} bookNames={catalog.bookNames} language="en" direction="ltr" redLetter={redLetter}
        hideVerseNumber loadWordLinks={catalog.getWordLinks} wordStudy followCrossReference={onOpenReference} />
    </div>
  </ReaderModal>;
}
