// The Altar · Genesis 8:20–22. Locate the lead seams by brightness.
// Assign colors only after checking the connected white panes.
import { Buffer } from "node:buffer";
import sharp from "sharp";

export async function traceAltar(value,w,h){
  const ink=new Uint8Array(value.length);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x;
    if(x<2||x>=w-2||y<2||y>=h-2){ink[i]=1;continue;}
    const v=value[i];
    // Keep the rim of the clay jar visible. Thin rays in the upper stones
    // are part of the glow, not a second seam beside a painted facet.
    if(x>=53&&x<=80&&y>=511&&y<=520&&((x-66)/13)**2+((y-515.5)/4.6)**2<1)continue;
    if(x>643&&x<701&&y>899&&y<956&&y>924-.62*(x-652)&&v>11)continue;
    if(x>932&&x<1037&&y>892&&y<966&&v>17)continue;
    if(x>760&&x<961&&y>1018&&y<1045&&v>42)continue;
    if(x>565&&x<785&&y>1199&&y<1222)continue;
    if(x<52&&y<25)continue;
    // The dark coals inside the campfire and the teal in the cloak
    // are framed by deeper lead than the surrounding sunlit ground.
    if((x>=91&&x<=172&&y>=552&&y<=578)||(x>=185&&x<=480&&y>=690&&y<=1081)){
      if(v<24)ink[i]=1;
      continue;
    }
    const dusk=y<155 || (x<121&&y<330);
    const earth=y>427;
    const threshold=dusk ? 28 : earth ? 54 : 42;
    if(v<threshold){ink[i]=1;continue;}
    if(v>126)continue;
    for(const d of [1,w,w+1,w-1]){
      const a=Math.max(value[i+2*d]??0,value[i+3*d]??0);
      const b=Math.max(value[i-2*d]??0,value[i-3*d]??0);
      if(v<(earth ? .61 : .51)*Math.min(a,b)&&v<=(value[i+d]+value[i-d])*.5){ink[i]=1;break;}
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
    if(end<15)for(let j=0;j<end;j++)ink[queue[j]]=0;
  }
  const seams=[
    // Flame tongues taper into each other in the lightest part of the glass.
    "M948 627 Q950 656 938 674 M938 672 L950 667 M989 603 L993 620 M973 716 L990 705 M867 673 L868 691 M1021 569 L1016 580",
    // Cut ends and individual edges of the fuel and the salvaged planks.
    "M855 786 L918 752 M860 799 L927 761 M995 768 L1117 764 M1044 751 L1109 752 M769 774 L856 761",
    "M132 526 L201 531 L290 522 M145 503 L206 509 L286 500 M54 521 L78 521",
    // Split the bright upper facets of the altar from the shaded faces below.
    "M682 879 Q708 826 724 825 L787 820 M774 864 Q807 842 841 841 C878 840 893 821 924 824 Q974 818 1002 831",
    "M956 809 Q1008 825 1018 831 Q1043 836 1075 815 M1038 791 Q1073 815 1109 804 L1200 786",
    "M639 930 Q687 882 734 895 M691 961 Q721 942 746 935 Q770 915 815 913",
    "M895 975 C949 965 968 912 1031 899 Q1100 890 1125 863 M1163 917 Q1182 900 1208 855",
    "M589 1057 Q636 993 685 990 M829 1106 C880 1048 956 1033 1021 1006 M1045 1033 Q1149 1001 1169 938",
    // Two pairs of leaves and the stones beneath them.
    "M1145 1076 L1145 1103 M798 577 L798 603 M1035 1163 Q1099 1104 1142 1107 M1125 1159 Q1187 1111 1235 1120",
    // Robe folds, head coverings and sleeves around the clasped hands.
    "M316 400 Q332 427 330 457 M334 455 Q315 448 296 466 M367 436 Q365 449 349 461 M344 481 L338 620",
    "M438 404 Q459 434 450 462 M469 471 L489 468 M478 420 L457 463 M449 461 Q435 449 418 461",
    "M537 421 Q557 437 555 471 M566 479 L578 558 M570 473 Q591 468 607 475",
    "M379 541 Q394 554 407 580 M387 575 Q405 570 433 591 M454 554 Q433 581 409 580 M445 580 Q458 568 469 580",
    "M485 584 Q496 570 528 581 M504 533 Q512 570 536 580 M559 578 Q574 569 583 589 M514 640 Q539 641 555 667",
    "M595 590 Q605 568 637 585 M624 525 Q613 567 636 578 M660 553 L639 579 M679 577 Q664 574 658 589 M603 623 Q649 634 671 663",
    // Follow the creases of the two kneeling figures.
    "M183 728 Q205 752 219 826 M222 708 Q247 755 215 827 M216 825 Q244 822 271 775 M193 856 Q159 883 126 876",
    "M45 937 Q78 1012 189 996 M124 1010 Q204 1003 264 918 M16 999 Q35 980 87 999",
    "M233 1158 Q274 1149 307 1156",
    // Ridges continuing past the receding water, family and camp.
    "M169 123 L182 182 M326 148 L334 207 M235 395 Q264 412 295 414 M180 582 Q222 587 306 565",
    "M304 664 Q322 666 368 682 M61 645 Q132 664 168 668 M612 456 Q689 454 711 456 M755 455 H806",
    "M683 581 Q780 570 804 590 M1077 490 L1249 487",
    // Low folds in the wet ground blur into each other near the lower edge.
    "M0 975 L23 977 M0 1136 Q52 1116 146 1113 M578 1130 Q616 1136 717 1156 M706 1155 Q925 1160 1069 1127",
    "M251 1253 Q346 1203 509 1214 M703 1213 Q762 1212 827 1224 M450 1181 Q602 1209 720 1186 Q761 1182 814 1193 L900 1183",
    // Enclose the main pools of reflected sky along their banks.
    "M0 632 Q60 627 124 636 Q51 650 0 646 M703 541 Q750 529 798 537 Q770 550 703 541 Z",
    "M678 687 Q746 668 822 672 Q749 696 678 687 Z M1120 596 Q1179 581 1236 591 Q1192 603 1120 596 Z",
    "M705 1166 Q814 1145 864 1157 Q780 1177 705 1166 Z M505 1213 Q667 1196 760 1202 Q644 1229 505 1213 Z",
    // Close the ember and hearth seams and the remaining narrow folds.
    "M139 555 L145 575 M169 569 L183 584 M168 541 L225 546 L311 554",
    "M514 641 Q555 662 564 675 M448 530 L455 551 M432 586 L445 550",
    "M252 919 Q233 957 205 973",
    "M901 795 L958 796",
  ];
  if(seams.length){
    const guide='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><path d="'+seams.join(" ")+'" fill="none" stroke="white" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>';
    const mask=await sharp(Buffer.from(guide)).extractChannel("alpha").raw().toBuffer();
    for(let i=0;i<ink.length;i++)if(mask[i]>=110)ink[i]=1;
  }
  return ink;
}

