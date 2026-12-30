import { margin, side, type Ink } from "./colorArt.ts";
import { picture } from "./colorCard.ts";

const palette = {
  aqua:    { name: "clear sky", hex: "#97d8fc" },
  linen:   { name: "linen", hex: "#fff0cb" },
  haze:    { name: "blue peaks", hex: "#9aa8e5" },
  indigo:  { name: "distant hills", hex: "#6489c6" },
  blue:    { name: "deep indigo", hex: "#164882" },
  sapphire:{ name: "cornflower", hex: "#416bf8" },
  pine:    { name: "forest", hex: "#36532a" },
  teal:    { name: "olive", hex: "#748c37" },
  leaf:    { name: "leaf", hex: "#91ad38" },
  meadow:  { name: "meadow", hex: "#bdc752" },
  lime:    { name: "spring green", hex: "#d3df58" },
  straw:   { name: "straw", hex: "#ffec93" },
  gold:    { name: "sunlight", hex: "#ffdc50" },
  amber:   { name: "ripe wheat", hex: "#ffbc15" },
  honey:   { name: "honey", hex: "#eb960d" },
  sand:    { name: "sand", hex: "#f3cf8d" },
  ochre:   { name: "burnt ochre", hex: "#bd6523" },
  peach:   { name: "apricot", hex: "#ffbc72" },
  clay:    { name: "copper", hex: "#ea8b39" },
  umber:   { name: "umber", hex: "#804322" },
  rust:    { name: "terracotta", hex: "#ce4020" },
  rose:    { name: "poppy", hex: "#fc3217" },
  coral:   { name: "vermilion", hex: "#eb3918" },
  wool:    { name: "wool", hex: "#fff9eb" },
};

// The new engraving has a different geometry. Keep both first-edition
// drawings under the original the-farmer keys.
const thumbnail=new URL("./farmer.webp",import.meta.url).href;
export const farmer=picture({id:"the-farmer-v2", title:"The Farmer", label:"Picture 1", reference:"Genesis 4:1–2"},async()=>{
  const {continuous,fields}=await import("./farmerFields.ts");
  const width=1254;
  const joined=new Set(continuous.flat());
  const freeAreas=[...continuous,...fields.flatMap((_,i)=>joined.has(i)?[]:[[i]])]
    .sort((a,b)=>a[0]!-b[0]!);
  return {
    pattern:fields.map(([ink])=>ink),
    labels:fields.map(([,x,y])=>[(x+.5)*side/width-margin,(y+.5)*side/width-margin]),
    engraving:{
      width, palette, freeAreas, inks:Object.keys(palette) as Ink[],
      thumbnail,
      original:new URL("./farmer.png",import.meta.url).href,
      map:new URL("./farmer.areas.bin",import.meta.url).href,
    },
  };
},thumbnail);
