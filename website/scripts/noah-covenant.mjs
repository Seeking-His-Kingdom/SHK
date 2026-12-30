// Local guide geometry for The Covenant. Each bow and its cross seams
// are defined before any pigment is assigned. The source PNG stays intact.
import sharp from "sharp";
import { Buffer } from "node:buffer";

export async function traceCovenant(ink,w,h) {
  const size=w*h;
  // Sketch the glass as geometry first. The cloud contours, bottom of
  // the ridge and Noah's silhouette clip both arcs. The seven strips of
  // each bow are deliberately wider than the haze in the lighting study.
  const sky=[
   "M0 70 C75 55 38 46 110 31 Q145 19 161 0 M0 98 C70 64 90 105 136 78 S207 92 260 42 Q281 16 360 0 M0 158 C49 135 66 162 113 84 M49 144 C123 89 139 141 220 67",
   "M241 62 Q290 26 346 40 T427 36 L482 0 M352 172 C424 171 413 119 463 84 S527 72 571 48 Q607 15 663 0",
   "M802 68 Q862 31 909 19 L949 0 M837 53 C887 31 929 88 986 50 S1054 44 1102 0 M992 47 C1050 32 1078 74 1131 54 S1170 12 1230 0",
   "M0 186 Q45 157 87 193 C110 216 130 167 192 220 Q227 251 254 290 Q271 295 276 320 L264 347 L258 391",
   "M171 207 C231 210 238 150 310 168 S419 149 461 146 S569 179 625 124 S692 135 791 70 Q814 60 846 49",
   "M181 216 Q233 244 264 227 Q298 214 335 227 M413 149 Q445 128 468 81",
   "M0 350 L24 346 Q33 332 63 324 L83 298 Q114 272 141 264 Q206 237 247 286 L265 297 M0 355 L32 363",
   "M684 179 C770 131 780 176 843 128 C895 92 915 161 1001 120 Q1022 110 1042 83 L1065 53",
   "M812 244 C869 175 889 222 943 202 S981 152 1060 171 S1170 129 1254 138",
   "M987 181 Q1018 148 1061 157 Q1093 161 1120 133 C1165 110 1153 141 1194 98 Q1218 73 1254 84",
   "M956 292 Q1017 233 1068 241 C1117 246 1096 212 1147 229 S1200 177 1254 195",
   "M276 331 C330 305 343 348 393 309 Q423 290 472 315 C514 340 543 300 588 309 S715 254 766 246",
   "M428 301 C484 236 514 280 579 227 L608 205 M544 253 C603 259 603 293 678 255 Q708 244 763 249",
   "M262 373 C319 358 357 393 397 376 Q423 363 449 371 C489 377 504 364 531 351 S570 304 607 310",
   "M533 350 C578 362 636 290 734 308 Q758 320 802 294 M575 378 C666 308 685 360 741 328 S762 308 797 294 S852 256 882 256",
   "M359 412 C419 387 426 358 515 368 C627 381 688 379 754 355 S796 374 864 331 Q916 300 977 332",
   "M965 322 C1021 362 1098 343 1122 325 Q1193 263 1254 269",
   "M1044 410 C1131 366 1157 323 1210 334 Q1229 339 1254 329",
   "M435 441 Q476 428 531 436 C618 449 692 401 756 420 S934 381 992 399 S1092 398 1195 406",
   "M481 461 C531 483 615 437 682 455 S801 417 934 401 M544 486 C639 438 674 494 762 460 Q808 443 886 490",
   "M250 391 C291 402 296 393 308 399 Q339 392 357 406 L365 418 L391 415 L424 425 L440 441 L472 449 L488 451 L516 455 L532 473 Q599 485 648 502 L756 520 C818 508 867 497 914 478 S980 457 1018 448 L1138 426 Q1194 398 1254 392"
  ];
  // The guides are for hit targets, never a repaint of the source image.
  async function trace(paths,stroke=3.5,fill="none"){
   const d=paths.join(" ");
   const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><path d="'+d+'" fill="'+fill+'" stroke="white" stroke-width="'+stroke+'" stroke-linejoin="round" stroke-linecap="round"/></svg>';
   return sharp(Buffer.from(svg)).extractChannel("alpha").raw().toBuffer();
  }
  const skyline=await trace([sky.at(-1)+" L1254 0 H0 V257 Q172 264 258 345 L250 391 Z"],1,"white");
  const clouds=await trace(sky,3.3);
  const limit=await trace(["M0 380 L0 358 L21 349 L24 308 L75 286 L108 274 Q193 221 244 282 Q288 302 275 334 L259 370 L257 396 L0 380Z"],1,"white");
  // A smooth curve through the crown and shoulders of each bow.
  const bows=[
   {heights:[301,256,222,191,165,145,126,110,98,87,79,71,65,63,62,63,67,73,80,89,101,114,129,148,170,196,226,261,302,350,407],left:60,spacing:11.8},
   {heights:[467,414,373,336,304,274,251,233,218,207,198,192,189,188,189,193,200,210,223,238,257,278,302,334,370,411,458,518,581],left:100,spacing:11.5}
  ];
  function position(bow,x){
   const t=(x-bow.left)/40,k=Math.floor(t), f=t-k;
   const heights=bow.heights;
   if(k<1||k>=heights.length-2)return {};
   const a=heights[k], b=heights[k+1], da=(b-heights[k-1])/2, db=(heights[k+2]-a)/2;
   const y=a+f*(da+f*(3*(b-a)-2*da-db+f*(2*(a-b)+da+db)));
   const slope=(da+f*(6*(b-a)-4*da-2*db+3*f*(2*(a-b)+da+db)))/40;
   return {y,pitch:bow.spacing*Math.hypot(1,slope)};
  }
  const outlineMap=await trace(["M0 184 Q43 158 86 193 C111 216 130 167 192 220 Q227 251 254 290 Q271 295 276 320 L264 347 L258 391 "+sky.at(-1).slice(8)+" V0 H0 Z"],0,"white");
  const bands=new Uint8Array(size);
  for(let x=2;x<w-2;x++){
   const heights=bows.map(b=>position(b,x));
   for(let y=2;y<522;y++){
    const i=x+y*w;
    if(limit[i]>110)continue;
    if(skyline[i]>110)ink[i]=0;
    if(clouds[i]>105)ink[i]=1;
    if(outlineMap[i]<128||x<90||x>1230)continue;
    for(const [j,{y:mid,pitch}] of heights.entries()){
     if(j===0 && y>338-65*Math.min(1,Math.max(0,(x-1105)/91)))continue;
     const step=(y-mid)/pitch+3.5;
     if(!(step>=-.16&&step<=7.16))continue;
     const edge=Math.min(step,7-step,Math.abs(step-Math.round(step)));
     bands[i]=j*7+1+Math.min(6,Math.max(0,Math.floor(step)));
     ink[i]=+(edge<(j===0 ? .12 : .13));
    }
   }
  }
  // Cross seams follow the cloud breaks. Each stops on the next lead line.
  const joins=await trace([
   "M155 226 Q206 202 247 164 L321 55 M360 183 L482 14 M527 129 L684 4 M691 149 L873 19 M890 165 L1030 12 M999 253 L1128 97",
   "M279 213 L384 338 M463 129 L517 270 M607 264 L717 121 M764 307 L871 148 M932 349 L1034 222 M994 456 L1117 294"
  ],3.2);
  const ends=await trace([
   "M15 354 Q26 333 60 327 L80 296 Q149 235 221 266 Q267 289 274 317",
   "M158 202 Q225 247 254 292 M0 283 Q29 261 79 298",
   sky.at(-1)
  ],3.8);
  for(let i=0;i<size;i++)if(ends[i]>117||(joins[i]>110&&bands[i]))ink[i]=1;

  // Terminate every band on either the hillside, hair or cloud. Never let
  // even a one-pixel gap at a tangent join the arc to the sky.
  for(let i=0;i<size;i++)if(bands[i]){
   for(const n of [i-1,i+1,i-w,i+w])if(!bands[n])ink[n]=1;
  }
  const terrain=[
   // Banks descend from the ark into the valley. The stream is hidden
   // behind the left terrace, then comes into view below the shelters.
   // Distant cliffs and hillside ridges
   "M463 449 L494 481 M384 419 L401 464 M320 400 L334 453 M292 394 L310 446",
   "M235 432 Q424 467 497 490 Q592 533 723 542 M232 461 Q384 483 475 520 T611 564",
   "M236 503 C354 520 392 554 517 566 L568 581 M311 548 Q415 561 479 595 L498 601",
   "M315 591 Q370 600 448 621 M317 633 Q394 629 431 653 M319 665 Q360 669 383 678 M339 705 Q367 701 437 692",
   "M776 537 C903 503 938 508 1021 465 S1110 442 1193 400",
   "M729 553 Q854 560 955 508 C1035 474 1143 444 1254 417",
   "M640 578 Q731 562 858 557 C994 540 1042 480 1254 455",
   "M683 580 Q917 599 1005 546 Q1144 542 1254 468",
   "M779 591 C859 566 948 616 1077 573 M882 604 L1017 596 Q1147 550 1254 537",
   "M974 615 Q1162 595 1254 574 M1101 630 Q1144 619 1254 622 M1152 651 Q1217 631 1254 650 M1162 678 Q1193 660 1254 679 M1164 706 Q1211 690 1254 711",
   // Ark roof, shadow, ramp.
   "M1155 786 Q1201 768 1254 761",

   "M637 672 Q607 685 553 682 L488 690 M618 637 Q527 645 478 662 M625 613 Q591 615 530 636 M623 597 L531 608",
   "M584 693 Q625 696 717 713 M540 704 Q512 710 471 736 M336 708 Q458 726 553 752",
   "M578 720 Q630 700 697 734 M729 737 L851 760 Q873 752 915 764 M934 768 Q1002 781 1135 777 Q1251 795 1254 744",
   // Camp, low terrace levels and the pathway around the altar.
   "M343 762 Q389 751 435 772 Q484 760 528 778 M377 794 Q420 776 507 795",
   "M452 835 Q477 813 538 822 Q568 833 633 822 L666 819 M599 784 Q644 779 688 781 M717 777 Q742 768 788 793",
   "M665 818 Q716 806 750 813 M730 741 Q793 768 835 785 M849 809 Q866 792 904 788 M920 793 Q941 786 966 801 M967 827 Q1099 792 1201 809 L1254 794",
   "M657 884 Q610 855 539 862 M680 886 Q704 869 732 866 M734 867 Q763 848 812 848 M823 846 Q856 841 870 864",
   "M888 874 Q943 893 994 871 Q1034 859 1115 866 Q1191 879 1254 869 M969 858 Q1045 856 1089 821",
   "M534 915 Q572 877 652 890 M673 889 Q704 896 716 914 M739 930 Q791 908 847 920 M818 973 Q871 967 958 984 M895 938 Q1018 911 1038 904 Q1133 926 1254 897",
   "M651 944 Q707 940 777 958 M790 966 Q788 986 814 1000 M888 940 Q923 949 956 985 M967 972 Q994 969 1012 976 M1085 976 Q1199 961 1254 962",
   "M1091 979 C1120 991 1185 1002 1254 997 M1052 1004 Q1121 988 1150 1001",
   // Rocks, regrowth and wet terraces below the camp.
   "M358 933 Q445 925 516 955 M538 963 Q594 955 654 967 M547 981 Q656 994 744 1004",
   "M674 1081 Q782 1053 836 1086 M709 1113 Q832 1120 964 1113",
   "M845 1143 Q946 1135 1041 1155 M892 1080 Q971 1063 1020 1082 M1176 1077 L1254 1081",
   "M1053 1117 Q1096 1100 1145 1124 M1089 1153 Q1118 1167 1216 1166 L1254 1176",
   "M1124 1189 Q1166 1172 1195 1163"
  ];
  const guides=await trace(terrain,3);
  const details=await trace([
   "M781 841 L790 839 M787 851 L809 849 M790 839 L819 839",
   "M705 867 L701 844 M752 810 L727 797 M809 845 L822 838",
   "M161 855 L210 852 M157 881 L210 878 M154 900 L218 906 M153 923 L220 918",
   "M400 824 Q457 819 480 839 M390 662 Q368 647 329 652",
   "M404 939 Q426 933 440 925 M448 930 L510 952",
   "M949 1068 L1010 1037 M1150 1005 L1106 1045 M1110 880 Q997 898 951 935",
   "M1043 586 L1073 571 M1078 574 L1101 572 M1113 573 L1137 568",
   "M641 847 L654 831 M679 850 L697 864 M804 787 L790 787 L770 796",
   "M520 777 L423 774 M845 824 L880 845",
   "M313 545 Q377 589 426 580 M874 922 Q928 917 975 875 M891 944 Q920 932 947 978",
   // Hair follows its waves. A narrow break separates beard and cheek.
   "M45 340 Q94 335 121 300 Q154 279 182 280 Q206 262 245 288",
   "M36 400 C54 364 98 365 119 340 S176 302 203 305 Q231 306 259 299",
   "M73 443 Q83 383 136 375 Q169 340 209 342 L239 325",
   "M249 323 Q225 346 216 369 L216 410 Q224 425 241 413 M215 388 Q203 427 177 426",
   "M235 373 Q245 368 261 376 M228 425 L248 410",
   "M65 542 Q101 490 159 493 L239 520",
   "M349 1106 Q351 1141 319 1173",
   "M268 543 Q290 534 312 553"
  ],2.5);
  for(let i=0;i<size;i++)if(details[i]>110)ink[i]=1;
  for(let i=0;i<size;i++)if(guides[i]>110)ink[i]=1;
  // Remove single-pixel pinholes from dark folds without thinning the lead.
  for(let i=2*w;i<size-2*w;i++){
   if(i%w<180 && i>w*500 && ink[i]&&!(ink[i-1]||ink[i+1]||ink[i-w]||ink[i+w]))ink[i]=0;
  }

  // The three roof seams on the source are too fine for a phone. Put
  // two full-length seams between the two ridges, with no false slivers.
  const cutouts=[
   ["M615 605 Q633 588 661 579 L1136 634 Q1106 643 1067 665 Z",
    "M630 595 L1087 654 M645 586 L1110 643"],
   ["M698 514 L747 530 Q719 535 737 539 Q681 546 610 563 Q596 566 620 571 Q593 578 540 584 L499 598 Q397 613 483 627 Q521 642 435 649 Q323 673 423 690 L545 706 L568 701 Q429 683 424 675 Q443 662 510 651 Q564 637 523 625 Q481 614 509 609 Q552 601 555 593 Q634 584 643 575 Q652 571 648 565 L722 554 Q821 536 738 521 Z",
    "M534 582 L560 596 M442 620 L500 615 M433 649 L449 667"],
   ["M441 833 Q576 861 475 870 Q394 889 456 903 Q482 907 499 917 L614 947 Q664 956 659 971 L675 980 Q732 1006 844 1023 Q895 1030 849 1046 Q810 1058 823 1082 Q891 1110 954 1114 Q1051 1133 1044 1157 L1099 1166 Q1087 1123 1029 1112 L892 1081 Q868 1058 941 1041 Q1008 1041 1051 1006 Q1009 1015 937 1022 L811 997 Q680 980 686 961 Q697 946 531 911 Q561 908 522 902 Q417 890 519 873 Q588 856 442 826 Z",
    "M491 849 L493 881 M487 895 L474 918 M644 964 L678 943 M810 987 L834 1034 M885 1020 L925 1052 M807 1070 L892 1060 M1000 1100 L960 1153"],
   ["M792 836 Q781 826 794 808 Q793 801 801 790 Q810 795 807 817 L814 807 Q821 829 808 837 Z",""],
   ["M940 737 C956 750 919 778 914 787 Q911 800 915 814 L909 830 Q896 816 897 792 C889 770 928 775 932 749 Z",""],
   ["M626 842 L655 838 L654 853 L626 855 Z M679 836 L705 832 L708 845 L680 850 Z",""],
   ["M556 716 L609 723 L663 776 L601 779 Z","M569 716 L613 781 M583 717 L632 778 M595 717 L647 778"],
   ["M687 754 L714 756 L737 792 L709 796 Z","M699 755 L724 795"],
   ["M756 698 L790 707 L739 743 L687 730 Z","M717 713 L768 724 M735 705 L779 716 M703 722 L751 734"],
  ];
  const punch=await trace(cutouts.map(([d])=>d),0,"white");
  const edges=await trace(cutouts.map(([d])=>d),3.4);
  const inside=await trace(cutouts.map(([,d])=>d),2.4);
  for(let i=0;i<size;i++){
   if(punch[i]>110)ink[i]=+(inside[i]>112);
   if(edges[i]>100)ink[i]=1;
  }
  return bands;
}

