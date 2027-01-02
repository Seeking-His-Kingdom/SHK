import { useState } from "react";
import type { ProgressScope } from "./greek-learning-course";
import type { practiceSummary } from "./vocabulary-practice";

type Option<T> = { id: T; label: string; description?: string };
type Pair<T> = readonly [Option<T>, Option<T>];

const measures = [
  { id: "coverage", label: "Coverage", description: "Scripture coverage" },
  { id: "words", label: "Words", description: "Words learned" },
] as const;

function ProgressSlider<T extends string>({ label, options, value, onChange }: {
  label: string;
  options: Pair<T>;
  value: T;
  onChange: (value: T) => void;
}) {
  const index = value === options[0].id ? 0 : 1;
  const selected = options[index];
  return <span className="vocabulary-tank__slider" data-index={index}>
    <input type="range" min={0} max={1} step={1} value={index}
      aria-label={label} aria-valuetext={selected.description ?? selected.label}
      onChange={event => onChange(options[event.target.valueAsNumber === 0 ? 0 : 1].id)} />
    {options.map(option => <span key={option.id} aria-hidden="true">{option.label}</span>)}
  </span>;
}

function percentageLabel(percent: number) {
  if (percent > 0 && percent < 0.1) return "<0.1%";
  if (percent > 99.9 && percent < 100) return ">99.9%";
  return percent.toFixed(1) + "%";
}

export function VocabularyTank({ summary, scopes, scope, onScope }: {
  summary: ReturnType<typeof practiceSummary>;
  scopes: Pair<ProgressScope>;
  scope: ProgressScope;
  onScope: (scope: ProgressScope) => void;
}) {
  const [mode, setMode] = useState<"coverage" | "words">("coverage");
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
        <ProgressSlider label="Progress measure" options={measures} value={mode} onChange={setMode} />
        <label>Scripture scope
          <ProgressSlider label="Scripture scope" options={scopes} value={scope} onChange={onScope} />
        </label>
      </div>
      {summary.referenceCount > 0 && <p className="vocabulary-tank__note">
        {summary.referenceCount.toLocaleString("en-US")} study references in this scope are tracked separately.
      </p>}
    </div>
  </section>;
}
