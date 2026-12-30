import { margin, side, type Ink } from "./colorArt.ts";
import { picture } from "./colorCard.ts";

export const daylight = {
  aqua:    { name: "clear sky", hex: "#97d8fc" },
  linen:   { name: "linen", hex: "#fff0cb" },
  indigo:  { name: "distant hills", hex: "#769de5" },
  sapphire:{ name: "cornflower", hex: "#416bf8" },
  blue:    { name: "deep indigo", hex: "#2456ae" },
  haze:    { name: "purple iris", hex: "#a885ef" },
  teal:    { name: "sea green", hex: "#78d5ac" },
  pine:    { name: "forest", hex: "#36532a" },
  leaf:    { name: "olive", hex: "#849937" },
  meadow:  { name: "meadow", hex: "#bdc752" },
  lime:    { name: "spring green", hex: "#d6e351" },
  straw:   { name: "straw", hex: "#ffec93" },
  gold:    { name: "sunlight", hex: "#ffdc38" },
  amber:   { name: "ripe wheat", hex: "#ffbc15" },
  honey:   { name: "honey", hex: "#ed9713" },
  sand:    { name: "sandstone", hex: "#efc48c" },
  ochre:   { name: "olive wood", hex: "#bb712e" },
  umber:   { name: "umber", hex: "#794220" },
  peach:   { name: "apricot", hex: "#ffad60" },
  clay:    { name: "leather", hex: "#e68b3d" },
  rust:    { name: "vermilion", hex: "#de401e" },
  rose:    { name: "poppy", hex: "#fc3217" },
  coral:   { name: "salmon", hex: "#ff8861" },
  wool:    { name: "wool", hex: "#fff9eb" },
};

const thumbnail=new URL("./shepherd.webp",import.meta.url).href;
export const shepherd=picture({id:"the-shepherd", title:"The Shepherd", label:"Picture 2", reference:"Genesis 4:2"},async()=>{
  const {continuous,fields}=await import("./shepherdFields.ts");
  const width=1254;
  // Keep every numbered stop. Join only touching parts of the same surface
  // for Free Color, including the ink seams, keyboard stops and undo history.
  const joined=new Set(continuous.flat());
  const freeAreas=[...continuous,...fields.flatMap((_,i)=>joined.has(i)?[]:[[i]])]
    .sort((a,b)=>a[0]!-b[0]!);
  return {
    pattern:fields.map(([ink])=>ink),
    labels:fields.map(([,x,y])=>[(x+.5)*side/width-margin,(y+.5)*side/width-margin]),
    engraving:{
      width, palette:daylight, freeAreas,
      splitFrom:[1,2,0,1,2,43,251,257,249,0,3,189,268,20],
      inks:Object.keys(daylight) as Ink[],
      thumbnail,
      original:new URL("./shepherd.png",import.meta.url).href,
      map:new URL("./shepherd.areas.bin",import.meta.url).href,
    },
  };
},thumbnail);
