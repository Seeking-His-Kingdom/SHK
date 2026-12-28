import { getPreviewEdition, previewEditions, scripturePreviewEnabled } from "./preview";
import type { Citation, ReadingVerse } from "./citation";

export const citationReaderEnabled = scripturePreviewEnabled;

export function citationEditionName(edition: Citation["edition"]) {
  const label = previewEditions.find(item => item.id === edition.toLowerCase())?.label;
  return label?.replace(" (" + edition + ")", "") ?? edition;
}

// Resolve the printed name against this edition's own manifest.
export async function readCitationChapter({edition, book, chapter}: Citation): Promise<readonly ReadingVerse[]> {
  const { lookup, bookNames } = await getPreviewEdition(edition.toLowerCase());
  const code = Array.from(bookNames).find(([, name]) => name === book)?.[0];
  if (!code) throw new Error("Unknown book");
  const result = await lookup.getChapter(code + "." + chapter);
  if (!result.ok) throw new Error("Chapter unavailable");
  return result.value.verses;
}
