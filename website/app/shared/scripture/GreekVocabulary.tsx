import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { Link } from "react-router";
import { NavigationIcon } from "../NavigationIcon";
import { useAnswerSound } from "../useAnswerSound";
import { buildExercises, buildPracticeQuestion, courseDisplay, filterPractice, practiceSample, studyMeaning, wordPrompt, type AlphabetGuide,
  type CourseLanguage, type Exercise, type ProgressScope, type VocabularyTerm,
  type PracticePool } from "./greek-learning-course";
import { getVocabulary, type VocabularyData } from "./greek-learning-data";
import { CorrectVocabularyAnswer, VocabularyQuiz, type Answer } from "./GreekVocabularyQuiz";
import { VocabularyTank } from "./VocabularyTank";
import { AnswerHistory, HistoryKey, PoolSwitch, WordProgressList } from "./VocabularyProgress";
import { dailyReviewTarget, initialPractice, localVocabularyDay, practiceCourse, practiceReviewIds, practiceSummary, readPracticeProgress,
  recordDailyAnswer, recordStudyAnswer, remainingInRound, settlePracticeDays, startDailyReview, startStudyRound,
  type PracticeCourse, type PracticeProgress } from "./vocabulary-practice";
import { vocabularySession, type PracticeUpdate } from "./vocabulary-storage";
import "./greek-vocabulary.css";

type Mode = "placement" | "free";
type GuidedMode = "study" | "daily";
type Run = { mode: Mode; exercises: Exercise[]; studyOnly: string[] };
type GuidedPrompt = { mode: GuidedMode; session: number; id: string; exercise: Exercise; number: number; total: number };
type View = { kind: "home" | "alphabet" | "check-in" | "references" | "recap" | "free" }
  | { kind: "pools"; pool: "study" | "review" }
  | { kind: "quiz"; run: Run }
  | { kind: "result"; run: Run; answers: Answer[] }
  | { kind: "guided"; prompt: GuidedPrompt; previousCorrect?: string | undefined }
  | { kind: "guided-result"; mode: GuidedMode; session: number; previousCorrect?: string | undefined };

const titles: Record<Mode, string> = { placement: "Check my level", free: "Free Practice" };
const pools: { id: PracticePool; label: string }[] = [
  { id: "current-and-learned", label: "Study pool + learned words" },
  { id: "current", label: "Study pool" },
  { id: "learned", label: "Learned words" },
];
const settings = {
  greek: {
    scopes: [{ id: "wordsOfJesus", label: "Words of Jesus" }, { id: "newTestament", label: "Full New Testament" }],
    pools: [{ id: "first-thousand", label: "First 1,000 Greek words" },
      { id: "words-of-jesus", label: "Words of Jesus" }, { id: "new-testament", label: "Full New Testament" }],
  },
  hebrew: {
    scopes: [{ id: "torah", label: "Torah" }, { id: "oldTestament", label: "Full Old Testament" }],
    pools: [{ id: "torah", label: "Torah" }, { id: "old-testament", label: "Full Old Testament" }],
  },
} as const satisfies Record<CourseLanguage, {
  scopes: readonly { id: ProgressScope; label: string }[];
  pools: readonly { id: PracticePool; label: string }[];
}>;


function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={"greek-study__panel " + className}>{children}</section>;
}

function WordCard({ term, language, scores }: { term: VocabularyTerm; language: CourseLanguage; scores?: PracticeProgress["words"] }) {
  const { lang, dir } = courseDisplay[language];
  const word = scores?.[term.id];
  return <li className="greek-study__word">
    <div className="greek-study__word-heading">
      <strong lang={lang} dir={dir}>{wordPrompt(term)}</strong>
      {term.transliteration && !term.learner?.prompt && <span>{term.transliteration}</span>}
    </div>
    {term.clue && <p>{studyMeaning(term)}</p>}
    {term.paused && <p>Practice paused for this word. Your answer history is saved.</p>}
    {scores && <AnswerHistory word={word} pool={word?.reviewScore == null ? "study" : "review"} />}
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
    <p className="greek-study__muted">Practice here without changing your study or review scores.</p>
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
    {pool === "first-thousand" && <>
      <p className="greek-study__muted">Two words need more context and are available under Study references.
        Some words have more than one meaning. Each question asks for one.</p>
      {!!filtered.length && <details className="vocabulary-word-section">
        <summary>Browse these words</summary>
        <VocabularyWordList key={book + part} ids={filtered} model={data.model} label="Find a Greek word, meaning or Strong’s number" />
      </details>}
    </>}
  </Panel>;
}

