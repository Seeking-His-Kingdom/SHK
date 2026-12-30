// A plate is drawn from back to front. Each closed field has one paint target.
// Fine engraved strokes and glints stay on top of their own field in both modes.
export const pigments = {
  indigo: "#343364", blue: "#32649b", teal: "#157e85", aqua: "#7bcac5",
  pine: "#285d52", leaf: "#96b953", ochre: "#bd6638", rose: "#d94c4f",
  amber: "#f39b36", gold: "#ffce5e", peach: "#f8b294", linen: "#fff0c4",
} as const;
export type Ink = keyof typeof pigments | "haze" | "sapphire" | "meadow" | "lime"
  | "straw" | "honey" | "sand" | "clay" | "umber" | "rust" | "coral" | "wool";
export const inks = Object.keys(pigments) as Ink[];
export type Placement = [x: number, y: number, angle?: number, scale?: number];
export type Layer = {
  d: string; at?: Placement; fill?: string; stroke?: string; weight: number; area?: number;
};

export class Plate {
  layers: Layer[] = [];
  pattern: Ink[] = [];

  paint(ink: Ink, d: string, at?: Placement) {
    this.layers.push({ d, at, weight: 2.4, area: this.pattern.length });
    this.pattern.push(ink);
  }
  pen(d: string, weight = 1.5, at?: Placement, stroke = "#20243c") {
    this.layers.push({ d, at, weight, stroke });
  }
  detail(d: string, fill = "#20243c", at?: Placement) {
    this.layers.push({ d, at, weight: 0, fill });
  }
  oval(ink: Ink, x: number, y: number, rx: number, ry = rx) {
    this.paint(ink, oval(x, y, rx, ry));
  }
}

function oval(x: number, y: number, rx: number, ry = rx) {
  return "M"+(x-rx)+" "+y+"a"+rx+" "+ry+" 0 1 0 "+(rx*2)+" 0a"+rx+" "+ry+" 0 1 0 "+(-rx*2)+" 0Z";
}

const shimmer = "#fff8dc";
const field = "M-3 -3H603V603H-3Z";
function cycle<T>(list: readonly T[], i: number) { return list[i % list.length]!; }

function star(b: Plate, x: number, y: number, r: number, ink?: Ink) {
  const d = "M0 -24Q3 -4 18 0Q3 3 0 24Q-3 3 -18 0Q-3 -4 0 -24Z";
  const at: Placement = [x, y, 0, r/24];
  if (ink) b.paint(ink, d, at);
  else b.detail(d, shimmer, at);
}

// A curling fan. Pivot the borders slightly along the way out so that the
// wedges share the same curved seam no matter where the horizon falls.
function fan(b: Plate, x: number, y: number, palette: Ink[], count: number, twist: number) {
  const point = (r: number, a: number) => [x + r*Math.cos(a), y + r*Math.sin(a)].map(n=>n.toFixed(2)).join(" ");
  const origin = x+" "+y;
  const ray = (i: number) => {
    const a = Math.PI*(1 + i/count);
    return [point(180,a+twist),point(340,a-twist),point(900,a)];
  };
  for (let i=1; i<count; i++) {
    const [a,c,end] = ray(i===1 ? 0 : i), [u,v,last] = ray(i+1);
    b.paint(cycle(palette,i), "M"+origin+"C"+a+" "+c+" "+end+"L"+last+"C"+v+" "+u+" "+origin+"Z");
    const angle = Math.PI*(1+(i+.5)/count);
    b.pen("M"+point(142,angle+twist*.38)+"Q"+point(208,angle)+" "+point(275,angle-twist*.3), 1.2, undefined, shimmer);
  }
}

function wave(b: Plate, y: number, i: number, colors: Ink[]) {
  const a = i % 2 ? 48 : 0;
  const at: Placement = [-a, y];
  b.paint(cycle(colors,i), "M-5 0Q75 -42 150 0T300 0T450 0T600 0T750 0V450H-5Z", at);
  for (let j=0; j<4; j++) {
    const x = j*165 + (i%2 ? 12 : 25);
    b.pen("M"+x+" 13q36 -13 74 2m-55 5q13 -3 28 0", 1.7, at, shimmer);
  }
}

