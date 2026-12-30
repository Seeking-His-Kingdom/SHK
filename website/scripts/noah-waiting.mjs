// The Waiting · Genesis 8:1–9. Only the monochrome drawing determines
// which panes are connected. Apply the palette after reviewing the outline.
import { Buffer } from "node:buffer";
import sharp from "sharp";

export async function traceWaiting(value,w,h){
  const ink=new Uint8Array(value.length);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x;
    if(x<2||x>=w-2||y<2||y>=h-2){ink[i]=1;continue;}
    // Trace the window ripples and the vanishing point below. At that
    // scale a printed seam can consume an entire reflection or board.
    if((y>593 && y<700-.184*x && (x<184 || (x<222 && y>627))) ||
      (x>1041 && x<1213 && y>445 && y<530 && x>1041+Math.max(0,y-477)*.54 && x<1213-Math.max(0,y-477)*.48))continue;
    // Keep each pair of white horns connected across the animal's brow.
    if(y>472 && y<490 && ((x>=823&&x<856) || (x>=867&&x<900)))continue;
    if(x>=202 && x<=269 && y>575+Math.max(0,(x-222)*.61) && y<594+Math.max(0,(x-219)*.56))continue;
    const v=value[i];
    // Preserve the recess at the far wall and the shaded faces of the beams.
    const recess=x>1027 && x<1220 && y>=440 && y<499;
    const distant=x>790 && y>300 && y<543;
    const window=x<324 && y>211+.325*x && y<707-.2*x;
    if(v<(recess ? 19 : distant || y<295-.11*x ? 30 : window ? 53 : 43)){ink[i]=1;continue;}
    if(v>(window ? 160 : 120))continue;
    for(const d of [1,w,w+1,w-1]){
      const a=Math.max(value[i+2*d]??0,value[i+3*d]??0);
      const b=Math.max(value[i-2*d]??0,value[i-3*d]??0);
      if(v<(window ? .61 : .52)*Math.min(a,b) && v<=(value[i+d]+value[i-d])*.5){ink[i]=1;break;}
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
    if(end<14)for(let j=0;j<end;j++)ink[queue[j]]=0;
  }
  const seams=[
    // Folded wing and the two peaks just behind it.
    "M217 568 Q229 570 241 588 L270 616 Q260 622 233 600 L217 595 Q199 586 207 576 Z M225 594 Q244 594 256 608 M203 596 Q208 589 220 596 L234 600 M126 569 Q156 583 193 589",
    // Close the small whitecaps directly on the lines in the drawing.
    "M0 593 L189 592 M0 607 Q30 594 58 601 T96 601 Q127 595 147 601 T187 600",
    "M0 611 Q9 614 38 611 Q54 605 78 611 T120 611 Q146 609 160 611 T192 612",
    "M0 617 Q43 610 58 619 T96 620 Q111 616 126 621 T172 621 Q188 619 198 620",
    "M0 633 Q25 621 48 629 T82 632 Q99 630 128 641 T174 638 Q190 629 226 640",
    "M0 642 Q25 632 52 642 T95 644 Q102 642 125 641 M107 643 Q132 659 162 650 T224 642",
    "M0 671 Q31 648 66 659 T109 663 Q126 656 147 659 M0 674 Q31 666 60 673 T110 671 Q130 657 146 659 M136 660 Q169 654 185 645",
    // Divide the sheep's ear from its fleece and the goat's head from its neck.
    "M593 566 Q602 556 606 549 M720 560 Q717 578 741 580",
    // Follow the near edge of the manger behind the hay and keep the shaded post distinct.
    "M754 571 Q803 563 905 568 M796 652 L840 659 M365 371 L411 376",
    // The ochre cows' horns are separate from their faces.
    "M872 490 Q867 507 885 511",
    "M834 473 Q830 482 837 482 H844 Q850 482 846 473 C855 474 861 491 846 491 H833 C818 491 822 474 834 473 Z",
    "M877 473 Q873 482 881 482 H888 Q894 482 890 473 C900 474 904 491 889 491 H878 C863 491 865 474 877 473 Z",

    // The rear wall, two distant silhouettes and tapering gates in the aisle.
    "M1041 452 L1050 444 H1197 L1207 452 V475 M1048 446 L1048 468 M1039 478 Q1046 460 1058 475 Q1064 448 1073 465 L1075 470 Q1080 451 1094 460 L1090 467 L1084 467 Q1084 477 1073 478 Z",
    "M1173 478 Q1177 463 1184 470 Q1192 460 1198 474 H1219",
    "M1036 478 H1104 V495 L1061 541 M1040 489 H1080 V523 M1046 499 H1069 V533 M1092 478 V509 M1080 489 L1092 484",
    "M1151 495 V478 H1219 M1163 509 V479 M1151 495 L1195 540 M1163 489 H1210 M1175 488 V521 M1187 499 V535 M1175 500 H1208",
    // Follow the existing perspective into the dark. Combine the last small
    // slivers at the back of each board so they are wide enough to paint.
    "M1104 494 H1151 M1092 506 H1163 M1081 518 H1175 M1069 530 H1188",
    "M1102 506 L1083 531 M1127 494 V531 M1119 494 L1105 531 M1136 494 L1150 531 M1153 506 L1172 531",
    // The glaze line on the jar and the heavy outer braid on the mat.
    "M667 1097 Q702 1122 752 1106 M491 1163 Q600 1178 784 1188 M793 1192 L808 1197 Q1006 1204 1195 1193",
  ];
  const guide='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><path d="'+seams.join(" ")+'" fill="none" stroke="white" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  const mask=await sharp(Buffer.from(guide)).extractChannel("alpha").raw().toBuffer();
  for(let i=0;i<ink.length;i++)if(mask[i]>=110)ink[i]=1;
  return ink;
}