export const covenantPalette=[
  ["rose","ruby","#d9322e"],
  ["coral","tangerine","#fd9551"],
  ["gold","gold","#ffdc69"],
  ["leaf","spring green","#89c67c"],
  ["aqua","sky","#7bcbee"],
  ["indigo","indigo","#3651b0"],
  ["haze","violet","#9772d9"],
  ["sapphire","cobalt","#1b3782"],
  ["blue","cornflower","#6087df"],
  ["wool","pearl","#d9defb"],
  ["pine","deep teal","#06424b"],
  ["teal","peacock","#0e8182"],
  ["meadow","sea glass","#62cdc0"],
  ["lime","olive","#a1982a"],
  ["straw","honey","#f3ac25"],
  ["amber","amber","#db7d0c"],
  ["rust","burnt orange","#ae4c0b"],
  ["umber","walnut","#693716"],
  ["linen","cream","#ffdfaf"],
  ["sand","sandstone","#e9b486"],
  ["clay","earth","#b97755"],
  ["peach","rose stone","#c3908a"],
  ["ochre","mauve","#87586a"],
  ["honey","plum","#53364f"]
];

// The fainter, outer bow has the same seven pigments in reverse.
export function bowPigment(band){
  if(!band)return;
  const spectrum=["rose","coral","gold","leaf","aqua","indigo","haze"];
  return spectrum[band<=7 ? 7-band : band-8];
}
