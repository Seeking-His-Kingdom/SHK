// Dry Ground · Genesis 8:13–19. Trace the lead in monochrome before
// matching any of the panes to a numbered swatch.
import { Buffer } from "node:buffer";
import sharp from "sharp";

export async function traceDry(value,w,h){
  const ink=new Uint8Array(value.length);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x;
    if(x<2||x>=w-2||y<2||y>=h-2){ink[i]=1;continue;}
    // Cross the ridge and bank lines with a single rising wisp of smoke.
    if(x>=1006&&x<1027&&y>=428&&y<451)continue;
    // The hand and the roof share a very narrow section of lead.
    if(x>=1114&&x<=1132&&y>=411&&y<=437){
      if(value[i]<36)ink[i]=1;
      continue;
    }
    const v=value[i];
    if((x>775&&x<907&&y>86&&y<234) || (x>928&&x<1165&&y>91&&y<304)){
      if(v<36)ink[i]=1;
      continue;
    }
    if((x>232&&x<486&&y>429&&y<489) || (x>525&&x<706&&y>503&&y<573)){
      if(v<26)ink[i]=1;
      continue;
    }
    // Keep the blue feet free of the dark cast shadow on the planks.
    if(x>505&&x<686&&y>1032&&y<1130){
      if(v<27)ink[i]=1;
      continue;
    }
    const panda=x>=536&&x<=787&&y>=627&&y<=809;
    // The big cat's spots should read as dark markings, not a constellation
    // of numbered pinholes. Retain their contours on the golden coat.
    const coat=(x>881 && x<1088 && y>751 && y<971) ||
      (x>966 && x<1007 && y>=970 && y<1092) ||
      (x>1054 && x<1132 && y>814 && y<1160 && x>1045+.33*(y-990)) ||
      (x>=1132 && x<1199 && y>1008 && y<1076) ||
      (x>814 && x<935 && y>723 && y<808) ||
      (x>852 && x<917 && y>834 && y<965);
    const mantle=x<289&&y>=483&&y<1042;
    const earth=y>406&&y<919&&x>264;
    const level=panda ? 12 : mantle ? 17 : coat ? 91 : earth ? 75 : 40;
    if((x>547&&x<790&&y>762&&y<810) || (x>526&&x<596&&y>771&&y<800)){
      if(v<14)ink[i]=1;
      continue;
    }
    if(v<level){ink[i]=1;continue;}
    if(v>(earth ? 145 : 121))continue;
    for(const d of [1,w,w+1,w-1]){
      const a=Math.max(value[i+2*d]??0,value[i+3*d]??0);
      const b=Math.max(value[i-2*d]??0,value[i-3*d]??0);
      if(v<(panda ? .39 : earth ? .66 : .54)*Math.min(a,b)&&v<=(value[i+d]+value[i-d])*.5){ink[i]=1;break;}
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
    // Noah's folds, beard and sleeve, and his companion's sash and arm.
    "M210 425 Q219 464 241 484",
    "M435 682 Q435 637 474 590 M468 696 L490 676",
    // Individually defined deer, antlers, feet, and the exposed ground.
    "M346 361 L361 376 M355 388 Q376 396 391 379 M272 385 Q257 410 261 436 M315 439 L332 404",
    // Distant mountains and ponds. Keep the thin river on its own.
    "M54 385 Q88 388 145 408 M473 438 H580 Q655 444 742 448",
    "M484 485 Q523 487 545 485 M612 486 Q699 487 746 498 M457 517 Q500 512 536 517 M703 518 L749 523",
    "M464 551 Q552 538 620 548 M694 543 Q763 538 806 552 M825 533 Q925 544 979 553",
    "M486 625 Q513 614 556 613 M799 619 Q858 626 902 613",
    "M722 651 Q783 627 830 648 M973 665 L1013 660 M764 680 Q799 659 829 654",
    // Dark bands on the panda follow its shoulder, haunch and hind feet.
    "M595 667 Q618 674 607 709 L597 718 M611 687 Q623 651 648 637",
    "M696 750 C697 707 759 707 772 750 M638 738 L659 756 M702 764 L720 776",
    // Set the jaguar's face, belly, legs and curling tail apart from the back.
    "M876 707 Q901 764 874 802 M890 817 Q910 757 963 760 M873 862 Q907 811 919 870 Q921 906 936 941",
    "M951 968 Q955 840 1031 788 M1057 946 Q1055 856 1132 876",
    // Main shadow bands on the planks of the ramp.
    "M307 931 L382 910 M457 923 L514 930 L453 939 L414 962 M337 962 L287 989",
    "M337 996 Q317 1018 391 999 Q455 992 400 1031 L353 1073 L268 1119",
    "M816 990 L874 1034 M899 994 L944 1034 M873 1030 L938 1071 M973 1120 L1039 1180 M998 1112 L1094 1151 M1136 1174 L1235 1225",
    // Shallow water along the banks of the winding stream.
    "M726 436 L796 442 L837 446 M850 484 Q788 501 766 512 Q772 520 840 523 M800 550 L852 559 M874 563 L924 569 Q894 574 1012 592",
    "M843 480 L884 481 M975 487 L1021 486 M955 440 L1005 440",
    // Contour lines in the damp earth behind the family and animals.
    "M489 650 Q511 644 568 662 M493 722 Q535 727 559 713 M505 752 Q550 743 587 776 M484 803 Q536 779 571 793 L646 791 Q750 799 808 808 L836 793",
    "M488 850 Q551 839 615 852 T715 855 M490 880 Q664 908 756 835",
    "M771 709 Q811 700 864 711 M781 750 L821 755 M1018 739 Q1107 716 1214 734 M1031 770 Q1107 750 1216 746",
    "M806 560 Q858 569 913 568",
    // Smoke rising beside the shelter, from behind the small flame.
    "M1009 461 C1005 449 1028 440 1010 429 C996 418 1029 414 1014 400 Q1007 389 1019 377 C1033 359 997 352 1064 320 C1015 357 1042 354 1029 381 C1016 399 1042 395 1023 418 Q1016 423 1025 430 Q1034 440 1014 462 Z",
    // Ground to either side of the kangaroo and the shadow below its foot.
    "M1135 593 L1158 591 M1092 572 Q1093 600 1110 604 M1022 582 Q1063 573 1069 611 M965 683 Q1049 674 1086 685 Q1030 692 944 685 Z M1060 667 Q1150 676 1212 682",
    // Curves at the two red heads and the tips of the colorful flight feathers.
    "M840 143 Q836 165 867 172 L878 167 M862 170 Q874 187 892 202 M816 186 L842 169 M813 199 Q825 191 840 184",
    "M805 179 Q806 183 819 180 L865 167 M823 165 Q829 124 817 116",
    "M1114 189 Q1101 219 1137 221 M1094 189 Q1111 202 1087 213 M1067 221 Q1062 234 1079 245 M1111 156 Q1132 159 1144 163",
    // Rejoin the outline across the boards behind the fire and the worker.
    "M951 409 L1014 396 M1026 441 L1043 440 M930 378 L963 370 M1062 364 L1040 340",
    // An open hand wraps the plank. Close the gaps between the roof and clothing.
    "M1131 408 L1110 439 M1084 446 Q1100 465 1123 459 M1042 470 H1071",
    // Separate the lizard's back from the tail and legs, including its low shadow.
    "M524 1081 Q573 1068 618 1048 Q638 1038 650 1057 M635 1052 Q644 1046 649 1056 M635 1051 L632 1068 M578 1109 Q611 1085 661 1074 L706 1067 M562 1088 Q574 1064 590 1072 L599 1087",
    "M376 1180 Q380 1166 394 1150 M567 1116 L589 1101",
    // Soft-edged pools enclosed by mud. Trace the edges of each reflection.
    "M280 512 Q320 504 382 513 Q348 526 280 512 Z M478 570 Q525 561 594 576 Q533 583 478 570 Z",
    "M706 565 Q748 543 829 557 Q791 569 706 565 Z M552 612 Q640 597 799 619 Q722 633 552 612 Z",
    "M809 652 Q858 637 973 664 Q908 674 809 652 Z M1095 729 Q1154 708 1213 711 L1213 734 Z",
    // The jaguar's cream muzzle and paws, and the narrow hand at the shelter.
    "M818 754 Q845 786 878 779 M838 965 Q861 966 890 949 M952 1065 Q975 1082 1009 1082 M1088 1166 Q1096 1180 1116 1172",
    "M1114 428 L1120 436 M1095 205 Q1102 221 1128 224",
  ];
  // The tiny closed centers of the jaguar's rosettes are ornament.
  // Fill their cores into the lead so they never become isolated labels.
  // The dark patch around the panda's eye is part of the outline too.
  for(let y=674;y<=703;y++)for(let x=560;x<=580;x++){
    if(((x-570-(y-689)*.25)/8)**2+((y-689)/13)**2<1)ink[y*w+x]=1;
  }
  const markings=[[937,792,7,8],[1010,814,8,8],[972,822,9,10],[1037,833,9,10],
    [1062,868,9,10],[1023,886,11,13],[981,956,5,7],[1181,980,8,5]];
  for(const [cx,cy,rx,ry] of markings){
    for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++){
      if((x/rx)**2+(y/ry)**2<=1)ink[(y+cy)*w+cx+x]=1;
    }
  }
  if(seams.length){
    const guide='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><path d="'+seams.join(" ")+'" fill="none" stroke="white" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>';
    const mask=await sharp(Buffer.from(guide)).extractChannel("alpha").raw().toBuffer();
    for(let i=0;i<ink.length;i++)if(mask[i]>=110)ink[i]=1;
  }
  return ink;
}

