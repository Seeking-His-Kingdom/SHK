// Offline only. From website, run node scripts/prepare-shepherd.mjs.
// Each row sets a material, a boundary guide and one or more tap locations.
// Keep the order stable. Area indexes are also drawing slots in browser saves.
// Numbered colors are assigned only after the tap areas are fixed.
// Only the labels, pigments, finished area map and original art reach the game.
import { writeFileSync } from "node:fs";
import { Buffer } from "node:buffer";
import { fileURLToPath, URL } from "node:url";
import sharp from "sharp";
import { encode, partition } from "./engraving-areas.mjs";

const shapes=[
  // The sky, foothills, harvest and path
  ["sky","M0 0H1254V1254H0Z", [881,44],[32,35],[567,212],[270,210],[1224,174]],
  ["cloud","M524 152Q531 102 568 103Q568 46 624 69C630 31 698 12 719 55Q774 29 792 80L682 181Q647 195 630 186Q581 200 521 160Z", [598,118],[684,86]],
  ["cloud","M923 185Q938 166 969 164Q975 143 996 143Q1062 82 1087 154Q1116 142 1124 172Q1169 154 1180 186Q1146 201 1096 194Q1060 204 1027 190Q980 200 923 185Z",[991,177],[1045,152],[1102,179]],
  ["hill","M0 267L56 274L137 246L220 261L287 276L363 251L436 257L505 241L596 225L690 248L814 251L929 242L1067 217L1112 222L1198 204L1254 213V320H0Z",[120,278],[377,275],[591,248],[1030,243],[1212,232]],
  ["hill","M0 314Q120 278 337 303Q410 277 517 262Q570 264 609 279Q673 258 725 289L925 276L1023 280L1254 250V344H0Z",[509,281],[651,278],[1225,273]],
  ["field","M0 334Q115 290 221 300L291 305Q433 284 548 296Q686 285 788 301V422H0Z",[139,314],[337,318],[417,306],[729,310]],
  ["grain","M306 343Q415 306 558 325L775 321V413L541 408Z", [415,347],[467,344],[535,350],[595,355],[645,361],[695,366],[739,351]],
  ["bundle","M531 321L545 302Q521 268 562 284L555 302L568 322Z", [550,295]],
  ["bundle","M596 321L607 301Q586 278 614 274Q638 280 621 301L634 322Z",[615,296]],
  ["bundle","M665 324L678 303Q651 289 686 280Q714 291 691 303L702 324Z",[684,300]],
  ["shrub","M0 342V280Q33 281 69 312L90 330Q138 309 185 322L236 369Q342 324 401 365L458 381L450 398Z", [33,312],[99,329],[328,359],[380,359]],
  ["lawn","M0 327Q84 334 150 346L306 361Q430 378 546 389L734 400L826 439V1254H0Z",[500,397],[658,410],[363,454],[26,411],[313,633],[591,456],[586,645],[275,928],[23,790],[496,951],[553,971]],
  ["path","M627 383Q547 400 618 406Q658 426 558 441L552 437Q662 419 560 405Q534 394 627 383Z",[610,420]],
  ["shrub","M623 433Q624 404 676 418Q696 410 749 430V451Z",[692,431]],
  // Olive boughs, from left to right. Each cluster follows a separate spray.
  ["olive","M3 231L1 117L18 104L3 72L53 77L37 28L78 40L84 3L111 11L139 63L184 97L173 224L139 264L128 224L81 268L48 263L57 215Z",[33,88],[84,42],[113,88],[41,148],[86,174],[33,205],[77,212],[146,238],[136,151]],
  ["olive","M119 104L123 59L153 61L139 19L191 2L225 44L237 0L290 24L288 108L311 191L259 205L211 183L152 167Z",[179,44],[188,111],[249,55],[250,117],[205,151],[274,169]],
  ["olive","M273 79L306 42L323 2L347 37L383 0L411 67L428 17L464 54L480 5L514 33L491 81L556 48L544 101L477 117L511 217L445 257L372 221L316 194Z",[322,48],[378,51],[311,123],[355,103],[339,175],[418,78],[480,30],[461,107],[406,143],[432,215],[510,77]],
  ["olive","M425 178L475 143L532 117L539 143L580 116L573 149L621 152L630 171L573 193L541 187L550 230L471 216Z",[473,177],[531,153],[591,162],[522,204]],
  ["bark","M82 178Q117 154 137 179Q153 194 184 170Q208 164 222 180L250 203L248 237L320 316L299 332Q308 357 352 380L364 416L285 405L219 415L181 400L108 407L111 380L155 361Q217 325 218 259Q176 230 204 196Q197 184 168 204Q145 219 123 185Z",[151,193],[215,192],[219,233],[248,266],[228,318],[189,363],[143,388],[182,400],[247,373],[286,396],[334,397]],
  ["bark","M270 246Q290 213 307 174Q315 182 307 219Q336 220 367 154Q370 193 357 201Q392 198 447 177Q432 205 394 216Q361 214 342 240Q310 249 312 291L292 344L316 379L264 349L255 329Q300 279 270 246Z",[298,241],[360,216],[287,299],[288,354]],
  // The other sheep and the small patch of flowers beyond the lamb
  ["shrub","M0 379L11 337L57 348L49 383Z",[20,360]],
  ["fleece","M28 405C20 332 101 338 113 374Q133 385 118 411L82 407L78 392L69 409Z",[65,375],[106,392]],
  ["fleece","M351 428Q364 360 423 398Q440 411 428 429H404L394 412L380 431Z",[385,402],[419,414]],
  ["fleece","M440 427Q442 382 482 396L501 423L479 429L463 416L450 428Z",[462,410]],
  ["fleece","M201 510C184 407 286 408 319 468L345 488L338 513L314 512L292 485L284 516L267 516L275 486L247 484L256 516L233 514L226 484L212 510Z",[235,458],[284,465],[321,493]],
  ["greens","M0 588Q31 560 15 509L5 439L75 467L166 425L140 528L233 555L270 536L260 573L346 604H0Z",[29,547],[84,550],[138,464],[149,562],[186,586],[256,568],[303,590]],
  ["stone","M6 592Q44 534 87 572Q145 562 165 611Q32 602 6 592Z",[55,579],[118,592]],
  ["iris","M6 507L2 479L31 469C13 410 103 404 96 458Q138 458 109 509L76 488Q55 560 22 509Z",[57,449],[34,500],[97,479]],
  ["daisy","M110 497Q141 460 184 501L180 526L125 534Z",[146,510]],
  ["daisy","M170 564Q168 521 216 533L238 559L220 581L184 572Z",[203,552]],
  // Abel's robe. Outer edge of each fold follows the engraved piping.
  ["robe","M668 555Q643 524 673 494L708 450Q714 369 793 341L989 367L1033 651L987 717L846 680Q809 675 835 636L817 594Q823 691 747 628Z",[711,494],[765,403],[780,483],[797,566],[784,627],[877,516],[911,490],[949,428],[926,556],[859,644],[947,647]],
  ["robe","M799 388Q791 491 850 634L871 612Q814 505 836 420Z",[816,478]],
  ["robe","M866 424Q901 467 979 387Q926 442 914 472Q876 455 866 424Z",[908,443]],
  ["robe","M706 1068L703 1108L1090 1152L1136 884L1134 651L921 681L768 676C634 643 582 635 560 765L535 881Q533 921 585 940L586 978Q589 995 647 1019L647 1053Z",[578,878],[626,962],[859,866],[1118,816],[1066,771],[884,941]],
  ["robe","M537 894C566 588 630 651 736 664Q793 702 844 886L761 980L683 872L653 816Q581 783 537 894Z",[615,765],[792,788]],
  ["robe","M652 812Q651 639 611 691Q703 607 779 856L800 933L762 963Q720 837 652 812Z",[700,803],[754,857]],
  ["robe","M729 663Q794 667 814 698Q854 690 904 784L1005 725L945 848Q840 835 807 772Z",[808,711],[872,758],[909,812]],
  ["robe","M961 828Q929 878 855 927L700 1063Q739 948 961 828Z",[825,920]],
  ["robe","M700 1086C727 992 830 939 893 992L973 1047L1014 1088L941 1135L888 1093Z",[851,1013],[931,1071]],
  // Knee, calf and skin at the cuff
  ["skin","M595 819Q631 795 655 812L660 829L729 869L757 972L707 1041Q628 936 595 819Z",[657,882]],
  ["skin","M719 1127Q715 1054 768 1040Q867 1028 931 1114L905 1174L781 1205Z",[810,1100],[898,1126]],
  ["skin","M566 572L616 517Q648 556 668 554L695 517Q765 535 772 594L719 658Q674 647 626 660Q593 637 566 572Z",[679,596]],
  ["lawn","M721 657L747 626Q778 654 800 652L816 608L831 635Q797 679 851 680V699L812 694Q781 670 721 657Z",[749,653],[813,669]],
  ["lawn","M600 502L627 444L718 448Q704 462 681 491Q639 517 669 556L621 526Z",[657,482]],
  // Face, hair, beard, ear and neck
  ["skin","M686 192L746 147L886 156Q928 220 966 262L1027 279L983 383Q909 465 854 396L774 329L756 306Q730 321 722 265Q689 255 686 192Z",[754,224],[923,299]],
  ["hair","M681 219Q642 182 700 123Q759 51 861 90Q923 112 933 224L877 203L826 233L752 172L713 186Z",[719,148],[785,113],[849,124],[896,179],[798,179]],
  ["hair","M757 302Q792 272 816 260L823 205L857 216Q921 281 871 373L842 438Q802 432 781 370L777 326L810 294Q781 293 757 318Z",[825,284],[865,315],[837,397]],
  ["skin","M838 216Q808 166 847 160Q882 153 871 217Q853 244 838 216Z",[849,192]],
  // Indigo belt and knot, ending in the two hanging tails
  ["belt","M849 700C843 656 951 672 986 660L1101 687L1081 760L1038 745L969 741Q901 753 849 700Z",[898,689],[921,725],[1045,708]],
  ["belt","M976 726Q1008 719 1028 735Q1088 843 1052 1026L1006 1060L964 1036L979 964L929 932Z",[998,975],[1019,1025],[1050,822],[1044,949]],
  ["belt","M979 722Q1032 705 1046 915Q1009 885 987 898L973 957L929 930Z",[1008,822],[957,924]],
  ["belt","M946 704Q985 641 1045 677Q987 689 985 734Q957 733 946 704Z",[978,692]],
  ["belt","M980 729L1008 729L981 908Q956 902 929 923Z",[969,837]],
  // Cloak and its continuous gold edging
  ["cloak","M938 602L964 440Q999 242 1064 253L1096 263Q1126 246 1165 273L1254 305V1113L1208 970L1148 836L1117 772L1080 698Q1012 663 1004 655Z",[1018,321],[1087,283],[973,480],[1101,363],[1037,515],[1069,536],[1049,623],[1204,316],[1216,376],[1230,461],[1190,680],[1159,655],[1153,736],[1210,803],[1225,885]],
  ["trim","M942 607Q940 582 961 560C1026 500 987 410 1050 350Q1090 300 1150 282L1148 294Q1009 386 1027 455Q1018 528 942 602Z",[1023,431]],
  // Shepherd's crook, partly behind the hand
  ["staff","M1055 1006L1159 182Q1167 155 1196 103C1232 40 1128 22 1119 92Q1117 123 1100 115C1075 102 1102 18 1169 18C1235 17 1253 93 1213 140Q1191 169 1181 232L1078 1009Z",[1161,36],[1097,739]],
  ["skin","M1254 558V706Q1176 644 1145 519L1124 492Q1075 510 1095 467Q1084 459 1094 439Q1085 429 1097 416Q1090 386 1122 376L1168 392Q1186 392 1193 485Z",[1124,404],[1113,464],[1161,463],[1208,566]],
  // Lamb. Repeated locks of fleece, then its legs, ears and Abel's fingers.
  ["shadow","M235 857L167 948L178 1069Q100 1015 115 944L143 871Z",[143,974]],
  ["shadow","M315 822L360 825L364 966L342 1064L353 1108L312 1111L300 1094L318 996L311 912Z",[343,928],[325,1003]],
  ["hoof","M303 1091Q326 1080 345 1085L354 1106L320 1114Z",[331,1100]],
  ["shadow","M419 811L492 791L455 918L446 1010L474 1089H428L398 984Z",[437,930],[434,1009]],
  ["fleece","M67 894Q22 927 42 987L10 1069L28 1105L79 1095L71 1019Q103 936 146 929L167 867Z",[83,947],[53,1031]],
  ["hoof","M29 1100L73 1091L81 1118L44 1120Z",[54,1109]],
  ["fleece","M35 915Q9 878 39 814L34 770C56 640 209 597 282 641Q371 664 408 607L535 591Q586 728 472 862Q328 933 220 891Q153 941 115 931Q57 964 35 915Z",[85,759],[57,826],[54,885],[139,687],[220,650],[254,704],[319,680],[355,740],[413,684],[461,718],[486,779],[454,837],[302,797],[270,865],[216,792],[163,844],[115,882],[153,774]],
  ["fleece","M374 831Q410 802 439 848Q408 959 418 1039L443 1106L382 1112L365 1085L371 1008Q346 893 374 831Z",[398,862],[391,940],[397,1041]],
  ["hoof","M386 1100L432 1089L444 1117L400 1120Z",[415,1107]],
  ["fleece","M386 610Q370 499 488 456L583 479Q621 481 620 517L547 598L541 684L449 717Z",[492,547],[552,518],[592,500],[571,554],[508,610],[493,666]],
  ["fleece","M467 536Q421 529 385 553L336 620Q379 647 467 536Z",[376,594]],
  ["innerEar","M477 535Q429 546 388 628Q465 630 477 535Z",[431,599]],
  ["skin","M402 514C392 497 451 449 495 434Q540 410 592 478Q533 459 516 478C477 464 460 506 442 505L422 518Z",[432,486],[484,460],[536,450]],
  // Grasses and rocks across the lower edge
  ["leaves","M0 1254V1139Q29 1110 89 1157L82 1026L165 1003L203 1041L250 994L345 1040L302 1100L374 1184L433 1173L470 1101L566 1026L643 1052L763 1181L848 1168L936 1108L1056 991L1139 882L1230 933L1190 1032L1254 962V1254Z",[29,1173],[61,1224],[80,1183],[226,1087],[276,1201],[338,1221],[411,1230],[460,1209],[598,1204],[649,1220],[725,1192],[965,1133],[1051,1206],[1165,1089],[1199,1022],[1227,1092],[1228,1222]],
  ["shoots","M0 1127Q62 1114 94 1194Q37 1147 0 1127M99 1103Q49 962 151 1019L198 1114L129 1168ZM325 1175Q388 1149 401 1254Q366 1184 325 1175M490 1215Q524 1175 566 1202Q501 1244 490 1215M540 1188L509 1041L572 1054L596 1233Z",[24,1137],[113,1024],[374,1199],[532,1200],[530,1118]],
  ["shoots","M902 1153Q948 1052 1042 1080L1005 1107ZM984 1000Q1051 934 1125 1053L1117 1081Q1041 979 984 1000ZM1058 1188Q1102 1188 1158 1108L1121 1184Z",[972,1094],[1067,996],[1104,1172]],
  ["stone","M762 1248Q801 1136 926 1155Q986 1154 996 1217L959 1254Z",[868,1189],[943,1185]],
  ["stone","M660 1254Q720 1163 835 1223L845 1254Z",[761,1227]],
  ["stone","M890 1254Q952 1156 1040 1254Z",[972,1230]],
  // A small triangle of robe is visible between the crook and the iris.
  ["robe","M1087 964Q1103 959 1119 939L1126 989L1090 980Z",[1103,970]],
  // Individually outlined petals, centers and flower heads
  ["daisy","M71 1066Q127 1009 169 1058Q178 1102 117 1108L72 1093Z",[128,1069]],
  ["iris","M165 1045C156 1025 172 992 208 983C172 932 292 910 295 978L282 1000Q343 1025 296 1068L253 1034L233 1056L210 1012Z",[199,1018],[242,973],[287,1033]],
  ["poppy","M101 1181C27 1120 152 1050 210 1127Q297 1198 206 1228Q127 1234 101 1181Z",[103,1143],[157,1120],[207,1159],[195,1202]],
  ["center","M128 1176Q147 1139 178 1186L146 1190Z",[152,1174]],
  ["whitePetals","M233 1127Q229 1080 303 1094L317 1138L252 1141Z",[275,1116]],
  ["whitePetals","M309 1145Q339 1090 385 1159L359 1188L310 1170Z",[345,1151]],
  ["star","M413 1155Q434 1090 519 1110Q514 1172 413 1162Z",[461,1135]],
  ["star","M471 1054Q514 984 580 1040L558 1075L484 1071Z",[527,1048]],
  ["poppy","M543 1138Q524 1083 586 1069C612 1021 707 1033 704 1097Q754 1101 710 1159Q654 1195 543 1138Z",[574,1103],[624,1073],[679,1074],[694,1131],[614,1149]],
  ["center","M625 1128Q644 1097 664 1124L644 1136Z",[645,1119]],
  ["iris","M1076 959Q1057 912 1111 902C1072 864 1180 800 1186 892Q1263 902 1228 959L1202 959L1182 938Q1160 1048 1117 976L1125 932Z",[1099,929],[1147,891],[1162,958],[1209,930]],
  ["daisy","M1003 1048Q1041 999 1092 1034L1084 1079L1025 1084Z",[1045,1053]],
  ["whitePetals","M976 1143Q1013 1092 1066 1126L1076 1154L1016 1180L981 1170Z",[1025,1141]],
  ["whitePetals","M1061 1095Q1108 1027 1158 1083L1138 1123L1078 1126Z",[1112,1094]],
  ["poppy","M1096 1204Q1117 1128 1175 1128Q1250 1110 1252 1197Q1180 1251 1096 1204Z",[1147,1162],[1195,1152],[1228,1185],[1145,1216]],
  ["center","M1156 1198Q1177 1164 1200 1205L1179 1208Z",[1178,1190]],
];

