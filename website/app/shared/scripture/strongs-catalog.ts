import type { StrongsEntry, StrongsLanguage } from "./preview";

export function strongsIdForLanguage(value: string, language: StrongsLanguage): string | null {
  const match = /^([gh])?0*([1-9]\d{0,3})$/i.exec(value.trim());
  const prefix = language === "greek" ? "G" : "H";
  if (!match?.[2] || (match[1] && match[1].toUpperCase() !== prefix)) return null;
  return prefix + match[2].padStart(4, "0");
}

export function foldWord(text: string) {
  return text.normalize("NFKD").replace(/[\p{M}ʻʼ’']/gu, "").toLowerCase();
}

export function filterStrongsCatalog(entries: readonly StrongsEntry[], query: string, language: StrongsLanguage) {
  const text = query.trim();
  if (!text) return entries;
  if (/^[gh]?\d+$/i.test(text)) {
    const id = strongsIdForLanguage(text, language);
    return entries.filter(entry => entry.id === id);
  }
  const keyword = foldWord(text);
  if (!keyword) return [];
  return entries.filter(entry =>
    [entry.lemma_unicode, entry.lemma_translit].some(word => word && foldWord(word).includes(keyword)));
}