export const waitingPalette=[
  ["umber","walnut","#47150d"],
  ["rust","mahogany","#842609"],
  ["clay","cedar","#bd4503"],
  ["ochre","copper","#e26904"],
  ["amber","orange","#f79205"],
  ["honey","amber","#ffb910"],
  ["gold","sunlight","#ffdf32"],
  ["sand","wheat","#ffdf91"],
  ["straw","straw","#efa32a"],
  ["linen","ivory","#fff0d6"],
  ["wool","pearl","#f2f5ff"],
  ["haze","warm gray","#b7a596"],
  ["peach","apricot","#ffaf43"],
  ["coral","amethyst","#7656b0"],
  ["rose","vermilion","#e03607"],
  ["meadow","olive","#a28a05"],
  ["lime","pale violet","#b7a7ee"],
  ["pine","deep teal","#005d6f"],
  ["teal","turquoise","#009ba7"],
  ["aqua","sky blue","#26bdfb"],
  ["leaf","sea foam","#82e0fc"],
  ["sapphire","azure","#0097ff"],
  ["blue","cobalt","#096ee4"],
  ["indigo","deep blue","#034798"]
];

export function waitingInks(map,w){
  const assigned=new Map();
  // Assign by a point within the object, never by a pane index. Refuse
  // any duplicate or missing anchor if a future outline joins two objects.
  const groups={
    peach:[[251,500],[312,538],[228,615],[911,789],[935,796],[935,824],[745,846],[279,1019],[335,1029],[234,1032],[346,1043]],
    sand:[[335,672],[243,686],[348,681],[349,731]],
    linen:[[829,484],[875,485],[625,567],[608,599],[550,600],[476,600],[502,600],[581,600],[733,533],[721,536],[289,553],[307,493],[1007,488]],
    wool:[[201,568],[218,583],[258,611]],
    leaf:[[127,646],[186,639]],
    amber:[[1062,507],[1181,518],[1194,507],[1200,494],[1013,429],[1079,483],[1206,483],[1101,524],[1121,524],[1141,524],[1160,524]],
    ochre:[[1097,493],[1157,493],[1085,506],[1169,506],[1073,495],[1106,512],[1121,512],[1137,512],[1150,512],[1190,472]],
    clay:[[1110,500],[1132,500],[1148,500],[1042,465]],
    straw:[[783,585]]
  };
  for(const [name,points] of Object.entries(groups))for(const [x,y] of points){
    const id=map[y*w+x];
    if(id===65535 || assigned.has(id))throw Error("Check The Waiting guide at "+x+","+y);
    assigned.set(id,name);
  }
  return assigned;
}
