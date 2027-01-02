import { useEffect, useRef, useState, type ReactNode } from "react";
import { buildExercises, courseDisplay, studyMeaning, wordPrompt, type Exercise, type VocabularyTerm, type VocabularyModel } from "./greek-learning-course";
import { getBlankText, getContextText } from "./greek-learning-data";

export type Answer = { id: string; correct: boolean };
type StepProps = { model: VocabularyModel; onAnswer: (answer: Answer) => void; onNext: () => void };
type MeaningExercise = Extract<Exercise, { kind: "choice" | "reverse" }>;
type PassageExercise = Extract<Exercise, { kind: "blank" | "context" }>;
type ChoiceExercise = { id: string; optionIds: string[]; answerInEnglish: boolean; answer?: string };

function Headword({ term, model }: { term: VocabularyTerm; model: VocabularyModel }) {
  const { lang, dir } = courseDisplay[model.language];
  return <bdi lang={lang} dir={dir}>{term.learner?.family ? term.headword : term.learner?.prompt ?? term.headword}</bdi>;
}

export function CorrectVocabularyAnswer({ model, id }: { model: VocabularyModel; id?: string | undefined }) {
  const term = id ? model.terms.get(id) : undefined;
  const { lang, dir } = courseDisplay[model.language];
  return <div aria-live="polite" aria-atomic="true">
    {term && <p className="greek-study__feedback greek-study__previous-answer is-right">Correct. <strong><bdi lang={lang} dir={dir}>{wordPrompt(term)}</bdi></strong>
      {term.clue && <> · {studyMeaning(term)}</>}
    </p>}
  </div>;
}

function Feedback({ correct, answer }: { correct: boolean; answer: ReactNode }) {
  return <p className={"greek-study__feedback " + (correct ? "is-right" : "is-wrong")} role="status">
    {correct ? "Correct." : <>Incorrect. The answer is <strong>{answer}</strong>.</>}
  </p>;
}

function ChoiceButtons({ exercise, model, onAnswer, onNext }: StepProps & { exercise: ChoiceExercise }) {
  const [picked, setPicked] = useState<string | null>(null);
  const submitted = useRef(false);
  const next = useRef<HTMLButtonElement>(null);
  const term = model.terms.get(exercise.id)!;
  function label(item: VocabularyTerm) {
    if (!exercise.answerInEnglish) return <Headword term={item} model={model} />;
    return item.id === exercise.id ? exercise.answer ?? item.clue : item.clue;
  }
  useEffect(() => { if (picked !== null) next.current?.focus({ preventScroll: true }); }, [picked]);
  return <>
    <div className="greek-study__options" aria-label="Answer choices">
      {exercise.optionIds.map(id => {
        const item = model.terms.get(id)!;
        const feedback = picked === null ? "" : id === term.id ? " is-right" : id === picked ? " is-wrong" : "";
        return <button type="button" key={id} className={"greek-study__option" + feedback} disabled={picked !== null}
          onClick={() => {
            if (submitted.current) return;
            submitted.current = true;
            const correct = id === term.id;
            onAnswer({ id: term.id, correct });
            if (correct) onNext();
            else setPicked(id);
          }}>{label(item)}</button>;
      })}
    </div>
    {picked !== null && <div className="greek-study__answer-row">
      <Feedback correct={false} answer={label(term)} />
      <button type="button" className="greek-study__primary" ref={next} onClick={onNext}>Next</button>
    </div>}
  </>;
}

function MeaningQuestion(props: StepProps & { exercise: MeaningExercise }) {
  const term = props.model.terms.get(props.exercise.id)!;
  const { name } = courseDisplay[props.model.language];
  const clue = props.model.language === "hebrew" ? "KJV rendering" : "meaning";
  const reverse = props.exercise.kind === "reverse";
  return <>
    <div className="greek-study__question">
      <p>{reverse ? `Which ${name} word has this ${clue}?` : `Which ${clue} is listed for this word?`}</p>
      <p className="greek-study__prompt">{reverse ? props.exercise.answer ?? term.clue : <Headword term={term} model={props.model} />}</p>
      {term.learner?.cue && <p>{term.learner.cue}</p>}
    </div>
    <ChoiceButtons {...props} exercise={{ ...props.exercise, answerInEnglish: !reverse }} />
  </>;
}

