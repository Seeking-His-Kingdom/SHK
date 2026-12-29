import { parsePassageReference } from "./preview-references.ts";
import type { PassageReference } from "./preview-references";

type NotePart = { text: string; target?: PassageReference };

const stripNoteMarkup = (text: string) => text.replace(/\\\+?[a-z][a-z0-9]*\*?\s*/gi, " ");

function crossReferenceParts(text: string, names: ReadonlyMap<string, string>): NotePart[] {
  let previous: PassageReference | null = null;
  let separator = "";
  return text.split(/([;,])/).map(part => {
    if (part === "," || part === ";") {
      separator = part;
      return { text: part };
    }

    const label = part.trim().replace(/\.$/, "");
    let target = parsePassageReference(label, names);
    if (!target && previous && /^[1-9]\d*\s*:/.test(label)) {
      target = parsePassageReference(previous.book + " " + label, names);
    } else if (!target && previous && separator === "," && /^[1-9]\d*[a-z]*(?:\s*[-–—]\s*[1-9]\d*[a-z]*)?$/i.test(label)) {
      target = parsePassageReference(previous.book + " " + (previous.endChapter ?? previous.chapter) + ":" + label, names);
    }
    previous = target;
    return { text: part, target: target ?? undefined };
  });
}

export function sourceNoteParts(usfm: string, names: ReadonlyMap<string, string>): NotePart[] {
  const body = usfm.replace(/^\\[fx]\s+\S+\s*/, "");
  const parts: NotePart[] = [];
  let offset = 0;
  for (const match of body.matchAll(/\\xt\s+([^\\]+)/g)) {
    parts.push({ text: stripNoteMarkup(body.slice(offset, match.index)) });
    parts.push(...crossReferenceParts(match[1] ?? "", names));
    offset = match.index + match[0].length;
  }
  parts.push({ text: stripNoteMarkup(body.slice(offset)) });
  return parts;
}
