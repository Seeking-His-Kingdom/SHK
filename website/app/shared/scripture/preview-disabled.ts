export const scripturePreviewEnabled = false;

export function usePreviewEdition() {
  return "kjv";
}

export const getScripturePreview: typeof import("./preview").getScripturePreview = async () => {
  throw new Error("Scripture preview is unavailable");
};
export const getDailyVerse: typeof import("./preview").getDailyVerse = async () => null;

export const readingFrom: typeof import("./preview").readingFrom = () => ({ status: "unavailable" });
export const previewReaderHref: typeof import("./preview").previewReaderHref = () => null;