// The paths are rough object boundaries in source coordinates, in paint order.
// The walk can adjust an edge to the actual print. It pays progressively more
// for straying deep inside a different object. Labels remain four-connected.
async function guides(width, shapes) {
  const paths=shapes.map(([,d],i)=>'<path fill="rgb('+i+',0,0)" d="'+d+'"/>').join("");
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+width+'" shape-rendering="crispEdges">'+paths+'</svg>';
  const guide=await sharp(Buffer.from(svg)).extractChannel(0).raw().toBuffer();
  const depth=new Uint8Array(guide.length).fill(12);
  for(let i=0;i<guide.length;i++){
    if(i%width)depth[i]=Math.min(depth[i],guide[i-1]===guide[i]?depth[i-1]+1:0);
    if(i>=width)depth[i]=Math.min(depth[i],guide[i-width]===guide[i]?depth[i-width]+1:0);
  }
  for(let i=guide.length-1;i>=0;i--){
    if((i+1)%width)depth[i]=Math.min(depth[i],guide[i+1]===guide[i]?depth[i+1]+1:0);
    if(i+width<guide.length)depth[i]=Math.min(depth[i],guide[i+width]===guide[i]?depth[i+width]+1:0);
  }
  return {guide,depth};
}

const file=name=>new URL("../app/games/shepherd"+name,import.meta.url);
const {data,info}=await sharp(fileURLToPath(file(".png"))).removeAlpha().raw().toBuffer({resolveWithObject:true});
const width=1254, size=width*width;
if(info.width!==width || info.height!==width || info.channels!==3)throw Error("Unexpected source format");
const seeds=shapes.flatMap(([c,,...marks],k)=>marks.map(([x,y])=>[c,x,y,k]));
const {guide,depth}=await guides(width,shapes);

