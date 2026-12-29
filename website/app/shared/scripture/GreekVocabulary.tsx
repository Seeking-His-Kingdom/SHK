import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { Link } from "react-router";
import { batchSize, buildExercises, courseDisplay, filterPractice, practiceSample, type AlphabetGuide,
  type CourseLanguage, type Exercise, type ProgressScope, type VocabularyTerm, type VocabularyUnit,
  type PracticePool } from "./greek-learning-course";
import { getVocabulary, type VocabularyData } from "./greek-learning-data";
import { deferStudyReferences, dueWords, finishBatch, initialProgress, introduce, parseProgress, progressSummary, recordFirstReview,
  setStartingUnit, type VocabularyProgress } from "./greek-learning-progress";
import { VocabularyQuiz, type Answer } from "./GreekVocabularyQuiz";
import "./greek-vocabulary.css";

type Mode = "learn" | "review" | "placement" | "free";
type Run = { mode: Mode; exercises: Exercise[]; studyOnly: string[]; unit?: VocabularyUnit };
type View = { kind: "home" | "alphabet" | "study" | "free" }
  | { kind: "quiz"; run: Run }
  | { kind: "result"; run: Run; answers: Answer[] };

const titles: Record<Mode, string> = { learn: "Unit practice", review: "Review", placement: "Check my level", free: "Free Practice" };
const pools: { id: PracticePool; label: string }[] = [
  { id: "current-and-learned", label: "Current unit + learned words" },
  { id: "current", label: "Current unit" },
  { id: "learned", label: "Learned words" },
];
const settings = {
  greek: {
    stages: ["words-of-jesus", "remaining-new-testament"],
    scopes: ["wordsOfJesus", "newTestament"],
    pools: [{ id: "words-of-jesus", label: "Words of Jesus" }, { id: "new-testament", label: "Full New Testament" }],
  },
  hebrew: {
    stages: ["torah", "remaining-old-testament"],
    scopes: ["torah", "oldTestament"],
    pools: [{ id: "torah", label: "Torah" }, { id: "old-testament", label: "Full Old Testament" }],
  },
} as const satisfies Record<CourseLanguage, {
  stages: readonly VocabularyUnit["stage"][];
  scopes: readonly ProgressScope[];
  pools: readonly { id: PracticePool; label: string }[];
}>;
const stageLabels: Record<VocabularyUnit["stage"], string> = {
  "words-of-jesus": "Words of Jesus",
  "remaining-new-testament": "Remaining New Testament",
  torah: "Torah",
  "remaining-old-testament": "Remaining Old Testament",
};
const scopeLabels: Record<ProgressScope, string> = {
  wordsOfJesus: "Words of Jesus", newTestament: "Full New Testament", torah: "Torah", oldTestament: "Full Old Testament",
};
const storageKey = (language: CourseLanguage) => "shk." + language + "-vocabulary.progress.v1";

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={"greek-study__panel " + className}>{children}</section>;
}

function WordCard({ term, language }: { term: VocabularyTerm; language: CourseLanguage }) {
  const { lang, dir } = courseDisplay[language];
  return <li className="greek-study__word">
    <div className="greek-study__word-heading">
      <strong lang={lang} dir={dir}>{term.headword}</strong>
      {term.transliteration && <span>{term.transliteration}</span>}
    </div>
    {term.clue && <p>{term.clue}</p>}
    <details>
      <summary>Meaning and renderings</summary>
      {term.definition && <p>{term.definition}</p>}
      {term.renderings.length > 0 && <p>KJV renderings include {term.renderings.map(([phrase]) => phrase).join(", ")}.</p>}
      <Link to={"/bible/strongs/" + language + "?entry=" + term.id}>Strong’s {term.id}</Link>
    </details>
  </li>;
}