export const dryPalette=[
 ["blue","cobalt","#063df1"],
 ["sapphire","sky blue","#029bff"],
 ["aqua","glacier","#81d8ff"],
 ["haze","reflection","#9eabe9"],
 ["indigo","plum","#634274"],
 ["coral","lavender","#a17ace"],
 ["peach","rose stone","#da867a"],
 ["straw","wet earth","#b9775c"],
 ["umber","walnut","#573024"],
 ["rust","umber","#895044"],
 ["clay","cedar","#b65407"],
 ["ochre","copper","#e78016"],
 ["amber","apricot","#ffad3a"],
 ["honey","amber","#ffb710"],
 ["gold","sunlight","#ffda32"],
 ["sand","sandstone","#edc192"],
 ["linen","ivory","#fff1d8"],
 ["wool","charcoal","#26232d"],
 ["rose","scarlet","#ee3403"],
 ["meadow","olive","#a89803"],
 ["leaf","spring green","#83d000"],
 ["pine","deep teal","#045451"],
 ["teal","peacock","#008e83"],
 ["lime","turquoise","#00dace"]
];

export function dryInks(map,w){
  const assigned=new Map();
  const groups={
    rose:[[1130,203]],
    lime:[[1054,231],[781,190]],
    blue:[[874,199]],
    sapphire:[[605,1067],[1093,403],[1080,475],[752,509],[861,544],[945,565],[533,1083],[640,1063],[659,1085],[590,1109]],
    leaf:[[1123,175]],
    gold:[[1071,175],[1100,224],[833,138],[828,170]],
    linen:[[829,781],[1102,1187],[953,1111],[852,979]],
    amber:[[1125,420],[377,869]],
    honey:[[1158,946]],
    pine:[[106,568],[79,672],[38,702],[29,828]],
    teal:[[109,539]],
    ochre:[[1115,1153]],
    umber:[[610,1085]]
  };
  for(const [name,points] of Object.entries(groups))for(const [x,y] of points){
    const id=map[y*w+x];
    if(id===65535 || assigned.has(id))throw Error("Check Dry Ground guide at "+x+","+y);
    assigned.set(id,name);
  }
  return assigned;
}