// New tap locations follow the original slots so existing saves keep their order.
const additions=[[0,28,245],[0,183,227],[0,981,215],[0,91,251],[0,341,250],[11,358,1056],[70,1053,1097],[70,95,1094],[70,879,1230],[0,281,21],[0,316,204],[53,1155,827],[76,1136,996],[5,579,320]];
for(const [group,x,y] of additions) {
  // These openings may sit inside a coarser guide. Use the visible gap.
  seeds.push([shapes[group][0],x,y,group]);
  for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
    if(i*i+j*j<=16)guide[(y+j)*width+x+i]=group;
  }
}

// Trace the ridge behind the olive tree, not the color of the blue hatching.
// Interpolate across occluded spans; the tree, staff and figure take priority.
const skyline=[
  [0,269],[40,259],[80,266],[105,264],[136,255],[166,251],[183,253],[218,259],
  [285,274],[339,262],[371,252],[388,253],[416,258],[454,250],[475,246],[518,244],
  [554,236],[597,226],[615,228],[666,243],[730,254],[924,241],[954,240],[1010,227],
  [1069,216],[1107,222],[1146,210],[1196,204],[1216,207],[1237,213],[1253,213],
];
const ridge=new Float32Array(width);
for(let i=1;i<skyline.length;i++){
  const [a,b]=skyline[i-1],[x,y]=skyline[i];
  for(let k=a;k<=x;k++)ridge[k]=b+(y-b)*(k-a)/(x-a);
}

