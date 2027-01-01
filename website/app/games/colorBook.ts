import {picture, type Picture} from "./colorCard.ts";
import { creationTotals, edenTotals, cainAndAbelTotals } from "./colorTotals.ts";
import { cainPictures } from "./cainArt.ts";
import { creationScenes, paletteFor, side, margin, type Ink, type Scene } from "./colorArt.ts";

export type Mode = "free" | "number";
export type Paint = Ink | null;
export type Drawing = { colors: Paint[]; finished: boolean };
export type Page = { drawing: Drawing; undo: Drawing[] };

export type Collection = {
  id: string;
  title: string;
  reference: string;
  cover: Picture;
  totals: Record<string,{colors:number; spaces:number; freeColors?:number; freeSpaces?:number}>;
  pictures: readonly Picture[];
  nextLabel: string;
};

const breath=picture({id:"breath-of-life", label:"Picture 1", title:"The Breath of Life", reference:"Genesis 2:4–7"},
  async()=> (await import("./edenArt.ts")).breath);
const garden=picture({id:"garden-of-eden", label:"Picture 2", title:"The Garden of Eden", reference:"Genesis 2:8–17"},
  async()=> (await import("./gardenArt.ts")).garden);
const naming=picture({id:"naming-the-animals", label:"Picture 3", title:"Naming the Animals", reference:"Genesis 2:18–20"},
  async()=> (await import("./namingArt.ts")).naming);
const meeting=picture({id:"the-first-meeting", label:"Picture 4", title:"The First Meeting", reference:"Genesis 2:21–25"},
  async()=> (await import("./meetingArt.ts")).meeting);
const temptation=picture({id:"the-temptation", label:"Picture 5", title:"The Temptation", reference:"Genesis 3:1–5"},
  async()=> (await import("./temptationArt.ts")).temptation);
const openEyes=picture({id:"open-eyes", label:"Picture 6", title:"Open Eyes", reference:"Genesis 3:6–7"},
  async()=> (await import("./openEyesArt.ts")).openEyes);
const hiding=picture({id:"hiding-among-the-trees", label:"Picture 7", title:"Hiding Among the Trees", reference:"Genesis 3:8–13"},
  async()=> (await import("./hidingArt.ts")).hiding);
const curse=picture({id:"the-curse", label:"Picture 8", title:"The Curse", reference:"Genesis 3:14–19"},
  async()=> (await import("./curseArt.ts")).curse);
const east=picture({id:"east-of-eden", label:"Picture 9", title:"East of Eden", reference:"Genesis 3:20–24"},
  async()=> (await import("./eastArt.ts")).east);

const creation=creationScenes.map(({make,...caption})=>picture(caption,async()=>make()));

// Keep the story order here. A new story supplies its own artwork, cover and
// picture labels without adopting the days or illuminated frames of Creation.
export const collections: readonly Collection[] = [
  { id: "creation", title: "Creation", reference: "Genesis 1:1–2:3",
    totals: creationTotals, cover: creation[6]!, pictures: creation, nextLabel: "Next day" },
  { id: "eden", title: "The Garden of Eden", reference: "Genesis 2:4–3:24",
    totals: edenTotals, cover: openEyes, pictures: [breath,garden,naming,meeting,temptation,openEyes,hiding,curse,east], nextLabel: "Next picture" },
  { id: "cain-and-abel", title: "Cain and Abel", reference: "Genesis 4:1–16",
    totals: cainAndAbelTotals, cover: cainPictures[2]!, pictures: cainPictures, nextLabel: "Next picture" },
];

// Match the selected mode's available colors and independently paintable spaces.
export function pictureTotals(story:Collection, card:Picture, mode:Mode) {
  const {colors,spaces,freeColors,freeSpaces}=story.totals[card.id]!;
  return mode==="free" ? {colors:freeColors ?? colors,spaces:freeSpaces ?? spaces} : {colors,spaces};
}

export type PictureStatus = {finished:boolean; count:number; total:number};

export function pictureProgress(status: PictureStatus | undefined) {
  // Free Color may be marked Done even when the artist kept some spaces blank.
  if (status?.finished) return {state:"finished", fraction:1, label:"Finished"};
  if (status && Number.isInteger(status.count) && Number.isInteger(status.total) &&
      status.count>0 && status.count<=status.total) {
    return {state:"started", fraction:status.count/status.total,
      label:"In progress, "+status.count+" of "+status.total+" spaces colored"};
  }
  return {state:"empty", fraction:0, label:"Not started"};
}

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

