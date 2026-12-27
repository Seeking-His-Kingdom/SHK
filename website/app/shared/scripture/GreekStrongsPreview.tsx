import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { getGreekStrongsEntry } from "./preview";
import type { GreekStrongsEntry } from "./preview";

type Result = { status: "loading" | "missing" | "error" } | { status: "ready"; entry: GreekStrongsEntry };

export function GreekStrongsPreview() {
  const [value, setValue] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const request = useRef(0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = ++request.current;
    setResult({ status: "loading" });
    try {
      const entry = await getGreekStrongsEntry(value);
      if (id === request.current) setResult(entry ? { status: "ready", entry } : { status: "missing" });
    } catch {
      if (id === request.current) setResult({ status: "error" });
    }
  }

  return (
    <details className="passage-picker__strongs">
      <summary>Greek Strong’s lookup</summary>
      <form onSubmit={(event) => { void submit(event); }}>
        <label>Greek Strong’s number
          <input required value={value} placeholder="e.g. G3056" autoComplete="off" onChange={(event) => {
            request.current++;
            setValue(event.currentTarget.value);
            setResult(null);
          }} />
        </label>
        <button type="submit">Look up word</button>
      </form>
      <div aria-live="polite">
        {result?.status === "loading" && <p>Loading Greek dictionary…</p>}
        {result?.status === "missing" && <p>No Greek entry found. Enter a number from G1 to G5624.</p>}
        {result?.status === "error" && <p>The Greek dictionary could not be loaded. Try again.</p>}
        {result?.status === "ready" && <GreekStrongsDefinition entry={result.entry} />}
      </div>
    </details>
  );
}

export function GreekStrongsDefinition({ entry, heading: Heading = "h3" }: {
  entry: GreekStrongsEntry;
  heading?: "h3" | "h4";
}) {
  return (
    <>
      <Heading>{entry.id} <span lang="grc">{entry.lemma_unicode}</span>
        {entry.lemma_translit && <> · {entry.lemma_translit}</>}</Heading>
      {entry.definition && <p>{entry.definition}</p>}
      {entry.kjv_def && <p><strong>KJV renderings</strong> {entry.kjv_def}</p>}
    </>
  );
}