// Classify visible pigment independently of any game swatch. In particular,
// do not infer petals from a convex outline. Leaves between petals and small
// pockets of sky surrounded by branches need to keep their own paint.
function material(name) {
  if(["field","grain","bundle"].includes(name))return "wheat";
  if(["olive","greens","lawn","shrub","shoots","leaves"].includes(name))return "green";
  if(["poppy","center"].includes(name))return "poppy";
  return name;
}
function surface(x,y,r,g,b) {
  if(x>1134 && x<1200 && y>768 && y<867 && r>40 && r>2.1*g && r>b*2)return "cloak";
  if(x>748 && x<834 && y>198 && (y<297 || (x>777 && x<812 && y<325)) && r>188 && g>r*.49 && b<r*.7)return "skin";
  if(Math.max(r,g,b)<60)return null; // shared linework, not a colored surface
  if(y<320){
    if(b>r*1.07 && b>g*.99 && g>r*1.08) return y<ridge[x] ? "sky" : "hill";
    if(y<256 && g>r*.82 && b>r*.68 && r>130 && x>520 && y>20 && x<1190)return "cloud";
    if(x<628 && y<276 && g>=r*.92 && g>b*1.35)return "green";
  }
  if(y>=291 && y<342 && (x>38 && x<185 || x>303 && x<732) && r>175 && g>r*.63 && b<r*.69)return "wheat";
  if(y>650 && y<1060 && x>824 && x<1090 && b>g*1.29 && g>r*1.1)return "belt";
  if(x>530 && x<1145 && y>340 && (x>701 || y>460) && g>r*1.13 && b>r*.99 && g>b)return "robe";
  if(x>938 && x<1148 && y>268 && y<608 && g>r*.7 && r>=g && b<r*.23)return "trim";
  if(x>936 && y>250 && y<1100 && r>110 && g<r*.36 && b<r*.22)return "cloak";
  if(y>380 && g>r*.985 && g>b*1.3)return "green";

  const left=x<240 && y>416 && y<586;
  if(left || (x>157 && x<324 && y>924 && y<1072) ||
     (x>1060 && y>823 && y<1012)){
    if(b>r*1.05 && b>g*1.1)return "iris";
  }
  if(left && x>=101 && (x<190 && y>475 && y<539 || x>165 && y>=524) && g<r*.976 && b<r*.35)return "daisy";
  if(y>1007){
    if(x>395 && x<585 && b>r*1.08 && b>g*1.04)return "star";
    if((x<265 && y>1088 || x>528 && x<732 && y>1035 || x>1086 && y>1118) &&
       r>100 && g<r*.56 && b<r*.4)return "poppy";
    if((x>66 && x<176 && y<1100 || x>990 && x<1098 && y<1086 && y>1015) &&
       r>g*1.03 && b<r*.32)return "daisy";
    if((x>226 && x<385 && y>1084 && y<1191 && (x<315 || y>1120) || x>967 && x<1166 && y>1055 && y<1185)
      && r>186 && g>r*.87 && b>r*.62)return "whitePetals";
  }
  return null;
}