function curl(b: Plate, x: number, y: number, s: number, ink: Ink, edge: Ink) {
  const at: Placement = [x,y,0,s];
  b.paint(ink,"M-109 56C-45 39 -69 -30 0 -44C55 -54 82 -8 48 18C63 -21 5 -25 8 8C11 42 58 53 100 35C64 93 -55 88 -109 56Z",at);
  b.paint(edge,"M-91 55C-49 38 -49 -31 6 -35C42 -38 53 -21 51 -6C44 -29 4 -25 -11 1Q-38 57 -91 55Z",at);
  b.pen("M-58 59Q-24 51 -14 28M-33 59Q-19 52 -13 43M12 41Q31 60 62 54",2,at,shimmer);
}

// Day 1. The light has no disk or stars. Long beams meet the twisting sea.
function firstLight(b: Plate) {
  fan(b,228,308,["peach","amber","linen","gold","linen","amber","gold","linen","gold","peach","rose","ochre","indigo","blue","indigo","blue"],16,.25);
  for (let i=1; i<8; i++) {
    const at: Placement = [228,308, -79 + i*19];
    b.paint(cycle(["linen","gold","amber"] as const,i),"M0 0Q-29 -84 0 -162Q23 -89 0 0Z",at);
    b.pen("M0 -29Q-4 -73 0 -117",1,at);
  }
  b.paint("linen","M-5 273Q160 298 228 236Q300 296 605 266V620H-5Z");
  b.pen("M-5 285Q180 310 228 250Q280 303 605 280",2);
  const water: Ink[] = ["gold","amber","teal","blue","indigo","teal","blue","indigo"];
  for(let i=0;i<8;i++) wave(b,315+i*38,i,water);
  curl(b,532,330,.82,"blue","aqua");
  curl(b,72,392,.96,"teal","aqua");
  curl(b,363,435,1.2,"indigo","aqua");
  curl(b,527,527,.9,"teal","blue");
  curl(b,179,534,1.16,"blue","aqua");
  // Reflections are separate broken ribbons.
  for (let i=0;i<7;i++) {
    const at: Placement = [238-(i%3)*14,319+i*32, i%2 ? -6 : 5, 1-i*.064];
    b.paint(i%2?"linen":"gold","M-70 2Q-30 -19 54 -8L80 2Q19 21 -70 2Z",at);
  }
  for (let i=0;i<33;i++) b.detail(oval(12+(i*89)%580,335+(i*67)%257,1+i%3),shimmer);
}

function cloud(b: Plate, x: number, y: number, size: number, tone: Ink) {
  const t: Placement = [x,y,0,size];
  b.paint(tone,"M-123 21Q-146 -18 -92 -24C-87 -66 -46 -67 -25 -49C-7 -122 79 -100 76 -40Q126 -48 130 -8Q172 22 104 29Q-98 49 -123 21Z",t);
  b.paint("linen","M-109 11C-109 -15 -70 -39 -43 -17C-43 -52 22 -68 42 -17Q91 -41 112 12Q-12 -1 -109 11Z",t);
  b.pen("M-11 -60C4 -92 51 -72 53 -48M-74 -36Q-66 -52 -48 -43M-88 22Q-4 14 68 19",2,t);
}

function waters(b: Plate) {
  b.paint("blue",field);
  for (let i=0;i<6;i++) {
    b.paint(cycle(["teal","aqua","blue","aqua","linen","gold"] as const,i),
      "M-2 0Q140 94 300 27T605 15V555H-2Z",[0,35+i*60]);
  }
  cloud(b,142,101,1.04,"aqua");
  cloud(b,410,93,.92,"peach");
  cloud(b,547,190,.92,"aqua");
  cloud(b,63,233,.77,"peach");
  cloud(b,285,199,.97,"aqua");
  for(let i=0;i<11;i++) {
    const t: Placement=[34+53*i,264+(i*29)%86,14,i%3===0 ? .81 : 1];
    b.paint(i%2?"blue":"teal","M0 -24C-3 -12 -17 -1 -17 10A17 17 0 0 0 17 10C17 -1 5 -10 0 -24Z",t);
    b.pen("M-9 4q-5 9 5 15",2.3,t,shimmer);
  }
  for(let i=0;i<6;i++) wave(b,391+i*39,i,["aqua","teal","blue","aqua","blue","indigo"]);
  for(let i=0;i<3;i++) curl(b,85+i*202,436+(i%2)*30,.93,"blue","linen");
  for(let i=0;i<2;i++) curl(b,175+i*238,522,1.12,"teal","aqua");
}

