import { getPreviewEdition, previewEditions, scripturePreviewEnabled } from "./preview";
import { currentSiteMap } from "../site-map/current";
import { requireDestinationUrl } from "../site-map/projection";
import { readerQuery, type Citation } from "./citation";

export const citationReaderEnabled = scripturePreviewEnabled;

export function citationEditionName(edition: Citation["edition"]) {
  const label = previewEditions.find(item => item.id === edition.toLowerCase())?.label;
  return label?.replace(" (" + edition + ")", "") ?? edition;
}

export function fullReaderUrl(citation: Citation, bookCode: string) {
  return {
    pathname: requireDestinationUrl(currentSiteMap, "immersive-bible"),
    search: "?" + readerQuery(citation, bookCode),
  };
}

// Resolve the printed name against this edition's own manifest.
export async function readCitationChapter({edition, book, chapter}: Citation) {
  const { lookup, bookNames } = await getPreviewEdition(edition.toLowerCase());
  const code = Array.from(bookNames).find(([, name]) => name === book)?.[0];
  if (!code) throw new Error("Unknown book");
  const result = await lookup.getChapter(code + "." + chapter);
  if (!result.ok) throw new Error("Chapter unavailable");
  return result.value;
}
