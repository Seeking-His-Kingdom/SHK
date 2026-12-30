// Above the Mountains · Genesis 7:17–24. Build the uncolored panes from
// dark leading alone. Give each lightning fork a single connected pane.
import { Buffer } from "node:buffer";
import sharp from "sharp";

export async function traceMountains(value,w,h) {
  const ink=new Uint8Array(value.length);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x;
    if(x<2||x>=w-2||y<2||y>=h-2){ink[i]=1;continue;}
    const v=value[i];
    // Trace the distant rain, tiny summits and horizon below. On these
    // narrow bands the texture alone is as dark as the actual leading.
    if((y>272 && y<408 && y>247+.24*x && x<380) || (y>411 && y<440) ||
      (x>757 && x<891 && y>641+.13*(x-757) && y<659+.13*(x-757)))continue;
    if(v<(y>=440 && y<=840 && (y<=506||x<315) ? 60 : 35)){ink[i]=1;continue;}
    if(v>107)continue;
    for(const d of [1,w,w+1,w-1]){
      const a=Math.max(value[i+3*d]??0,value[i+5*d]??0);
      const b=Math.max(value[i-3*d]??0,value[i-5*d]??0);
      if(v<.45*Math.min(a,b)+.08*Math.max(a,b) && v<=(value[i+d]+value[i-d])*.5){ink[i]=1;break;}
    }
  }
  // Remove isolated grain inside a pane without altering attached lines.
  const seen=new Uint8Array(ink.length),queue=new Uint32Array(ink.length);
  for(let i=0;i<ink.length;i++){
    if(!ink[i]||seen[i])continue;
    let end=1;
    seen[i]=1;queue[0]=i;
    for(let j=0;j<end;j++){
      const p=queue[j];
      for(const k of [p-1,p+1,p-w,p+w,p-w-1,p-w+1,p+w-1,p+w+1]){
        if(!ink[k]||seen[k])continue;
        seen[k]=1;queue[end++]=k;
      }
    }
    if(end<58)for(let j=0;j<end;j++)ink[queue[j]]=0;
  }
  const seams=[
    // Three last summits, each above the waterline. Lead on the two main facets.
    "M0 409 H1254 M24 409 L63 383 L84 401 L108 409 M63 383 Q59 398 53 410 M113 409 L143 388 L168 409 M143 388 L139 409 M206 409 L223 396 L238 409",
    // Follow the sheets of rain, leaving both forks within their panes.
    "M63 264 L0 357 M216 264 L112 409 M343 282 L264 409 M455 325 L406 410 M576 237 L524 317 M729 313 L668 409",
    // The four narrow ripples along the horizon.
    "M0 421 C74 428 91 409 169 424 Q198 425 245 421 Q313 427 357 420 Q398 430 484 419 Q547 418 615 424 Q739 415 840 423 Q903 416 1021 421 L1253 421",
    "M0 433 Q56 440 119 422 Q136 419 195 432 Q255 425 297 431 T369 430 Q423 438 506 429 Q541 425 597 433 Q697 425 793 429 Q952 426 1109 431 Q1187 424 1254 433",
    "M0 444 Q62 435 108 445 Q122 447 159 456 M87 442 Q133 425 202 431 M150 431 Q222 428 284 443 Q322 443 352 433 Q364 427 385 433 C454 456 476 433 555 438 Q701 442 785 443 Q842 458 965 449",
    "M121 421 L104 409 M258 422 L286 433 M891 420 L859 429 M1106 431 Q1182 442 1253 433 M1080 457 Q1186 444 1254 465 M915 460 Q982 461 1028 444 Q1076 431 1139 439",
    // Rolling wave crests and light on the water.
    "M0 470 Q59 465 75 453 Q111 437 143 460 Q182 473 229 470 Q249 469 281 478 M0 488 Q49 481 92 464 M93 464 Q126 502 216 490 M214 489 Q274 483 296 472",
    "M138 454 Q185 461 210 444 Q224 436 255 453 Q276 461 310 462 M203 455 Q223 446 229 457 Q248 466 314 460 M284 443 Q336 456 366 442 T444 450 Q511 425 559 441 Q654 463 743 444 M392 486 Q453 474 474 458",
    "M449 481 Q483 510 558 487 M572 478 Q613 477 650 477 M631 509 L679 473 M931 463 Q1000 462 1082 458 M961 489 Q1068 479 1151 486 M1020 530 Q1069 517 1131 516",
    // Single dark window high on the hull.
    "M755 639 L890 656 L889 676 L755 658 Z",
    // White foam breaking into pale blue water.
    "M130 452 Q125 468 141 472 M135 652 L110 689 M90 558 L73 572 M206 753 Q213 784 263 818 M230 887 L215 922 M400 485 Q444 478 477 459",
    // Separate the narrow wake and planks at the waterline.
    "M0 636 Q81 624 151 647 Q246 661 310 689 M0 620 Q58 601 101 616 L162 628",
    // The low, golden reflections follow the hull. Close the tips of the crests.
    "M233 695 Q312 692 353 709 M246 733 Q343 728 418 751",
    "M297 689 Q555 771 738 812 Q959 873 1042 852 Q1069 846 1101 805",
    "M1034 890 L1077 901",
    "M0 878 Q79 840 127 810 M612 848 L667 893",
    "M460 803 L519 805 M470 802 Q517 794 561 798 M482 797 Q536 785 573 789 M603 797 L648 806 M556 832 L694 819",
    "M590 839 Q675 843 753 831",
    "M232 899 L252 918",
    // Light and dark faces of the broadest swells as they turn into daylight.
    "M439 1015 Q540 1061 562 1144 M604 1188 Q665 1197 691 1246",
    // A wider elbow gives each bolt one place to tap without numbering its branches.
    "M119 274 L107 295 L94 299 L83 302 L95 304 L108 302 L110 312 L84 350 L95 367 L91 389 L103 365 L95 350 L108 331 L124 337 L140 350 L125 332 L112 325 L120 313 L116 298 L129 275",
    "M253 292 L239 316 L241 321 L221 331 L243 327 L247 335 L231 365 L246 394 L240 366 L250 347 L268 353 L252 342 L256 335 L249 317 L263 292",
  ];
  if(seams.length){
    const guide='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><path d="'+seams.join(" ")+'" fill="none" stroke="white" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>';
    const mask=await sharp(Buffer.from(guide)).extractChannel("alpha").raw().toBuffer();
    for(let i=0;i<ink.length;i++)if(mask[i]>=110)ink[i]=1;
  }
  return ink;
}