export const altarPalette=[
 ["blue","midnight","#2513a5"],
 ["indigo","violet","#6526ae"],
 ["haze","amethyst","#9957ba"],
 ["rose","sunset rose","#dc547d"],
 ["coral","coral","#ff8575"],
 ["peach","rosewood","#aa5561"],
 ["straw","terracotta","#ba5b37"],
 ["umber","walnut","#6c321f"],
 ["rust","ember","#f23505"],
 ["clay","tangerine","#ff7308"],
 ["ochre","amber","#ffa21e"],
 ["honey","marigold","#ffc124"],
 ["gold","yellow flame","#ffeb1a"],
 ["linen","pearl","#fff4e7"],
 ["wool","cream","#ffe3a6"],
 ["sand","warm stone","#cbaba1"],
 ["amber","granite","#866279"],
 ["lime","sprout","#99da00"],
 ["meadow","olive","#b59a00"],
 ["pine","deep teal","#005647"],
 ["teal","turquoise","#00d4bd"],
 ["sapphire","cobalt","#2255d7"],
 ["aqua","sky blue","#83bdff"],
 ["leaf","periwinkle","#a8aff2"]
];

export function altarInks(map,w){
  const assigned=new Map();
  const groups={
    coral:[[938,75]],
    leaf:[[782,1162]],
    linen:[[928,720],[973,740],[355,687],[409,689]],
    ochre:[[570,766],[66,515],[758,888],[1039,998],[866,922],[726,1024],[488,397],[583,409],[655,509],[444,510],[549,512],[350,472],[676,596],[641,597],[555,606],[571,599],[222,866]],
    gold:[[889,695],[1027,815],[1091,796]],
    aqua:[[412,506],[639,483]],
    honey:[[326,607],[358,559],[320,518]],
    rust:[[831,704]]
  };
  for(const [name,points] of Object.entries(groups))for(const [x,y] of points){
    const id=map[y*w+x];
    if(id===65535 || assigned.has(id))throw Error("Check The Altar guide at "+x+","+y);
    assigned.set(id,name);
  }
  return assigned;
}
