import {picture} from "./colorCard.ts";
import { margin, side, type Ink } from "./colorArt.ts";
import { farmer } from "./farmerArt.ts";
import { daylight, shepherd } from "./shepherdArt.ts";
import type * as offerings from "./cain-offerings.ts";

const evening = {
  ...daylight,
  blue: { name:"twilight", hex:"#3a477c" },
  indigo: { name:"slate hills", hex:"#5b5689" },
  haze: { name:"rose clouds", hex:"#be7f97" },
  pine: { name:"deep shadow", hex:"#203743" },
  meadow: { name:"pasture", hex:"#6c7837" },
  coral: { name:"sunset", hex:"#ff8262" },
  peach: { name:"warm earth", hex:"#f6aa64" },
  sand: { name:"weathered stone", hex:"#bf957c" },
  rose: { name:"crimson", hex:"#b60d16" },
};

const desert = {
  ...daylight,
  indigo: { name:"storm clouds", hex:"#343363" },
  blue: { name:"dusky blue", hex:"#4d5281" },
  haze: { name:"distant ridges", hex:"#a26669" },
  coral: { name:"sunset", hex:"#ff8c58" },
  rust: { name:"red cliffs", hex:"#bf593a" },
  clay: { name:"red earth", hex:"#ed9756" },
  sand: { name:"sandstone", hex:"#cc957b" },
  rose: { name:"thistle", hex:"#b053b4" },
};

function print(id:string, title:string, n:number, verses:string, load:()=>Promise<typeof offerings>,
  original:URL, thumbnail:URL, map:URL, palette:typeof daylight) {
  return picture({id,title,label:"Picture "+n,reference:"Genesis 4:"+verses},async()=>{
    const {fields,joins}=await load();
    const width=1254;
    const joined=new Set(joins.flat());
    const freeAreas=[...joins,...fields.flatMap((_,i)=>joined.has(i)?[]:[[i]])]
      .sort((a,b)=>a[0]!-b[0]!);
    const pattern=fields.map(([ink])=>ink);
    const inks=(Object.keys(palette) as Ink[]).filter(ink=>pattern.includes(ink));
    return {
      pattern,
      labels:fields.map(([,x,y])=>[(x+.5)*side/width-margin,(y+.5)*side/width-margin]),
      engraving:{width,inks,palette,freeAreas,original:original.href,thumbnail:thumbnail.href,map:map.href},
    };
  },thumbnail.href);
}

export const cainPictures=[
  farmer, shepherd,
  print("the-offerings","The Offerings",3,"3–5",()=>import("./cain-offerings.ts"),
    new URL("./cain-offerings.png",import.meta.url),new URL("./cain-offerings.webp",import.meta.url),
    new URL("./cain-offerings.areas.bin",import.meta.url),daylight),
  print("the-warning","The Warning",4,"6–7",()=>import("./cain-warning.ts"),
    new URL("./cain-warning.png",import.meta.url),new URL("./cain-warning.webp",import.meta.url),
    new URL("./cain-warning.areas.bin",import.meta.url),daylight),
  print("in-the-field","Downtown Eden",5,"8",()=>import("./cain-field.ts"),
    new URL("./cain-field.png",import.meta.url),new URL("./cain-field.webp",import.meta.url),
    new URL("./cain-field.areas.bin",import.meta.url),daylight),
  print("where-is-your-brother","Where Is Your Brother?",6,"8–12",()=>import("./cain-brother.ts"),
    new URL("./cain-brother.png",import.meta.url),new URL("./cain-brother.webp",import.meta.url),
    new URL("./cain-brother.areas.bin",import.meta.url),evening),
  print("the-road-to-nod","The Road to Nod",7,"13–16",()=>import("./cain-nod.ts"),
    new URL("./cain-nod.png",import.meta.url),new URL("./cain-nod.webp",import.meta.url),
    new URL("./cain-nod.areas.bin",import.meta.url),desert),
];
