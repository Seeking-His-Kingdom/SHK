import { useState } from "react";
import { NavigationIcon } from "../NavigationIcon";
import { courseDisplay, studyMeaning, wordPrompt, type VocabularyModel } from "./greek-learning-course";
import type { PracticeProgress } from "./vocabulary-practice";

type Pool = "study" | "review";
type Word = PracticeProgress["words"][string];

export function PoolSwitch({ active, onChange }: { active: Pool; onChange: (pool: Pool) => void }) {
  const [showHelp, setShowHelp] = useState(false);
  return <>
    <div className="vocabulary-switch" role="group" aria-label="Word pools">
      {(["study", "review"] as const).map(pool => {
        const label = pool === "study" ? "Study pool" : "Review pool";
        const selected = active === pool;
        return <div key={pool} data-selected={selected}>
          <button type="button" aria-pressed={selected} onClick={() => {
            onChange(pool);
            setShowHelp(false);
          }}>{label}</button>
          <button type="button" aria-label={"How the " + label + " works"} aria-expanded={selected && showHelp}
            onClick={() => {
              onChange(pool);
              setShowHelp(!selected || !showHelp);
            }}><NavigationIcon name="question" /></button>
        </div>;
      })}
    </div>
    {showHelp && <div className="vocabulary-pool-help">
      {active === "study" ? <>
        <p>Up to 20 words rotate through rounds of 10. Each word needs 10 attempts of its own. A missed word comes back sooner.</p>
        <p>After 10 attempts, each new answer replaces the oldest. Get at least 9 of the last 10 right to move the word to Review. Free Practice doesn’t count.</p>
      </> : <>
        <p>A word starts with the score it earned in Study. Finish the daily set of up to 20 words to protect the whole pool for that day.</p>
        <p>Each missed day costs one percentage point. A word returns to Study at 85% or after two wrong reviews in a row for that word.</p>
        <p>The bars show recorded review answers. Skipped days affect the score only.</p>
      </>}
    </div>}
  </>;
}

export function HistoryKey() {
  return <div className="vocabulary-history-key">
    <span><i data-result="right" />Correct</span>
    <span><i data-result="wrong" />Missed</span>
    <span><i data-result="empty" />No answer yet</span>
    <span>Newest on the right</span>
  </div>;
}

export function AnswerHistory({ word, pool }: { word: Word; pool: Pool }) {
  const study = pool === "study";
  const recent = (study ? word?.recent : word?.reviewRecent) ?? [];
  const count = recent.length;
  const right = recent.filter(Boolean).length;
  const results = recent.map(answer => answer ? "correct" : "missed").join(", ");
  const status = study ? count + " of 10 attempts"
    : word?.reviewMisses ? "Missed last review" : count ? right + " of " + count + " correct" : "No review history yet";
  const metric = study ? count ? Math.round(right / count * 100) + "% correct" : ""
    : word?.reviewScore != null ? word.reviewScore + "% review score" : "Back in Study";
  return <div className="vocabulary-history">
    <div className="vocabulary-history__bars" role="img" dir="ltr"
      aria-label={results ? "Recent " + pool + " answers, oldest first. " + results : "No recorded " + pool + " answers"}>
      {Array.from({ length: 10 }, (_, index) => {
        const answer = recent[index + count - 10];
        return <i key={index} data-result={answer === undefined ? "empty" : answer ? "right" : "wrong"} />;
      })}
    </div>
    <div className="vocabulary-history__labels"><span>{status}</span>{metric && <strong>{metric}</strong>}</div>
  </div>;
}

export function WordProgressList({ ids, model, progress, pool }: {
  ids: string[]; model: VocabularyModel; progress: PracticeProgress; pool: Pool;
}) {
  const { lang, dir } = courseDisplay[model.language];
  return <ul className="vocabulary-progress-list">
    {ids.map(id => {
      const term = model.terms.get(id)!;
      const word = progress.words[id];
      return <li key={id}>
        <div>
          <strong lang={lang} dir={dir}>{wordPrompt(term)}</strong>
          <small>{studyMeaning(term)}</small>
        </div>
        <AnswerHistory word={word} pool={pool} />
      </li>;
    })}
  </ul>;
}
