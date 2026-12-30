import { useId, type ReactNode } from "react";
import { ObjectArt, type IllustratedObject } from "./SatchelArt";
import type { Illustration } from "./shuffleRound";

const teal = "#149991", red = "#d95145", plum = "#865096", blue = "#3778b0";
const gold = "#ffd054", ivory = "#fff4cd", ink = "#452e38";

type Setting = "valley" | "dunes" | "town" | "night" | "water" | "storm";
const skies = {
  valley: ["#58c8ec", "#fff6be", "#6bb996", "#b4d65a"],
  dunes: ["#70d6de", "#ffedb6", "#db8860", "#ffd779"],
  town: ["#ed8780", "#ffe6ab", "#c66f62", "#fbb768"],
  night: ["#302f69", "#9f86cc", "#484276", "#327982"],
  water: ["#6ed2e9", "#ffecbb", "#309dbd", "#176da0"],
  storm: ["#373860", "#a0c4d7", "#427da9", "#165583"],
};

function Sky({ place }: { place: Setting }) {
  const id = useId();
  const [top, light, far, near] = skies[place];
  const night = place === "night", wet = place === "storm" || place === "water";
  return <>
    <defs><linearGradient id={id} x2="0" y2="1">
      <stop stopColor={top}/><stop offset=".73" stopColor={light}/>
    </linearGradient></defs>
    <rect width="180" height="108" fill={"url(#" + id + ")"}/>
    {night ? <g fill="#fff0be">
      <path d="M22 9a13 13 0 1 0 15 17Q19 30 22 9"/>
      <path d="m129 7 2 5 5 2-5 1-2 6-2-6-5-1 5-2zM56 20l2 4 4 2-4 1-2 4-1-4-4-1 4-2Z"/>
      <path d="M15 44h1m30-31h1m56 14h1m54 14h1m8-29h1M84 8h1" stroke={ivory} strokeWidth="3"/>
    </g> : place !== "storm" && <>
      <circle cx="142" cy="29" r="24" fill="#ffef9a" opacity=".42"/>
      <circle cx="142" cy="29" r="17" fill="#fffaaf"/>
      <path fill="white" opacity=".82" d="M-4 28q9-11 18-6 12-19 27 0 14-4 19 6ZM112 42q6-9 16-7 13-12 25 1h9l8 6Z"/>
    </>}
    <path fill={far} d={wet ? "M0 60q22 8 45 0t45 0t45 0t45 0v48H0Z" : "m0 40 54 24 58-24 38 20 30-16v64H0Z"}/>
    {place === "town" && <g fill="#a75257">
      <path d="M0 71V35h11V22h9v13h25v19h15v18H0Zm120 1V49h10V26h22v20h9V31h19v41Z"/>
      <path stroke="#ffda7f" strokeWidth="5" d="M7 44v6m12-6v6m12-6v6m108-17v6m32-2v7"/>
    </g>}
    <path fill={near} d={wet ? "M0 80q22-10 45 0t45 0t45 0t45 0v28H0Z" : "M0 69Q42 57 83 72t97-6v42H0Z"}/>
    {wet ? <path fill="none" stroke="#85e2ef" strokeWidth="3" d="M0 88q16-8 32 0t32 0m63 6q14 7 28 0t28 0M90 72h16M7 71h9M69 99h10"/> :
      <path fill="#fff4bc" opacity=".4" d="M0 98q64-18 101-16 53 4 79-3v29H0Z"/>}
  </>;
}

function picture(place: Setting, ...layers: ReactNode[]) {
  return <><Sky place={place}/>{layers.map((layer, i) => <g key={i}>{layer}</g>)}</>;
}

function prop(item: IllustratedObject, x: number, y: number, width: number) {
  return <g transform={"translate(" + x + " " + y + ") scale(" + width / 100 + ")"}><ObjectArt item={item}/></g>;
}