function penalty() {
  const expected=new Array(size);
  const kinds=seeds.map(([name])=>material(name));
  for(let i=0;i<size;i++)expected[i]=surface(i%width,Math.floor(i/width),data[i*3],data[i*3+1],data[i*3+2]);
  return (j,area)=>{
    const kind=expected[j], outside=guide[j]!==seeds[area][3];
    const guideCost=outside ? 5*(depth[j]+1)**2 : 0;
    if(!kind)return data[j*3]+data[j*3+1]+data[j*3+2]<134 ? Math.min(40,guideCost) : guideCost;
    if(kind!==kinds[area])return 100000;
    return kind==='wheat'?guideCost:Math.min(45,guideCost);
  };
}

const areas=partition(data,width,seeds,{guide, penalty, radius:5, edgeWeight:.00026, colorWeight:.12});

// Some tiny gaps between petals are separated from the leaf by a printed
// line. Link the gap through that ink only, never through a visible petal.
function clearPetalGaps() {
  const kind=seeds.map(([name])=>material(name));
  const flower=new Set(["iris","whitePetals","star","poppy","daisy"]);
  const isLeaf=j=>data[j*3+1]>data[j*3]*1.025 && data[j*3+1]>data[j*3+2]*1.38;
  const mark=new Int32Array(size);
  const prev=new Int32Array(size);
  const neighbors=[-1,1,-width,width];
  for(let i=0;i<size;i++){
    if(!flower.has(kind[areas[i]]) || !isLeaf(i) || data[i*3+1]<65)continue;
    const queue=[i];
    mark[i]=i;
    prev[i]=-1;
    let end=-1;
    for(let n=0;n<Math.min(queue.length,260) && end<0;n++){
      const p=queue[n];
      for(const offset of neighbors){
        const j=p+offset;
        if(j<0 || j>=size || mark[j]===i || Math.abs(p%width-j%width)>1)continue;
        if(kind[areas[j]]==="green"){
          end=j;
          prev[j]=p;
          break;
        }
        if(!flower.has(kind[areas[j]]))continue;
        if(Math.max(data[j*3],data[j*3+1],data[j*3+2])>56 && !isLeaf(j))continue;
        mark[j]=i;
        prev[j]=p;
        queue.push(j);
      }
    }
    if(end>=0)for(let j=prev[end];j!==-1;j=prev[j])areas[j]=areas[end];
  }
  // Keep only pixels reachable from a tap. Ink flecks cut loose by a new
  // connection belong to the adjacent edge, never to a distant flower.
  const connected=new Uint8Array(size);
  const open=new Int32Array(size);
  let last=0;
  for(const [,x,y] of seeds){
    const p=y*width+x;
    open[last++]=p;
    connected[p]=1;
  }
  for(let pass=0;pass<2;pass++){
    for(let k=0;k<last;k++){
      const p=open[k];
      for(const offset of neighbors){
        const j=p+offset;
        if(j<0 || j>=size || connected[j] || Math.abs(p%width-j%width)>1)continue;
        if(!pass && areas[p]!==areas[j])continue;
        connected[j]=1;
        areas[j]=areas[p];
        open[last++]=j;
      }
    }
  }
}
clearPetalGaps();

