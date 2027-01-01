import { getPreviewEdition, previewEditions, scripturePreviewEnabled } from "./preview";
import { currentSiteMap } from "../site-map/current";
import { requireDestinationUrl } from "../site-map/projection";
import { loadReading, type Citation, type Selection } from "./citation";

export const citationReaderEnabled = scripturePreviewEnabled;

export function citationEditionName(edition: Citation["edition"]) {
  const label = previewEditions.find(item => item.id === edition.toLowerCase())?.label;
  return label?.replace(" (" + edition + ")", "") ?? edition;
}

export function fullReaderUrl(query: URLSearchParams) {
  return {
    pathname: requireDestinationUrl(currentSiteMap, "immersive-bible"),
    search: "?" + query,
  };
}

export async function readCitations(selections: readonly Selection[]) {
  const catalog = await getPreviewEdition(selections[0]!.edition.toLowerCase());
  return { ...await loadReading(catalog, selections), catalog };
}
