import { getPreviewEdition, usePreviewEdition } from "../shared/scripture/preview";
import { address, defaultEdition, revision, type Edition } from "./verseSelections";
import type { Passage } from "./versePuzzle";

export function useStartingEdition() {
  return defaultEdition(usePreviewEdition());
}

export async function readPuzzle(edition: Edition, id: string): Promise<Passage> {
  const {lookup,bookNames} = await getPreviewEdition(edition);
  if (lookup.revision!==revision(edition)) throw new Error("Rebuild verse word counts");
  const {book,chapter,verse,endVerse}=address(id);
  const name = bookNames.get(book);
  if (!name) throw new Error("Missing book");
  const path = book+"."+chapter+".";
  const result = await lookup.getRange(path+verse,path+(endVerse??verse));
  if (!result.ok || result.value.length!==(endVerse??verse)-verse+1) throw new Error("Missing passage");
  const text = result.value.map(row=>row.verse.text).join(" ");
  return {book:name,chapter,verse,endVerse,text};
}