function sparkle(x: number, y: number, r = 1) {
  return <path transform={"translate("+x+" "+y+") scale("+r+")"} fill="#fffbb2" stroke="#ffbe41" strokeWidth="1.4"
    d="M0-24Q2-3 15 0 2 2 0 23-3 2-16 0-2-2 0-24Z"/>;
}

function rays(x: number) {
  return <g fill="#fff8b5">
    <path opacity=".6" d={"M"+x+" 0h24l27 104h-95Z"}/>
    <path opacity=".6" d={"M"+(x+8)+" 0h9l-25 100h-21Z"}/>
    {sparkle(x+9, 22, .88)}{sparkle(x+27, 35, .37)}
  </g>;
}

function tree(x: number, size = 1) {
  return <g transform={"translate("+x+" 91) scale("+size+")"}>
    <path d="M-10 4Q-3-24-7-40l-15-14 21 8 17-16L6-37Q2-16 11 4Z" fill="#844839"/>
    <path fill="#146962" d="M-26-41Q-49-50-30-70q-5-15 12-18 14-18 34 0 20-2 19 19 16 19-6 26-17 14-27 3-13 12-28-1"/>
    <path fill="#51a849" d="M-35-60q-2-24 21-25 17-22 37 2 14 8 5 19-11 10-23 3-14 14-22 2-7 6-18-1"/>
    <path stroke="#bddd50" strokeWidth="5" fill="none" d="M-23-72l7-4m9-7 7-2m9 10 6 3M-4-56l6-2"/>
    <path stroke="#ff8143" strokeWidth="8" d="M-18-62v1m29 11v1m13-13v1m-22-9v1"/>
  </g>;
}

function brush(x: number) {
  return <g transform={"translate("+x+" 104)"}>
    <path fill="#127663" d="M-37 8q-4-17 9-18-18-29 12-24 11-30 24-5 26-20 22 7 20 2 5 18 13 3 8 22Z"/>
    <path fill="#57b755" d="M-28-3q-20-20 6-21 0-15 15-5Q7-44 15-25q26-10 18 11L11-9Z"/>
    <path d="M-10-24l6 6m14-1 8-5M2-8l8-4" stroke="#deec69" strokeWidth="4"/>
  </g>;
}

type Look = "young" | "beard" | "elder" | "king" | "veil" | "angel" | "guard";
function person(x: number, coat: string, look: Look = "beard", size = 1, base = 96, left = false) {
  const hair = look === "elder" ? "#f4e2c3" : ink;
  const bearded = look === "beard" || look === "elder" || look === "king";
  return <g transform={"translate("+x+" "+base+") scale("+(left?-size:size)+" "+size+")"}>
    <ellipse rx="25" ry="4" fill="#50252a" opacity=".22"/>
    {look === "angel" && <path fill="white" stroke="#f9da76" strokeWidth="2" d="M0-18Q-36-6-42-64L0-41l42-23Q34-7 0-18"/>}
    <path fill={coat} stroke="#542f38" strokeWidth="2.4" d="M-20 0l5-36q12-17 27-6L20 0Z"/>
    <path fill="#fff" opacity=".45" d="m-13-36 7-3-2 34-9 1Z"/>
    <path stroke={gold} strokeWidth="5" d="M-13-22h26"/>
    <path stroke={coat} strokeWidth="11" d="m9-38 10 9 7-8" fill="none"/>
    <circle cx="27" cy="-38" r="5.4" fill="#ab5939"/>
    <path fill={hair} d="M-19-33q-9-43 18-44t22 42Z"/>
    {look === "veil" && <path fill="#ffedcd" d="M-25-23q-3-60 25-58 23-1 25 40l-11-23Z"/>}
    <rect x="-15" y="-70" width="35" height="34" rx="16" fill="#dd8b52"/>
    <path fill={hair} d="M-18-52q-5-21 12-24 20-4 26 17L6-67q-4 7-24 15"/>
    {bearded && <path fill={hair} d="M-15-54q11 19 33 5-1 19-14 20-18 0-19-25Z"/>}
    <path stroke="#3b2330" strokeWidth="4.4" d="M0-55v2m13-2v2"/>
    <path d="M4-45q3 2 6 0" fill="none" stroke={bearded?ivory:"#883e38"} strokeWidth="1.9"/>
    {look === "guard" ? <path fill="#7496ac" stroke={ink} strokeWidth="3" d="M-22-42v-20q0-20 21-20t23 20L-9-64l-2 22Z"/> :
      look === "king" ? <path fill={gold} stroke="#9f5122" strokeWidth="2.5" d="m-17-68-4-18 13 9 9-14 9 14 11-9-3 18Z"/> :
        <path fill="none" stroke={look === "veil"?coat:gold} strokeWidth="5" d="M-18-66q15-10 35-4"/>}
  </g>;
}
function crowd(x: number) {
  return <>{person(x-17,red,"beard",.58,85)}{person(x+15,plum,"elder",.64,90,true)}{person(x,teal,"young",.6,101)}</>;
}