export function pageKey(collection: Pick<Collection,"id">, scene: Pick<Scene,"id">, mode: Mode) {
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

// Number the inks used by the picture, not the full set available for free
// painting. All badges and controls share the same order, even after a reload.
const numberedInks = new WeakMap<Scene, readonly Ink[]>();
export function pagePalette(scene: Scene, mode: Mode): readonly Ink[] {
  if (mode === "free") return paletteFor(scene);
  let palette = numberedInks.get(scene);
  if (!palette) {
    const used = new Set(scene.pattern);
    palette = paletteFor(scene).filter(ink => used.has(ink));
    numberedInks.set(scene, palette);
  }
  return palette;
}

export function nextInk(scene: Scene, drawing: Drawing, ink: Ink) {
  return available(scene,drawing,ink) ? ink : pagePalette(scene,"number").find(c => available(scene,drawing,c)) ?? ink;
}

// Color arrows follow the displayed palette, skipping completed numbers.
export function stepInk(scene:Scene, drawing:Drawing, mode:Mode, ink:Ink, direction:1|-1) {
  const inks=pagePalette(scene,mode);
  const start=inks.indexOf(ink);
  for(let step=1;step<=inks.length;step++){
    const candidate=inks[(start+step*direction+inks.length)%inks.length]!;
    if(mode==="free" || available(scene,drawing,candidate))return candidate;
  }
  return ink;
}

export const fit = { x: -margin, y: -margin, zoom: 1 };
export function focus(x: number, y: number, zoom: number) {
  const size = side / zoom;
  const bound = (point: number) => Math.max(-margin,Math.min(side-margin-size,point-size/2));
  return { x: bound(x), y: bound(y), zoom };
}

// The short axis always fills the stage. Along the long axis the picture
// grows into the margins until it fills the stage too. Only crop what
// extends beyond the available space, using the same frame for taps and art.
export function pictureFrame(view:typeof fit, aspect=1) {
  const unit=side/view.zoom;
  const width=Math.min(side,unit*Math.max(1,aspect));
  const height=Math.min(side,unit*Math.max(1,1/aspect));
  const start=(offset:number,span:number)=>
    Math.max(-margin,Math.min(side-margin-span,offset+(unit-span)/2));
  return { x:start(view.x,width),y:start(view.y,height),width,height,zoom:view.zoom };
}

// Find and the upper zoom limit can still fill even a very wide screen.
export function fillZoom(aspect:number) {
  return Math.ceil(10*Math.max(aspect,1/aspect))/10;
}

// The wheel and buttons share stops. Offsets are measured from the center
// in units of the shorter screen edge, unchanged as fit becomes full bleed.
export function zoomLimit(scene:Scene,aspect:number) {
  return Math.max(fillZoom(aspect),scene.maxZoom ?? (scene.engraving ? 6 : 4));
}

// Midpoints use the same short-edge units as wheel zoom. Measure each
// move from the original pair so small rounding errors cannot accumulate.
type Pinch = { x:number; y:number; distance:number };
export function pinchPicture(scene:Scene,view:typeof fit,aspect:number,start:Pinch,now:Pinch) {
  if (!start.distance) return view;
  const frame=pictureFrame(view,aspect);
  const level=Math.min(zoomLimit(scene,aspect),Math.round(100*view.zoom*now.distance/start.distance)/100);
  if (level<=1) return fit;
  return focus(
    frame.x+frame.width/2+side*(start.x/view.zoom-now.x/level),
    frame.y+frame.height/2+side*(start.y/view.zoom-now.y/level),
    level,
  );
}

export function zoomPicture(scene:Scene,view:typeof fit,aspect:number,direction:1|-1,dx=0,dy=0) {
  const frame=pictureFrame(view,aspect);
  const limit=zoomLimit(scene,aspect);
  if(direction>0 && frame.zoom>=limit)return view;
  // Use the smaller step when backing down across a 2x or 4x boundary.
  const below=(stop:number)=>direction>0 ? frame.zoom<stop : frame.zoom<=stop;
  const step=below(2) ? .25 : below(4) ? .5 : 1;
  const level=direction>0 ? Math.min(limit,(Math.floor(frame.zoom/step)+1)*step)
    : (Math.ceil(frame.zoom/step)-1)*step;
  if(level<=1)return fit;
  const shift=side/frame.zoom-side/level;
  return focus(frame.x+frame.width/2+dx*shift,frame.y+frame.height/2+dy*shift,level);
}

// Detailed pictures can supply alternate label positions for zoom and tiny
// panes whose number circles would overlap with a fixed minimum size.
type Marker = { i:number; x:number; y:number; scale:number };
export function numberMarkers(scene:Scene, colors:Paint[], ink:Paint|undefined, view:ReturnType<typeof pictureFrame>) {
  const markers=scene.markers;
  const fields:Marker[]=[], active:Marker[]=[];
  const pad=45/view.zoom;
  const minHighlight=.6/view.zoom, maxBoosted=1.05/view.zoom, maxScale=4/view.zoom;
  const distance=(x:number,y:number)=>Math.max(view.x-x,x-view.x-view.width,view.y-y,y-view.y-view.height);
  for(let i=0;i<scene.labels.length;i++){
    const selected=markers && scene.pattern[i]===ink;
    // Retain painted neighbors for spacing so the other targets stay still.
    if(colors[i] && !selected)continue;
    const label=scene.labels[i]!;
    let x=label[0]!, y=label[1]!, scale=1;
    if(markers){
      scale=markers.scales[i]!;
      let best=distance(x,y);
      if(view.zoom>1 && best>-20/view.zoom){
        for(const [ax,ay,clearance] of markers.anchors?.[i]??[]){
          const d=distance(ax,ay);
          if(d<best){ x=ax; y=ay; scale=clearance; best=d; }
        }
      }
      if(best>pad)continue;
      scale=Math.min(scale,maxScale);
      // Let the pane grow into the highlight as the user zooms closer.
      if(selected)scale=Math.max(scale,minHighlight,Math.min(1.45*scale,maxBoosted));
    }
    (selected ? active : fields).push({i,x,y,scale});
  }
  // Radius 10 plus half the gold stroke. Leave a gap between nearby
  // highlights, testing only peers within reach along the horizontal axis.
  const radius=10.65, share=.45;
  const sorted=active.slice().sort((a,b)=>a.x-b.x);
  const reach=radius*Math.min(Math.max(1,maxBoosted),maxScale)/share;
  for(let i=0;i<sorted.length;i++){
    const a=sorted[i]!;
    for(let j=i+1;j<sorted.length;j++){
      const b=sorted[j]!;
      if(b.x-a.x>reach)break;
      const limit=share*Math.hypot(a.x-b.x,a.y-b.y)/radius;
      a.scale=Math.min(a.scale,limit);
      b.scale=Math.min(b.scale,limit);
    }
  }
  for(const marker of active)if(!colors[marker.i])fields.push(marker);
  return fields;
}
