import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ShareLinkButton } from "../ShareLinkButton";
import { fullReaderUrl } from "./citationChapter";
import { ExternalStudyDialog } from "./ExternalStudyDialog";
import { InterlinearDialog } from "./InterlinearDialog";
import { supportsInterlinearBook } from "./interlinear-preview";
import { bookName, displayPassage, type PassageCatalog } from "./PassageBookOptions";
import type { PassageVerse } from "./PassageVerses";
import type { PassageReference } from "./preview-references";
import { readerLocation, selectedExcerptPassages, verseAddress } from "./reader-location";
import { useRedLetterPreference } from "./red-letter-preference";
import { WordStudyDialog } from "./WordStudyDialog";
import "./bible-reader.css";

function shareExcerpt(verses: readonly PassageVerse[], catalog: PassageCatalog) {
  const passages = selectedExcerptPassages(verses);
  const params = new URLSearchParams({ edition: catalog.lookup.edition });
  for (const passage of passages) params.append("ref", readerLocation(passage));
  const { pathname, search } = fullReaderUrl(params);
  const title = passages.map(passage => displayPassage(passage, catalog)).join("; ");
  return <ShareLinkButton key={search} path={pathname + search} title={title + " (" + catalog.lookup.edition.toUpperCase() + ")"} />;
}

export default function VerseSelectionActions({ catalog, verses, onClear, share, allowStudy = true,
  onOpenReference, children }: {
  catalog: PassageCatalog;
  verses: readonly PassageVerse[];
  onClear: () => void;
  share?: ReactNode;
  allowStudy?: boolean;
  onOpenReference?: (reference: PassageReference) => void;
  children?: ReactNode;
}) {
  const [dialog, setDialog] = useState<"external" | "word" | "interlinear">();
  const [redLetter] = useRedLetterPreference();
  const [status, setStatus] = useState<{ text: string; message: string }>();
  const edition = catalog.lookup.edition.toUpperCase();
  const text = verses.filter(row => row.verse.text).map(({ book, chapter, verse, redLetterExcerpts }) =>
    `${redLetterExcerpts?.join("\n") ?? verse.text}\n— ${bookName(book, catalog)} ${chapter}:${verse.label} (${edition})`).join("\n\n");
  const single = allowStudy && verses.length === 1 && text ? verses[0] : undefined;
  const study = single && single.verse.covers.length === 1 && single.verse.covers[0] === single.verse.label ? single : undefined;
  const close = () => setDialog(undefined);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus({ text, message: "Copied" });
    } catch {
      setStatus({ text, message: "Couldn’t copy" });
    }
  }

  return <div className="reader__selection-actions" role="group" aria-label="Verse selection">
    <button type="button" disabled={!text} onClick={() => void copy()}>Copy</button>
    {!!text && (share ?? shareExcerpt(verses, catalog))}
    {!!text && <button type="button" aria-haspopup="dialog" onClick={() => setDialog("external")}>Open in</button>}
    {study && catalog.getWordLinks && <button type="button" aria-haspopup="dialog" onClick={() => setDialog("word")}>Word Study</button>}
    {study && supportsInterlinearBook(study.book) && <button type="button" aria-haspopup="dialog"
      onClick={() => setDialog("interlinear")}>Interlinear</button>}
    {children}
    <button type="button" onClick={onClear}>Clear selection</button>
    <span role="status">{status?.text === text ? status.message : ""}</span>
    {dialog && createPortal(
      dialog === "external" ? <ExternalStudyDialog catalog={catalog} verses={verses} onClose={close} />
        : !study ? null : dialog === "word" ? <WordStudyDialog selection={study} catalog={catalog}
          redLetter={redLetter} onClose={close} onOpenReference={reference => { close(); onOpenReference?.(reference); }} />
        : <InterlinearDialog catalog={catalog} reference={verseAddress(study)} onClose={close} />,
      document.fullscreenElement ?? document.body,
    )}
  </div>;
}