function sheep(x: number, y: number, size = 1) {
  return <g transform={"translate("+x+" "+y+") scale("+size+")"}>
    <path stroke={ink} strokeWidth="5" d="M-10-9V0M8-9V0"/>
    <path fill={ivory} stroke="#a66136" strokeWidth="2" d="M-11-7q-12 1-9-12 0-10 9-8 8-13 17-3 13-4 12 13Q14-2-11-7Z"/>
    <path fill={ink} d="M10-24q-8-11 4-7 16-4 21 6l-8 2q2 16-10 13-9-3-7-14"/>
    <circle cx="21" cy="-23" r="2.1" fill={ivory}/>
  </g>;
}

function wheat(x: number, angle: number) {
  return <g transform={"translate("+x+" 94) rotate("+angle+")"}>
    <path stroke="#a25127" fill={gold} strokeWidth="2.5" d="M-16 0q14-34-5-58l14 9 6-16 9 16 12-9Q3-34 15 0Z"/>
    <path stroke="#fff5aa" strokeWidth="4" d="M-6-44l5 11 8-11M-2-21l-4 16m9-15L6-7"/>
    <path stroke={red} strokeWidth="7" d="M-11-27h22"/>
  </g>;
}

function lion(x: number, y: number) {
  return <g transform={"translate("+x+" "+y+")"}>
    <path fill="#ac4929" stroke="#73382f" strokeWidth="3" d="M-20-19q5-17 19-10 17-10 22 9 16 2 8 20 7 14-10 20-5 18-20 10-13 7-17-11-15-2-11-17-8-16 9-21"/>
    <path fill={gold} d="M-16-10q-9-15 6-9 11-4 20 0 16-5 6 10Q24 18 0 19-24 18-16-10"/>
    <ellipse cy="7" rx="12" ry="9" fill={ivory}/>
    <path stroke={ink} strokeWidth="4" d="M-8-6v2M8-6v2M-3 3h6L0 6Z"/>
  </g>;
}

function ark() {
  return <g stroke="#65382c" strokeWidth="3">
    <path d="M14 54h134l-21 27H36Z" fill="#ae5936"/>
    <path d="M23 61h115m-108 9h101" stroke="#ffad50"/>
    <path d="M43 54V33h76v21Z" fill="#ffd08a"/>
    <path d="M31 34 56 16h51l25 18Z" fill={red}/>
    <path d="M51 46v-3m15 3v-3m15 3v-3m15 3v-3m15 3v-3" strokeWidth="7"/>
  </g>;
}
function pyramid() {
  return <path d="M8 67 50 18l42 49Z" fill="#d68032" stroke="#f6b749" strokeWidth="3"/>;
}