function hills(b: Plate, y: number, colors: Ink[]) {
  const ridges = [
    "M-5 20Q65 -65 228 8T605 -6V605H-5Z",
    "M-5 -10C140 136 315 -138 605 22V605H-5Z",
    "M-5 0Q140 -58 356 30T605 3V605H-5Z",
  ];
  colors.forEach((c,i)=>b.paint(c,cycle(ridges,i),[0,y+64*i]));
}
function leaf(b: Plate, x: number, y: number, angle: number, size: number, tone: Ink) {
  const at: Placement=[x,y,angle,size];
  b.paint(tone,"M0 0Q-49 -44 0 -94Q47 -38 0 0Z",at);
  b.pen("M0 0Q-7 -40 0 -78M-5 -29l-12 -13m13 -1l14 -13m-13 -2l-9 -9",1.5,at);
  b.pen("M9 -19Q19 -33 15 -46",1.8,at,shimmer);
}
function flower(b: Plate,x:number,y:number,s:number,tone: Ink) {
  for(let i=0;i<6;i++) {
    const t: Placement=[x,y,i*60,s];
    b.paint(tone,"M0 0C-18 -19 -26 -47 0 -51C26 -47 18 -19 0 0Z",t);
    b.pen("M-4 -9l-3 -21M2 -10l4 -16",1.6,t);
  }
  b.oval("gold",x,y,14*s);
  b.detail(oval(x-4*s,y-4*s,4*s),shimmer);
}
function meadow(b: Plate) {
  b.paint("pine","M-5 545Q102 490 315 548T605 517V605H-5Z");
  for(let i=0;i<13;i++) if (i!==9) leaf(b,25+46*i,610,i%2?12:-12,1.01+(i%4)*.12,i%2?"leaf":"teal");
  flower(b,73,528,.9,"linen");
  flower(b,189,564,.79,"amber");
  flower(b,440,539,1.16,"rose");
  flower(b,553,553,.88,"linen");
}
function garden(b: Plate) {
  b.paint("aqua",field);
  hills(b,341,["teal","leaf","gold"]);
  b.paint("pine","M66 235C-16 187 33 91 131 109C114 51 212 9 254 56C281 -18 422 10 423 78C519 49 562 117 530 175C618 213 545 333 460 290Q387 368 297 293Q213 369 154 280Q72 292 66 235Z");
  b.paint("ochre","M184 521Q267 476 267 352Q248 298 123 238Q209 251 256 294Q233 229 197 185Q272 219 296 318Q309 170 262 107Q333 150 326 274Q366 170 446 145Q371 207 353 286Q396 238 502 243Q357 283 331 369Q331 495 418 521Q300 494 184 521Z");
  b.pen("M247 497Q306 426 281 341M265 492Q321 406 303 351T280 249M332 482Q300 398 346 308M317 344Q352 284 416 271M273 321L219 287M311 311Q333 194 287 149",2.3);
  b.pen("M285 467Q301 438 302 389M320 358Q320 310 350 268",3,undefined,shimmer);
  for(let i=0;i<8;i++) {
    if (i===3 || i===4) continue;
    const t: Placement = [50+i*71,412+(i%3)*23,-12+i*5];
    b.pen("M0 9Q-3 -7 -15 -16M0 9Q-1 -11 9 -22M0 9l18 -9",1.8,t);
  }
  const sprays: Placement[]=[[90,238,-30],[150,223,-58],[158,202,9],[181,143,-28],[235,177,-25],
    [242,111,-51],[297,102,-10],[349,134,21],[354,225,28],[453,134,62],[444,211,2],
    [490,222,54],[445,285,79],[395,297,60],[198,295,-56],[113,266,-72]];
  sprays.forEach(([x,y,a],i)=>leaf(b,x,y,a!,i%2 ? .86 : 1.03,i%3?"leaf":"aqua"));
  for (const [x,y] of [[114,151],[210,102],[146,252],[268,195],[391,85],[482,167],[403,246],[515,266]] as const) {
    b.oval("rose",x,y,25,27);
    b.pen("M0 -18q10 -15 8 -27M-10 -18q9 5 19 -2M-6 18l6 -3l6 3",2.6,[x,y]);
    b.pen("M-14 -12q-7 7 -4 16",4,[x,y],shimmer);
  }
  meadow(b);
}
function heavens(b: Plate) {
  b.paint("indigo",field);
  b.paint("blue","M0 0H600Q205 89 339 332Q452 460 206 587H0Z");
  b.paint("peach","M0 0H330Q124 111 287 338Q326 411 219 600H0Z");
  b.paint("gold","M0 0H206Q89 150 226 322Q317 472 86 600H0Z");
  for(let i=0;i<16;i++) {
    const at: Placement=[151,237,i*22.5,.93];
    b.paint(i%2?"amber":"linen","M0 -63Q-29 -88 0 -147Q-2 -124 12 -105Q22 -90 0 -63Z",at);
    b.pen("M0 -82q-7 -13 -4 -28",1.4,at);
  }
  b.oval("ochre",151,237,79);
  b.oval("gold",151,237,63);
  b.pen(oval(151,237,54),2,undefined,shimmer);
  for(let i=0;i<16;i++) b.detail(oval(0,-70,2.8),shimmer,[151,237,i*22.5]);
  for(let i=0;i<8;i++) b.paint(i%2?"linen":"amber","M0 -5Q-24 -24 0 -50Q24 -24 0 -5Z",[151,237,45*i]);
  b.oval("rose",151,237,13);
  b.oval("blue",455,186,104);
  b.paint("linen","M471 84A104 104 0 1 0 557 208C477 261 389 165 471 84Z");
  b.pen("M407 108Q301 260 491 276M385 191Q408 258 474 261",2.2);
  for(const [x,y,r] of [[284,51,26],[379,65,30],[520,48,34],[492,151,35],[308,286,23],[387,330,30],[559,305,37],[486,358,26]] as const) star(b,x,y,r,"gold");
  for(let i=0;i<29;i++) star(b,310+(i*57)%284,16+(i*49)%328,4+i%6);
  hills(b,399,["teal","pine"]);
  for(let i=0;i<4;i++) wave(b,489+i*34,i,["aqua","teal","blue","indigo"]);
  for(let i=0;i<8;i++) b.detail("M-50 0Q2 -9 50 0Q-3 9 -50 0Z",shimmer,[163+13*(i%2),489+15*i,3,1-i*.074]);
}

