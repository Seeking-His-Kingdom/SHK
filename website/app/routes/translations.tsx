import { useEffect, useId, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import attributions from "../data/scripture-attributions.v1.json";
import { ContextualLink } from "../shared/ContextualLink";
import { ModalDialog } from "../shared/ModalDialog";
import { NavigationIcon } from "../shared/NavigationIcon";
import { PageHeading } from "../shared/PageHeading";
import { currentSiteMap } from "../shared/site-map/current";
import { requireDestinationUrl } from "../shared/site-map/projection";

declare const __SHK_STAGING__: boolean;

const readerEnabled = import.meta.env.DEV || __SHK_STAGING__;
const loadPreview = readerEnabled && !import.meta.env.SSR
  ? () => import("../shared/scripture/preview")
  : null;
const readerPath = requireDestinationUrl(currentSiteMap, "immersive-bible");
const sourcesPath = requireDestinationUrl(currentSiteMap, "sources-and-attributions");
const sources = new Map(attributions.map(entry => [entry.id, entry]));

const languages = {
  en: { heading: "English", direction: "ltr" },
  grc: { heading: "Greek", direction: "ltr" },
  he: { heading: "Hebrew", direction: "rtl" },
} as const;
type Language = keyof typeof languages;

const details = [
  { id: "kjv", code: "KJV", language: "en", scope: "Old and New Testaments" },
  { id: "web", code: "WEB", language: "en", scope: "Old and New Testaments" },
  { id: "asv", code: "ASV", language: "en", scope: "Old and New Testaments" },
  { id: "bsb", code: "BSB", language: "en", scope: "Old and New Testaments" },
  { id: "bbe", code: "BBE", language: "en", scope: "Old and New Testaments",
    note: "Uses a limited English vocabulary for easier reading." },
  { id: "lxx2012", code: "LXX2012", name: "English Septuagint", language: "en",
    scope: "Septuagint Old Testament and additional books" },
  { id: "grctr", code: "TR", language: "grc", scope: "New Testament",
    sample: { reference: "JHN.1.1", label: "John 1:1" } },
  { id: "grclxx", code: "LXX", language: "grc", scope: "Septuagint Old Testament and additional books" },
  { id: "wlc", code: "WLC", language: "he", scope: "Hebrew Bible · Old Testament" },
] as const satisfies readonly {
  id: string;
  code: string;
  name?: string;
  language: Language;
  scope: string;
  note?: string;
  sample?: { reference: string; label: string };
}[];

const editions = details.map(detail => {
  const source = sources.get(detail.id);
  if (!source) throw new Error("Missing translation attribution for " + detail.id);
  return {
    ...detail, source,
    name: "name" in detail ? detail.name : source.label.replace(` (${detail.code})`, ""),
    sample: "sample" in detail ? detail.sample
      : { reference: "GEN.1.1", label: "Genesis 1:1" },
  };
});
type Edition = (typeof editions)[number];

function SampleVerse({ edition }: { edition: Edition }) {
  const [text, setText] = useState<string | null | undefined>(undefined);
  const { reference, label } = edition.sample;

  useEffect(() => {
    if (!loadPreview) return;
    let active = true;
    void loadPreview().then(async ({ getPreviewEdition }) => {
      const { lookup } = await getPreviewEdition(edition.id);
      const verse = await lookup.getVerse(reference);
      if (active) setText(verse.ok ? verse.value.verse.text : null);
    }).catch(() => { if (active) setText(null); });
    return () => { active = false; };
  }, [edition.id, reference]);

  return <figure className="translation-entry__sample">
    <figcaption>{label}</figcaption>
    {text ? <blockquote lang={edition.language} dir={languages[edition.language].direction}>{text}</blockquote>
      : <p role="status">{text === undefined ? "Loading sample…" : "Sample unavailable."}</p>}
  </figure>;
}

function EditionDetails({ edition, onClose }: { edition: Edition; onClose: () => void }) {
  const titleId = useId();
  const readerQuery = new URLSearchParams({ edition: edition.id, ref: edition.sample.reference });

  return <ModalDialog className="translation-entry" titleId={titleId}
    returnFocusId={"translation-" + edition.id} onClose={onClose}>
    <header>
      <h2 id={titleId}>{edition.name}</h2>
      <button type="button" onClick={onClose} aria-label="Close translation details"><NavigationIcon name="close" /></button>
    </header>
    {"note" in edition && <p>{edition.note}</p>}
    <dl className="translation-entry__facts">
      <div><dt>Abbreviation</dt><dd>{edition.code}</dd></div>
      <div><dt>Language</dt><dd>{languages[edition.language].heading}</dd></div>
      {edition.source.edition && <div><dt>Edition</dt><dd>{edition.source.edition}</dd></div>}
      <div><dt>Coverage</dt><dd>{edition.scope} · {edition.source.bookCount} books</dd></div>
    </dl>
    {readerEnabled && <SampleVerse edition={edition} />}
    <div className="translation-entry__links">
      {readerEnabled && <ContextualLink className="translation-entry__read" to={readerPath + "?" + readerQuery}>
        Open in Immersive Bible
      </ContextualLink>}
      <ContextualLink to={sourcesPath + "#" + edition.id}>Source and rights</ContextualLink>
    </div>
  </ModalDialog>;
}

export default function BibleTranslations() {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const entry = editions.find(edition => edition.id === params.get("edition"));

  function searchFor(id?: string) {
    const next = new URLSearchParams(params);
    if (id) next.set("edition", id);
    else next.delete("edition");
    return next.toString();
  }

  function closeEntry() {
    if (location.state?.translationEntry === entry?.id) void navigate(-1);
    else void navigate({ search: searchFor(), hash: location.hash }, { replace: true, preventScrollReset: true });
  }

  return <article className="content-page translations-page" data-content-width="standard">
    <title>Bible Translations | Seeking His Kingdom</title>
    <PageHeading>Bible Translations</PageHeading>
    <div className="translations-page__groups">
      {Object.entries(languages).map(([language, { heading }]) => (
        <section className="content-page__panel translations-page__group" key={language} aria-labelledby={language + "-editions"}>
          <h2 id={language + "-editions"}>{heading}</h2>
          <ul>
            {editions.filter(edition => edition.language === language).map(edition => (
              <li key={edition.id}>
                <Link id={"translation-" + edition.id} to={{ search: searchFor(edition.id), hash: location.hash }}
                  state={{ translationEntry: edition.id }}
                  preventScrollReset aria-haspopup="dialog">
                  <span className="translations-page__code">{edition.code}</span>
                  <span>{edition.name}</span>
                  <NavigationIcon name="arrow-right" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
    <p><ContextualLink to={sourcesPath}>Sources and Attributions</ContextualLink></p>
    {entry && <EditionDetails key={entry.id} edition={entry} onClose={closeEntry} />}
  </article>;
}