function BlankQuestion(props: StepProps & { exercise: PassageExercise }) {
  const { model, exercise } = props;
  const [text, setText] = useState<Awaited<ReturnType<typeof getContextText>> | undefined>(undefined);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    const reading = exercise.kind === "context" ? getContextText(model, exercise)
      : getBlankText(exercise.blank).then(value => ({ ...value, optionIds: exercise.optionIds }));
    void reading.then(value => { if (active) setText(value); }, () => { if (active) setText(null); });
    return () => { active = false; };
  }, [attempt, exercise, model]);
  if (text === undefined) return <p role="status">Loading the KJV example…</p>;
  if (text === null) {
    const replacement = exercise.fallback ?? buildExercises(model, [exercise.id], 0, true).exercises[0];
    return replacement?.kind === "choice" || replacement?.kind === "reverse" ? <MeaningQuestion {...props} exercise={replacement} />
      : <><p role="status">This KJV example could not load.</p><button type="button" onClick={() => {
        setText(undefined);
        setAttempt(value => value + 1);
      }}>Try again</button></>;
  }
  return <>
    <div className="greek-study__question greek-study__question--passage">
      <p>Which {courseDisplay[model.language].name} word is linked to the blank?</p>
      <blockquote className="greek-study__passage">
        {text.before}<span className="greek-study__blank" aria-label="blank">________</span>{text.after}
        <cite>{text.reference} (KJV)</cite>
      </blockquote>
    </div>
    <ChoiceButtons {...props} exercise={{ id: exercise.id, optionIds: text.optionIds, answerInEnglish: false }} />
  </>;
}

function MatchQuestion({ exercise, model, onAnswer, onNext }: StepProps & { exercise: Extract<Exercise, { kind: "match" }> }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [last, setLast] = useState<Answer | null>(null);
  const finished = Object.keys(completed).length === exercise.ids.length;
  const { name, lang, dir } = courseDisplay[model.language];
  return <>
    <p>Choose a {name} word, then choose its {model.language === "hebrew" ? "KJV rendering" : "meaning"}.</p>
    <div className="greek-study__match">
      <div aria-label={name + " words"} className="greek-study__options">
        {exercise.ids.map(id => <button type="button" key={id} lang={lang} dir={dir} aria-pressed={selected === id}
          disabled={Object.hasOwn(completed, id)} onClick={() => setSelected(id)}
          className={Object.hasOwn(completed, id) ? completed[id] ? "is-right" : "is-wrong" : ""}>
          {wordPrompt(model.terms.get(id)!)}
        </button>)}
      </div>
      <div aria-label="Meanings" className="greek-study__options">
        {exercise.optionIds.map(id => <button type="button" key={id} disabled={selected === null || Object.hasOwn(completed, id)}
          onClick={() => {
            if (selected === null) return;
            const answer = { id: selected, correct: selected === id };
            setCompleted(previous => ({ ...previous, [selected]: answer.correct }));
            setLast(answer);
            setSelected(null);
            onAnswer(answer);
          }}>{model.terms.get(id)?.clue}</button>)}
      </div>
    </div>
    <div className="greek-study__answer-row">
      {last && <Feedback correct={last.correct} answer={model.terms.get(last.id)?.clue ?? ""} />}
      {finished && <button type="button" className="greek-study__primary" onClick={onNext}>Continue</button>}
    </div>
  </>;
}

export function VocabularyQuiz({ model, initial, retryMisses, questionLabel, onFirstAnswer, onFinish }: {
  model: VocabularyModel;
  initial: Exercise[];
  retryMisses: boolean;
  questionLabel?: string;
  onFirstAnswer: (answer: Answer, last: boolean) => void;
  onFinish: (answers: Answer[]) => void;
}) {
  const answers = useRef(new Map<string, Answer>());
  const [queue, setQueue] = useState(initial);
  const [index, setIndex] = useState(0);
  const [retry, setRetry] = useState(false);
  const [lastCorrect, setLastCorrect] = useState<string>();
  const heading = useRef<HTMLParagraphElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [index, retry]);
  const exercise = queue[index];
  if (!exercise) return <p>No scored questions are available for these words.</p>;
  function onAnswer(answer: Answer) {
    setLastCorrect(answer.correct && exercise?.kind !== "match" ? answer.id : undefined);
    if (retry || answers.current.has(answer.id)) return;
    answers.current.set(answer.id, answer);
    const count = initial.reduce((total, step) => total + (step.kind === "match" ? step.ids.length : 1), 0);
    onFirstAnswer(answer, answers.current.size === count);
  }
  function onNext() {
    if (index + 1 < queue.length) { setIndex(index + 1); return; }
    const results = [...answers.current.values()];
    if (!retry && retryMisses) {
      const missed = results.filter(answer => !answer.correct).map(answer => answer.id);
      const next = buildExercises(model, missed, 5, true).exercises;
      if (next.length) { setRetry(true); setQueue(next); setIndex(0); return; }
    }
    onFinish(results);
  }
  const props = { model, onAnswer, onNext };
  const key = `${retry}-${index}`;
  return <>
    <p className="greek-study__question-number" ref={heading} tabIndex={-1}>
      {questionLabel ?? `${retry ? "Try again" : "Exercise"} ${index + 1} of ${queue.length}`}
    </p>
    {exercise.kind === "match" ? <MatchQuestion key={key} {...props} exercise={exercise} />
      : exercise.kind === "blank" || exercise.kind === "context" ? <BlankQuestion key={key} {...props} exercise={exercise} />
        : <MeaningQuestion key={key} {...props} exercise={exercise} />}
    {!questionLabel && <CorrectVocabularyAnswer model={model} id={lastCorrect} />}
  </>;
}