function gull(b: Plate,x:number,y:number,s:number,angle:number) {
  const t: Placement=[x,y,angle,s];
  b.paint("linen","M0 8Q-34 -33 -123 -32Q-60 -56 1 -14C39 -68 83 -66 120 -62Q53 -51 18 5L-11 26L-7 10L-39 14Z",t);
  b.paint("peach","M-31 4Q-8 -14 18 -8Q33 -25 46 -9L63 -5L44 0Q23 21 -31 4Z",t);
  b.pen("M-85 -34Q-42 -33 -16 -17M21 -20Q49 -50 85 -56",2,t);
  b.detail(oval(37,-9,2.6),undefined,t);
}
function sea(b: Plate) {
  b.paint("aqua",field);
  cloud(b,94,90,.74,"peach");
  cloud(b,467,73,.77,"linen");
  gull(b,301,124,1.27,-6);
  gull(b,499,172,.74,9);
  gull(b,93,176,.68,-4);
  for(let i=0;i<6;i++) wave(b,216+i*72,i,["teal","blue","indigo","blue","teal","indigo"]);
  // Humpback, flukes and a pleated throat.
  b.paint("blue","M164 380Q95 362 88 318Q37 326 12 264Q84 252 110 298Q120 246 184 244Q167 307 118 316Q150 351 204 333Z");
  b.pen("M24 275Q66 266 100 303M116 304Q133 273 162 260M108 319L125 342");
  b.paint("indigo","M122 349C254 355 298 222 493 276Q589 300 556 357Q443 485 196 390Q154 379 122 349Z");
  b.paint("aqua","M153 368C248 392 308 433 559 319Q595 372 473 419Q321 460 153 368Z");
  b.paint("linen","M308 390Q406 402 559 328C570 364 501 429 393 429Z");
  b.pen("M350 398Q485 412 555 342M361 406Q484 430 544 359M380 416Q475 435 525 381",2);
  b.paint("blue","M385 373Q334 472 192 465Q253 435 284 392Q325 353 385 373Z");
  b.pen("M224 456Q309 433 341 387M260 454Q331 428 358 384",2.4);
  b.pen("M232 342Q356 269 425 282M260 340Q327 308 365 300",2.5,undefined,shimmer);
  b.detail(oval(476,321,11,10));
  b.detail(oval(479,318,4),shimmer);
  for(let i=0;i<12;i++) b.detail(oval(399+(i*17)%117,288+(i*13)%22,2+(i%2)),shimmer);
  for(let i=0;i<6;i++) {
    const at: Placement = [67+i*88,428+(i*41)%111,-10+(i%3)*8,.73];
    b.paint(i%2?"amber":"rose","M-38 0Q-10 -48 44 0Q-2 42 -38 0L-65 22V-22Z",at);
    b.pen("M13 -17Q-3 -2 12 15M-18 -16Q-29 -2 -17 13",2,at);
    b.detail(oval(23,-3,3.5),undefined,at);
  }
  for(let i=0;i<8;i++) {
    const x=22+i*78, y=380+i%3*38;
    if (x>170 && x<520) continue;
    b.oval("aqua",x,y,12);
    b.pen(oval(x+7,y-27,5),2,undefined,shimmer);
  }
  for(let i=0;i<14;i++) leaf(b,30+i*42,616,i%2?18:-14,.59+(i%3)*.27,i%3?"leaf":"teal");
}