// Continuous surfaces under a single Free Color tap. A structured print can
// have multiple numbered stops on one such surface. Do not join separate
// objects just because they happen to be painted with the same ink.
const continuous=[
  // Sky, clouds, hills, field, grasses, trunk and distant flock
  [0,1,4,309],
  [5,6],
  [7,8,9],
  [11,12],
  [19,20,313],
  [22,23,24,25,26,27,28],
  [32,33],
  [34,35],
  [36,38,39,40,44],
  [37,41,152],
  [42,45,46],
  [150,151],
  [79,80,81,82,83,84,85,86,87,88,89,90,91,92,93],
  [95,96],
  [97,98],
  [100,101,102],
  [110,111],
  // Clothing, skin and hair
  [117,118,119,120,121],
  [122,125],
  [123,124,129],
  [126,127],
  [130,131],
  [136,137],
  [138,139],
  [140,141],
  [144,145],
  [147,148],
  [155,156,157,158,159],
  [160,161,162],
  [167,168],
  [169,170],
  [172,174],
  [175,177],
  [178,179,180,181],
  [182,183,184],
  [185,186,187,188,189,311],
  [193,194,195,196],
  // Lamb, hand, foreground stones and poppies
  [198,199],
  [201,202],
  [203,204],
  [206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223],
  [224,225,226],
  [228,229,230,231,232,233,234],
  [236,237,238],
  [264,265],
  [273,274,275],
  [282,283,284],
  [295,296,297],
];

