import { useEffect, useId, useState } from "react";
import { ModalCloseButton } from "../ModalDialog";
import { bookName, type PassageCatalog } from "./PassageBookOptions";
import { ReaderModal } from "./ReaderDialog";
import { externalStudyLinks, studyAddresses, type SelectedStudyVerse, type StudyAddress } from "./external-study-links";
import { getPreviewEdition } from "./preview";
import { resolveKjvAnchor } from "./reader-reference-map";

type StudyLinks = Awaited<ReturnType<typeof externalStudyLinks>>;

async function kjvStudyAddresses(catalog: PassageCatalog, addresses: readonly StudyAddress[]) {
  const kjv = await getPreviewEdition("kjv");
  const matches = await Promise.all(addresses.map(async ({ book, chapter, verse }) => {
    const resolved = await resolveKjvAnchor(catalog, kjv, `${book}.${chapter}.${verse}`);
    if (resolved.correspondence === "different") return null;
    const reading = await kjv.lookup.getVerse(resolved.reference);
    if (!reading.ok || reading.value.verse.covers.length !== 1) return null;
    const destination = Number(reading.value.verse.label);
    if (!Number.isSafeInteger(destination) || destination < 1) return null;
    return {
      address: { book: reading.value.book, chapter: reading.value.chapter, verse: destination },
      unverified: resolved.correspondence === "unverified",
    };
  }));
  if (matches.some(match => !match)) return null;
  return {
    addresses: matches.flatMap(match => match ? [match.address] : []),
    unverified: matches.some(match => match?.unverified),
  };
}

export function ExternalStudyDialog({ catalog, verses, onClose }: {
  catalog: PassageCatalog;
  verses: readonly SelectedStudyVerse[];
  onClose: () => void;
}) {
  const titleId = useId();
  const [links, setLinks] = useState<StudyLinks>();

  useEffect(() => {
    let active = true;
    void externalStudyLinks(catalog.lookup.edition, studyAddresses(verses), book => bookName(book, catalog),
      addresses => kjvStudyAddresses(catalog, addresses).catch(() => null))
      .then(result => { if (active) setLinks(result); });
    return () => { active = false; };
  }, [catalog, verses]);

  return <ReaderModal titleId={titleId} onClose={onClose} className="reader-dialog reader-study">
    <div className="modal-heading">
      <h2 id={titleId}>Open in</h2>
      <ModalCloseButton label="Close external study links" onClose={onClose} />
    </div>
    {!links ? <p role="status">Finding study links…</p>
      : !links.some(provider => provider.links.length) ? <p role="status">No study links are available for this selection.</p>
      : <ul className="reader-study__providers">
        {links.map(({ name, edition, links: destinations, unverified }) => <li key={name}>
          {destinations.length === 1
            ? <a className="reader-study__provider" href={destinations[0]!.href} target="_blank" rel="noopener noreferrer"
              title="Opens in a new tab">{name}</a>
            : <span className="reader-study__provider">{name}</span>}
          <span className="reader-study__edition">
            {destinations.length ? `${edition}${unverified ? " · Verse numbering unverified" : ""}` : "Unavailable for this selection"}
          </span>
          {destinations.length > 1 && <ul className="reader-study__passages">
            {destinations.map(({ label, href }) => <li key={href}>
              <a href={href} target="_blank" rel="noopener noreferrer" title="Opens in a new tab">{label}</a>
            </li>)}
          </ul>}
        </li>)}
      </ul>}
  </ReaderModal>;
}