function gazelle(b: Plate,t: Placement) {
  b.paint("ochre","M-119 249Q-94 202 -86 154Q-105 116 -80 48L-48 -48L11 -28L-40 85Q-41 123 -20 165Q-28 219 -56 270Z",t);
  b.paint("ochre","M-159 141L-185 199L-150 283H-181L-224 202L-204 119Z",t);
  b.paint("ochre","M-236 291C-241 165 -316 131 -258 72Q-209 21 -109 50Q-60 46 -37 -65L3 -42C-12 21 -2 121 -66 146L-66 285H-104L-108 162Q-143 183 -213 146L-253 195L-208 286Z",t);
  b.paint("linen","M-256 120Q-113 191 -66 98L-107 164Q-187 199 -256 120Z",t);
  b.paint("linen","M-244 288L-266 201Q-282 155 -267 130Q-241 150 -225 152L-246 192L-208 282Z",t);
  b.paint("peach","M-115 140Q-47 121 -33 10Q-42 108 -74 140L-76 260L-101 260Z",t);
  b.paint("amber","M-260 87Q-288 44 -319 61Q-303 103 -260 87Z",t);
  b.pen("M-250 78Q-214 49 -162 65M-103 74Q-64 46 -56 2M-233 99Q-197 75 -139 91",2,t);
  for(let i=0;i<12;i++) b.detail(oval(-229+i*11,95+(i*9)%28,2.5),shimmer,t);
  b.paint("indigo","M-12 -73Q-58 -158 9 -218Q-20 -145 12 -66Z",t);
  b.paint("indigo","M-32 -70Q-107 -137 -68 -220Q-77 -139 -12 -82Z",t);
  b.paint("peach","M-21 -67Q-75 -131 -108 -106Q-89 -52 -21 -67Z",t);
  b.paint("peach","M5 -66Q31 -119 78 -105Q50 -56 5 -66Z",t);
  b.pen("M-92 -100L-47 -80M26 -80L61 -99",3,t);
  b.paint("amber","M-41 -59Q-21 -99 16 -77L64 -21Q66 4 33 2Q-65 -6 -41 -59Z",t);
  b.paint("linen","M-13 -28Q12 -21 20 -59L52 -28L39 -6Z",t);
  b.detail("M-11 -45Q-1 -56 13 -44Q8 -30 -11 -45M42 -19Q48 -26 65 -22L60 -10Q49 -8 42 -19Z",undefined,t);
  b.detail(oval(6,-44,2.3),shimmer,t);
  b.pen("M29 -9Q40 -5 52 -11M-27 -55Q-11 -69 0 -63",2,t);
}
function land(b: Plate) {
  b.paint("peach",field);
  b.oval("amber",278,227,204);
  b.oval("gold",278,227,178);
  b.pen(oval(278,227,169),2.2,undefined,shimmer);
  hills(b,295,["blue","teal","gold"]);
  for(let i=0;i<3;i++) {
    const t: Placement=[452+54*i,334,(i-1)*4,.71+(i%2)*.41];
    b.paint("pine","M-3 14V-29Q-82 -57 0 -220Q76 -62 5 -29L4 14Z",t);
    b.pen("M0 -28L-4 -162M-1 -65l-19 -20M-3 -108l15 -16",2,t,shimmer);
  }
  b.paint("leaf","M-3 464Q169 439 356 487T607 459V610H-3Z");
  b.detail(oval(187,526,145,12),"#557544");
  b.detail(oval(462,542,105,11),"#557544");
  gazelle(b,[314,246,0,.97]);
  gazelle(b,[538,378,0,.57]);
  for(let i=0;i<5;i++) leaf(b,15,12+i*48,115-i*4,1.1-i*.09,i%2?"teal":"pine");
  meadow(b);
}