export const mountainsPalette=[
  ["indigo","midnight","#08164e"],
  ["blue","cobalt","#043bc0"],
  ["sapphire","azure","#065ace"],
  ["aqua","sky blue","#31b8f7"],
  ["teal","turquoise","#06cbee"],
  ["haze","ice blue","#a3d6fe"],
  ["linen","sea foam","#fff1df"],
  ["wool","storm purple","#382477"],
  ["coral","violet","#824be0"],
  ["peach","lilac","#c192ff"],
  ["straw","periwinkle","#667ee5"],
  ["meadow","ultramarine","#0b246e"],
  ["pine","deep violet","#281957"],
  ["leaf","ocean","#008fea"],
  ["lime","sea glass","#5fe0fa"],
  ["rose","amethyst","#6627bb"],
  ["umber","dark walnut","#62210d"],
  ["rust","chestnut","#a83a05"],
  ["clay","copper","#dd5c04"],
  ["ochre","tangerine","#ed8202"],
  ["amber","amber","#ffa610"],
  ["honey","marigold","#ffbd0b"],
  ["gold","gold","#ffda4e"],
  ["sand","sunlight","#ffecaa"]
];

export function mountainsInks(map,w){
  const assigned=new Map();
  const groups={
    haze:[[113,310],[251,335]],
    meadow:[[72,339],[147,123]],
    blue:[[200,340]],
    peach:[[48,401]],
    rose:[[68,399],[147,401]],
    coral:[[133,402]],
    wool:[[223,403]],
    aqua:[[805,225]],
    leaf:[[513,363]]
  };
  for(const [name,points] of Object.entries(groups))for(const [x,y] of points){
    const id=map[y*w+x];
    if(id===65535 || assigned.has(id))throw Error("Check Above the Mountains guide at "+x+","+y);
    assigned.set(id,name);
  }
  return assigned;
}
