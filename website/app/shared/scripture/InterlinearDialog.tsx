import { Fragment, useEffect, useId, useState } from "react";
import { ModalCloseButton } from "../ModalDialog";
import { NavigationIcon } from "../NavigationIcon";
import { interlinearWordsForGroup, type InterlinearGroup, type InterlinearRange, type InterlinearWord } from "./interlinear-alignment";
import { loadInterlinear, loadInterlinearWords } from "./interlinear-preview";
import { bookName, type PassageCatalog } from "./PassageBookOptions";
import { ReaderModal } from "./ReaderDialog";
import { parseReaderLocation } from "./reader-location";
import { LinkedStrongsDefinitions } from "./StrongsPreview";

type Result = Awaited<ReturnType<typeof loadInterlinear>>;
type LinkedText = { range: InterlinearRange; groups: readonly number[] };
type WordDetails = { phrase: string; ids: readonly string[]; forms: ReadonlyMap<string, readonly string[]>; partial: boolean };

function greekLinks(groups: readonly InterlinearGroup[]): LinkedText[] {
  const words = new Map<number, { range: InterlinearRange; groups: number[] }>();
  groups.forEach(([, greek], index) => {
    for (const range of greek) {
      const entry = words.get(range[0]);
      if (entry) entry.groups.push(index);
      else words.set(range[0], { range, groups: [index] });
    }
  });
  return [...words.values()].sort((left, right) => left.range[0] - right.range[0]);
}

function readingLabel(reference: string, catalog: PassageCatalog) {
  const address = parseReaderLocation(reference);
  return address?.verse ? [bookName(address.book, catalog), " ", address.chapter, ":", address.verse].join("") : reference;
}

function ReadingText({ text, links, active, onMatch, language }: {
  text: string;
  links: readonly LinkedText[];
  active: readonly number[];
  onMatch: (groups: readonly number[]) => void;
  language: "en" | "grc";
}) {
  return <p className="interlinear__reading" lang={language}>
    {links.map(({ range: [start, end], groups }, index) => (
      <Fragment key={start}>
        {text.slice(index ? links[index - 1]!.range[1] : 0, start)}
        <button type="button" className="interlinear__linked-word"
          aria-pressed={groups.some(group => active.includes(group))}
          onClick={() => onMatch(groups)}>{text.slice(start, end)}</button>
      </Fragment>
    ))}
    {text.slice(links.at(-1)?.range[1] ?? 0)}
  </p>;
}

function greekPhrase(text: string, ranges: readonly InterlinearRange[]) {
  return ranges.map(([start, end], index) => {
    const gap = index ? text.slice(ranges[index - 1]![1], start) : "";
    return (/\p{L}|\p{M}/u.test(gap) ? " … " : gap) + text.slice(start, end);
  }).join("");
}

