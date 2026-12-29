// Offline only. Run node scripts/prepare-farmer.mjs from website.
// The anchors below belong to this particular 1254 px engraving. Each row
// describes one continuous Free Color shape. Several anchors on that shape
// let the numbered page follow smaller ink details. Keep save order stable.
import { Buffer } from "node:buffer";
import { writeFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import sharp from "sharp";
import { encode, partition } from "./engraving-areas.mjs";

const shapes=[
  // Background and cloud banks
  ["sky",[52,50],[178,150]], // 0
  ["sky",[687,79],[955,36],[1167,50],[1140,161]], // 1
  ["sky",[553,193]], // 2
  ["cloud",[50,126],[186,53]], // 3
  ["cloud",[720,163],[841,167],[976,106],[1090,122]], // 4
  ["peak",[51,209],[131,196]], // 5
  ["ridge",[126,233]], // 6
  ["peak",[560,243],[766,238]], // 7
  ["ridge",[470,274],[638,264],[868,281]], // 8
  ["hill",[524,301],[809,344],[917,319]], // 9
  ["hill",[1152,321]], // 10
  // Olive tree, winding path, pasture and flock
  ["olive",[972,245]], // 11
  ["olive",[1017,222],[1051,240]], // 12
  ["olive",[1059,201]], // 13
  ["olive",[1108,199]], // 14
  ["olive",[1177,198],[1211,214]], // 15
  ["olive",[1181,267],[1213,290]], // 16
  ["olive",[1132,241]], // 17
  ["olive",[1026,283],[997,311]], // 18
  ["bark",[1076,295],[1125,297]], // 19
  ["bark",[1096,341],[1123,365]], // 20
  ["bush",[42,245],[86,264]], // 21
  ["bush",[22,309]], // 22
  ["hillGrass",[53,281]], // 23
  ["bush",[489,322]], // 24
  ["hillGrass",[511,366]], // 25
  ["bush",[521,401]], // 26
  ["hillGrass",[516,438]], // 27
  ["bush",[738,382],[839,365],[894,351]], // 28
  ["hillGrass",[990,356]], // 29
  ["hillGrass",[1219,338]], // 30
  ["bush",[875,404]], // 31
  ["meadow",[759,436],[906,457]], // 32
  ["path",[806,413],[954,453],[877,492]], // 33
  ["meadow",[941,418],[1021,428],[1135,400],[1229,373]], // 34
  ["bush",[750,472],[790,455]], // 35
  ["meadow",[1044,466],[1195,446]], // 36
  ["sheep",[977,391]], // 37
  ["sheep",[1076,422]], // 38
  ["sheep",[1184,398]], // 39
  // Cobalt mantle and three visible lengths of its border
  ["cloak",[169,265],[53,365]], // 40
  ["braid",[171,315],[55,444]], // 41
  ["cloak",[227,324],[91,458],[28,611]], // 42
  ["braid",[52,652]], // 43
  ["cloak",[45,693]], // 44
  ["braid",[22,858]], // 45
  ["cloak",[26,950]], // 46
  ["cloak",[90,875],[69,1038]], // 47
  // Tunic, cuff, collar and hanging pleats
  ["linen",[142,464],[195,390]], // 48
  ["linen",[232,448]], // 49
  ["hem",[124,523],[241,524]], // 50
  ["fold",[232,572]], // 51
  ["hem",[220,607]], // 52
  ["hem",[274,330],[360,380],[421,382]], // 53
  ["linen",[311,397],[373,569]], // 54
  ["linen",[422,451],[419,614]], // 55
  ["linen",[469,384]], // 56
  ["linen",[483,568]], // 57
  ["fold",[304,507],[262,640]], // 58
  ["linen",[327,559]], // 59
  ["linen",[220,681],[382,620]], // 60
  ["linen",[308,685],[483,680]], // 61
  ["linen",[267,840],[325,922]], // 62
  ["fold",[379,837],[392,996]], // 63
  ["linen",[155,950]], // 64
  ["linen",[196,1022],[238,1123]], // 65
  ["linen",[278,1152],[400,1119]], // 66
  // Hair, beard, face and arms
  ["hair",[277,120],[363,38],[533,77],[464,104],[296,163]], // 67
  ["beard",[374,211],[424,277]], // 68
  ["beard",[440,243]], // 69
  ["skin",[340,143],[431,171],[463,213],[311,256],[363,342]], // 70
  ["skin",[146,648],[178,863],[287,1038],[292,1113],[326,1101],[376,1086]], // 71
  ["skin",[692,418],[630,453],[671,490],[609,551],[574,659]], // 72
  ["skin",[527,682]], // 73
  // Red sash
  ["sash",[248,725]], // 74
  ["sash",[276,749]], // 75
  ["sash",[316,773]], // 76
  ["sash",[449,731],[490,748]], // 77
  ["sash",[437,818],[427,1016]], // 78
  ["sash",[478,860]], // 79
  ["sash",[510,821],[536,885]], // 80
  // Raised wheat and its narrow stems
  ["kernel",[610,360],[643,334],[684,299]], // 81
  ["kernel",[663,375],[695,353],[732,345]], // 82
  ["stalk",[567,429]], // 83
  ["stalk",[582,462]], // 84
  ["stalk",[565,552]], // 85
  ["leaf",[464,534]], // 86
  ["stalk",[567,374]], // 87
  ["blade",[532,569]], // 88
  // Standing grain, ears and stems
  ["harvest",[824,516],[960,504],[1162,497],[1069,499],[679,534]], // 89
  ["harvest",[538,770]], // 90
  ["harvest",[624,732]], // 91
  ["harvest",[820,591]], // 92
  ["harvest",[1084,577]], // 93
  ["harvest",[1213,661]], // 94
  ["kernel",[711,550],[760,509]], // 95
  ["kernel",[727,598],[782,561]], // 96
  ["stalk",[704,671]], // 97
  ["kernel",[925,570]], // 98
  ["kernel",[1178,628],[1221,585]], // 99
  ["blade",[1133,720]], // 100
  ["kernel",[850,769],[935,683],[1065,659]], // 101
  ["stalk",[847,914]], // 102
  ["kernel",[980,901],[1061,798],[1166,766]], // 103
  ["stalk",[965,960],[951,1008]], // 104
  ["kernel",[625,856],[695,775],[802,746]], // 105
  ["stalk",[608,969]], // 106
  ["kernel",[665,908],[801,827],[910,876]], // 107
  ["stalk",[631,997]], // 108
  ["kernel",[473,1045],[541,949]], // 109
  ["stalk",[463,1103]], // 110
  // Leaves and flower buds
  ["blade",[647,656]], // 111
  ["leaf",[630,688]], // 112
  ["blade",[588,746]], // 113
  ["leaf",[572,827],[621,787]], // 114
  ["blade",[587,882]], // 115
  ["blade",[558,1018]], // 116
  ["blade",[745,656]], // 117
  ["blade",[777,687]], // 118
  ["blade",[1077,613]], // 119
  ["leaf",[1070,543],[1197,528]], // 120
  ["blade",[955,723]], // 121
  ["blade",[1043,717],[1101,744]], // 122
  ["blade",[1195,693],[1231,712]], // 123
  ["blade",[1232,844]], // 124
  ["blade",[1166,849]], // 125
  ["blade",[727,908]], // 126
  ["blade",[724,945]], // 127
  ["blade",[763,987],[778,946]], // 128
  ["blade",[794,897]], // 129
  ["blade",[964,853],[1002,782]], // 130
  ["blade",[934,940]], // 131
  ["leaf",[682,947]], // 132
  ["leaf",[561,1159],[672,1031],[810,1041]], // 133
  ["blade",[584,1213],[716,1050]], // 134
  ["blade",[656,1165]], // 135
  ["blade",[636,1224]], // 136
  ["leaf",[476,1181],[566,1063]], // 137
  ["blade",[510,1195]], // 138
  ["leaf",[366,1225],[483,1141]], // 139
  ["blade",[234,1233],[335,1195]], // 140
  ["leaf",[32,1098],[134,1094]], // 141
  ["blade",[24,1159]], // 142
  ["blade",[60,1215]], // 143
  ["blade",[116,1233]], // 144
  ["blade",[324,1231]], // 145
  ["blade",[686,1222]], // 146
  ["leaf",[783,1227]], // 147
  ["bud",[885,1044]], // 148
  ["bud",[971,1096]], // 149
  ["leaf",[836,1209],[876,1168]], // 150
  ["blade",[890,1105]], // 151
  ["blade",[921,1031]], // 152
  ["blade",[946,1218]], // 153
  ["leaf",[1006,1233]], // 154
  ["blade",[1001,963],[1038,945]], // 155
  ["leaf",[1047,899],[1112,859]], // 156
  ["leaf",[1055,1032]], // 157
  ["blade",[1109,1050]], // 158
  ["blade",[1128,1155]], // 159
  ["leaf",[1179,1044]], // 160
  ["leaf",[1216,1025]], // 161
  ["leaf",[1215,1120]], // 162
  ["blade",[1184,1210]], // 163
  ["leaf",[1228,1177]], // 164
  // Flowers, including centers and openings between petals
  ["poppy",[96,1160],[190,1134],[167,1229]], // 165
  ["heart",[154,1186]], // 166
  ["poppy",[723,1099],[825,1088],[805,1166]], // 167
  ["heart",[775,1144]], // 168
  ["poppy",[1084,961],[1174,933],[1169,989]], // 169
  ["heart",[1143,964]], // 170
  ["cornflower",[849,1004],[917,995]], // 171
  ["cornflower",[950,1053],[993,1052]], // 172
  ["daisy",[1056,1081],[1128,1091]], // 173
  ["center",[1091,1090]], // 174
  ["daisy",[980,1173],[1053,1175]], // 175
  ["center",[1017,1167]], // 176
  // Smaller areas at overlaps
  ["bush",[560,338]], // 177
  ["hill",[768,362]], // 178
  ["hill",[1032,328]], // 179
  ["linen",[89,1106]], // 180
  ["harvest",[650,758]], // 181
  ["blade",[1001,607]], // 182
  ["hillGrass",[537,468]], // 183
  ["hill",[722,309]], // 184
  ["stalk",[541,618]], // 185
  ["kernel",[878,697]], // 186
  ["harvest",[705,707]], // 187
  ["blade",[392,1192]], // 188
  ["kernel",[847,561]], // 189
  ["harvest",[1153,553]], // 190
  ["kernel",[990,535]], // 191
  ["harvest",[790,653]], // 192
  ["harvest",[1223,621]], // 193
  ["harvest",[873,586]], // 194
  ["stalk",[436,1222]], // 195
  ["harvest",[1212,813]], // 196
  ["harvest",[780,605]], // 197
  ["blade",[1192,729]], // 198
  ["leaf",[516,512]], // 199
  ["kernel",[632,395]], // 200
  ["kernel",[1168,813]], // 201
  ["harvest",[954,607]], // 202
  ["harvest",[807,710]], // 203
];

const file=name=>new URL("../app/games/farmer"+name,import.meta.url);
const {data,info}=await sharp(fileURLToPath(file(".png"))).removeAlpha().raw().toBuffer({resolveWithObject:true});
const width=1254, size=width*width;
if(info.width!==width || info.height!==width || info.channels!==3)throw Error("Unexpected source format");

// Silhouettes at overlaps. Follow source color up to the printed line.
// Using the sky pigment alone would merge it with the hills underneath.
function profile(points) {
  const values=new Float32Array(width);
  for(let i=1;i<points.length;i++) {
    const [a,b]=points[i-1], [x,y]=points[i];
    for(let k=a;k<=x;k++)values[k]=b+(y-b)*(k-a)/(x-a);
  }
  return values;
}
const skyline=profile([[0,201],[40,196],[91,176],[123,180],[212,203],[242,204],[273,215],
  [430,251],[482,247],[548,234],[620,211],[655,205],[697,215],[770,226],[802,231],[863,237],
  [954,265],[1095,286],[1253,265]]);
const folds=profile([[0,243],[52,247],[152,213],[203,201],[250,210],[394,276],[475,260],[538,258],[568,261],
  [611,254],[691,239],[812,267],[881,261],[971,290],[1253,294]]);
const foot=profile([[0,259],[240,255],[398,285],[482,297],[536,288],[606,299],[704,291],
  [818,297],[890,298],[945,316],[1102,321],[1253,296]]);
const waist=profile([[0,722],[214,708],[309,702],[356,701],[386,707],[417,698],[451,699],[492,710],[522,745],[556,876],[1253,877]]);
const hairline=profile([[0,202],[276,210],[305,189],[361,176],[389,151],[421,149],[444,131],[485,135],[508,112],[536,127],[574,172],[1253,172]]);
const colorFamily={
  hillGrass:"grass",meadow:"grass",olive:"grass",bush:"grass",bud:"green",leaf:"green",blade:"green",
  braid:"gold",fold:"linen",hem:"linen",harvest:"grain",kernel:"grain",stalk:"grain",
  beard:"hair",
};
const family=name=>colorFamily[name]??name;
function inside(x,y,l,t,w,h) {
  return ((x-l)/w)**2+((y-t)/h)**2<1;
}
function material(x,y,r,g,b) {
  const high=Math.max(r,g,b);
  if(high<72)return ""; // printed ink
  if(b>r*1.08 && b>g*.97){
    if(y>925 && x>780)return "cornflower";
    if(x<270 && y>248 && (y>323 || x<254) && b>g*1.45)return "cloak";
    if(y>370)return "";
    return y<skyline[x] ? "sky" : y<folds[x] ? "peak" : y<foot[x] ? "ridge" : "hill";
  }
  if(y<206 && (x<282 || x>622) && r>140 && g>r*.82 && b>r*.65)return "cloud";
  if(y>153 && x>895 && y<385 && g<r*.86 && r>95 && b<r*.77)return "bark";
  if(x>905 && y>356 && y<459 &&
      (inside(x,y,986,400,43,27)||inside(x,y,1084,430,48,29)||inside(x,y,1182,406,43,28)) &&
      (r>g*1.06 || b>.60*r) && r>95)return "sheep";
  if(y<504 && x>764 && x<998 && y>365 && r>195 && g>=r*.68 && b>r*.42)return "path";
  if((x<78 && y>570 && y<930 || x<237 && y>290 && y<570 && x<Math.max(78,246-(y-298))) && g>=r*.71 && b<.37*r && r>120)return "gold";
  if(y>680 && x<395 && y<1160 && (x<216 && y<840 || (y>=840 && y<1010 && x>109+(y-840)*.66 && x<219+(y-840)*.79) || (y>=1010 && x>222 && x<396 && y<1142)) && g<r*.73 && g>r*.26)return "skin";
  if(y>690 && r>g*2.4 && r>85){
    if(x>191 && x<555 && (y<830||x>394) && y<1101 && y>=waist[x]-5)return "sash";
    if(y>847)return "poppy";
  }
  if(x>958 && x<1149 && y>1053 && y<1211 && (inside(x,y,1093,1095,58,41)||inside(x,y,1024,1167,57,43))){
    if(r>160 && b>.62*r && g>.81*r)return "daisy";
    if(inside(x,y,1091,1093,18,13)||inside(x,y,1024,1168,18,13))return "center";
  }
  if(inside(x,y,154,1185,31,16)||inside(x,y,778,1140,27,15)||inside(x,y,1143,960,22,14))return "heart";
  if(x>541 && x<598 && y>460 && y<561 && g>r*.965 && b<.78*g)return "green";
  if(g>r*.965 && b<.78*g){
    if(y<481 && x>430 || y<360)return "grass";
    return "green";
  }
  if(x>493 && x<725 && y>=392 && y<744 && g<.70*r && b<.5*r && b>r*.075 && r>88)return "skin";
  if(x>411 && x<519 && y>440 && y<665 && b>r*.39 && g>r*.74)return "linen";
  if(x>390 && y>=222 && r>108 && g>=.64*r && b<.43*r && x>=(y>740?408:434))return "grain";
  if(x>510 && y>475 && r>220 && g>r*.87 && b>.45*r && b<.91*r){
    if(x>718 && y<500)return "path";
    return "grain";
  }
  if(x<579 && y<345 && g<.77*r){
    if(inside(x,y,346,151,22,35))return "skin";
    if(y<hairline[x] && (x<389 || y<123 || x>524))return "hair";
    if(y<204 && x>257 && x<388 && y<187-(x-313)*.26)return "hair";
    if(x>=336 && y>255-Math.max(0,397-x)*.65 && y<Math.min(317,228+(x-338)*.92))return "hair";
    if(x>=342 && x<457 && y>168 && y<264 && x<382-(y-166)*.3)return "hair";
    if(x>393 && x<468 && y>236 && y<250 && g<r*.57)return "hair";
    return "skin";
  }
  if(x<731 && y>233 && r>80 && g<.75*r && b<.53*r){
    if(x>510 && y>389 && y<734 || x<397 && y>508 && y<1162 && g>r*.35 || y<393 && x<431)return "skin";
  }
  if(x<533 && y>300 && g>.69*r && r>140 && b>r*.48)return "linen";
  return "";
}
const source=new Array(size);
for(let i=0;i<size;i++)source[i]=material(i%width,Math.floor(i/width),data[3*i],data[3*i+1],data[3*i+2]);

// Trace overlaps that cannot be inferred from hue alone. The ink walk can
// move either side of these guides to follow the real printed contour.
// Numbers in this list refer to shape rows above, never to palette numbers.
const outlines=[
  [24,"M435 340L458 324Q496 291 560 333L570 358Z"],
  [25,"M414 335Q492 344 572 355L560 386L486 369Z"],
  [26,"M474 369Q522 372 564 389L552 408L472 404Z"],
  [27,"M480 405L559 410L560 494L502 498Z"],
  [28,"M673 402Q756 370 796 365Q884 305 961 360L732 417Z"],
  [29,"M672 393L879 367L1063 341L856 394L793 414Z"],
  [30,"M1111 334L1254 320V358L1114 378Z"],
  [32,"M690 392L799 403L965 452L876 497L702 500Z"],
  [31,"M842 411Q874 388 927 382L924 413Z"],
  [35,"M689 491Q751 434 800 452L902 484L730 510Z"],
  [33,"M972 360C869 379 743 407 802 421C861 438 1065 453 765 501L816 505C1158 455 927 432 828 416C798 411 875 393 972 360Z"],
  [20,"M1012 380Q1134 329 1050 275L1104 281L1173 249Q1055 349 1185 367L1106 373Z"],
  [37,"M951 419Q942 370 1001 374Q1029 376 1026 419L1013 416L1000 403L983 419L969 406L960 422Z"],
  [38,"M1045 455Q1032 391 1097 409L1127 444L1112 454L1098 441L1081 453L1066 438L1054 455Z"],
  [39,"M1146 427Q1138 369 1191 383L1224 410L1210 427L1185 415L1164 429L1160 414Z"],
  // Sleeve, collar, pleats and the ivory cloth above and below the tie
  [48,"M80 551Q142 317 228 357L259 527Q177 431 80 551Z"],
  [49,"M189 360L228 346Q268 390 271 556Z"],
  [50,"M80 570C80 504 184 442 272 553L261 577Q180 458 80 570Z"],
  [51,"M192 628L205 514Q258 525 268 563Z"],
  [52,"M190 641Q213 585 267 554Q277 579 190 641Z"],
  [54,"M258 327L324 364Q386 589 430 641L338 568Q349 434 258 327Z"],
  [55,"M322 361L411 387Q454 486 415 576Q413 613 445 650L353 536Z"],
  [56,"M412 338Q557 383 481 640Q439 597 443 501Z"],
  [57,"M431 516L536 437L539 594L481 674Z"],
  [58,"M177 687Q245 615 302 500Q322 481 314 524Q299 573 316 607Q287 634 242 660L196 696Z"],
  [59,"M295 618Q314 517 321 449L359 581Q335 610 295 618Z"],
  [60,"M194 694Q292 623 347 600L407 574Q408 631 449 644Q358 633 206 724Z"],
  [61,"M203 730Q321 674 362 651Q434 620 515 680L509 736Z"],
  [53,"M251 309Q313 322 409 381Q418 370 384 305C418 311 447 397 411 410Q394 413 334 372Q281 332 251 332Z"],
  [62,"M211 802L374 783L336 988L270 946Z"],
  [63,"M372 779L435 777L418 1087L338 990Q343 888 372 779Z"],
  [64,"M77 1127L125 852L182 924Q142 970 140 1106Z"],
  [65,"M144 1116Q140 1046 177 930L243 965L292 1180Z"],
  [66,"M216 936L417 1025L463 1093L409 1157L365 1208L254 1174Z"],
  // One unbroken sash pigment including both tails
  [74,"M195 736Q294 689 404 709Q276 737 199 759Z"],
  [75,"M196 760Q348 707 447 737L199 784Z"],
  [76,"M209 779L449 733L425 799Q320 783 213 815Z"],
  [80,"M479 739C537 734 572 930 522 1079L473 907Z"],
  [79,"M433 737Q528 824 456 1096L417 1015Z"],
  [78,"M441 746Q460 856 428 1073L406 1055Q422 820 441 746Z"],
  [77,"M391 704Q511 685 506 751Q501 780 471 787Q491 756 391 704Z"],
  // Near arm and relaxed hand. Follow the spaces between fingers.
  [71,"M84 568C114 538 164 499 210 516L176 683Q199 719 221 812C257 941 320 963 364 1003L397 1065L389 1127L374 1144L366 1118L358 1156L336 1154L319 1142L296 1147L252 1073Q220 1011 208 966C157 916 96 845 57 732Q90 665 84 568Z"],
  [70,"M171 282L281 181L356 111L527 114L503 200L495 240L468 250L442 295L383 295L415 382Z"],
  [67,"M190 123L312 0H520L596 140L534 186L531 138Q493 113 492 133Q478 154 453 144Q439 143 422 144L373 176L346 170L324 173Q279 225 250 207Z"],
  [70,"M348 182C301 143 337 94 362 128Q379 171 348 182Z"],
  [68,"M373 164L393 155Q384 188 397 212Q404 239 420 244L405 260L437 266L453 271Q447 305 422 308Q398 303 386 287Q330 252 344 207L373 178Z"],
  [69,"M407 255Q433 225 462 243L470 261Q438 242 407 255Z"],
  [72,"M545 586L593 502Q578 486 596 467Q582 453 601 438Q595 418 610 418Q608 404 643 407Q650 382 687 399Q739 418 701 499L657 532Q632 683 554 728Z"],
  [73,"M506 665L535 611L554 730L502 746Z"],
  // The two heads in the raised hand and the green leaf in front
  [81,"M577 418C580 352 627 281 760 239L670 340L598 415Z"],
  [82,"M595 424Q667 298 814 286L770 354L649 397Z"],
  [83,"M467 552Q517 428 605 388L593 407Q515 453 469 557Z"],
  [84,"M497 648Q534 496 621 394L646 400L543 574Z"],
  [85,"M532 593L591 504L601 509C506 628 569 664 574 783L557 796Z"],
  [86,"M431 647C415 506 523 461 541 553C515 469 432 557 431 647Z"],
  [87,"M556 455Q536 286 657 241Q563 330 568 449Z"],
  // Wheat ears, blades and stems against the field
  [101,"M838 804C832 676 975 612 1115 661C964 630 978 706 838 804Z"],
  [103,"M963 933C989 767 1156 692 1254 771V820Q1055 789 963 933Z"],
  [105,"M610 932Q576 712 856 730Q683 786 610 932Z"],
  [107,"M645 957C679 766 890 786 979 924Q819 800 645 957Z"],
  [109,"M457 1099Q432 949 610 891Q493 989 457 1099Z"],
  [89,"M630 489L1254 462V580L1135 727L1080 566L896 628L886 560L640 640Z"],
  [95,"M666 600Q713 511 813 478Q716 535 666 600Z"],
  [96,"M702 637C738 520 804 533 910 559Q783 554 707 635Z"],
  [98,"M903 626C905 535 984 510 1052 515Q949 531 903 626Z"],
  [99,"M1127 696C1145 606 1218 581 1254 576V605Q1199 615 1127 696Z"],
  [120,"M1016 582Q1194 446 1254 556L1254 610Q1190 464 1016 582Z"],
  [119,"M934 667Q1026 491 1129 678Q1026 524 934 667Z"],
  [117,"M696 714Q763 540 947 635Q795 583 696 714Z"],
  [97,"M691 728L704 627L717 608L706 704Z"],
  [106,"M592 1064L605 906L620 904L605 1062Z"],
  [108,"M610 1043L650 907L668 918L625 1031Z"],
  [104,"M940 1025L968 924L984 910L961 1027Z"],
  [110,"M460 1084L470 1084L449 1254L433 1254Z"],
  [133,"M526 1254Q563 954 814 1027L851 1104Q623 937 536 1254Z"],
  [137,"M479 1158Q493 1062 599 1052Q503 1094 496 1172Z"],
  [139,"M358 1254Q383 1002 539 1226Q412 1038 366 1254Z"],
  [140,"M211 1254Q267 1096 357 1214Q259 1154 233 1254Z"],
  [141,"M0 1121Q76 1017 163 1103L112 1124L79 1096L0 1147Z"],
];


// Distance inside a guide determines the cost of crossing a contour.
const paths=outlines.map(([id,d])=>'<path fill="rgb('+id+',0,0)" d="'+d+'"/>').join("");
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+width+'" shape-rendering="crispEdges">'+paths+'</svg>';
const guide=await sharp(Buffer.from(svg)).extractChannel(0).raw().toBuffer();
const depth=new Uint8Array(size).fill(12);
for(let i=0;i<size;i++){
  if(i%width)depth[i]=Math.min(depth[i],guide[i-1]===guide[i]?depth[i-1]+1:0);
  if(i>=width)depth[i]=Math.min(depth[i],guide[i-width]===guide[i]?depth[i-width]+1:0);
}
for(let i=size-1;i>=0;i--){
  if((i+1)%width)depth[i]=Math.min(depth[i],guide[i+1]===guide[i]?depth[i+1]+1:0);
  if(i+width<size)depth[i]=Math.min(depth[i],guide[i+width]===guide[i]?depth[i+width]+1:0);
}
for(let i=0;i<size;i++){
  const g=guide[i], x=i%width,y=Math.floor(i/width);
  if(x>454 && x<492 && y<145 && y>126 && source[i]==="hair" && (x-465)**2+(y-125)**2<154)source[i]="skin";
  if(x>455 && x<485 && y<146 && y>127 && (x-466)**2+(y-125)**2<180 && data[i*3]>150)source[i]="skin";
  if(!g)continue;
  const wanted=family(shapes[g][0]);
  if((g>=67 && g<=70) && source[i] && (source[i]==="skin"||source[i]==="hair"))source[i]=wanted;
  if(g>=48 && g<67 && source[i]==="skin")source[i]="linen";
  if(x>414 && x<460 && y>=251 && y<270 && y<255+(x-418)*.42 && data[i*3]>138)source[i]="skin";
  if(g===85 && y>549 && source[i] && data[i*3+1]>124 && data[i*3+2]<102 && data[i*3+1]>.76*data[i*3])source[i]="grain";
  if(g===27 && x>=510 && source[i]==="green")source[i]="grass";
  if(g===33 && depth[i]>0 && data[i*3]>130 && data[i*3+2]>65)source[i]="path";
  if(g===120 && source[i] && data[i*3+1]>data[i*3]*.89 && depth[i]>1)source[i]="green";
  if(g===89 && source[i]==="green" && y<490)source[i]="grass";
  if((g===72||g===73)&&source[i]==="grain"&&depth[i]>=4)source[i]="skin";
  if(g===71&&depth[i]>=4&&source[i])source[i]="skin";
  if(y<391 && x>=577 && source[i]==="skin")source[i]="grain";
  if(g===33 && y>375 && y<504 && source[i]!=="grass" && source[i])source[i]="path";
}
const seeds=shapes.flatMap(([name,...points],id)=>points.map(([x,y])=>[name,x,y,id]));
const kinds=seeds.map(([name])=>family(name));
const areas=partition(data,width,seeds,{
  radius:1,edgeWeight:.00028,colorWeight:.085,
  penalty:()=> (j,i)=>{
    const kind=source[j], g=guide[j];
    if(kind && kind!==kinds[i])return 7000;
    if(g && g!==seeds[i][3] && kind && kind===family(shapes[g][0]))return Math.min(270,(depth[j]+1)**2*3);
    return 0;
  },
});

// Leave the breaks between objects intact, even when two objects have
// matching colors. Keep continuous sky, meadow and fabric together.
// If a blade crosses another object, the two sides need separate taps.
const joins=[
  [0,1,2], [9,10,178,179,184], [19,20], [24,177], [27,183],
  [34,36], [48,49], [54,55,56,57,58,59,60,61], [62,63,64,65,66,180],
  [67,68,69], [83,87], [85,185], [89,91,92,93,94,181,187,190,192,193,194,196,197,202,203],
  [96,189], [101,186], [98,191], [86,199], [82,200], [103,201], [110,195],
];
const unit=shapes.map((_,i)=>i);
for(const joined of joins)for(const i of joined)unit[i]=joined[0];
const owner=seeds.map((row,i)=>i);
function root(i){
  while(i!==owner[i])i=owner[i];
  return i;
}
function link(a,b){
  if(a===b || unit[seeds[a][3]]!==unit[seeds[b][3]])return;
  a=root(a);b=root(b);
  owner[Math.max(a,b)]=Math.min(a,b);
}
for(let j=0;j<size;j++){
  if(j%width)link(areas[j],areas[j-1]);
  if(j>=width)link(areas[j],areas[j-width]);
}
const groups=seeds.map(()=>[]);
seeds.forEach((_,i)=>groups[root(i)].push(i));
const continuous=groups.filter(g=>g.length>1);

// Numbered pigments come last. A change of palette cannot move a boundary.
const inks={
  sky:"aqua", cloud:"wool", peak:"haze", ridge:"indigo", hill:"indigo",
  olive:"teal", bark:"ochre", bush:"pine", hillGrass:"leaf", meadow:"meadow",
  path:"sand", sheep:"wool", cloak:"blue", braid:"gold", linen:"linen",
  hem:"straw", fold:"linen", hair:"umber", beard:"umber", skin:"peach",
  sash:"coral", kernel:"amber", stalk:"gold", leaf:"lime", blade:"leaf",
  harvest:"honey", bud:"meadow", poppy:"rose", heart:"rust",
  cornflower:"sapphire", daisy:"wool", center:"clay",
};
const fields=seeds.map(([name,x,y])=>[inks[name],x,y]);
for(const group of groups){
  if(group.some(i=>!fields[i][0] || fields[i][0]!==fields[group[0]][0]))throw Error("Mixed paint "+group);
}
const rows=[];
for(let i=0;i<fields.length;i+=4)rows.push("  "+fields.slice(i,i+4).map(row=>JSON.stringify(row)).join(",")+",");
writeFileSync(file("Fields.ts"),[
  "// Generated by scripts/prepare-farmer.mjs alongside farmer.areas.bin.",
  'import type { Ink } from "./colorArt.ts";',
  "export const fields: [Ink,number,number][] = [",
  ...rows, "];", "",
  "export const continuous=[", ...continuous.map(group=>"  "+JSON.stringify(group)+","), "];", "",
].join("\n"));
writeFileSync(file(".areas.bin"),encode(areas));
