// The Olive Leaf · Genesis 8:6–12. Follow the leading on the monochrome
// print. Broad panes retain the rippled texture after the player paints.
import { Buffer } from "node:buffer";
import sharp from "sharp";

export async function traceOlive(value,w,h){
  const ink=new Uint8Array(value.length);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x;
    const v=value[i];
    if(x<3||x>=w-3||y<3||y>=h-3||v<(y<900 && x<1005 ? 57 : 34)){ink[i]=1;continue;}
    if(v>124)continue;
    for(const d of [1,w,w+1,w-1]){
      const a=Math.max(value[i+2*d]??0,value[i+4*d]??0);
      const b=Math.max(value[i-2*d]??0,value[i-4*d]??0);
      if(v<.56*Math.min(a,b)&&v<=(value[i+d]+value[i-d])*.5){ink[i]=1;break;}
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
    // Keep the two wings, body and leaf veins closed even at their tapered ends.
    "M447 451 Q489 464 453 411 M716 518 Q725 585 733 618 M711 521 Q756 526 790 549",
    // Carry the faint lead through the pink sky and out from behind the leaf.
    "M615 315 C665 308 706 338 780 320 M645 424 Q681 427 717 416 M881 381 C939 401 990 389 1028 358",
    "M790 541 Q814 550 863 541 M694 616 Q713 613 735 612 M0 580 L46 584 M0 685 L46 684 M292 682 L372 682",
    // Exposed slopes. Connect the ridge tips to the foreground shore and hills.
    "M48 858 Q121 838 208 806 M133 881 Q155 874 189 870 M789 700 Q915 714 963 730 L1004 733 M501 834 L560 824",
    // Extend the creases at the fingers and the heel of Noah's hand.
    "M479 845 Q488 833 504 836 M693 928 Q712 946 715 963",
    // Use the silhouettes of the sunlit water, keeping the blue between glints.
    "M221 908 Q289 905 393 913 Q326 921 246 919 M266 926 Q333 926 427 936 Q365 945 317 942",
    "M350 953 Q410 951 465 958 Q411 966 367 964 M404 972 Q456 971 498 979 Q462 984 409 983",
    "M311 998 Q426 988 554 1007 L435 1015 L478 1021 L333 1029 L359 1038 Q299 1041 232 1032 L69 1030 L225 1015 L407 1008 Z",
    "M141 1071 Q382 1043 516 1059 L398 1070 L561 1084 Q467 1096 318 1077 Z",
    "M277 1112 L374 1103 L450 1110 L360 1118 Z",
  ];
  const guide='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><path d="'+seams.join(" ")+'" fill="none" stroke="white" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  const mask=await sharp(Buffer.from(guide)).extractChannel("alpha").raw().toBuffer();
  for(let i=0;i<ink.length;i++)if(mask[i]>=110)ink[i]=1;
  return ink;
}

export const olivePalette=[
  ["indigo","deep plum","#503268"],
  ["sapphire","violet","#7352a6"],
  ["haze","lilac","#a069ba"],
  ["rose","rose","#c3648c"],
  ["coral","coral","#f47d72"],
  ["peach","apricot","#ff9757"],
  ["gold","sunset gold","#ffb743"],
  ["linen","pearl","#fff3e2"],
  ["wool","ivory","#ffe0af"],
  ["sand","warm gray","#c8b19b"],
  ["straw","honey","#ffd384"],
  ["lime","young leaf","#ade009"],
  ["leaf","olive green","#509400"],
  ["teal","turquoise","#1099ac"],
  ["pine","deep teal","#006171"],
  ["blue","twilight blue","#3857a0"],
  ["amber","amber","#f39037"],
  ["rust","burnt orange","#aa4802"],
  ["umber","walnut","#614634"],
  ["aqua","sky blue","#45cefa"],
  ["meadow","sea green","#00be96"],
  ["ochre","lemon","#fbea48"],
  ["honey","marigold","#ffdb13"],
  ["clay","red earth","#a71d08"]
];

export function oliveInks(map,w){
  const assigned=new Map();
  // Keep the green confined to the four leaf panes. Sample points also
  // keep the narrow beak, feet and reflections in their own hues.
  const groups={
    leaf:[[719,502],[773,565],[750,598]],
    lime:[[694,540]],
    wool:[[400,616],[536,226],[88,567],[535,339]],
    linen:[[457,517],[302,247],[166,359],[82,706]],
    coral:[[456,640],[398,654]],
    gold:[[640,438],[319,913],[339,935],[412,958],[441,977],[422,1009],[382,1068],[364,1111]],
    rust:[[1145,573],[1125,614]],
    sand:[[1223,303]],
    indigo:[[113,8]],
    teal:[[1075,1191]],
    amber:[[558,882]]
  };
  for(const [name,points] of Object.entries(groups))for(const [x,y] of points){
    const id=map[y*w+x];
    if(id===65535 || assigned.has(id))throw Error("Check The Olive Leaf guide at "+x+","+y);
    assigned.set(id,name);
  }
  return assigned;
}
