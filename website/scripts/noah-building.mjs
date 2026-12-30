// Building the Ark · Genesis 6:14–22. The approved print has dark shadow
// under the hull and finer lines on the people's faces. Read lightness
// alone, before deciding the color of any pane.
import { Buffer } from "node:buffer";
import sharp from "sharp";

export async function traceBuilding(value,w,h) {
  const ink=new Uint8Array(value.length);
  const supports=[[45,82],[99,138],[171,213],[250,296],[346,392],
    [568,623],[674,732],[797,859],[1000,1070],[1134,1204]];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
    const i=y*w+x;
    const shade=((x>45 && x<407 && y>465+.045*x && y<495+.045*x) ||
      (x>538 && x<1199 && y>488+.01*x && y<521+.021*x) ||
      (x>424 && x<498 && y>458+Math.abs(x-461) && y<516)) &&
      !supports.some(([a,b])=>x>=a&&x<=b);
    const face=(x>878 && x<947 && y>=538 && y<594) ||
      (x>1065 && x<1125 && y>567 && y<619) || (x>=1137 && x<=1180 && y>=673 && y<704);
    ink[i]=x<2 || x>=w-2 || y<2 || y>=h-2 || value[i]<(shade ? 16 : face ? 132 : 55) ? 1 : 0;
  }
  // Preserve the three small faces and the dark pitch beside the brush.
  const openings=[
    "M515 314 Q519 312 521 318 L523 322 L521 323 L521 325 L517 328 Q509 324 515 314Z",
    "M876 174 Q882 172 883 180 L885 184 L883 184 L883 189 L877 190 Q870 185 876 174Z",
    "M1103 345 Q1110 343 1110 350 L1113 354 L1110 355 L1110 359 Q1099 357 1103 345Z"
  ];
  const seams=[
    // Cuffs and arms of the three workers, the woman's overlapping hands.
    "M513 350 L520 343 M874 204 L878 194 M1107 385 L1114 370",
    "M1107 763 Q1099 773 1121 778 Q1103 780 1091 783 L1107 790 Q1088 787 1072 789",
    // Restore the seams between the blocks and their capstones.
    "M45 478 L84 480 M99 482 L139 483 M170 487 L214 488 M249 491 L297 493 M345 495 L393 497",
    "M568 506 L625 507 M673 509 L734 510 M795 512 L859 513 M999 513 L1069 514 M1133 515 L1206 516",
    // The shoulder at the far left and the near worker's sandals.
    "M502 325 L509 328 L510 319 M1039 461 L1057 462 M1121 463 H1146"
  ];
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+
    '<path d="'+openings.join(" ")+'" fill="red" stroke="white" stroke-width="1.7"/>'+
    '<path d="'+seams.join(" ")+'" fill="none" stroke="white" stroke-width="2.6" stroke-linecap="round"/>'+
    '</svg>';
  const mask=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
  for(let i=0;i<ink.length;i++)if(mask[4*i+3]>105)ink[i]=mask[4*i+1]>112 ? 1 : 0;
  return ink;
}

// Tiny faces contain a high proportion of shadow. Match these to
// the arms instead of picking up the dark hair or the nearby timber.
export function buildingInks(map,w) {
  const guide=new Map();
  for(const [x,y] of [[517,320],[533,353],[878,182],[885,197],[1106,351],[1120,376],
    [906,564],[927,612],[779,693],[1091,583],[1156,690],[1065,778],[1101,799]]){
    const id=map[y*w+x];
    if(id===65535 || guide.has(id))throw Error("Check building guide at "+x+","+y);
    guide.set(id,"peach");
  }
  return guide;
}

// Pigments sampled inside the reviewed panes, away from the black lead.
export const buildingPalette=[
  ["indigo","midnight","#231524"],
  ["blue","deep blue","#073ba7"],
  ["sapphire","cobalt","#095cdd"],
  ["aqua","azure","#3594f5"],
  ["haze","sky blue","#98bdfa"],
  ["coral","periwinkle","#6673eb"],
  ["teal","deep teal","#078793"],
  ["pine","turquoise","#11c6cf"],
  ["leaf","olive","#716804"],
  ["lime","citrine","#bbac09"],
  ["rust","garnet","#941606"],
  ["rose","scarlet","#db3106"],
  ["umber","mahogany","#561e0d"],
  ["ochre","chestnut","#943909"],
  ["clay","copper","#d85305"],
  ["honey","tangerine","#f88c0e"],
  ["amber","amber","#ffb517"],
  ["gold","gold","#ffd538"],
  ["peach","apricot","#ffb74c"],
  ["sand","honey cream","#ffda82"],
  ["linen","ivory","#ffebbc"],
  ["wool","pearl","#f6e4dc"],
  ["straw","rose stone","#b87c79"],
  ["meadow","dusk","#784857"]
];
