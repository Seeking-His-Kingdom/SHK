// Into the Ark · Genesis 7:1–16. Use only lightness and the approved
// drawing's contours. Paint is assigned after the outline is checked.
import { Buffer } from "node:buffer";
import sharp from "sharp";

export async function traceEntry(value,w,h,data) {
  const ink=new Uint8Array(value.length);
  const light=Uint8Array.from(value,(_,i)=>.24*data[i*3]+.65*data[i*3+1]+.11*data[i*3+2]);
  // The illustration uses light seams on the two giraffes and fine
  // dark seams on the distant boards. Keep the shadows inside the door.
  const spots="M24 535 L52 470 L95 432 L140 420 L250 303 L261 325 L186 447 L178 480 L110 513 L51 527 Z M190 490 L220 457 L292 378 L310 380 L271 470 L267 492 L248 511 L202 525Z";
  const mask=await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><path d="'+spots+'" fill="white"/></svg>')).extractChannel("alpha").raw().toBuffer();
  for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
    const i=y*w+x;
    if(x<2 || x>=w-2 || y<2 || y>=h-2){ink[i]=1;continue;}
    const doorway=x>=957 && x<1138 && y>135-(x-957)*.17 && y<296+(1138-x)*.42;
    const hoof=(x>684 && x<856 && y>347 && y<563 && y>396-.53*(x-735) && y<556-.38*(x-736)) || (x>851 && x<999 && y>284 && y<478 && y<486-.44*(x-861));
    const shade=doorway || (x>819 && x<1140 && y>620-.68*(x-819) && y<616-.15*(x-819)) ||
      (x>230 && x<725 && y>350+.14*(x-230) && y<382+.2*(x-230));
    const siding=x>=196 && x<541 && y>256-.3*(x-196) && y<340+.17*(x-196);
    const ramp=x>525 && x<1155 && y>360 && y>586-.63*(x-525) && y<708 && y<710-.65*(x-622);
    // The narrow white zebra stripes sit between areas of almost black
    // glass. Stronger edge filters would close the white spaces entirely.
    if(hoof) {
      ink[i]=value[i]<61 ? 1 : 0;
      continue;
    }
    if(value[i]<(shade ? 17 : 52) || (mask[i] && light[i]>209)){ink[i]=1;continue;}
    // Detect thin seams with brighter glass on both sides, including
    // the lines within the birds' feathers and the tortoises' shells.
    const a=light[i];
    if(x<3 || x>=w-3 || y<3 || y>=h-3)continue;
    for(const step of [1,w,w-1,w+1]){
      const left=Math.max(light[i-step*2],light[i-step*3]);
      const right=Math.max(light[i+step*2],light[i+step*3]);
      const weak=siding;
      if(ramp && x>610 && y>400 && y<570 && x<1650-y*1.43)continue;
      if(mask[i]===0 && a<(weak ? .714 : .55)*Math.min(left,right) && a<=(light[i-step]+light[i+step])*.5 &&
        (value[i]<(weak ? 213 : 165) || light[i]<45)) {ink[i]=1;break;}
    }
  }
  const seams=[
    // Macaws. Follow the red, yellow and blue flight feathers.
    "M321 93 Q337 105 339 102 C339 118 360 117 351 132 L365 149 L354 163 M365 150 L387 147",
    "M342 176 L345 187 M411 138 Q402 138 402 153 L412 162 M401 139 L393 154 M446 192 L466 213 L461 218 L472 230 L458 242 M472 230 L491 229 M515 219 Q501 237 520 243 M488 217 L476 230 M448 244 L455 257",
    // Close the ramp boards beyond the back pair of hooves.
    "M959 418 L1057 416 M959 408 L1077 405 M957 397 L1086 397 M960 388 L1007 389 M1029 389 L1096 389 M1036 380 L1116 381 M1076 375 L1125 375",
    "M548 586 L791 594 M571 568 L820 574 M597 552 L727 554 M743 555 L850 556",
    "M620 534 L727 536 M740 536 L756 536 M769 537 L877 538 M642 521 L732 522 M743 522 L752 522 M762 522 L782 522 M791 522 L898 522",
    "M666 508 L702 508 M714 508 L735 508 M755 508 L776 508 M787 508 L815 508 M825 508 L920 508",
    "M688 493 L705 493 M717 493 L736 493 M757 493 L781 493 M789 493 L815 493 M827 493 L943 493",
    "M729 476 L734 476 M769 476 L781 476 M792 476 L820 476 M830 476 L970 476 M829 460 L868 460 M881 460 L994 460",
    "M825 445 L870 445 M880 445 L893 445 M903 445 L1016 445 M848 431 L864 431 M895 430 L914 430 M924 430 L949 430 M958 430 L1039 430",
    "M894 417 L918 417 M925 417 L946 417 M927 405 L948 405",
    // Split sheep, wool and legs from the shaded threshold.
    "M1012 355 L1019 367 L1016 379 M1052 317 Q1083 328 1066 360 M1093 339 L1104 324 M1049 348 L1059 364 M1100 326 L1110 339 M1028 317 L1048 315 M1062 310 L1083 306 M1096 297 L1124 292",
    "M961 378 L1006 378 M960 371 L1006 371 M1081 368 L1137 368 M959 385 L1008 385",
    // Left rim of the ramp runs behind the first zebra's tail.
    "M537 593 L704 486 M655 507 L703 508 M678 493 L704 493",
    // The path passes behind the monkeys and in front of the hull.
    "M272 501 Q309 496 327 498 M330 499 L362 502 M370 501 L387 500 M405 501 L469 502 M277 519 Q355 518 447 528",
    "M312 410 Q374 411 402 432 Q478 457 567 462 L643 472 M299 445 Q391 426 458 458 L553 485",
    "M275 549 Q339 542 390 562 M300 530 Q331 523 379 554 M366 521 L374 547 M324 475 L337 490",
    "M954 1042 Q971 1033 995 1027 M166 510 L184 482 M607 759 Q616 732 641 730 M1178 866 L1076 889 M340 944 L385 948",
    // Giraffes, bears, monkeys and the small group of people.
    "M256 301 Q256 316 264 321 M312 361 Q310 375 316 378 M106 380 Q97 411 125 407 M53 390 Q46 420 75 418",
    "M325 478 Q324 492 343 491 M392 471 Q391 485 406 487 M495 489 L500 501 L492 518 M502 505 L514 510 M510 491 L515 500 M572 501 L582 514 M525 517 L523 563",
    "M1116 441 L1132 469 L1119 477 M1149 390 L1176 412 M1160 479 L1184 479 M1190 521 L1201 597 M1096 515 L1109 528",
    // Feet, manes, ears, bellies and the white markings on the foxes.
    "M440 731 L466 735 L491 728 M493 720 L536 719 M807 739 Q820 708 810 684 L832 668 M908 780 C931 796 959 765 983 772 M997 782 L1028 827 M1116 835 L1110 853 M972 893 L966 911",
    "M378 948 Q399 946 412 965 M403 923 Q432 918 438 959 M482 911 Q499 927 505 950 M488 916 L499 898 L531 904 M497 886 L503 897",
    "M511 904 Q539 907 539 920 M543 875 Q579 848 578 902 M593 902 Q597 858 616 864 L629 880 L628 896 M629 880 L639 856 L671 861 M643 836 L637 857 M444 915 Q477 899 483 947",
    // Eyes, ears and the sheep's hooves.
    "M102 648 Q170 608 216 645 L226 644 M133 738 Q149 669 208 655 L225 657 M315 605 Q316 651 338 674",
    "M119 774 Q152 732 232 749 M69 981 Q41 973 21 984",
    "M93 814 Q141 804 176 879 M352 833 Q368 850 381 852",
    "M1003 373 L1015 375 M1024 375 L1038 373 M411 835 L391 821 M1026 656 Q1052 652 1040 688 M1095 647 Q1074 674 1097 701",
    "M789 690 L798 688 M769 725 L794 724 M773 706 Q785 712 789 720 M814 665 Q800 692 817 709",
    "M730 748 L734 768 M717 770 L726 773 M702 795 L716 794 M646 847 L652 849 M509 893 L516 896 M772 1088 L778 1089 M923 1075 L930 1075 M1000 624 L1005 621 M1148 682 L1154 681",
    "M281 594 Q309 609 306 642 M241 769 Q279 707 338 759 M71 938 Q96 910 132 896",
    "M555 724 Q606 711 648 710 M491 742 L567 745 M581 743 Q602 710 642 725 M602 756 Q626 718 669 731",
    "M722 472 Q714 455 720 432 M787 396 Q824 400 824 435 M936 328 Q950 340 956 355 M914 398 L923 388 M960 387 L950 390",
    "M123 390 L129 389 M77 401 L80 402 M400 476 L406 476 M333 479 L338 479 M1160 403 L1157 404 M1112 451 L1108 451 M505 499 L510 501",
    // Contours around the peahen's neck and the peacock's wing.
    "M699 1051 L685 1079 L722 1091 M641 1130 Q668 1121 686 1077 M562 1066 L573 1089 L560 1110 M477 1048 L500 1058 M521 1097 L506 1120"
  ];
  // Ovals protect both the center and the rim of each eye feather.
  const eyes=[[178,1193,16,9],[264,1170,16,10],[338,1146,13,9],[399,1128,11,9],[316,1196,11,7],[390,1102,10,6]];
  const accents=[
    // Restore the profiles, Noah's beard and the smaller hands.
    "M499 493 Q505 486 511 489 L515 497 L511 497 L508 503 L501 501Z",
    "M498 493 Q505 501 509 500 L510 497 Q515 504 519 513 Q494 513 498 493Z",
    "M1157 396 Q1167 395 1167 409 L1160 416 L1155 414 L1154 409 L1148 407Z",
    "M1111 443 Q1119 447 1120 462 Q1115 470 1106 467 L1106 459 L1102 457Z",
    "M328 478 Q331 467 340 473 L345 484 Q345 494 334 489Z",
    "M398 474 Q406 464 412 474 L416 483 Q413 489 403 485Z",
    "M323 488 L330 485 Q337 496 347 505 Q333 508 323 488Z",
    "M394 486 L401 483 Q410 496 421 501 L415 505 Q401 503 394 486Z",
    // Keep some thin stripes on the necks, even at phone zoom.
    "M778 397 Q797 396 810 426 L808 443 Q801 417 778 397Z",
    "M789 394 L798 386 Q816 399 819 423 L812 431 Q809 408 789 394Z",
    "M800 383 L809 374 Q818 380 825 403 L820 416 Q816 396 800 383Z",
    "M925 334 L936 328 Q948 339 953 364 L948 375 Q940 346 925 334Z",
    "M937 325 L946 316 Q956 324 961 349 L955 361 Q952 341 937 325Z",
    "M947 314 L956 306 Q965 313 968 333 L962 346 Q961 324 947 314Z",
    // Keep the narrow tail feathers visible even against the distant planks.
    "M252 243 Q312 195 338 183 L327 199 Q306 225 252 243Z",
    "M260 256 Q314 213 345 182 Q328 229 260 256Z",
    "M378 286 Q414 255 445 249 Q426 276 378 286Z",
    "M381 302 Q408 277 455 247 Q442 280 381 302Z"
  ];
  const pupils=[[510,494],[1158,404],[1110,452],[336,479],[408,476],[837,383],[982,318]];
  const guides='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+
    '<g fill="none" stroke="white" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">'+
    '<path d="'+seams.join(" ")+'"/><path d="'+accents.join(" ")+'" fill="red"/>'+eyes.map(([x,y,a,b])=>
      '<ellipse fill="red" cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" transform="rotate(-31 '+x+' '+y+')"/>').join("")+'</g>'+
    pupils.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="1.35" fill="white"/>').join("")+'</svg>';
  const lead=await sharp(Buffer.from(guides)).ensureAlpha().raw().toBuffer();
  for(let i=0;i<ink.length;i++)if(lead[4*i+3]>115)ink[i]=lead[4*i+1]>115 ? 1 : 0;
  return ink;
}

