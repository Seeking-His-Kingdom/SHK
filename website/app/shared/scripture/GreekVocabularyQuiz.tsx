import { useEffect, useRef, useState, type ReactNode } from "react";
import { buildExercises, courseDisplay, type Exercise, type VocabularyTerm, type VocabularyModel } from "./greek-learning-course";
import { getBlankText } from "./greek-learning-data";

export type Answer = { id: string; correct: boolean };
type StepProps = { model: VocabularyModel; onAnswer: (answer: Answer) => void; onNext: () => void };
type ChoiceExercise = Exclude<Exercise, { kind: "match" }>;

function Feedback({ correct, answer }: { correct: boolean; answer: ReactNode }) {
  return <p className={"greek-study__feedback " + (correct ? "is-right" : "is-wrong")} role="status">
    {correct ? "Correct." : <>The answer is <strong>{answer}</strong>.</>}
  </p>;
}

function ChoiceButtons({ exercise, model, onAnswer, onNext }: StepProps & { exercise: ChoiceExercise }) {
  const [picked, setPicked] = useState<string | null>(null);
  const term = model.terms.get(exercise.id)!;
  const { lang, dir } = courseDisplay[model.language];
  const label = (item: VocabularyTerm) => exercise.kind === "blank"
    ? <bdi lang={lang} dir={dir}>{item.headword}</bdi> : item.clue;
  return <>
    <div className="greek-study__options" aria-label="Answer choices">
      {exercise.optionIds.map(id => {
        const item = model.terms.get(id)!;
        const feedback = picked === null ? "" : id === term.id ? " is-right" : id === picked ? " is-wrong" : "";
        return <button type="button" key={id} className={"greek-study__option" + feedback} disabled={picked !== null}
          onClick={() => {
            setPicked(id);
            onAnswer({ id: term.id, correct: id === term.id });
          }}>{label(item)}</button>;
      })}
    </div>
    {picked !== null && <div className="greek-study__answer-row">
      <Feedback correct={picked === term.id} answer={label(term)} />
      <button type="button" className="greek-study__primary" onClick={onNext}>Continue</button>
    </div>}
  </>;
}

function MeaningQuestion(props: StepProps & { exercise: Extract<Exercise, { kind: "choice" }> }) {
  const term = props.model.terms.get(props.exercise.id)!;
  const { lang, dir } = courseDisplay[props.model.language];
  return <>
    <p>{props.model.language === "hebrew" ? "Which KJV rendering is listed for this word?" : "Which meaning is listed for this word?"}</p>
    <p className="greek-study__prompt"><bdi lang={lang} dir={dir}>{term.headword}</bdi></p>
    <ChoiceButtons {...props} />
  </>;
}

function BlankQuestion(props: StepProps & { exercise: Extract<Exercise, { kind: "blank" }> }) {
  const blank = props.exercise.blank;
  const [text, setText] = useState<Awaited<ReturnType<typeof getBlankText>> | "unavailable" | null>(null);
  useEffect(() => {
    let active = true;
    void getBlankText(blank).then(value => { if (active) setText(value); }, () => { if (active) setText("unavailable"); });
    return () => { active = false; };
  }, [blank]);
  if (text === null) return <p role="status">Loading the KJV example…</p>;
  if (text === "unavailable") {
    const replacement = buildExercises(props.model, [props.exercise.id], 0, true).exercises[0];
    return replacement?.kind === "choice" ? <MeaningQuestion {...props} exercise={replacement} />
      : <><p role="status">This KJV example is unavailable.</p><button type="button" onClick={props.onNext}>Continue</button></>;
  }
  return <>
    <p>Which {courseDisplay[props.model.language].name} word is translated by the missing words?</p>
    <blockquote className="greek-study__passage">
      {text.before}<span className="greek-study__blank" aria-label="blank">________</span>{text.after}
      <cite>{text.reference} (KJV)</cite>
    </blockquote>
    <ChoiceButtons {...props} />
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
          {model.terms.get(id)?.headword}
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
  onFirstAnswer: (answer: Answer) => void;
  onFinish: (answers: Answer[]) => void;
}) {
  const answers = useRef(new Map<string, Answer>());
  const [queue, setQueue] = useState(initial);
  const [index, setIndex] = useState(0);
  const [retry, setRetry] = useState(false);
  const heading = useRef<HTMLParagraphElement>(null);
  useEffect(() => { heading.current?.focus(); }, [index, retry]);
  const exercise = queue[index];
  if (!exercise) return <p>No scored questions are available for these words.</p>;
  function onAnswer(answer: Answer) {
    if (retry || answers.current.has(answer.id)) return;
    answers.current.set(answer.id, answer);
    onFirstAnswer(answer);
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
      : exercise.kind === "blank" ? <BlankQuestion key={key} {...props} exercise={exercise} />
        : <MeaningQuestion key={key} {...props} exercise={exercise} />}
  </>;
}
