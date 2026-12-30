import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { Link } from "react-router";
import { buildExercises, courseDisplay, filterPractice, practiceSample, type AlphabetGuide,
  type CourseLanguage, type Exercise, type ProgressScope, type VocabularyTerm,
  type PracticePool } from "./greek-learning-course";
import { getVocabulary, type VocabularyData } from "./greek-learning-data";
import { VocabularyQuiz, type Answer } from "./GreekVocabularyQuiz";
import { dailyReviewTarget, initialPractice, localVocabularyDay, practiceCourse, practiceSummary, readPracticeProgress,
  recordDailyAnswer, recordStudyAnswer, remainingInRound, settlePracticeDays, startDailyReview, startStudyRound,
  type PracticeCourse, type PracticeProgress } from "./vocabulary-practice";
import "./greek-vocabulary.css";

type Mode = "placement" | "free";
type GuidedMode = "study" | "daily";
type Run = { mode: Mode; exercises: Exercise[]; studyOnly: string[] };
type GuidedPrompt = { mode: GuidedMode; session: number; id: string; exercise: Exercise; number: number; total: number };
type View = { kind: "home" | "alphabet" | "study" | "free" }
  | { kind: "quiz"; run: Run }
  | { kind: "result"; run: Run; answers: Answer[] }
  | { kind: "guided"; prompt: GuidedPrompt }
  | { kind: "guided-result"; mode: GuidedMode };

const titles: Record<Mode, string> = { placement: "Check my level", free: "Free Practice" };
const pools: { id: PracticePool; label: string }[] = [
  { id: "current-and-learned", label: "Study pool + learned words" },
  { id: "current", label: "Study pool" },
  { id: "learned", label: "Learned words" },
];
const settings = {
  greek: {
    scopes: ["wordsOfJesus", "newTestament"],
    pools: [{ id: "words-of-jesus", label: "Words of Jesus" }, { id: "new-testament", label: "Full New Testament" }],
  },
  hebrew: {
    scopes: ["torah", "oldTestament"],
    pools: [{ id: "torah", label: "Torah" }, { id: "old-testament", label: "Full Old Testament" }],
  },
} as const satisfies Record<CourseLanguage, {
  scopes: readonly ProgressScope[];
  pools: readonly { id: PracticePool; label: string }[];
}>;
const scopeLabels: Record<ProgressScope, string> = {
  wordsOfJesus: "Words of Jesus", newTestament: "Full New Testament", torah: "Torah", oldTestament: "Full Old Testament",
};
const storageKey = (language: CourseLanguage, version = 2) => "shk." + language + "-vocabulary.progress.v" + version;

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