// Keep the tiny white cheeks, feather eyes and bands distinct from
// surrounding reflections, including the shade under the second macaw.
export function entryInks(map,w) {
  const assigned=new Map();
  const groups={
    blue:[[178,1193],[264,1170],[338,1146],[399,1128],[316,1196],[390,1102],[305,222],[423,277]],
    gold:[[158,1206],[244,1180],[323,1158],[385,1139],[296,1208],[376,1107],[339,130],[451,211]],
    rose:[[297,215],[403,273]],
    linen:[[798,418],[808,404],[815,392],[943,353],[948,334],[957,320],[830,376],[969,306],[939,379],[875,348],[959,362],[727,419],[817,436],[735,463],[785,490],[822,474],[920,418],[951,410],[505,506],[410,150],[645,865],[520,232],[453,521],[499,486],[1033,342],[1076,330],[1114,314]],
    clay:[[333,496],[399,488]],
    sand:[[335,482],[406,479]],
    pine:[[721,1061]],
    honey:[[593,500],[506,495],[1159,408],[1172,490],[1111,458]]
  };
  for(const [name,points] of Object.entries(groups))for(const [x,y] of points){
    const id=map[y*w+x];
    if(id===65535 || assigned.has(id))throw Error("Check entry guide at "+x+","+y);
    assigned.set(id,name);
  }
  return assigned;
}

export const entryPalette=[
  ["indigo","ultramarine","#082897"],
  ["blue","cobalt","#044ece"],
  ["sapphire","azure","#0782ee"],
  ["aqua","sky blue","#75b4f3"],
  ["haze","ice blue","#c4d9fc"],
  ["coral","violet","#8361da"],
  ["teal","lagoon","#067e8d"],
  ["meadow","turquoise","#08bda9"],
  ["pine","jade","#176943"],
  ["leaf","olive","#737e09"],
  ["lime","citrine","#b8b609"],
  ["rose","scarlet","#e92b09"],
  ["umber","dark walnut","#472419"],
  ["rust","chestnut","#9e4009"],
  ["clay","copper","#de6007"],
  ["ochre","tangerine","#f78d0d"],
  ["honey","marigold","#ffb32d"],
  ["gold","gold","#ffcf23"],
  ["sand","sandstone","#f8be82"],
  ["peach","clay pink","#e79476"],
  ["linen","ivory","#fae7cb"],
  ["straw","shell pink","#d0afb2"],
  ["wool","lavender gray","#9c8ca5"],
  ["amber","slate","#63536e"]
];