function tableau(scene: Illustration) {
  switch (scene) {
    case "garden": return picture("valley", rays(63), tree(19), tree(153,.85), person(87,teal,"young",.78), brush(34), brush(151));
    case "eve": return picture("valley", tree(139), rays(92), person(53,teal,"young",.87), person(108,red,"veil",.9,96,true), brush(15), brush(168));
    case "fruit": return picture("valley", tree(56), person(142,red,"veil",.94,97,true),
      <path fill="none" stroke="#16694e" strokeWidth="11" d="M27 86q53-5 37-24T87 44"/>,
      <ellipse cx="90" cy="43" rx="14" ry="9" fill="#518739"/>, <circle cx="95" cy="40" r="2.6" fill={ivory}/>,
      <circle cx="110" cy="59" r="9" fill={red} stroke="#9c362f" strokeWidth="2"/>, brush(8));
    case "hide": return picture("valley", tree(17), tree(161), person(72,teal,"young",.84), person(113,red,"veil",.82,97,true),
      brush(23),brush(73),brush(119),brush(156));
    case "east": return picture("dunes", tree(14),tree(58,.7),brush(20),sparkle(67,42),person(102,red,"veil",.78),person(146,teal,"young",.85));
    case "call": return picture("valley", tree(164), rays(56), person(111,teal,"elder",1,97,true), brush(12),brush(158));
    case "build": return picture("dunes", ark(), person(138,teal,"elder",.86,98,true),
      <path fill="#eba247" stroke="#6c382d" strokeWidth="3" d="M14 84h84v9H14Zm10 10h74v8H24Zm81-55 11 27 6-2-10-28Z"/>,
      <path stroke={ink} strokeWidth="9" d="m98 43 20-9"/>);
    case "enter": return picture("valley", ark(), <path fill={ink} d="M96 79V61h23v18Z"/>,
      <path fill="#f9c277" d="M96 77h22l-33 26H48Z"/>,person(135,teal,"elder",.77,98,true),sheep(26,99,.9),sheep(67,90,.8));
    case "flood": return picture("storm", ark(),
      <path stroke="#afdcf6" strokeWidth="2.5" strokeDasharray="7 12" d="M32-2 0 77M70-2 31 95M112-2 76 85M151-2l-32 86M181 7l-30 80"/>,
      <path fill="#2c9ac4" stroke="#acedea" strokeWidth="4" d="M-3 75q15 13 31 0t31 0t31 0t31 0t31 0t31 0v36H-3Z"/>,
      <path stroke="#94deef" strokeWidth="4" d="M27 94h30m40 1h14m29-7h15"/>);
    case "dove": return picture("water", prop("Dove",23,-1,108),prop("Olive leaf",116,14,39),sparkle(45,83,.42));
    case "bow": return picture("valley",
      ["#e95648","#ff8c36","#ffde4f","#64b954","#39abc6","#606ac7","#985aba"].map((color,i)=>
        <circle key={color} cx="90" cy="89" r={79-i*6} fill="none" stroke={color} strokeWidth="6.6" clipPath="inset(0 0 21% 0)"/>),
      person(90,teal,"elder",.68,99),sheep(43,94,.84),sheep(129,97,.86),brush(2),brush(180));
    case "bless": return picture("dunes",person(60,plum,"elder"),person(111,teal,"young",.72,99,true),sparkle(94,28,.56));
    case "flee": return picture("town",person(29,red,"beard",.59,78),person(120,teal,"young"),prop("Staff",52,27,71));
    case "sheep": return picture("valley",tree(13),person(86,teal),prop("Staff",87,9,82),sheep(26,99),sheep(139,95,.87));
    case "wrestle": return picture("night",tree(172,.72),person(62,teal),person(117,ivory,"beard",1,97,true),
      <path stroke="#d88649" strokeWidth="9" d="m73 55 31 8M76 67l28-13"/>);
    case "hug": return picture("valley",tree(24),person(75,teal),person(105,red,"beard",1,96,true),
      <path stroke={red} strokeWidth="10" d="M110 64Q72 74 61 60"/>,brush(162));
    case "dream": return picture("night",rays(80),wheat(91,0),wheat(26,40),wheat(155,-40));
    case "pit": return picture("dunes",crowd(143),<ellipse cx="65" cy="81" rx="53" ry="17" fill={ink} stroke="#a55035" strokeWidth="6"/>,
      person(65,ivory,"young",.65,91),<path fill="#e5a552" d="M10 82q50 23 110 0l-16 26H20Z"/>,
      <path fill={teal} stroke={red} strokeWidth="5" d="m113 85 20-7 23 8-6 15h-37Z"/>);
    case "egypt": return picture("dunes",pyramid(),person(133,plum,"beard",.97,94,true),person(89,ivory,"young",.78,99,true),prop("Coin",16,52,54));
    case "rule": return picture("town",person(54,blue,"beard"),person(129,plum,"king",.92,96,true),wheat(88,0));
    case "grain": return picture("dunes",pyramid(),crowd(43),wheat(92,8),person(139,blue,"beard",1,96,true));
    case "reveal": return picture("town",crowd(48),person(104,blue,"beard",1,96,true),person(147,red,"beard",.8,94,true),sparkle(75,28,.55));
    case "bush": return picture("dunes",rays(46),brush(54),
      <path fill="#ef5724" stroke="#a63327" strokeWidth="2" d="M51 83Q13 71 34 31l10 17Q56 28 53 6q22 10 18 44l12-22q14 48-17 55Z"/>,
      <path fill="#ffef62" d="M50 76q-15-9-6-20l8 6 11-23q21 39-13 37"/>,person(133,red,"elder",.97,97,true));
    case "refuse": return picture("dunes",pyramid(),person(61,red,"elder"),person(133,plum,"king",.95,98,true),
      <path stroke={ink} strokeWidth="5" d="M90 34v61"/>);
    case "plagues": return picture("dunes",pyramid(),
      [27,89,146].map((x,i)=><g key={x} transform={"translate("+x+" "+(i===1?82:62)+")"}>
        <ellipse rx="24" ry="15" fill="#469840" stroke="#186455" strokeWidth="3"/>
        {[-12,12].map(k=><g key={k}><circle cx={k} cy="-13" r="10" fill="white" stroke="#328139" strokeWidth="4"/>
          <circle cx={k} cy="-13" r="4" fill={ink}/></g>)}
        <path stroke={ink} strokeWidth="3" d="M-5 5H5"/>
      </g>));
    case "depart": return picture("dunes",pyramid(),crowd(61),person(119,red,"elder"),prop("Staff",102,17,75));
    case "chase": return picture("dunes",pyramid(),person(41,plum,"king",.8,81),person(87,blue,"guard"),
      <path fill="#ae512b" stroke="#663333" strokeWidth="4" d="M10 59h98L91 81H28Z"/>,
      [40,80].map(x=><circle key={x} cx={x} cy="86" r="14" fill="#ec9c42" stroke={ink} strokeWidth="6"/>),
      person(154,blue,"guard",.9));
    case "sea": return picture("dunes",person(90,red,"elder",.83,98),prop("Staff",79,35,61),
      [-1,1].map(d=><g key={d} transform={"translate(90 0) scale("+d+" 1)"}>
        <path fill="#1d91b4" stroke="#acf9fa" strokeWidth="5" d="M94 111H42Q18 16 53 12q22-1 14 25l30-15Z"/>
        <path stroke="#7de0e9" strokeWidth="5" fill="none" d="M59 92Q44 75 49 47m23 33-3-19"/>
      </g>));
    case "calf": return picture("dunes", <path fill="#9e5547" d="M18 69 65 6l53 63Z"/>,crowd(33),
      <path fill={gold} stroke="#984715" strokeWidth="3" d="M76 69h87v18H76Zm11-3V34h50v32h-9V53H98v13Zm41-36-9-14 15 6h16l12-6-8 14v14q-15 11-26 0Z"/>,
      <path stroke={ink} strokeWidth="4" d="M135 32h1m10 0h1"/>);
    case "oil": return picture("valley", person(43,plum,"elder"),person(103,teal,"young",.68,99,true),sheep(144,99),
      <path fill="#c88537" stroke={ink} strokeWidth="3" d="M66 13q2 27 32 17l-4-12Q80 23 66 13Z"/>,
      <path stroke={gold} strokeWidth="4" d="M99 27l2 9"/>);
    case "sling": return picture("valley",person(146,ink,"guard",1.1,99,true),person(32,teal,"young",.78),prop("Sling",43,5,75));
    case "spear": return picture("town",person(45,plum,"king",.96),prop("Harp",111,47,63),
      <path stroke={ink} strokeWidth="5" d="m58 69 76-36"/>,<path fill="#8f9ea9" stroke={ink} strokeWidth="2" d="m121 28 32-5-22 20Z"/>);
    case "king": return picture("town",rays(78),crowd(29),crowd(149),person(91,teal,"king",.94,102));
    case "order": return picture("town",person(41,teal,"king",.93),prop("Letter",55,18,92),person(154,blue,"guard",.79,98,true));
    case "nathan": return picture("town",person(53,red,"elder"),person(123,teal,"king",.87,96,true),sheep(84,99,.62));
    case "law": return picture("town",person(135,plum,"king",.96,97,true),prop("Letter",8,8,102));
    case "pray": return picture("night",rays(75),person(98,blue,"beard",.78,93,true),
      <path fill="#7b4350" d="M0 0h180v12H0Zm0 0h30v108H0Zm150 0h30v108h-30ZM0 85h180v23H0Z"/>,
      <path stroke="#db8867" strokeWidth="5" d="M22 10v74m136 0V10M10 94h160"/>);
    case "den": return picture("night",<path fill="#36233e" d="M0 108Q7 10 93 9q71 5 87 99Z"/>,
      person(92,blue,"beard",.88,99),lion(40,69),lion(145,73));
    case "angel": return picture("night",rays(80),person(90,ivory,"angel",.95,87),lion(39,75),lion(140,75));
    case "praise": return picture("town",rays(86),person(48,plum,"king"),crowd(131));
    case "mary": return picture("valley",rays(43),person(50,ivory,"angel",.95),person(130,blue,"veil",.88,98,true),brush(176));
    case "manger": return picture("night",sparkle(92,25),person(34,blue,"veil",.9),person(146,teal,"beard",.92,97,true),
      <path stroke="#944025" strokeWidth="8" d="m68 73 40 27m0-27-40 27"/>,
      <ellipse fill={ivory} cx="93" cy="66" rx="25" ry="11"/>,<circle cx="75" cy="60" r="10" fill="#db8e58"/>,
      <path fill="#b65c2d" stroke="#ffca68" strokeWidth="5" d="M52 68h75l-14 16H66Z"/>);
    case "visit": return picture("night",person(51,red,"elder",.92),prop("Staff",47,19,79),sheep(117,99),sparkle(125,31,1.15));
    case "gifts": return picture("night",sparkle(89,24),person(46,plum,"elder",.9),person(139,teal,"beard",.93,98,true),
      <path fill="#b45038" stroke={gold} strokeWidth="4" d="M70 62q20-23 40 0v24H70Zm0 3h40M90 59v15"/>);
    case "escape": return picture("night",pyramid(),person(103,blue,"veil",.75,93,true),person(142,teal,"beard",.91,102,true));
    case "home": return picture("town",tree(16),person(56,blue,"veil",.85),person(132,teal,"beard",.94,96,true),person(92,ivory,"young",.53,102));
    case "supper": return picture("night",crowd(35),crowd(145),person(90,ivory),
      <path fill="#ac4934" stroke="#ffcb7b" strokeWidth="4" d="M5 68h170v36H5Z"/>,
      <ellipse fill="#ffcf71" cx="66" cy="70" rx="23" ry="11"/>,
      <path fill={gold} d="M107 53h25q0 16-10 16v7l8 4h-21l8-4v-7q-10 0-10-16"/>);
    case "gethsemane": return picture("night",tree(36),tree(156,.82),person(89,ivory,"beard",.8),brush(17),brush(156));
    case "arrest": return picture("night",tree(9),person(44,red),person(93,ivory,"beard",.93,98,true),person(146,blue,"guard",.97,95,true),
      <path stroke="#af6238" strokeWidth="5" d="M121 31v53"/>,<path fill={gold} d="M122 36q-14-6-2-30 20 18 2 30"/>);
    case "trial": return picture("town",crowd(38),person(130,plum,"guard"),
      <path fill="#ffda97" stroke="#ae623f" strokeWidth="4" d="M8 8h164v10H8Zm0 10h14v77H8Zm150 0h14v77h-14Z"/>,
      <path fill={red} d="m74 80 9-23 16 13 11 29H59Z"/>, <ellipse cx="84" cy="71" rx="19" ry="8" fill="none" stroke={ink} strokeDasharray="7 2" strokeWidth="6"/>);
    case "cross": return picture("night",<path fill="#342940" d="M0 92q76-47 180-8v24H0Z"/>,
      <path stroke="#441d32" strokeWidth="10" d="M70 12v70M42 34h56"/>,<path stroke="#441d32" strokeWidth="6" d="M18 49v38M4 61h28m89-13v35m-14-24h28"/>);
    case "risen": return picture("valley",rays(60),<path fill="#966653" d="M14 93Q13 24 73 23q59 3 60 70Z"/>,
      <path fill="#fff9b3" d="M48 93V68q0-28 26-28t26 28v25Z"/>,<circle cx="130" cy="67" r="32" fill="#cca180" stroke="#855744" strokeWidth="5"/>,
      sparkle(74,49),brush(8),brush(178));
    case "heaven": return picture("valley",rays(79),person(90,ivory,"beard",.72,65),crowd(33),crowd(148),
      <path fill="#fffdf2" d="M41 60q1-12 20-10 13-17 30-2 22-12 29 5 11-2 17 9-45 14-96-2"/>);
    case "prison": return picture("town",person(45,plum),person(130,red,"beard",.84,89,true),
      <path stroke="#3f3648" strokeWidth="7" d="M91 12h80v84H91Zm15 0v84m17-84v84m17-84v84m16-84v84"/>);
    case "road": return picture("dunes",rays(77),sparkle(85,42,1.32),person(129,plum,"beard",.72,99,true),brush(9));
    case "lead": return picture("town",person(58,plum),person(114,teal,"beard",.95,95,true),
      <path stroke="#d78b55" strokeWidth="9" d="M71 62h31"/>);
    case "sight": return picture("town",rays(88),person(64,teal,"elder"),person(108,plum,"beard",.79,98,true),sparkle(93,51,.67));
    case "preach": return picture("town",person(56,plum),crowd(133),prop("Letter",60,36,53));
    case "cyprus": return picture("water",prop("Ship",34,-4,118));
    case "travel": return picture("town",person(60,plum),person(118,teal,"elder",.91),prop("Staff",97,26,72),brush(7),brush(173));
  }
}

export function StoryArt({ scene }: { scene: Illustration }) {
  return <svg className="story-art" viewBox="0 0 180 108" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
    {tableau(scene)}
  </svg>;
}

export function ShuffleCover() {
  return <span className="story-cover" aria-hidden="true">
    <StoryArt scene="bow" /><StoryArt scene="den" /><StoryArt scene="dove" />
  </span>;
}
