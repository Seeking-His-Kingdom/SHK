import { useState } from "react";
import { SeeScripture } from "../shared/SeeScripture";
import type { Profile } from "./referenceRound";
import data from "./nameChapters.json";

const chapters: Record<string, number[][]> = data;

export function ReferenceChapters({ profile, book, reveal }: {
  profile: Profile; book: Profile["books"][number]; reveal: boolean;
}) {
  const [active, setActive] = useState(0);
  const rows = chapters[profile.name + "." + book.id]!;
  const peak = Math.max(...rows.map(row => row[1]!));
  const [chapter, count, first] = rows[active]!;
  return <div className="ref-chapters">
    <div className="ref-chapter-list" role="group" aria-label={"Matching chapters in " + book.title}>
      {rows.map(([number, mentions], i) => <button key={number} aria-pressed={i === active}
        aria-label={"Chapter " + number + ", " + mentions + (mentions === 1 ? " mention" : " mentions")}
        onClick={() => setActive(i)}>
        {number}<i style={{ width: (100 * mentions! / peak) + "%" }} />
      </button>)}
    </div>
    <div className="ref-browser">
      <span aria-live="polite">Chapter {chapter} · {count} {count === 1 ? "mention" : "mentions"}</span>
      {reveal && <SeeScripture source={book.title + " " + chapter + ":" + first} variant="compact" />}
    </div>
  </div>;
}