function Alphabet({ guide }: { guide: AlphabetGuide }) {
  const { name, lang, dir } = courseDisplay[guide.language];
  const letters = guide.language === "hebrew" ? guide.letters.map(letter => ({
    ...letter, forms: [letter.form, letter.final].filter(Boolean), transliterations: [letter.transliteration],
  })) : guide.letters.map(letter => ({
    ...letter, forms: [letter.uppercase, letter.lowercase, ...(letter.alternateLowercase ?? [])],
    transliterations: [letter.transliteration, ...(letter.alternateTransliterations ?? [])],
  }));
  return <Panel>
    <div className="greek-study__section-heading"><h2>{name} alphabet</h2><p>{guide.pronunciation.convention}</p></div>
    <ul className="greek-study__alphabet">
      {letters.map(letter => <li key={letter.name}>
        <strong lang={lang} dir={dir}>{letter.forms.join(" ")}</strong>
        <div>
          <h3>{letter.name}</h3>
          <p className="greek-study__muted">Transliteration {letter.transliterations.join(" / ")}</p>
          <p>{letter.sound}</p>
        </div>
      </li>)}
    </ul>
    {guide.notes.map(note => <p key={note}>{note}</p>)}
    {guide.language === "hebrew" && <div className="greek-study__vowels">
      <h3>Vowel marks</h3>
      <ul className="greek-study__alphabet">{guide.vowels.map(vowel => <li key={vowel.name}>
        <strong lang={lang} dir={dir}>{vowel.form}</strong>
        <div><h3>{vowel.name}</h3><p>{vowel.sound}</p></div>
      </li>)}</ul>
    </div>}
    <p className="greek-study__muted">{guide.pronunciation.note} <a href={guide.pronunciation.source.url}>Pronunciation reference</a></p>
  </Panel>;
}

