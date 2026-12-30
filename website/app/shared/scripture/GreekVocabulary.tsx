import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { Link } from "react-router";
import { NavigationIcon } from "../NavigationIcon";
import { buildExercises, buildPracticeQuestion, courseDisplay, filterPractice, practiceSample, type AlphabetGuide,
  type CourseLanguage, type Exercise, type ProgressScope, type VocabularyTerm,
  type PracticePool } from "./greek-learning-course";
import { getVocabulary, type VocabularyData } from "./greek-learning-data";
import { CorrectVocabularyAnswer, VocabularyQuiz, type Answer } from "./GreekVocabularyQuiz";
import { VocabularyTank } from "./VocabularyTank";
import { dailyReviewTarget, initialPractice, localVocabularyDay, practiceCourse, practiceReviewIds, practiceSummary, readPracticeProgress,
  recordDailyAnswer, recordStudyAnswer, remainingInRound, settlePracticeDays, startDailyReview, startStudyRound,
  type PracticeCourse, type PracticeProgress } from "./vocabulary-practice";
import "./greek-vocabulary.css";

type Mode = "placement" | "free";
type GuidedMode = "study" | "daily";
type Run = { mode: Mode; exercises: Exercise[]; studyOnly: string[] };
type GuidedPrompt = { mode: GuidedMode; session: number; id: string; exercise: Exercise; number: number; total: number };
type View = { kind: "home" | "alphabet" | "study" | "review-pool" | "check-in" | "references" | "recap" | "free" }
  | { kind: "quiz"; run: Run }
  | { kind: "result"; run: Run; answers: Answer[] }
  | { kind: "guided"; prompt: GuidedPrompt; previousCorrect?: string | undefined }
  | { kind: "guided-result"; mode: GuidedMode; previousCorrect?: string | undefined };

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