function rest(b: Plate) {
  b.paint("rose",field);
  b.paint("peach","M0 28Q115 105 217 80T600 55V600H0Z");
  b.oval("gold",302,240,135);
  b.oval("linen",302,240,113);
  b.pen(oval(302,240,124),1.7);
  for(let i=0;i<13;i++) {
    const t: Placement=[302,240,-78+13*i];
    b.pen("M0 -148V-195M6 -155V-174",2.4,t,shimmer);
  }
  b.paint("ochre","M-2 117L137 208L205 183L332 251L449 170L603 115V630H-2Z");
  b.paint("indigo","M-2 103L97 136L162 217L319 288L435 220L518 129L603 81V615H-2Z");
  b.paint("blue","M0 110L147 209L241 270L89 225Z");
  b.paint("blue","M600 98L460 220L396 263L600 223Z");
  b.paint("teal","M0 203Q180 237 319 293Q501 201 600 212V620H0Z");
  b.paint("aqua","M0 279Q162 248 274 289H363Q522 238 600 302V604H0Z");
  for(let i=0;i<5;i++) wave(b,321+42*i,i,["gold","peach","rose","blue","teal","indigo"]);
  b.paint("pine","M0 245Q117 326 270 316Q221 345 93 356Q313 363 371 407Q125 408 0 540Z");
  b.paint("leaf","M0 343Q239 329 293 395Q103 355 0 421Z");
  b.paint("pine","M600 241L378 331Q536 325 579 393Q425 408 259 549H605Z");
  b.paint("leaf","M600 365Q593 403 388 485Q501 460 601 469Z");
  for(const [x,y,s] of [[43,345,1.4],[119,340,.82],[172,334,.52],[528,350,.87],[581,375,1.43],[477,335,.63]] as const) {
    const t: Placement=[x,y,0,s];
    b.paint("indigo","M-3 0L-8 -29Q-65 -41 -23 -125L0 -219Q66 -43 9 -29L5 0Z",t);
    b.pen("M0 -26L-6 -127M0 -58l-22 -18M-5 -97l16 -16M-6 -122l-9 -8",2,t,shimmer);
  }
  for(let i=0;i<3;i++) b.pen("M-21 1Q-7 -4 0 7Q6 -5 19 -4",2.6,[232+56*i,192-(i%2)*26,i*9-17,1-i*.14]);
  for(let i=0;i<7;i++) b.detail(oval(311+(i%2)*24,296+i*11,16+i*5,2.7),shimmer);
  meadow(b);
}

// An illuminated border around each illustration. Texture and small gold marks
// are decorative. Each broad lozenge can also be painted independently.
export const margin = 36;
export const side = 600+margin*2;
function illuminate(b: Plate, day: number, labels: number[][]) {
  const themes: Ink[][] = [
    ["amber","linen","gold","aqua"], ["teal","aqua","linen","blue"],
    ["rose","leaf","gold","pine"], ["gold","amber","peach","blue"],
    ["aqua","teal","linen","rose"], ["amber","leaf","ochre","gold"],
    ["peach","gold","rose","aqua"],
  ];
  const colors = themes[day]!;
  for (const t of [[0,0,0],[600,0,90],[600,600,180],[0,600,270]] as Placement[]) {
    b.detail("M-36 -36H636V0H-36Z","#242544",t);
  }
  for (const t of [[0,0,0],[600,0,90],[600,600,180],[0,600,270]] as Placement[]) {
    const [ox,oy,degrees] = t;
    const angle = degrees! * Math.PI/180;
    const mark = (x: number) => labels.push([Math.round(ox+x*Math.cos(angle)+18*Math.sin(angle)),Math.round(oy+x*Math.sin(angle)-18*Math.cos(angle))]);
    b.pen("M-33 -33H633M0 -3H600",1.6,t,"#e6b867");
    for(let i=0;i<9;i++) {
      const x=(i+.5)*600/9;
      mark(x);
      b.paint(cycle(colors,Math.abs(i-4)),"M"+(x-27)+" -18q27 -27 54 0q-27 27 -54 0Z",t);
      b.pen("M"+(x-21)+" -18q21 -16 42 0",1.3,t,shimmer);
      b.detail(oval(x-33,-18,3.1),"#efbe62",t);
      b.detail(oval(x,-18,2.4),"#25263d",t);
    }
    mark(-18);
    b.paint("gold","M-33 -18L-18 -34L-2 -18L-18 -2Z",t);
    b.detail("M-27 -18L-18 -27L-9 -18L-18 -9Z","#793939",t);
    b.detail(oval(-18,-18,4),shimmer,t);
  }
}