function PracticeSetup({ data, unit, progress, start }: {
  data: VocabularyData;
  unit: VocabularyUnit;
  progress: VocabularyProgress;
  start: (ids: string[], salt: number) => void;
}) {
  const [pool, setPool] = useState<PracticePool>("current-and-learned");
  const [book, setBook] = useState("");
  const [part, setPart] = useState("");
  const learned = new Set(Object.entries(progress.words).flatMap(([id, word]) => word && word.learnedAt !== null ? [id] : []));
  const filtered = filterPractice(data.model, pool, unit.ids, learned, book, part);
  return <Panel>
    <h2>Free Practice</h2>
    <div className="greek-study__filters">
      <label>Word pool<select value={pool} onChange={event => setPool(event.target.value as PracticePool)}>
        {[...pools, ...settings[data.model.language].pools].map(item =>
          <option value={item.id} key={item.id}>{item.label}</option>)}
      </select></label>
      <label>Book<select value={book} onChange={event => setBook(event.target.value)}>
        <option value="">All books</option>
        {data.books.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      <label>Part of speech<select value={part} onChange={event => setPart(event.target.value)}>
        <option value="">All parts of speech</option>
        {data.model.parts.map(label => <option key={label}>{label}</option>)}
      </select></label>
    </div>
    <div className="greek-study__answer-row">
      <p role="status">{filtered.length ? `${filtered.length.toLocaleString("en-US")} words available` : "No words match this selection."}</p>
      <button type="button" disabled={!filtered.length} className="greek-study__primary" onClick={() => {
        const salt = Date.now();
        start(practiceSample(filtered, salt), salt);
      }}>Start practice</button>
    </div>
  </Panel>;
}

function readProgress(data: VocabularyData) {
  try {
    const stored = window.localStorage.getItem(storageKey(data.model.language));
    return { progress: stored ? parseProgress(stored, data.model) : initialProgress(data.model.course), warning: "" };
  } catch {
    return { progress: initialProgress(data.model.course), warning: "Saved progress could not be loaded. You can import a backup below." };
  }
}

function VocabularyLearning({ data }: { data: VocabularyData }) {
  const { model } = data;
  const { course, language } = model;
  const { name } = courseDisplay[language];
  const { stages, scopes } = settings[language];
  const [saved] = useState(() => readProgress(data));
  const [progress, setProgress] = useState(saved.progress);
  const [changed, setChanged] = useState(false);
  const [message, setMessage] = useState(saved.warning);
  const [view, setView] = useState<View>({ kind: "home" });
  const [progressScope, setProgressScope] = useState<ProgressScope>(scopes[0]);
  const [now, setNow] = useState(() => Date.now());
  const importInput = useRef<HTMLInputElement>(null);
  const resetLink = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!changed) return;
    try { window.localStorage.setItem(storageKey(language), JSON.stringify(progress)); }
    catch { queueMicrotask(() => setMessage("This browser could not save progress. Export a backup to keep it.")); }
  }, [changed, language, progress]);
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(interval);
  }, []);
  useEffect(() => { resetLink.current?.focus(); }, [view.kind]);

  function update(next: (previous: VocabularyProgress) => VocabularyProgress) {
    setChanged(true);
    setProgress(next);
  }
  function goHome() {
    setNow(Date.now());
    setView({ kind: "home" });
  }
  function exportProgress() {
    const object = new Blob([JSON.stringify(progress, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(object);
    const link = document.createElement("a");
    link.href = url;
    link.download = "shk-" + language + "-vocabulary-progress.json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Progress exported.");
  }
  async function importProgress(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    try {
      const restored = parseProgress(await file.text(), model);
      update(() => restored);
      setMessage("Progress restored.");
      goHome();
    } catch {
      setMessage("Could not import this file. Choose a progress export for this version of the " + name + " course.");
    }
  }

  const unit = course.units[progress.unit - 1] ?? course.units[0]!;
  const batchNumber = progress.batch + 1;
  const batchCount = Math.ceil(unit.ids.length / batchSize);
  const batch = unit.ids.slice(progress.batch * batchSize, batchNumber * batchSize);
  const due = dueWords(progress, now);
  const summary = progressSummary(model, progress, progressScope);
  function openRun(mode: Mode, ids: string[], salt = 0, learningUnit?: VocabularyUnit) {
    const questionSet = buildExercises(model, ids, salt, mode === "placement");
    const run: Run = { mode, ...questionSet, unit: learningUnit };
    setView(run.exercises.length ? { kind: "quiz", run } : { kind: "result", run, answers: [] });
    if (mode === "learn") update(previous => introduce(previous, ids, Date.now()));
  }

  if (view.kind === "home") return <div className="greek-study">
    <Panel className="greek-study__home">
      <div>
        <p className="greek-study__stage">{stageLabels[unit.stage]}</p>
        <h2>Unit {unit.number} <span>of {course.units.length}</span></h2>
        <p className="greek-study__muted">{unit.ids.length} entries · Study group {batchNumber} of {batchCount}</p>
      </div>
      <button type="button" className="greek-study__primary" onClick={() => setView({ kind: "study" })}>
        {progress.completed.includes(unit.number) ? "Study again" : batchNumber > 1 ? "Resume unit" : "Study unit"}
      </button>
      <div className="greek-study__starting">
        <label>Choose a unit<select value={unit.number} onChange={event => {
          const selected = Number(event.target.value);
          update(previous => setStartingUnit(previous, selected));
        }}>
          {stages.map(stage =>
            <optgroup key={stage} label={stageLabels[stage]}>
              {course.units.filter(item => item.stage === stage).map(item => <option key={item.number} value={item.number}>
                Unit {item.number}{progress.completed.includes(item.number) ? " (complete)" : ""}
              </option>)}
            </optgroup>)}
        </select></label>
        <button type="button" onClick={() => openRun("placement", course.units[0]!.ids)}>Check my level</button>
      </div>
    </Panel>
    <div className="greek-study__actions">
      <button type="button" disabled={!due.length} onClick={() => openRun("review", due.slice(0, 20), 1)}>
        <strong>Review</strong><span>{due.length ? `${due.length} due` : "None due"}</span>
      </button>
      <button type="button" onClick={() => setView({ kind: "free" })}><strong>Free Practice</strong><span>Choose a word pool</span></button>
      <button type="button" onClick={() => setView({ kind: "alphabet" })}><strong>Alphabet guide</strong><span>{data.alphabet.letters.length} letters</span></button>
    </div>
    <Panel>
      <div className="greek-study__section-heading">
        <h2>Your progress</h2>
        <label><select aria-label="Progress scope" value={progressScope} onChange={event =>
          setProgressScope(event.target.value as ProgressScope)}>
          {scopes.map(scope => <option key={scope} value={scope}>{scopeLabels[scope]}</option>)}
        </select></label>
      </div>
      <dl className="greek-study__progress">
        <div><dt>Words learned</dt><dd>{summary.words.toLocaleString("en-US")} <span>/ {summary.total.toLocaleString("en-US")}</span></dd>
          <progress max={summary.total} value={summary.words} aria-label="Words learned" /></div>
        <div><dt>KJV-linked vocabulary coverage</dt><dd>{(summary.coverage * 100).toFixed(1)}%</dd>
          <progress max={1} value={summary.coverage} aria-label="KJV-linked vocabulary coverage" /></div>
      </dl>
      {summary.attempts > 0 && <p className="greek-study__muted">First-attempt review accuracy: {summary.correct} of {summary.attempts} correct</p>}
      <div className="greek-study__buttons">
        <button type="button" onClick={exportProgress}>Export progress</button>
        <button type="button" onClick={() => importInput.current?.click()}>Import progress</button>
        <input type="file" ref={importInput} hidden accept=".json,application/json" onChange={event => { void importProgress(event); }} />
      </div>
      {message && <p className="greek-study__notice" role="status">{message}</p>}
    </Panel>
  </div>;

  let content: ReactNode;
  if (view.kind === "alphabet") content = <Alphabet guide={data.alphabet} />;
  else if (view.kind === "free") content = <PracticeSetup data={data} unit={unit} progress={progress}
    start={(ids, salt) => openRun("free", ids, salt)} />;
  else if (view.kind === "study") content = <Panel>
    <div className="greek-study__section-heading"><h2>Unit {unit.number}</h2><p>Study group {batchNumber} of {batchCount}</p></div>
    <ul className="greek-study__words">{batch.map(id => <WordCard key={id} term={model.terms.get(id)!} language={language} />)}</ul>
    <button type="button" className="greek-study__primary" onClick={() => openRun("learn", batch, progress.batch, unit)}>Practice these words</button>
  </Panel>;
  else if (view.kind === "quiz") {
    const { run } = view;
    content = <Panel>
      <h2>{titles[run.mode]}</h2>
      <VocabularyQuiz model={model} initial={run.exercises} retryMisses={run.mode === "review"}
        onFirstAnswer={answer => { if (run.mode === "review") update(previous => recordFirstReview(previous, answer.id, answer.correct, Date.now())); }}
        onFinish={answers => {
          if (run.mode === "learn" && run.unit) {
            const finishedUnit = run.unit;
            update(previous => finishBatch(previous, finishedUnit, course));
          }
          setView({ kind: "result", run, answers });
        }} />
    </Panel>;
  } else if (view.kind === "result") {
    const { run, answers } = view;
    const correct = answers.filter(answer => answer.correct).length;
    const recommendedUnit = answers.length === 20 && correct >= 16 ? 2 : 1;
    content = <Panel>
      <h2>{run.mode === "placement" ? "Suggested starting point" : titles[run.mode] + " complete"}</h2>
      <p role="status">{answers.length ? `${correct} of ${answers.length} correct on the first attempt.` : "No scored questions were available for this selection."}</p>
      {run.studyOnly.length > 0 && <details>
        <summary>Study references ({run.studyOnly.length})</summary>
        <ul className="greek-study__words">{run.studyOnly.map(id =>
          <WordCard key={id} term={model.terms.get(id)!} language={language} />)}</ul>
      </details>}
      {run.mode === "review" && run.studyOnly.length > 0 && <button type="button" onClick={() => {
        update(previous => deferStudyReferences(previous, run.studyOnly, Date.now()));
        goHome();
      }}>Return these words to tomorrow’s review</button>}
      {run.mode === "placement" && <>
        <p>We suggest starting at Unit {recommendedUnit}.</p>
        <button type="button" className="greek-study__primary" onClick={() => {
          update(previous => {
            const selected = setStartingUnit(previous, recommendedUnit);
            const missed = answers.filter(answer => !answer.correct).map(answer => answer.id);
            return recommendedUnit === 2 ? introduce(selected, missed, Date.now(), true) : selected;
          });
          goHome();
        }}>Start at Unit {recommendedUnit}</button>
      </>}
      {run.mode === "learn" && <button type="button" className="greek-study__primary" onClick={() => {
        if (run.exercises.length === 0 && run.unit) {
          const finished = run.unit;
          update(previous => finishBatch(previous, finished, course));
          goHome();
        } else if (unit.number === course.units.length && progress.completed.includes(unit.number)) goHome();
        else setView({ kind: "study" });
      }}>{!run.exercises.length ? "Finish study group" : unit.number === course.units.length && progress.completed.includes(unit.number)
        ? "Return to vocabulary home" : `Study Unit ${unit.number}, group ${batchNumber}`}</button>}
      {run.mode === "free" && <button type="button" onClick={() => setView({ kind: "free" })}>Choose another practice set</button>}
    </Panel>;
  }
  return <div className="greek-study">
    <button className="greek-study__back" type="button" ref={resetLink} onClick={goHome}>← Vocabulary home</button>
    {content}
  </div>;
}

export default function Vocabulary({ language = "greek" }: { language?: CourseLanguage }) {
  const { name } = courseDisplay[language];
  const [data, setData] = useState<VocabularyData | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void getVocabulary(language).then(value => { if (active) setData(value); }, () => { if (active) setError(true); });
    return () => { active = false; };
  }, [attempt, language]);
  if (data?.model.language === language) return <VocabularyLearning key={language} data={data} />;
  return <div className="greek-study"><Panel>
    {error ? <><p role="alert">{name} vocabulary data could not be loaded.</p>
      <button type="button" onClick={() => { setError(false); setAttempt(value => value + 1); }}>Try again</button></>
      : <p role="status">Loading the {name} vocabulary course…</p>}
  </Panel></div>;
}
