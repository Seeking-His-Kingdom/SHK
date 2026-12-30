import { previews } from "./previews.ts";
import type { Collection, Mode } from "./colorBook.ts";
import type { Picture } from "./colorCard.ts";

const home=previews.color.url;

// The same stable IDs serve bookmarks and local drawings. Never use a title
// or an array position for a link. A mode is a view of the same picture.
export function colorAddress(mode:Mode, story?:Collection, card?:Picture) {
  return [home,story?.id,card?.id].filter(Boolean).join("/")+(mode==="free" ? "?mode=free" : "");
}

export function colorLocation(books:readonly Collection[], pathname:string, search:string) {
  const mode:Mode=new URLSearchParams(search).get("mode")==="free" ? "free" : "number";
  const parts=pathname.replace(/\/$/,"").slice(home.length).split("/");
  const story=books.find(item=>item.id===parts[1]);
  const card=parts.length===3 ? story?.pictures.find(item=>item.id===parts[2]) : undefined;
  const missing=parts.length>1 && (!story || (parts.length>2 && !card));
  return {story,card,mode,missing};
}