function PracticeSetup({ data, progress, start }: {
  data: VocabularyData;
  progress: PracticeProgress;
  start: (ids: string[], salt: number) => void;
}) {
  const [pool, setPool] = useState<PracticePool>("current-and-learned");
  const [book, setBook] = useState("");
  const [part, setPart] = useState("");
  const learned = new Set(Object.keys(progress.words).filter(id => progress.words[id]?.reviewScore != null));
  const filtered = filterPractice(data.model, pool, progress.study, learned, book, part);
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

function readProgress(course: PracticeCourse, date: number) {
  const { language } = course.model;
  try {
    const saved = window.localStorage.getItem(storageKey(language)) ?? window.localStorage.getItem(storageKey(language, 1));
    return { progress: saved ? readPracticeProgress(saved, course, date) : initialPractice(course, date), warning: "" };
  } catch {
    return { progress: initialPractice(course, date), warning: "Saved progress could not be loaded. You can import a backup below." };
  }
}

function guidedPrompt(course: PracticeCourse, progress: PracticeProgress, mode: GuidedMode): GuidedPrompt | null {
  const round = mode === "study" ? progress.round : progress.daily;
  const id = round && remainingInRound(round);
  if (!round || !id) return null;
  const session = "serial" in round ? round.serial : round.date;
  const number = round.ids.indexOf(id) + 1;
  const { exercises } = buildExercises(course.model, [id], session + number);
  return exercises[0] ? { mode, session, id, exercise: exercises[0], number, total: round.ids.length } : null;
}

function VocabularyLearning({ data }: { data: VocabularyData }) {
  const { model } = data;
  const { language } = model;
  const { name } = courseDisplay[language];
  const practice = useMemo(() => practiceCourse(model), [model]);
  const { scopes } = settings[language];
  const [saved] = useState(() => readProgress(practice, localVocabularyDay(Date.now())));
  const [progress, setProgress] = useState(saved.progress);
  const latest = useRef(saved.progress);
  const [message, setMessage] = useState(saved.warning);
  const [view, setView] = useState<View>({ kind: "home" });
  const [progressScope, setProgressScope] = useState<ProgressScope>(scopes[0]);
  const importInput = useRef<HTMLInputElement>(null);
  const resetLink = useRef<HTMLButtonElement>(null);

  function persist(next: PracticeProgress) {
    try { window.localStorage.setItem(storageKey(language), JSON.stringify(next)); }
    catch { setMessage("This browser could not save progress. Export a backup to keep it."); }
  }

  function update(transform: (current: PracticeProgress, date: number) => PracticeProgress) {
    const date = localVocabularyDay(Date.now());
    let current = latest.current;
    try {
      const stored = window.localStorage.getItem(storageKey(language));
      if (stored && stored !== JSON.stringify(current)) current = readPracticeProgress(stored, practice, date);
    } catch {
      // A malformed or unavailable backup does not invalidate the in-memory work.
    }
    const next = transform(current, date);
    latest.current = next;
    setProgress(next);
    persist(next);
    return next;
  }

  useEffect(() => {
    const synchronize = () => {
      const date = localVocabularyDay(Date.now());
      let next = settlePracticeDays(practice, latest.current, date);
      try {
        const key = storageKey(language);
        const stored = window.localStorage.getItem(key);
        if (stored) next = readPracticeProgress(stored, practice, date);
        if ((stored || !saved.warning) && stored !== JSON.stringify(next)) {
          window.localStorage.setItem(key, JSON.stringify(next));
        }
      } catch {
        // The working session remains usable and can be exported manually.
      }
      if (JSON.stringify(next) !== JSON.stringify(latest.current)) {
        latest.current = next;
        setProgress(next);
      }
    };
    synchronize();
    const interval = window.setInterval(synchronize, 60_000);
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey(language) && event.newValue) synchronize();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", synchronize);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", synchronize);
    };
  }, [language, practice, saved.warning]);

  useEffect(() => {
    if (view.kind !== "quiz" && view.kind !== "guided") resetLink.current?.focus();
  }, [view.kind]);

  function goHome() {
    update((previous, date) => settlePracticeDays(practice, previous, date));
    setView({ kind: "home" });
  }

  function exportProgress() {
    const current = update((previous, date) => settlePracticeDays(practice, previous, date));
    const object = new Blob([JSON.stringify(current, null, 2)], { type: "application/json" });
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
      const restored = readPracticeProgress(await file.text(), practice, localVocabularyDay(Date.now()));
      update(() => restored);
      setMessage("Progress restored.");
      setView({ kind: "home" });
    } catch {
      setMessage("Could not import this file. Choose a progress export for this version of the " + name + " course.");
    }
  }

  function openRun(mode: Mode, ids: string[], salt = 0) {
    const questions = buildExercises(model, ids, salt, mode === "placement");
    const run: Run = { mode, ...questions };
    setView(run.exercises.length ? { kind: "quiz", run } : { kind: "result", run, answers: [] });
  }

  function showGuided(mode: GuidedMode, current: PracticeProgress, existingSession?: number) {
    const prompt = guidedPrompt(practice, current, mode);
    setView(prompt && (existingSession === undefined || existingSession === prompt.session)
      ? { kind: "guided", prompt } : { kind: "guided-result", mode });
  }

  function startGuided(mode: GuidedMode) {
    const current = update((previous, date) => mode === "study"
      ? startStudyRound(practice, previous, date) : startDailyReview(practice, previous, date));
    showGuided(mode, current);
  }

  const summary = practiceSummary(practice, progress, progressScope);
  const reviewTotal = dailyReviewTarget(practice, progress);
  const reviewed = Object.keys(progress.daily?.answers ?? {}).length;
  const studyInProgress = progress.round && remainingInRound(progress.round);
  const canChooseStart = progress.serial === 0 && Object.keys(progress.words).length === 0;
  const referenceIds = practice.references;

  if (view.kind === "home") return <div className="greek-study">
    <Panel className="greek-study__home">
      <div>
        <h2>Study pool</h2>
        <p className="greek-study__muted">{progress.study.length} in Study · {progress.waiting.length} waiting to return</p>
      </div>
      <button type="button" className="greek-study__primary" disabled={!progress.study.length} onClick={() => setView({ kind: "study" })}>
        {studyInProgress ? "Resume study round" : "Study words"}
      </button>
      {canChooseStart && <div className="greek-study__starting">
        <label>Starting unit<select value={Math.max(0, model.course.units.findIndex(unit => unit.ids.includes(progress.study[0]!)))} onChange={event => {
          const unit = model.course.units[Number(event.target.value)]!;
          update((_, date) => initialPractice(practice, date, model.order.indexOf(unit.ids[0]!)));
        }}>
          {model.course.units.map((item, index) => <option key={item.number} value={index}>Unit {item.number}</option>)}
        </select></label>
        <button type="button" onClick={() => openRun("placement", model.course.units[0]!.ids)}>Check my level</button>
      </div>}
    </Panel>
    <div className="greek-study__actions">
      <button type="button" disabled={!reviewTotal || reviewed >= reviewTotal} onClick={() => startGuided("daily")}>
        <strong>{reviewed && reviewed < reviewTotal ? "Resume daily review" : "Daily review"}</strong>
        <span>{reviewTotal ? [reviewed, reviewTotal].join(" of ") + " checked today" : "No learned words to review"}</span>
      </button>
      <button type="button" onClick={() => setView({ kind: "free" })}><strong>Free Practice</strong><span>Choose a word pool</span></button>
      <button type="button" onClick={() => setView({ kind: "alphabet" })}><strong>Alphabet guide</strong><span>{data.alphabet.letters.length} letters</span></button>
    </div>
    {progress.changes.missedDays > 0 && <p className="greek-study__notice" role="status">
      {progress.changes.missedDays} missed {progress.changes.missedDays === 1 ? "review day" : "review days"}. {progress.changes.lapsed.length} returned to Study.
    </p>}
    <Panel>
      <div className="greek-study__section-heading">
        <h2>Your progress</h2>
        <label><select aria-label="Progress scope" value={progressScope} onChange={event =>
          setProgressScope(event.target.value as ProgressScope)}>
          {scopes.map(scope => <option key={scope} value={scope}>{scopeLabels[scope]}</option>)}
        </select></label>
      </div>
      <dl className="greek-study__progress">
        <div><dt>Words learned</dt><dd>{summary.learned.toLocaleString("en-US")} <span>/ {summary.total.toLocaleString("en-US")}</span></dd>
          <progress max={Math.max(1, summary.total)} value={summary.learned} aria-label="Words learned" /></div>
        <div><dt>KJV-linked vocabulary coverage</dt><dd>{(summary.coverage * 100).toFixed(1)}%</dd>
          <progress max={1} value={summary.coverage} aria-label="KJV-linked vocabulary coverage" /></div>
      </dl>
      {summary.attempts > 0 && <p className="greek-study__muted">First answers: {summary.correct} of {summary.attempts} correct</p>}
      <p className="greek-study__muted">Scored words learned: {summary.scorableLearned.toLocaleString("en-US")} of {summary.scorable.toLocaleString("en-US")}</p>
      {!!referenceIds.length && <StudyReferences ids={referenceIds} model={model} />}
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
  else if (view.kind === "free") content = <PracticeSetup data={data} progress={progress}
    start={(ids, salt) => openRun("free", ids, salt)} />;
  else if (view.kind === "study") content = <Panel>
    <div className="greek-study__section-heading"><h2>Study pool</h2><p>{progress.study.length} words</p></div>
    <ul className="greek-study__words">{progress.study.map(id => <WordCard key={id} term={model.terms.get(id)!} language={language} />)}</ul>
    <button type="button" className="greek-study__primary" disabled={!progress.study.length} onClick={() => startGuided("study")}>
      {studyInProgress ? "Resume practice" : "Practice these words"}
    </button>
  </Panel>;
  else if (view.kind === "guided") {
    const { prompt } = view;
    content = <Panel>
      <h2>{prompt.mode === "study" ? "Study practice" : "Daily review"}</h2>
      <VocabularyQuiz key={[prompt.mode, prompt.session, prompt.id].join("-")} model={model} initial={[prompt.exercise]} retryMisses={false}
        questionLabel={["Word", prompt.number, "of", prompt.total].join(" ")}
        onFirstAnswer={answer => update((current, date) => prompt.mode === "study"
          ? recordStudyAnswer(practice, current, date, prompt.session, answer.id, answer.correct)
          : recordDailyAnswer(practice, current, date, prompt.session, answer.id, answer.correct))}
        onFinish={() => showGuided(prompt.mode, latest.current, prompt.session)} />
    </Panel>;
  } else if (view.kind === "guided-result") {
    const round = view.mode === "daily" ? progress.daily : progress.round;
    const answers = Object.values(round?.answers ?? {});
    content = <Panel>
      <h2>{view.mode === "daily" ? "Daily review" : "Study round"}</h2>
      <p role="status">{answers.length ? [answers.filter(Boolean).length, "of", answers.length, "correct on the first attempt."].join(" ")
        : "There are no further questions in this round."}</p>
      {progress.changes.learned.length > 0 && <p>{progress.changes.learned.length} moved to Review today.</p>}
      {progress.changes.returned.length > 0 && <p>{progress.changes.returned.length} returned to Study today.</p>}
      {view.mode === "study" && progress.study.length > 0 && <button type="button" className="greek-study__primary" onClick={() => startGuided("study")}>Continue studying</button>}
    </Panel>;
  } else if (view.kind === "quiz") {
    const { run } = view;
    content = <Panel>
      <h2>{titles[run.mode]}</h2>
      <VocabularyQuiz model={model} initial={run.exercises} retryMisses={false} onFirstAnswer={() => {}}
        onFinish={answers => setView({ kind: "result", run, answers })} />
    </Panel>;
  } else if (view.kind === "result") {
    const { run, answers } = view;
    const correct = answers.filter(answer => answer.correct).length;
    const recommendedUnit = answers.length === 20 && correct >= 16 ? 2 : 1;
    content = <Panel>
      <h2>{run.mode === "placement" ? "Suggested starting point" : "Free Practice complete"}</h2>
      <p role="status">{answers.length ? [correct, "of", answers.length, "correct on the first attempt."].join(" ")
        : "No scored questions were available for this selection."}</p>
      {!!run.studyOnly.length && <StudyReferences ids={run.studyOnly} model={model} />}
      {run.mode === "placement" && canChooseStart && <button type="button" className="greek-study__primary" onClick={() => {
        const unit = model.course.units[recommendedUnit - 1]!;
        const missed = recommendedUnit === 2 ? answers.filter(answer => !answer.correct).map(answer => answer.id) : [];
        update((previous, date) => previous.serial || Object.keys(previous.words).length ? previous
          : initialPractice(practice, date, model.order.indexOf(unit.ids[0]!), missed));
        setView({ kind: "home" });
      }}>Start at Unit {recommendedUnit}</button>}
      {run.mode === "free" && <button type="button" onClick={() => setView({ kind: "free" })}>Choose another practice set</button>}
    </Panel>;
  }
  return <div className="greek-study">
    <button className="greek-study__back" type="button" ref={resetLink} onClick={goHome}>← Vocabulary home</button>
    {content}
  </div>;
}

function StudyReferences({ ids, model }: { ids: string[]; model: VocabularyData["model"] }) {
  return <details>
    <summary>Study references ({ids.length.toLocaleString("en-US")})</summary>
    <p className="greek-study__muted">These entries are available for reading and Strong’s reference.</p>
    <ReferenceWords ids={ids} model={model} />
  </details>;
}

function ReferenceWords({ ids, model }: { ids: string[]; model: VocabularyData["model"] }) {
  const [limit, setLimit] = useState(20);
  return <>
    <ul className="greek-study__words">{ids.slice(0, limit).map(id => <WordCard key={id} term={model.terms.get(id)!} language={model.language} />)}</ul>
    {limit < ids.length && <button type="button" onClick={() => setLimit(value => value + 20)}>Show more study references</button>}
  </>;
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
