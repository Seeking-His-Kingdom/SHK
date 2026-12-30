import { useState } from "react";
import type { ProgressScope } from "./greek-learning-course";
import type { practiceSummary } from "./vocabulary-practice";

type ScopeOption = { id: ProgressScope; label: string };

function percentageLabel(percent: number) {
  if (percent > 0 && percent < 0.1) return "<0.1%";
  if (percent > 99.9 && percent < 100) return ">99.9%";
  return percent.toFixed(1) + "%";
}

export function VocabularyTank({ summary, scopes, scope, onScope }: {
  summary: ReturnType<typeof practiceSummary>;
  scopes: readonly ScopeOption[];
  scope: ProgressScope;
  onScope: (scope: ProgressScope) => void;
}) {
  const [mode, setMode] = useState<"words" | "coverage">("words");
  const wordsPercent = summary.scorableLearned / Math.max(1, summary.scorable) * 100;
  const coveragePercent = summary.scorableCoverage * 100;
  const percent = Math.min(100, Math.max(0, mode === "words" ? wordsPercent : coveragePercent));
  const display = percentageLabel(percent);
  const label = mode === "words" ? "Scored words learned" : "Scored Scripture coverage";

  return <section className="vocabulary-tank" aria-label="Learned progress">
    <div className="vocabulary-tank__vessel" role="progressbar" aria-label={label}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={display}>
      <div className="vocabulary-tank__fill" style={{ blockSize: percent + "%" }} />
    </div>
    <div className="vocabulary-tank__details">
      <div className="vocabulary-tank__reading">
        <div className="vocabulary-tank__value" data-active={mode === "words"} aria-hidden={mode !== "words"}>
          <span>Words learned</span>
          <strong>{percentageLabel(wordsPercent)}</strong>
          <p>{summary.scorableLearned.toLocaleString("en-US")} of {summary.scorable.toLocaleString("en-US")} scored words</p>
        </div>
        <div className="vocabulary-tank__value" data-active={mode === "coverage"} aria-hidden={mode !== "coverage"}>
          <span>Scripture coverage</span>
          <strong>{percentageLabel(coveragePercent)}</strong>
          <p>{percentageLabel(summary.coverage * 100)} overall KJV coverage</p>
        </div>
      </div>
      <div className="vocabulary-tank__controls">
        <div className="vocabulary-tank__metrics" role="group" aria-label="Progress measure">
          <button type="button" aria-pressed={mode === "words"} onClick={() => setMode("words")}>Words</button>
          <button type="button" aria-pressed={mode === "coverage"} onClick={() => setMode("coverage")}>Coverage</button>
        </div>
        <label>Scripture scope<select value={scope} onChange={event => onScope(event.target.value as ProgressScope)}>
          {scopes.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
        </select></label>
      </div>
      {summary.referenceCount > 0 && <p className="vocabulary-tank__note">
        {summary.referenceCount.toLocaleString("en-US")} study references in this scope are tracked separately.
      </p>}
    </div>
  </section>;
}