function WordCard({ term, language, score }: { term: VocabularyTerm; language: CourseLanguage; score?: number | null | undefined }) {
  const { lang, dir } = courseDisplay[language];
  return <li className="greek-study__word">
    <div className="greek-study__word-heading">
      <strong lang={lang} dir={dir}>{term.headword}</strong>
      {term.transliteration && <span>{term.transliteration}</span>}
      {score != null && <span className="vocabulary-word__score">{score}% review score</span>}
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
  start: (ids: string[], salt: number, pool: readonly string[]) => void;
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
        start(practiceSample(filtered, salt), salt, filtered);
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
  const pool = [...progress.study, ...practiceReviewIds(course, progress)];
  const exercise = buildPracticeQuestion(course.model, id, pool, progress.words[id]?.attempts ?? 0, session * 31 + number);
  return exercise ? { mode, session, id, exercise, number, total: round.ids.length } : null;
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
  const options = useRef<HTMLDetailsElement>(null);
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
      if (options.current) options.current.open = false;
      setView({ kind: "home" });
    } catch {
      setMessage("Could not import this file. Choose a progress export for this version of the " + name + " course.");
    }
  }

  function openRun(mode: Mode, ids: string[], salt = 0, pool?: readonly string[]) {
    const questions = buildExercises(model, ids, salt, mode === "placement", pool);
    const run: Run = { mode, ...questions };
    setView(run.exercises.length ? { kind: "quiz", run } : { kind: "result", run, answers: [] });
  }

  function showGuided(mode: GuidedMode, current: PracticeProgress, existingSession?: number, previousCorrect?: string) {
    const prompt = guidedPrompt(practice, current, mode);
    setView(prompt && (existingSession === undefined || existingSession === prompt.session)
      ? { kind: "guided", prompt, previousCorrect } : { kind: "guided-result", mode, previousCorrect });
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

  const reviewIds = practiceReviewIds(practice, progress);
  const reviewPending = reviewed < reviewTotal;
  const hasRecap = !!(progress.changes.studyAnswered || reviewed || progress.changes.missedDays);
  const needsCheckIn = reviewPending || !!(progress.changes.missedDays && !progress.changes.checkedIn);
  const reviewText = reviewTotal ? [reviewed, reviewTotal].join(" of ") + " reviewed today" : "No words due today";

  function openCheckIn() {
    update((previous, date) => {
      const settled = settlePracticeDays(practice, previous, date);
      return { ...settled, changes: { ...settled.changes, checkedIn: true } };
    });
    setView({ kind: "check-in" });
  }

  function continueStudy() {
    if (studyInProgress) startGuided("study");
    else setView({ kind: "study" });
  }

  if (view.kind === "home") return <div className="greek-study vocabulary-home">
    <Panel className="vocabulary-home__panel">
      <div className="vocabulary-home__heading">
        <h2>Your vocabulary</h2>
        <details className="vocabulary-options" ref={options} onKeyDown={event => {
          if (event.key !== "Escape" || !event.currentTarget.open) return;
          event.preventDefault();
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }}>
          <summary><NavigationIcon name="settings" /> Options</summary>
          <div className="vocabulary-options__menu">
            <button type="button" onClick={() => setView({ kind: "free" })}>Free Practice</button>
            <button type="button" onClick={() => setView({ kind: "alphabet" })}>Alphabet guide</button>
            {!!referenceIds.length && <button type="button" onClick={() => setView({ kind: "references" })}>Study references</button>}
            <button type="button" onClick={exportProgress}>Export progress</button>
            <button type="button" onClick={() => importInput.current?.click()}>Import progress</button>
            {canChooseStart && <div className="vocabulary-options__placement">
              <label>Starting unit<select value={Math.max(0, model.course.units.findIndex(unit => unit.ids.includes(progress.study[0]!)))} onChange={event => {
                const unit = model.course.units[Number(event.target.value)]!;
                update((_, date) => initialPractice(practice, date, model.order.indexOf(unit.ids[0]!)));
              }}>
                {model.course.units.map((item, index) => <option key={item.number} value={index}>Unit {item.number}</option>)}
              </select></label>
              <button type="button" onClick={() => openRun("placement", model.course.units[0]!.ids)}>Check my level</button>
            </div>}
          </div>
        </details>
        <input type="file" ref={importInput} hidden accept=".json,application/json" onChange={event => { void importProgress(event); }} />
      </div>
      <VocabularyTank summary={summary} scope={progressScope} onScope={setProgressScope}
        scopes={scopes.map(id => ({ id, label: scopeLabels[id] }))} />
      <div className="vocabulary-home__practice">
        <div>
          <h3>Today</h3>
          <p className="greek-study__muted">{reviewText}</p>
          {reviewTotal > 0 && <progress value={reviewed} max={reviewTotal} aria-label="Today's daily review" />}
        </div>
        {needsCheckIn ? <button type="button" className="greek-study__primary"
          onClick={() => reviewPending && reviewed > 0 ? startGuided("daily") : openCheckIn()}>
          {reviewPending && reviewed > 0 ? "Resume daily review" : "Check review pool"}
        </button> : <button type="button" className="greek-study__primary" disabled={!progress.study.length} onClick={continueStudy}>
          {studyInProgress ? "Resume study round" : "Continue study"}
        </button>}
      </div>
      <div className="vocabulary-pools" aria-label="Word pools">
        <button type="button" onClick={() => setView({ kind: "study" })}>
          <NavigationIcon name="study" />
          <span><strong>Study pool</strong><small>{progress.study.length} in Study
            {progress.waiting.length > 0 && <> · {progress.waiting.length} waiting for a study spot</>}</small></span>
          <NavigationIcon name="chevron" />
        </button>
        <button type="button" onClick={() => setView({ kind: "review-pool" })}>
          <NavigationIcon name="stack" />
          <span><strong>Review pool</strong><small>{reviewIds.length.toLocaleString("en-US")} learned words</small></span>
          <NavigationIcon name="chevron" />
        </button>
      </div>
      {hasRecap && <div className="vocabulary-home__footer">
        {progress.changes.missedDays > 0 && progress.changes.checkedIn && <button type="button" onClick={openCheckIn}>View check-in</button>}
        {hasRecap && <button type="button" onClick={() => setView({ kind: "recap" })}>Today’s recap</button>}
      </div>}
      {message && <p className="greek-study__notice" role="status">{message}</p>}
    </Panel>
  </div>;

  let content: ReactNode;
  if (view.kind === "alphabet") content = <Alphabet guide={data.alphabet} />;
  else if (view.kind === "free") content = <PracticeSetup data={data} progress={progress}
    start={(ids, salt, pool) => openRun("free", ids, salt, pool)} />;
  else if (view.kind === "check-in") content = <Panel className="vocabulary-check-in">
    <div className="greek-study__section-heading"><h2>Review check-in</h2><p>{reviewText}</p></div>
    {reviewTotal > 0 && <progress value={reviewed} max={reviewTotal} aria-label="Today's daily review" />}
    {progress.changes.missedDays > 0 && <p>
      {progress.changes.missedDays} missed {progress.changes.missedDays === 1 ? "review day" : "review days"} lowered review scores by up to {progress.changes.missedDays} percentage {progress.changes.missedDays === 1 ? "point" : "points"}.
    </p>}
    {progress.changes.lapsed.length ? <MovedWords title="Returned to Study after missed days" ids={progress.changes.lapsed} model={model} />
      : <p className="greek-study__muted">No words moved back to Study after missed days.</p>}
    <div className="greek-study__buttons">
      {reviewPending && <button type="button" className="greek-study__primary" onClick={() => startGuided("daily")}>
        {reviewed ? "Resume daily review" : "Start daily review"}
      </button>}
      <button type="button" className={reviewPending ? "" : "greek-study__primary"} disabled={!progress.study.length} onClick={continueStudy}>Continue study</button>
      <button type="button" onClick={() => setView({ kind: "review-pool" })}>View Review pool</button>
    </div>
  </Panel>;
  else if (view.kind === "study") content = <Panel className="vocabulary-session vocabulary-session--study">
    <div className="greek-study__section-heading"><h2>Study pool</h2><p>{progress.study.length} words</p></div>
    <div className="greek-study__buttons">
      <button type="button" className="greek-study__primary" disabled={!progress.study.length} onClick={() => startGuided("study")}>
        {studyInProgress ? "Resume practice" : "Practice these words"}
      </button>
      <button type="button" onClick={() => setView({ kind: "review-pool" })}>View Review pool</button>
    </div>
    <ul className="greek-study__words">{progress.study.map(id => <WordCard key={id} term={model.terms.get(id)!} language={language} />)}</ul>
    {!!progress.waiting.length && <details className="vocabulary-word-section">
      <summary>{progress.waiting.length} waiting for a study spot</summary>
      <VocabularyWordList ids={progress.waiting} model={model} label="Find a queued word" />
    </details>}
  </Panel>;
  else if (view.kind === "review-pool") content = <Panel>
    <div className="greek-study__section-heading"><h2>Review pool</h2><p>{reviewIds.length.toLocaleString("en-US")} learned words</p></div>
    <div className="greek-study__buttons">
      {needsCheckIn && <button type="button" className="greek-study__primary" onClick={openCheckIn}>Check daily review</button>}
      <button type="button" onClick={() => setView({ kind: "study" })}>View Study pool</button>
    </div>
    {reviewIds.length ? <VocabularyWordList ids={reviewIds} model={model} scores={progress.words} label="Find a learned word" />
      : <p className="greek-study__muted">Words move here once you answer 9 of the last 10 questions correctly.</p>}
  </Panel>;
  else if (view.kind === "references") content = <Panel>
    <div className="greek-study__section-heading"><h2>Study references</h2><p>{referenceIds.length.toLocaleString("en-US")} entries</p></div>
    <p className="greek-study__muted">Read these entries and open their Strong’s definitions.</p>
    <VocabularyWordList ids={referenceIds} model={model} label="Find a study reference" />
  </Panel>;
  else if (view.kind === "recap") content = <Panel className="vocabulary-check-in">
    <h2>Today’s recap</h2>
    {hasRecap ? <dl className="vocabulary-recap">
      <div><dt>Study</dt><dd>{progress.changes.studyAnswered
        ? [progress.changes.studyCorrect, "of", progress.changes.studyAnswered, "correct"].join(" ") : "No answers yet"}</dd></div>
      <div><dt>Review</dt><dd>{reviewed
        ? [Object.values(progress.daily?.answers ?? {}).filter(Boolean).length, "of", reviewed, "correct"].join(" ") : "No answers yet"}</dd></div>
    </dl> : <p className="greek-study__muted">Your first answers will appear here as you practice.</p>}
    {Object.keys(progress.changes.studyResults).length > 0 && <details className="vocabulary-word-section">
      <summary>Study results by word</summary>
      <ul className="vocabulary-recap__words">{Object.entries(progress.changes.studyResults).map(([id, result]) => {
        const term = model.terms.get(id)!;
        const { lang, dir } = courseDisplay[language];
        return <li key={id}><strong lang={lang} dir={dir}>{term.headword}</strong><span>{result.correct} of {result.answered} correct</span></li>;
      })}</ul>
    </details>}
    <MovedWords title="Moved to Review" ids={progress.changes.learned} model={model} />
    <MovedWords title="Moved back to Study" ids={progress.changes.returned} model={model} />
  </Panel>;
  else if (view.kind === "guided") {
    const { prompt } = view;
    const round = prompt.mode === "study" ? progress.round : progress.daily;
    const answered = round && Object.hasOwn(round.answers, prompt.id);
    content = <Panel className="vocabulary-session">
      <div className="vocabulary-session__heading">
        <h2>{prompt.mode === "study" ? "Study practice" : "Daily review"}</h2>
        <progress aria-label="Round progress" max={prompt.total} value={prompt.number - Number(!answered)} />
      </div>
      <VocabularyQuiz key={[prompt.mode, prompt.session, prompt.id].join("-")} model={model} initial={[prompt.exercise]} retryMisses={false}
        questionLabel={["Word", prompt.number, "of", prompt.total].join(" ")}
        onFirstAnswer={answer => update((current, date) => prompt.mode === "study"
          ? recordStudyAnswer(practice, current, date, prompt.session, answer.id, answer.correct)
          : recordDailyAnswer(practice, current, date, prompt.session, answer.id, answer.correct))}
        onFinish={([answer]) => showGuided(prompt.mode, latest.current, prompt.session, answer?.correct ? answer.id : undefined)} />
      <CorrectVocabularyAnswer model={model} id={answered ? undefined : view.previousCorrect} />
    </Panel>;
  } else if (view.kind === "guided-result") {
    const round = view.mode === "daily" ? progress.daily : progress.round;
    const answers = Object.values(round?.answers ?? {});
    content = <Panel>
      <h2>{view.mode === "daily" ? "Daily review" : "Study round"}</h2>
      <p role="status">{answers.length ? [answers.filter(Boolean).length, "of", answers.length, "correct on the first attempt."].join(" ")
        : "There are no further questions in this round."}</p>
      <CorrectVocabularyAnswer model={model} id={view.previousCorrect} />
      <div className="greek-study__buttons">
        {progress.study.length > 0 && <button type="button" className="greek-study__primary" onClick={continueStudy}>Continue study</button>}
        <button type="button" onClick={() => setView({ kind: "recap" })}>Finish for today</button>
      </div>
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
      <CorrectVocabularyAnswer model={model} id={answers.at(-1)?.correct ? answers.at(-1)?.id : undefined} />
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
    <div className={"vocabulary-session__nav" + (view.kind === "guided" ? " vocabulary-session__nav--guided" : "")}>
      <button className="greek-study__back" type="button" ref={resetLink} onClick={goHome}>← Vocabulary home</button>
      {view.kind === "guided" && hasRecap && <button type="button" onClick={() => setView({ kind: "recap" })}>Finish for today</button>}
    </div>
    {content}
  </div>;
}

function StudyReferences({ ids, model }: { ids: string[]; model: VocabularyData["model"] }) {
  return <details>
    <summary>Study references ({ids.length.toLocaleString("en-US")})</summary>
    <p className="greek-study__muted">These entries are available for reading and Strong’s reference.</p>
    <VocabularyWordList ids={ids} model={model} />
  </details>;
}

function MovedWords({ title, ids, model }: { title: string; ids: string[]; model: VocabularyData["model"] }) {
  if (!ids.length) return null;
  return <details className="vocabulary-word-section" open>
    <summary>{title} ({ids.length})</summary>
    <VocabularyWordList ids={ids} model={model} />
  </details>;
}

const searchKey = (value: string) => value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "");

function VocabularyWordList({ ids, model, label, scores }: {
  ids: string[];
  model: VocabularyData["model"];
  label?: string;
  scores?: PracticeProgress["words"];
}) {
  const [limit, setLimit] = useState(20);
  const [query, setQuery] = useState("");
  const needle = searchKey(query.trim());
  const filtered = needle ? ids.filter(id => {
    const term = model.terms.get(id)!;
    return [id, term.headword, term.transliteration ?? "", term.clue].some(value => searchKey(value).includes(needle));
  }) : ids;
  return <>
    {label && <label className="vocabulary-word-section__search">{label}<input type="search" value={query} onChange={event => {
      setQuery(event.target.value);
      setLimit(20);
    }} /></label>}
    {filtered.length ? <ul className="greek-study__words">{filtered.slice(0, limit).map(id =>
      <WordCard key={id} term={model.terms.get(id)!} language={model.language} score={scores?.[id]?.reviewScore} />)}</ul>
      : <p className="greek-study__muted" role="status">No matching words.</p>}
    {limit < filtered.length && <button type="button" onClick={() => setLimit(value => value + 20)}>Show more words</button>}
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
