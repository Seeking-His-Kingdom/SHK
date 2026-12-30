import type { Collection } from "./colorBook.ts";
import { noahAndTheFloodTotals } from "./colorTotals.ts";
import {picture} from "./colorCard.ts";
import { margin, side, type Ink } from "./colorArt.ts";
import type * as first from "./noah-wickedness.ts";

function glassPage(id:string,n:number,title:string,reference:string,load:()=>Promise<typeof first & {muted?:number[]}>,
  original:URL, thumbnail:URL, map:URL, outline:URL, texture:URL) {
  return picture({id,label:"Picture "+n,title,reference},async()=>{
    const {palette,panes,muted,anchors}=await load();
    const width=1254;
    const position=(coordinate:number)=>(coordinate+.5)*side/width-margin;
    const scale=(radius:number)=>Math.min(1,(radius-.6)*side/width/10);
    const pattern=panes.map(([ink])=>ink);
    return {
      pattern, maxZoom:12,
      labels:panes.map(([,x,y])=>[position(x),position(y)]),
      markers:{
        anchors:Object.fromEntries(Object.entries(anchors).map(([id,points])=>[id,points.map(([x,y,r])=>[position(x),position(y),scale(r)] as [number,number,number])])),
        // Leave space for the two-digit numbers inside narrow panes.
        scales:panes.map(([,,,radius])=>scale(radius)),
      },
      engraving:{
        width,palette,inks:(Object.keys(palette) as Ink[]).filter(ink=>pattern.includes(ink)),
        original:original.href,thumbnail:thumbnail.href,map:map.href,outline:outline.href,
        glass:{texture:texture.href,muted},
      },
    };
  },thumbnail.href);
}

export const wickedness=/* @__PURE__ */ glassPage("the-wickedness-of-man",1,"The Wickedness of Man","Genesis 6:1–7",()=>import("./noah-wickedness.ts"),
  new URL("./noah-wickedness.png",import.meta.url),new URL("./noah-wickedness.webp",import.meta.url),
  new URL("./noah-wickedness.areas.bin",import.meta.url),new URL("./noah-wickedness.svg",import.meta.url),
  new URL("./noah-wickedness.texture.bin",import.meta.url));

export const call=/* @__PURE__ */ glassPage("the-call",2,"The Call","Genesis 6:8–14",()=>import("./noah-call.ts"),
  new URL("./noah-call.png",import.meta.url),new URL("./noah-call.webp",import.meta.url),
  new URL("./noah-call.areas.bin",import.meta.url),new URL("./noah-call.svg",import.meta.url),
  new URL("./noah-call.texture.bin",import.meta.url));

export const building=/* @__PURE__ */ glassPage("building-the-ark",3,"Building the Ark","Genesis 6:14–22",()=>import("./noah-building.ts"),
  new URL("./noah-building.png",import.meta.url),new URL("./noah-building.webp",import.meta.url),
  new URL("./noah-building.areas.bin",import.meta.url),new URL("./noah-building.svg",import.meta.url),
  new URL("./noah-building.texture.bin",import.meta.url));

export const entry=/* @__PURE__ */ glassPage("into-the-ark",4,"Into the Ark","Genesis 7:1–16",()=>import("./noah-entry.ts"),
  new URL("./noah-entry.png",import.meta.url),new URL("./noah-entry.webp",import.meta.url),
  new URL("./noah-entry.areas.bin",import.meta.url),new URL("./noah-entry.svg",import.meta.url),
  new URL("./noah-entry.texture.bin",import.meta.url));

export const rising=/* @__PURE__ */ glassPage("the-rising-waters",5,"The Rising Waters","Genesis 7:10–18",()=>import("./noah-rising.ts"),
  new URL("./noah-rising.png",import.meta.url),new URL("./noah-rising.webp",import.meta.url),
  new URL("./noah-rising.areas.bin",import.meta.url),new URL("./noah-rising.svg",import.meta.url),
  new URL("./noah-rising.texture.bin",import.meta.url));

export const mountains=/* @__PURE__ */ glassPage("above-the-mountains",6,"Above the Mountains","Genesis 7:17–24",()=>import("./noah-mountains.ts"),
  new URL("./noah-mountains.png",import.meta.url),new URL("./noah-mountains.webp",import.meta.url),
  new URL("./noah-mountains.areas.bin",import.meta.url),new URL("./noah-mountains.svg",import.meta.url),
  new URL("./noah-mountains.texture.bin",import.meta.url));

export const waiting=/* @__PURE__ */ glassPage("the-waiting",7,"The Waiting","Genesis 8:1–9",()=>import("./noah-waiting.ts"),
  new URL("./noah-waiting.png",import.meta.url),new URL("./noah-waiting.webp",import.meta.url),
  new URL("./noah-waiting.areas.bin",import.meta.url),new URL("./noah-waiting.svg",import.meta.url),
  new URL("./noah-waiting.texture.bin",import.meta.url));

export const olive=/* @__PURE__ */ glassPage("the-olive-leaf",8,"The Olive Leaf","Genesis 8:6–12",()=>import("./noah-olive.ts"),
  new URL("./noah-olive.png",import.meta.url),new URL("./noah-olive.webp",import.meta.url),
  new URL("./noah-olive.areas.bin",import.meta.url),new URL("./noah-olive.svg",import.meta.url),
  new URL("./noah-olive.texture.bin",import.meta.url));

export const dry=/* @__PURE__ */ glassPage("dry-ground",9,"Dry Ground","Genesis 8:13–19",()=>import("./noah-dry.ts"),
  new URL("./noah-dry.png",import.meta.url),new URL("./noah-dry.webp",import.meta.url),
  new URL("./noah-dry.areas.bin",import.meta.url),new URL("./noah-dry.svg",import.meta.url),
  new URL("./noah-dry.texture.bin",import.meta.url));

export const altar=/* @__PURE__ */ glassPage("the-altar",10,"The Altar","Genesis 8:20–22",()=>import("./noah-altar.ts"),
  new URL("./noah-altar.png",import.meta.url),new URL("./noah-altar.webp",import.meta.url),
  new URL("./noah-altar.areas.bin",import.meta.url),new URL("./noah-altar.svg",import.meta.url),
  new URL("./noah-altar.texture.bin",import.meta.url));

export const covenant=/* @__PURE__ */ glassPage("the-covenant",11,"The Covenant","Genesis 9:8–17",()=>import("./noah-covenant.ts"),
  new URL("./noah-covenant.png",import.meta.url),new URL("./noah-covenant.webp",import.meta.url),
  new URL("./noah-covenant.areas.bin",import.meta.url),new URL("./noah-covenant.svg",import.meta.url),
  new URL("./noah-covenant.texture.bin",import.meta.url));

export const noah:Collection = {
  id:"noah-and-the-flood", title:"Noah and the Flood", reference:"Genesis 6:1–9:17",
  totals:noahAndTheFloodTotals, cover:entry, pictures:[wickedness,call,building,entry,rising,mountains,waiting,olive,dry,altar,covenant], nextLabel:"Next picture",
};