// Label anchors fall inside the visible part of each field, in paint order.
// They double as tap targets, even on the narrow petals and reflections.
export const creationScenes = [
  { id: "1", title: "First light", reference: "Genesis 1:1–5", draw: firstLight, labels: [
    [18,249],[18,203],[23,152],[21,80],[56,24],[127,23],[188,24],[244,24],[298,24],
    [360,24],[434,24],[530,27],[573,96],[573,182],[580,244],[139,258],[163,235],[189,215],
    [221,212],[254,214],[285,225],[308,248],[230,279],[109,326],[327,353],[460,425],[576,448],
    [119,484],[25,505],[409,554],[25,581],[527,373],[513,326],[66,443],[48,390],[356,499],
    [331,436],[522,575],[504,526],[172,580],[149,533],[236,318],[238,349],[199,381],[255,413],
    [220,446],[225,477],[238,511]
  ] },
  { id: "2", title: "Sky and waters", reference: "Genesis 1:6–8", draw: waters, labels: [
    [277,29],[559,66],[141,170],[217,249],[563,248],[183,358],[504,362],[168,28],[139,81],
    [433,29],[407,75],[571,126],[544,172],[82,179],[60,218],[310,131],[282,180],[33,271],
    [86,301],[139,330],[192,272],[245,302],[298,331],[350,274],[404,303],[457,332],[509,275],
    [563,304],[415,405],[579,447],[364,468],[576,527],[68,547],[22,584],[79,485],[58,439],
    [281,515],[260,469],[500,488],[462,439],[168,576],[147,520],[406,576],[384,521]
  ] },
  { id: "3", title: "The fruit tree", reference: "Genesis 1:9–13", draw: garden, labels: [
    [53,52],[101,377],[411,429],[137,476],[339,42],[297,456],[61,191],[116,202],[163,162],
    [162,108],[223,146],[191,70],[286,51],[357,111],[376,183],[486,116],[440,162],[524,196],
    [475,280],[439,269],[178,282],[72,252],[114,150],[210,101],[146,251],[268,194],[391,84],
    [482,166],[403,245],[515,265],[136,527],[19,571],[73,588],[110,575],[185,506],[207,596],
    [248,562],[285,548],[343,553],[373,557],[481,590],[554,500],[576,591],[73,496],[99,512],
    [98,542],[75,557],[49,541],[47,512],[73,527],[189,536],[212,551],[219,575],[184,589],
    [163,577],[166,551],[189,564],[440,499],[474,519],[473,557],[441,578],[410,556],[406,519],
    [440,538],[552,524],[577,539],[578,567],[554,581],[529,566],[527,538],[553,553]
  ] },
  { id: "4", title: "Sun, moon and stars", reference: "Genesis 1:14–19", draw: heavens, labels: [
    [427,391],[285,114],[232,27],[55,55],[149,142],[187,151],[216,171],[236,201],[241,235],
    [236,272],[216,302],[186,321],[152,327],[115,322],[86,302],[67,272],[61,238],[65,201],
    [85,171],[115,152],[150,166],[132,190],[151,205],[177,210],[177,234],[178,263],[154,263],
    [129,259],[119,237],[129,215],[151,237],[530,183],[399,185],[284,50],[379,64],[520,47],
    [492,150],[308,286],[387,329],[559,304],[486,357],[100,423],[498,475],[107,497],[295,531],
    [107,565],[25,586]
  ] },
  { id: "5", title: "Sea and sky come alive", reference: "Genesis 1:20–23", draw: sea, labels: [
    [206,176],[113,38],[92,76],[488,20],[464,58],[336,82],[315,123],[529,151],[501,173],
    [115,151],[98,176],[373,231],[19,324],[68,375],[555,478],[43,524],[48,572],[61,289],
    [399,317],[259,403],[452,397],[327,399],[67,426],[153,468],[240,508],[331,438],[417,480],
    [502,515],[23,380],[100,417],[568,417],[21,586],[71,589],[98,562],[160,592],[187,576],
    [263,547],[273,586],[323,589],[350,562],[412,592],[439,576],[515,547],[525,586],[585,583]
  ] },
  { id: "6", title: "Creatures of the land", reference: "Genesis 1:24–31", draw: land, labels: [
    [554,45],[276,36],[166,216],[58,293],[366,374],[181,436],[440,264],[505,210],[566,259],
    [19,482],[270,412],[118,433],[155,337],[157,403],[66,404],[224,398],[29,317],[297,108],
    [254,123],[243,159],[359,158],[305,192],[339,217],[512,476],[421,479],[444,431],[448,471],
    [392,471],[485,467],[370,419],[528,296],[500,299],[493,325],[563,328],[534,344],[553,361],
    [53,28],[54,74],[49,117],[48,162],[45,208],[136,527],[19,571],[73,588],[110,575],
    [185,506],[207,596],[248,562],[285,548],[343,553],[373,557],[481,590],[554,500],[576,591],
    [73,496],[99,512],[98,542],[75,557],[49,541],[47,512],[73,527],[189,536],[212,551],
    [219,575],[184,589],[163,577],[166,551],[189,564],[440,499],[474,519],[473,557],[442,575],
    [410,556],[406,519],[440,538],[552,524],[577,539],[578,567],[554,581],[529,566],[527,538],
    [553,553]
  ] },
  { id: "7", title: "A day of rest", reference: "Genesis 2:1–3", draw: rest, labels: [
    [164,40],[451,105],[301,116],[306,176],[202,209],[533,137],[100,192],[502,206],[445,255],
    [210,295],[457,357],[331,363],[393,412],[288,462],[132,502],[55,440],[26,371],[509,489],
    [573,439],[45,230],[120,274],[173,291],[511,300],[566,273],[477,285],[136,527],[19,571],
    [73,588],[111,576],[185,506],[207,596],[248,562],[285,548],[343,553],[373,557],[481,590],
    [554,500],[576,591],[73,496],[99,512],[98,542],[75,557],[49,541],[47,512],[73,527],
    [189,536],[212,551],[219,575],[184,589],[163,577],[166,551],[189,564],[440,499],[474,519],
    [473,557],[441,578],[410,556],[406,519],[440,538],[552,524],[577,539],[578,567],[554,581],
    [529,566],[527,538],[553,553]
  ] },
].map(({id,title,reference,draw,labels})=>{
  const caption={id,title,reference,label:"Day "+id};
  return {...caption,make(){
    const plate=new Plate();
    const centers=labels.slice();
    draw(plate);
    illuminate(plate,Number(id)-1,centers);
    return {...caption,labels:centers,pattern:plate.pattern,layers:plate.layers};
  }};
});
type Swatch = {name: string; hex: string};