function guidedPrompt(course: PracticeCourse, progress: PracticeProgress, mode: GuidedMode): GuidedPrompt | null {
  const round = mode === "study" ? progress.round : progress.daily;
  const id = round && remainingInRound(round);
  if (!round || !id) return null;
  const session = "serial" in round ? round.serial : round.date;
  const number = round.ids.indexOf(id) + 1;
  const pool = [...progress.study, ...practiceReviewIds(course, progress)];
  const exercise = buildPracticeQuestion(course.model, id, pool, progress.words[id]?.attempts ?? 0, session * 31 + number, true);
  return exercise ? { mode, session, id, exercise, number, total: round.ids.length } : null;
}

function VocabularyLearning({ data }: { data: VocabularyData }) {
  const sound = useAnswerSound();
  const { model } = data;
  const { language } = model;
  const { name } = courseDisplay[language];
  const practice = useMemo(() => practiceCourse(model), [model]);
  const { scopes } = settings[language];
  const [session] = useState(() => vocabularySession(practice, localVocabularyDay(Date.now()), () => window.localStorage));
  const [progress, setProgress] = useState(session.progress);
  const [warning, setWarning] = useState(session.warning);
  const [message, setMessage] = useState("");
  const [view, setView] = useState<View>({ kind: "home" });
  const [progressScope, setProgressScope] = useState<ProgressScope>(scopes[0].id);
  const importInput = useRef<HTMLInputElement>(null);
  const options = useRef<HTMLDetailsElement>(null);
  const resetLink = useRef<HTMLButtonElement>(null);

  const update = useCallback((transform?: PracticeUpdate, replace = false) => {
    const next = session.update(localVocabularyDay(Date.now()), transform, replace);
    setProgress(next);
    setWarning(session.warning);
    return next;
  }, [session]);

  useEffect(() => {
    const synchronize = () => { update(); };
    synchronize();
    const interval = window.setInterval(synchronize, 60_000);
    const onStorage = (event: StorageEvent) => {
      if (event.key === session.key || event.key === null) synchronize();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", synchronize);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", synchronize);
    };
  }, [session, update]);

  useEffect(() => {
    if (view.kind !== "quiz" && view.kind !== "guided") resetLink.current?.focus();
  }, [view.kind]);

  function goHome() {
    update();
    setView({ kind: "home" });
  }

  function exportProgress() {
    const current = update();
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
      update(() => restored, true);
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
    const sessionId = existingSession ?? (mode === "daily" ? current.date : current.serial);
    setView(prompt && sessionId === prompt.session
      ? { kind: "guided", prompt, previousCorrect } : { kind: "guided-result", mode, session: sessionId, previousCorrect });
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
  const referenceIds = [...practice.references, ...practice.paused];

  const reviewIds = practiceReviewIds(practice, progress);
  const reviewPending = reviewed < reviewTotal;
  const hasRecap = !!(progress.changes.studyAnswered || reviewed || progress.changes.returned.length);
  const canReopenCheckIn = progress.changes.missedDays > 0 && progress.changes.checkedIn;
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
    else setView({ kind: "pools", pool: "study" });
  }

  // The answer itself can be the first update after midnight. Guard the result
  // as well as the prompt so an expired answer can never show as correct.
  const guided = view.kind === "guided" ? view.prompt : view.kind === "guided-result" ? view : null;
  const reviewExpired = guided?.mode === "daily" && guided.session !== progress.date;
  if (view.kind === "home" || reviewExpired) return <div className="greek-study vocabulary-home">
    <Panel className="vocabulary-home__panel">
      <div className="vocabulary-home__heading">
        <h2>Your vocabulary</h2>
        {sound.button}
        <details className="vocabulary-options" ref={options} onKeyDown={event => {
          if (event.key !== "Escape" || !event.currentTarget.open) return;
          event.preventDefault();
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }}>
          <summary aria-label="Options" title="Options"><NavigationIcon name="settings" /><span>Options</span></summary>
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
      <VocabularyTank summary={summary} scope={progressScope} onScope={setProgressScope} scopes={scopes} />
      {reviewExpired && <p role="status" className="greek-study__notice">A new day has started. The previous review has ended.</p>}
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
        <button type="button" onClick={() => setView({ kind: "pools", pool: "study" })}>
          <NavigationIcon name="study" />
          <span><strong>Study pool</strong><small>{progress.study.length} in Study
            {progress.waiting.length > 0 && <> · {progress.waiting.length} waiting for a study spot</>}</small></span>
          <NavigationIcon name="chevron" />
        </button>
        <button type="button" onClick={() => setView({ kind: "pools", pool: "review" })}>
          <NavigationIcon name="stack" />
          <span><strong>Review pool</strong><small>{reviewIds.length.toLocaleString("en-US")} learned words</small></span>
          <NavigationIcon name="chevron" />
        </button>
      </div>
      {(hasRecap || canReopenCheckIn) && <div className="vocabulary-home__footer">
        {canReopenCheckIn && <button type="button" onClick={openCheckIn}>View check-in</button>}
        {hasRecap && <button type="button" onClick={() => setView({ kind: "recap" })}>Today’s recap</button>}
      </div>}
      {(warning || message) && <p className="greek-study__notice" role="status">{warning || message}</p>}
    </Panel>
  </div>;

  let content: ReactNode;
  if (view.kind === "alphabet") content = <Alphabet guide={data.alphabet} />;
  else if (view.kind === "free") content = <PracticeSetup data={data} progress={progress}
    start={(ids, salt, pool) => openRun("free", ids, salt, pool)} />;
  else if (view.kind === "check-in") content = <Panel className="vocabulary-session vocabulary-check-in">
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
      <button type="button" onClick={() => setView({ kind: "pools", pool: "review" })}>View Review pool</button>
    </div>
  </Panel>;
  else if (view.kind === "pools") {
    const study = view.pool === "study";
    const ids = study ? progress.study : reviewIds;
    content = <Panel className="vocabulary-session vocabulary-pool">
      <PoolSwitch active={view.pool} onChange={pool => setView({ kind: "pools", pool })} />
      <div className="greek-study__section-heading">
        <div>
          <h2>{ids.length.toLocaleString("en-US")} {study ? "in Study" : "in Review"}</h2>
          <p>{study ? "Get 9 of the last 10 right for each word to move it to Review." : reviewText}</p>
        </div>
        {study ? <button type="button" className="greek-study__primary" disabled={!ids.length} onClick={() => startGuided("study")}>
          {studyInProgress ? "Resume practice" : "Practice these words"}
        </button> : needsCheckIn && <button type="button" className="greek-study__primary" onClick={openCheckIn}>Check daily review</button>}
      </div>
      {ids.length ? <>
        <HistoryKey />
        <VocabularyWordList key={view.pool} ids={ids} model={model} scores={progress.words}
          label={study ? undefined : "Find a learned word"} />
      </> : <p className="greek-study__muted">{study ? "All available words are in Review."
        : "Words move here once you answer at least 9 of the last 10 questions correctly for each word."}</p>}
      {study && !!progress.waiting.length && <details className="vocabulary-word-section">
        <summary>{progress.waiting.length} waiting for a study spot</summary>
        <VocabularyWordList ids={progress.waiting} model={model} label="Find a queued word" />
      </details>}
    </Panel>;
  }
  else if (view.kind === "references") content = <Panel>
    <div className="greek-study__section-heading"><h2>Study references</h2><p>{referenceIds.length.toLocaleString("en-US")} entries</p></div>
    <p className="greek-study__muted">Read these entries and open their Strong’s definitions.</p>
    <VocabularyWordList ids={referenceIds} model={model} label="Find a study reference" />
  </Panel>;
  else if (view.kind === "recap") content = <Panel className="vocabulary-session vocabulary-check-in">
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
        return <li key={id}><strong lang={lang} dir={dir}>{wordPrompt(term)}</strong><span>{result.correct} of {result.answered} correct</span></li>;
      })}</ul>
    </details>}
    <MovedWords title="Moved to Review" ids={progress.changes.learned} model={model} />
    <MovedWords title="Moved back to Study" ids={progress.changes.returned} model={model} />
    {!!progress.study.length && <details className="vocabulary-word-section" open>
      <summary>Study pool ({progress.study.length})</summary>
      <HistoryKey />
      <WordProgressList ids={progress.study} progress={progress} model={model} pool="study" />
    </details>}
  </Panel>;
  else if (view.kind === "guided") {
    const { prompt } = view;
    const round = prompt.mode === "study" ? progress.round : progress.daily;
    const answered = round && Object.hasOwn(round.answers, prompt.id);
    content = <Panel className="vocabulary-session">
      <div className="vocabulary-session__heading">
        <h2>{prompt.mode === "study" ? "Study practice" : "Daily review"}</h2>
        <progress aria-label="Round progress" max={prompt.total} value={prompt.number - Number(!answered)} />
        {sound.button}
      </div>
      <VocabularyQuiz key={[prompt.mode, prompt.session, prompt.id].join("-")} model={model} initial={[prompt.exercise]} retryMisses={false}
        questionLabel={["Word", prompt.number, "of", prompt.total].join(" ")}
        onFirstAnswer={answer => update((current, date) => {
          const next = prompt.mode === "study"
            ? recordStudyAnswer(practice, current, date, prompt.session, answer.id, answer.correct)
            : recordDailyAnswer(practice, current, date, prompt.session, answer.id, answer.correct);
          // The session has already settled midnight and refreshed other tabs.
          // An expired or duplicate answer leaves the record unchanged.
          const active = prompt.mode === "study" ? next.round : next.daily;
          if (next !== current && active) sound.feedback(answer.correct, !remainingInRound(active));
          return next;
        })}
        onFinish={([answer]) => showGuided(prompt.mode, session.progress, prompt.session, answer?.correct ? answer.id : undefined)} />
      <CorrectVocabularyAnswer model={model} id={answered ? undefined : view.previousCorrect} />
    </Panel>;
  } else if (view.kind === "guided-result") {
    const study = view.mode === "study";
    const round = !study ? progress.daily : progress.round?.serial === view.session ? progress.round : null;
    const ids = Object.keys(round?.answers ?? {});
    const correct = ids.filter(id => round?.answers[id]).length;
    const learned = study ? ids.filter(id => progress.words[id]?.reviewScore != null) : [];
    // Show the practiced words first without changing the queue for the next round.
    const visible = study ? [
      ...ids.filter(id => progress.study.includes(id)),
      ...progress.study.filter(id => !ids.includes(id)),
    ] : ids;
    content = <Panel className="vocabulary-session">
      <h2>{study ? "Study round" : "Daily review"}</h2>
      <p role="status">{ids.length ? [correct, "of", ids.length, "correct on the first attempt."].join(" ")
        : "There are no further questions in this round."}</p>
      <CorrectVocabularyAnswer model={model} id={view.previousCorrect} />
      <div className="greek-study__buttons">
        {progress.study.length > 0 && <button type="button" className="greek-study__primary" onClick={continueStudy}>Continue study</button>}
        <button type="button" onClick={() => setView({ kind: "recap" })}>Finish for today</button>
      </div>
      {learned.length > 0 && <section className="vocabulary-milestone">
        <div role="status">
          <NavigationIcon name="star" />
          <div>
            <h3>You learned {learned.length} {learned.length === 1 ? "word" : "words"}!</h3>
            <p>{learned.length === 1 ? "It’s" : "They’re"} now in your Review pool.</p>
          </div>
        </div>
        <WordProgressList ids={learned} progress={progress} model={model} pool="study" />
      </section>}
      {visible.length > 0 && <section className="vocabulary-word-section">
        <h3>{study ? `Study pool (${visible.length})` : "Progress by word"}</h3>
        <p className="greek-study__muted">{study ? "Each word moves to Review with 9 or more correct in its last 10 attempts."
          : "The bars show recent review answers. Missed days lower the review score."}</p>
        <HistoryKey />
        <WordProgressList ids={visible} progress={progress} model={model} pool={view.mode === "study" ? "study" : "review"} />
      </section>}
    </Panel>;
  } else if (view.kind === "quiz") {
    const { run } = view;
    content = <Panel>
      <h2>{titles[run.mode]}</h2>
      <VocabularyQuiz model={model} initial={run.exercises} retryMisses={false}
        onFirstAnswer={(answer, last) => sound.feedback(answer.correct, last)}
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
      {view.kind === "quiz" && sound.button}
      {view.kind === "guided" && hasRecap && <button type="button" onClick={() => setView({ kind: "recap" })}>Finish for today</button>}
    </div>
    {warning && <p className="greek-study__notice" role="status">{warning}</p>}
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
    return [id, term.headword, wordPrompt(term), term.transliteration ?? "", studyMeaning(term)].some(value => searchKey(value).includes(needle));
  }) : ids;
  return <>
    {label && <label className="vocabulary-word-section__search">{label}<input type="search" value={query} onChange={event => {
      setQuery(event.target.value);
      setLimit(20);
    }} /></label>}
    {filtered.length ? <ul className="greek-study__words">{filtered.slice(0, limit).map(id =>
      <WordCard key={id} term={model.terms.get(id)!} language={model.language} scores={scores} />)}</ul>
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
