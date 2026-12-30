import { Fragment, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ContextualLink } from "../ContextualLink";
import { StrongsConcordance } from "./StrongsConcordance";
import type { PassageReference } from "./preview-references";
import { getStrongsEntry } from "./preview";
import type { StrongsEntry, StrongsLanguage } from "./preview";

type Result = { status: "loading" | "missing" | "error" } | { status: "ready"; entry: StrongsEntry };

const lookupLabels = {
  greek: { name: "Greek", example: "G3056" },
  hebrew: { name: "Hebrew", example: "H0430" },
};

export function StrongsPreview({ language, creditsUrl, onClose, openVerse }: {
  language: StrongsLanguage;
  creditsUrl: string;
  onClose: () => void;
  openVerse?: (selection: PassageReference, label: string) => void;
}) {
  const { name, example } = lookupLabels[language];
  const [value, setValue] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const request = useRef(0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = ++request.current;
    setResult({ status: "loading" });
    try {
      const entry = await getStrongsEntry(language, value);
      if (id === request.current) setResult(entry ? { status: "ready", entry } : { status: "missing" });
    } catch {
      if (id === request.current) setResult({ status: "error" });
    }
  }

  return (
    <details className="passage-picker__strongs">
      <summary>{name} Strong’s lookup</summary>
      <form onSubmit={(event) => { void submit(event); }}>
        <label>{name} Strong’s number
          <input required value={value} placeholder={"e.g. " + example} autoComplete="off" onChange={(event) => {
            request.current++;
            setValue(event.currentTarget.value);
            setResult(null);
          }} />
        </label>
        <button type="submit">Look up word</button>
      </form>
      <div aria-live="polite">
        {result?.status === "loading" && <p>Loading {name} dictionary…</p>}
        {result?.status === "missing" && <p>No {name} entry found. Try {example}.</p>}
        {result?.status === "error" && <p>The {name} dictionary could not be loaded. Try again.</p>}
        {result?.status === "ready" && <StrongsDefinition entry={result.entry} openVerse={openVerse} />}
      </div>
      <p><ContextualLink to={creditsUrl} onClick={onClose}>Dictionary source and license</ContextualLink></p>
    </details>
  );
}

export function StrongsTitle({ entry }: { entry: StrongsEntry }) {
  const greek = entry.id.startsWith("G");
  return (
    <>{entry.id} <bdi lang={greek ? "grc" : "he"} dir={greek ? "ltr" : "rtl"}>{entry.lemma_unicode}</bdi>
      {entry.lemma_translit && <> · {entry.lemma_translit}</>}</>
  );
}

export function StrongsDefinition({ entry, heading: Heading = "h3", labelDefinition, forms, openVerse, inlineOccurrences }: {
  entry: StrongsEntry;
  heading?: "h2" | "h3" | "h4" | false;
  labelDefinition?: boolean;
  forms?: readonly string[];
  openVerse?: (selection: PassageReference, label: string) => void;
  inlineOccurrences?: boolean;
}) {
  const greek = entry.id.startsWith("G");
  return (
    <>
      {Heading && <Heading><StrongsTitle entry={entry} /></Heading>}
      {!!forms?.length && <p className="strongs-definition__field">
        <strong>In this verse</strong>{" "}<bdi lang={greek ? "grc" : "he"}>{forms.join(" · ")}</bdi>
      </p>}
      {!!entry.partsOfSpeech?.length && (
        <p className="strongs-definition__field">
          <strong>{entry.partsOfSpeech.length === 1 ? "Part of speech" : "Parts of speech"}</strong>{" "}
          <span>{entry.partsOfSpeech.join(", ")}</span>
        </p>
      )}
      {entry.definition && <p className="strongs-definition__field">
        {labelDefinition && <><strong>Definition</strong>{" "}</>}
        <span>{entry.definition}</span>
      </p>}
      {entry.kjv_def && <p className="strongs-definition__field">
        <strong>KJV renderings</strong>{" "}<span>{entry.kjv_def}</span>
      </p>}
      {(openVerse || inlineOccurrences) && <StrongsConcordance key={entry.id} id={entry.id}
        language={greek ? "greek" : "hebrew"} openVerse={openVerse} inlineOccurrences={inlineOccurrences} />}
    </>
  );
}

export function LinkedStrongsDefinitions({ ids, language, forms, openVerse, inlineOccurrences = false }: {
  ids: readonly string[];
  language: StrongsLanguage;
  forms?: ReadonlyMap<string, readonly string[]>;
  openVerse?: (selection: PassageReference, label: string) => void;
  inlineOccurrences?: boolean;
}) {
  const name = lookupLabels[language].name;
  const [result, setResult] = useState<{ ids: readonly string[]; language: StrongsLanguage; entries: (StrongsEntry | null)[] | null }>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    void Promise.all(ids.map(id => getStrongsEntry(language, id))).then(
      entries => { if (current) setResult({ ids, language, entries }); },
      () => { if (current) setResult({ ids, language, entries: null }); },
    );
    return () => { current = false; };
  }, [ids, language, attempt]);

  const entries = result?.ids === ids && result.language === language ? result.entries : undefined;
  return <>
    {entries === undefined && <p role="status">Loading {name} definition…</p>}
    {entries === null && <p role="status">The definition could not be loaded. <button type="button" onClick={() => {
      setResult(undefined);
      setAttempt(value => value + 1);
    }}>Retry</button></p>}
    {entries?.map((entry, index) => {
      const id = ids[index]!;
      const content = entry
        ? <StrongsDefinition entry={entry} heading={inlineOccurrences ? "h3" : "h4"}
          forms={forms?.get(id)} labelDefinition={inlineOccurrences} openVerse={openVerse} inlineOccurrences={inlineOccurrences} />
        : <p>{id} is unavailable in the {name} dictionary.</p>;
      return entries.length > 1
        ? <div key={id} className="strongs-definition__card">{content}</div>
        : <Fragment key={id}>{content}</Fragment>;
    })}
  </>;
}