// The catalog identifies a picture. Its artwork supplies the ordered paint
// targets and one drawing source. Region order is part of the save format.
export type Caption = { id:string; title:string; label:string; reference:string };
type Targets = {
  labels:number[][];
  pattern:Ink[];
  markers?: { scales:number[]; anchors?:Record<number,[number,number,number][]> };
  maxZoom?:number;
};
type VectorArt = {
  layers:Layer[];
  palette?:Record<keyof typeof pigments, Swatch>;
  paper?:boolean;
  engraving?:never;
};
type MappedArt = {
  engraving:{
    width:number; original:string; thumbnail:string; map:string; inks:Ink[]; palette:Record<Ink,Swatch>;
    glass?: {texture:string; muted?:number[]};
    outline?:string;
    freeAreas?:number[][];
    splitFrom?:number[];
  };
  layers?:never;
  paper?:never;
};
export type Artwork = Targets & (VectorArt | MappedArt);
export type Scene = Caption & Artwork;

export function paletteFor(scene: Scene) {
  return scene.engraving?.inks ?? inks;
}

export function swatch(scene: Scene, ink: Ink) {
  if (scene.engraving) return scene.engraving.palette[ink];
  const slot = ink as keyof typeof pigments;
  return scene.palette?.[slot] ?? {name:slot, hex:pigments[slot]};
}