// Numbered mode shares the same map. A swatch can serve several materials
// without merging their areas. A palette edit never changes an outline.
const inks={
  sky: "aqua",
  cloud: "linen",
  hill: "indigo",
  field: "amber",
  grain: "gold",
  bundle: "honey",
  shrub: "pine",
  lawn: "meadow",
  path: "straw",
  olive: "leaf",
  bark: "ochre",
  fleece: "wool",
  greens: "pine",
  stone: "sand",
  iris: "haze",
  daisy: "gold",
  robe: "teal",
  skin: "peach",
  hair: "umber",
  belt: "blue",
  cloak: "rust",
  trim: "gold",
  staff: "clay",
  shadow: "sand",
  hoof: "umber",
  innerEar: "coral",
  leaves: "leaf",
  shoots: "lime",
  poppy: "rose",
  center: "honey",
  whitePetals: "linen",
  star: "sapphire",
};
const rows=[];
for(let i=0;i<seeds.length;i+=4){
  rows.push("  "+seeds.slice(i,i+4).map(([name,x,y])=>JSON.stringify([inks[name],x,y])).join(",")+",");
}
writeFileSync(file("Fields.ts"),[
  "// Generated by scripts/prepare-shepherd.mjs alongside shepherd.areas.bin.",
  'import type { Ink } from "./colorArt.ts";',
  "export const fields: [Ink,number,number][] = [",
  ...rows, "];", "",
  "export const continuous=[", ...continuous.map(group=>"  "+JSON.stringify(group)+","), "];", "",
].join("\n"));
writeFileSync(file(".areas.bin"),encode(areas));