export function InterlinearDialog({ catalog, reference, onClose }: {
  catalog: PassageCatalog;
  reference: string;
  onClose: () => void;
}) {
  const titleId = useId();
  const wordDetailsId = useId();
  const [result, setResult] = useState<Result | null>();
  const [retry, setRetry] = useState(0);
  const [active, setActive] = useState<readonly number[]>([]);
  const [details, setDetails] = useState<WordDetails | null>(null);
  const [wordAttempt, setWordAttempt] = useState(0);
  const [tags, setTags] = useState<{ reading: Result["greek"]; attempt: number; words: InterlinearWord[] | null }>();

  useEffect(() => {
    let current = true;
    void loadInterlinear(catalog, reference).then(
      reading => { if (current) setResult(reading); },
      () => { if (current) setResult(null); },
    );
    return () => { current = false; };
  }, [catalog, reference, retry]);

  const greekReading = result?.alignment?.groups.length ? result.greek : null;
  useEffect(() => {
    if (!greekReading) return;
    let current = true;
    void loadInterlinearWords(greekReading).then(
      words => { if (current) setTags({ reading: greekReading, attempt: wordAttempt, words }); },
      () => { if (current) setTags({ reading: greekReading, attempt: wordAttempt, words: null }); },
    );
    return () => { current = false; };
  }, [greekReading, wordAttempt]);

  function toggle(groups: readonly number[]) {
    setActive(current => groups.length === current.length && groups.every(group => current.includes(group)) ? [] : groups);
  }

  function openDetails(index: number, greek: string, phrase: string, words: readonly InterlinearWord[], rangeCount: number) {
    const forms = new Map<string, string[]>();
    for (const { id, range: [start, end] } of words) {
      const form = greek.slice(start, end);
      const current = forms.get(id) ?? [];
      if (!current.includes(form)) forms.set(id, [...current, form]);
    }
    setActive([index]);
    setDetails({ phrase, ids: [...forms.keys()], forms, partial: words.length < rangeCount });
  }

  const displayed = readingLabel(result?.reference ?? reference, catalog);
  const sourceLabel = catalog.lookup.edition.toUpperCase();
  const english = result?.kjv?.verse.text;
  const greek = result?.greek?.verse.text;
  const groups = result?.alignment?.groups ?? [];
  const words = tags?.reading === greekReading && tags.attempt === wordAttempt ? tags.words : undefined;

  return <><ReaderModal titleId={titleId} onClose={onClose} className="reader-dialog interlinear">
    <header className="interlinear__header">
      <div>
        <h2 id={titleId}>Interlinear</h2>
        <p>{displayed}</p>
      </div>
      <ModalCloseButton label="Close Interlinear" onClose={onClose} />
    </header>
    {result === undefined && <p role="status">Loading the verse…</p>}
    {result === null && <div className="reader-dialog__actions interlinear__error" role="status">
      <p>The interlinear reading could not be loaded.</p>
      <button type="button" onClick={() => { setResult(undefined); setRetry(value => value + 1); }}>Retry</button>
    </div>}
    {result && <>
      {result.correspondence === "mapped" && result.reference !== reference &&
        <p className="interlinear__notice">{sourceLabel} {readingLabel(reference, catalog)} corresponds to {displayed} in KJV.</p>}
      {result.correspondence === "different" &&
        <p className="interlinear__notice">{sourceLabel} {readingLabel(reference, catalog)} has a different verse boundary.
          {" "}Some of its corresponding wording is in {sourceLabel} {readingLabel(result.related, catalog)}.
          {" "}{english ? "Showing the same-numbered KJV verse." : "The same-numbered KJV verse is unavailable."}</p>}
      {result.correspondence === "unverified" &&
        <p className="interlinear__notice">The match to {sourceLabel} {readingLabel(reference, catalog)} is unverified.
          {" "}{english ? "Showing the same-numbered KJV verse." : "The same-numbered KJV verse is unavailable."}</p>}
      <div className="interlinear__readings">
        <section>
          <h3>King James Version</h3>
          {english ? <ReadingText text={english} language="en"
            links={groups.map(([range], index) => ({ range, groups: [index] }))}
            active={active} onMatch={toggle} /> : <p>Verse text unavailable.</p>}
        </section>
        <section>
          <h3>Greek Textus Receptus</h3>
          {greek ? <ReadingText text={greek} language="grc"
            links={greekLinks(groups)} active={active} onMatch={toggle} /> : <p>Verse text unavailable.</p>}
        </section>
      </div>
      {result.alignment?.state === "partial" && <p className="interlinear__notice">Partial alignment. Some words have no verified match.</p>}
      {!groups.length && <p className="interlinear__notice">Word alignment is unavailable for this verse.</p>}
      {english && greek && !!groups.length && <section className="interlinear__pairs">
        <h3>Word and phrase matches</h3>
        {words === null && <div className="reader-dialog__actions interlinear__error" role="status">
          <p>Greek word details could not be loaded.</p>
          <button type="button" onClick={() => setWordAttempt(value => value + 1)}>Retry</button>
        </div>}
        <div className="interlinear__pair-labels"><span>KJV</span><span>Greek TR</span></div>
        <ol>
          {groups.map(([[start, end], ranges], index) => {
            const translation = english.slice(start, end);
            const phrase = greekPhrase(greek, ranges);
            const linked = words ? interlinearWordsForGroup(ranges, words) : [];
            return <li className="interlinear__pair-row" key={start}>
              <button className="interlinear__pair-match" type="button" aria-pressed={active.includes(index)} onClick={() => toggle([index])}>
                <span>{translation}</span>
                <span lang="grc">{phrase}</span>
              </button>
              {!!linked.length && <button type="button" className="interlinear__word-details" aria-label={`Word details for ${translation} (${phrase})`}
                title="Word details" aria-haspopup="dialog" onClick={() => openDetails(index, greek, phrase, linked, ranges.length)}>
                <NavigationIcon name="info" />
              </button>}
            </li>;
          })}
        </ol>
      </section>}
      <footer className="interlinear__credits">
        <a href="https://www.crosswire.org/~dmsmith/kjv2011/kjv2.9a/">CrossWire KJV2003, 2016 alignment source</a>
        {" · "}
        <a href="https://www.crosswire.org/~dmsmith/kjv2011/kjv2.9a/mods.d/kjv.conf">Reuse notice and credits</a>
        {["mapped", "different"].includes(result.correspondence) && <>
          <br />Reference mappings adapted from <a href="https://github.com/nida-institute/versification">Copenhagen Alliance / Nida Institute</a>
          {" and "}<a href="https://www.stepbible.org/">STEP Bible</a>. <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
        </>}
      </footer>
    </>}
  </ReaderModal>
    {details && <ReaderModal titleId={wordDetailsId} onClose={() => setDetails(null)}
      className="passage-picker strongs-catalog strongs-catalog__dialog reader-word-study">
      <header>
        <div>
          <h2 id={wordDetailsId}>Word details</h2>
          <p className="reader-word-study__reference"><bdi lang="grc">{details.phrase}</bdi> · {displayed}</p>
        </div>
        <ModalCloseButton label="Close word details" onClose={() => setDetails(null)} />
      </header>
      <div className="passage-picker__body">
        {details.partial && <p className="passage-picker__hint">Some Greek words in this row have no verified Strong’s link.</p>}
        <LinkedStrongsDefinitions ids={details.ids} forms={details.forms} language="greek" inlineOccurrences />
      </div>
    </ReaderModal>}
  </>;
}
