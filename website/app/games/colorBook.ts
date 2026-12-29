import { cainPictures } from "./cainArt.ts";
import { breath } from "./edenArt.ts";
import { garden } from "./gardenArt.ts";
import { naming } from "./namingArt.ts";
import { meeting } from "./meetingArt.ts";
import { temptation } from "./temptationArt.ts";
import { openEyes } from "./openEyesArt.ts";
import { hiding } from "./hidingArt.ts";
import { curse } from "./curseArt.ts";
import { east } from "./eastArt.ts";
import { creationScenes, paletteFor, side, margin, type Ink, type Scene } from "./colorArt.ts";

export type Mode = "free" | "number";
export type Paint = Ink | null;
export type Drawing = { colors: Paint[]; finished: boolean };
export type Page = { drawing: Drawing; undo: Drawing[] };

export type Collection = {
  id: string;
  title: string;
  reference: string;
  cover: Scene;
  pictures: readonly Scene[];
  nextLabel: string;
};

// Keep the story order here. A new story supplies its own artwork, cover and
// picture labels without adopting the days or illuminated frames of Creation.
export const collections: readonly Collection[] = [
  { id: "creation", title: "Creation", reference: "Genesis 1:1–2:3",
    cover: creationScenes[6]!, pictures: creationScenes, nextLabel: "Next day" },
  { id: "eden", title: "The Garden of Eden", reference: "Genesis 2:4–3:24",
    cover: openEyes, pictures: [breath,garden,naming,meeting,temptation,openEyes,hiding,curse,east], nextLabel: "Next picture" },
  { id: "cain-and-abel", title: "Cain and Abel", reference: "Genesis 4:1–16",
    cover: cainPictures[2]!, pictures: cainPictures, nextLabel: "Next picture" },
];

// The same ink slot can be light in one scene and dark in the next.
// Select the higher-contrast label using the swatch's relative luminance.
export function swatchText(hex: string) {
  const channel=(start: number)=>{
    const v=parseInt(hex.slice(start,start+2),16)/255;
    return v<=.04045 ? v/12.92 : ((v+.055)/1.055)**2.4;
  };
  const luminance=.2126*channel(1)+.7152*channel(3)+.0722*channel(5);
  const whiteContrast=1.05/(luminance+.05);
  const blackContrast=(luminance+.05)/.05;
  return whiteContrast>blackContrast ? "#ffffff" : "#000000";
}

export function pageKey(collection: Collection, scene: Scene, mode: Mode) {
  // Creation already has drawings under the original, day-only keys.
  const prefix = collection.id === "creation" ? "" : collection.id + ".";
  return "shk.bible-in-color.v1."+prefix+scene.id+"."+mode;
}

export function progress(collection: Collection, book: Record<string, Drawing>, mode: Mode) {
  return collection.pictures.map(scene=>{
    const drawing = book[pageKey(collection,scene,mode)];
    if (drawing?.finished) return "finished";
    return drawing?.colors.some(Boolean) ? "started" : "empty";
  });
}

export function blank(scene: Scene): Drawing {
  return { colors: Array<Paint>(scene.pattern.length).fill(null), finished: false };
}

// Count the same units a tap paints. Earlier engravings can have partly
// painted surfaces when several former targets now belong to one object.
export function paintProgress(scene: Scene, mode: Mode, drawing: Drawing) {
  const areas=mode==="free" && scene.engraving?.freeAreas;
  return areas ? {
    count:areas.filter(group=>group.some(i=>drawing.colors[i])).length,
    total:areas.length,
  } : {count:drawing.colors.filter(Boolean).length,total:scene.pattern.length};
}

export function restore(scene: Scene, mode: Mode, data: string | null): Drawing {
  if (data) {
    try {
      const saved: Drawing = JSON.parse(data);
      const splits=scene.engraving?.splitFrom;
      if (splits && Array.isArray(saved.colors) && saved.colors.length===scene.pattern.length-splits.length) {
        // The original slots stay in place. A split sky or grass opening
        // inherits its own pigment, never the neighboring mountain or petal.
        const extra=splits.map((source,k)=>{
          if(!saved.colors[source])return null;
          return mode==="number" ? scene.pattern[saved.colors.length+k]! : saved.colors[source]!;
        });
        saved.colors.push(...extra);
      }
      if (Array.isArray(saved.colors) && saved.colors.length === scene.pattern.length &&
        saved.colors.every((ink,i) => ink === null || (mode === "number" ? ink === scene.pattern[i] : paletteFor(scene).includes(ink)))) {
        return { colors: saved.colors, finished: mode === "number" ?
          !saved.colors.includes(null) : saved.finished === true && saved.colors.some(Boolean) };
      }
    } catch { /* A corrupt page shouldn't prevent opening the book. */ }
  }
  return blank(scene);
}

export function color(page: Page, scene: Scene, mode: Mode, i: number, ink: Paint): Page {
  const { drawing } = page;
  if (ink !== null && !paletteFor(scene).includes(ink)) return page;
  if (drawing.finished || !scene.pattern[i] ||
    (mode === "number" && scene.pattern[i] !== ink)) return page;
  const group=(mode==="free" ? scene.engraving?.freeAreas?.find(area=>area.includes(i)) : undefined) ?? [i];
  if(group.every(target=>drawing.colors[target]===ink))return page;
  const colors = drawing.colors.slice();
  for(const target of group)colors[target]=ink;
  return { drawing: { colors, finished: mode === "number" && !colors.includes(null) },
    undo: [...page.undo.slice(-199), drawing] };
}

export function undo(page: Page): Page {
  const previous = page.undo.at(-1);
  return previous ? { drawing: previous, undo: page.undo.slice(0,-1) } : page;
}

export function available(scene: Scene, drawing: Drawing, ink: Ink) {
  return scene.pattern.filter((s,i) => ink === s && !drawing.colors[i]).length;
}

export function nextInk(scene: Scene, drawing: Drawing, ink: Ink) {
  return available(scene,drawing,ink) ? ink : paletteFor(scene).find(c => available(scene,drawing,c)) ?? ink;
}

export const fit = { x: -margin, y: -margin, zoom: 1 };
export function focus(x: number, y: number, zoom: number) {
  const size = side / zoom;
  const bound = (point: number) => Math.max(-margin,Math.min(side-margin-size,point-size/2));
  return { x: bound(x), y: bound(y), zoom };
}
