import { useId } from "react";
import { CreatureArt } from "./CreationArt";
import type { Picture } from "./creationDays";
import type { Creature } from "./homesRound";

function Person({ longHair }: { longHair: boolean }) {
  return <g transform={longHair ? "translate(241 163)" : "translate(193 156)"} strokeLinecap="round">
    <path d="M-8 50v19h-5M8 50v19h5" stroke="#814427" strokeWidth="8" fill="none"/>
    {longHair && <rect x="-22" y="-3" width="44" height="45" rx="14" fill="#392331"/>}
    <path d="M-10 26l-17 15M10 26l16 11" stroke="#be703f" strokeWidth="8" fill="none"/>
    <path d="M-13 21q13-8 26 0l9 13-6 3 4 22q-20 4-40 0l4-22-6-3Z" fill={longHair ? "#ed7360" : "#107984"}/>
    <path d="M-15 39q15 4 30 0" stroke="#ffe187" strokeWidth="5" fill="none"/>
    <circle r="21" fill="#402633"/>
    <circle cy="4" r="18" fill="#d98d55"/>
    <path d="M-20 1Q-3-1 4-10Q12-2 21-1Q19-22 0-22T-20 1" fill="#402633"/>
    <circle cx="-7" cy="6" r="2.4"/><circle cx="7" cy="6" r="2.4"/>
    <path d="M-4 12q4 5 8 0" stroke="#682e2b" strokeWidth="2.5" fill="none"/>
  </g>;
}

function Meadow({ pictures }: { pictures: ReadonlySet<Picture> }) {
  const grass = pictures.has("grass");
  return <>
    <path fill="#42969b" d="M0 146L94 91L152 140L230 86L349 158L450 113L500 135V175H0Z"/>
    <path fill="#e7f6dc" d="M193 112L230 86L272 112L241 104L230 113L220 105Z"/>
    <path fill={grass ? "#62b274" : "#b67a46"} d="M0 137Q70 94 184 145Q300 108 380 161H0Z"/>
    <path fill="#ffe194" d="M0 145Q95 165 268 160T316 181Q221 192 369 299L369 310H0Z"/>
    <path fill={grass ? "#a1d950" : "#da9d62"} d="M0 132Q86 160 253 156T291 178Q208 195 353 300H0Z"/>
    <path fill={grass ? "#6cb948" : "#b77142"} d="M0 208Q154 180 298 249L353 300H0Z"/>
    {pictures.has("tree") && <g className="genesis-new">
      <ellipse fill="#3c934d" cx="89" cy="180" rx="61" ry="9"/>
      <path d="M70 181Q91 137 48 111L56 103L80 123L85 78H95L96 134L133 105L139 113Q91 145 109 181Z" fill="#96522e"/>
      <path fill="#217b58" d="M54 130C9 141-11 84 29 70Q26 42 58 40C74 1 134 16 133 57C175 59 179 102 148 115Q134 141 99 120Q67 144 54 130"/>
      <path fill="#47aa44" d="M22 103Q-2 74 34 66Q30 42 61 39C81 5 134 20 127 58Q156 51 160 84T125 104Q89 127 65 103Q39 122 22 103"/>
      <path fill="#89cd43" d="M38 67Q31 44 63 41Q84 9 110 32Q118 64 89 60Q68 92 38 67"/>
      {[[33,86],[65,54],[104,78],[134,97],[88,105]].map(([x,y]) =>
        <g key={x} transform={"translate("+x+" "+y+")"}>
          <path d="M0 0q-3-14 10-14" stroke="#24663d" strokeWidth="4" fill="none"/>
          <circle r="9" fill="#f75338"/><circle cx="-3" cy="-3" r="3" fill="#ffbf73"/>
        </g>)}
    </g>}
    {pictures.has("plants") && <g className="genesis-new">
      <path fill="#25875b" d="M0 245Q35 222 64 270Q112 240 139 291Q160 267 190 300H0Z"/>
      {[[22,249],[69,272],[102,257],[135,282],[281,270],[307,289],[163,210]].map(([x,y],i) =>
        <g key={x} transform={"translate("+x+" "+y+")"}>
          <path d="M0 16V0" stroke="#217b58" strokeWidth="4"/>
          {[0,60,120].map(angle => <ellipse key={angle} rx="4" ry="11" transform={"rotate("+angle+")"} fill={i%2 ? "#fff9cf" : "#ff9659"}/>)}
          <circle r="4" fill="#ffc83a"/>
        </g>)}
    </g>}
  </>;
}

export function CreationScene({ pictures, daylight }: {
  pictures: ReadonlySet<Picture>; daylight: boolean;
}) {
  const id = useId();
  if (!pictures.has("light")) return <span className="genesis-art genesis-dark" aria-hidden="true"/>;

  const dawn = !pictures.has("sky");
  const setting = pictures.has("rest");
  const moon = pictures.has("moon") && !daylight;
  const sea = dawn ? 170 : 151;
  const paint = (name: string) => "url(#" + id + name + ")";
  const animals: [Creature, number, number, number][] = [];
  if (pictures.has("seaLife")) animals.push(["Striped fish", 356, 191, 80]);
  if (pictures.has("birds")) animals.push(["Bluebird", 179, 52, 80]);
  if (pictures.has("many")) {
    animals.push(["Dolphin", 448, 202, 93], ["Spotted fish", 392, 262, 79],
      ["Parrot", 287, 77, 78], ["Dove", 238, 26, 50]);
  }
  if (pictures.has("animals")) {
    animals.push(["Lion", 55, 220, 85], ["Elephant", 137, 246, 90], ["Rabbit", 226, 265, 59]);
  }

  return <span className="genesis-art" data-rest={setting} aria-hidden="true">
    <svg viewBox="0 0 500 300" className="genesis-new">
      <defs>
        <linearGradient id={id+"sky"} x2="0" y2="1">
          <stop stopColor={setting ? "#674387" : dawn ? "#ff9d4a" : "#2ca6e4"}/>
          <stop offset=".48" stopColor={setting ? "#ffb058" : dawn ? "#fff495" : "#aff3ff"}/>
          <stop offset=".58" stopColor="#fffdde"/>
        </linearGradient>
        <linearGradient id={id+"sea"} x2="0" y2="1">
          <stop stopColor={setting ? "#ea9080" : "#5ce0dc"}/><stop offset="1" stopColor="#006591"/>
        </linearGradient>
        <linearGradient id={id+"shade"} x1="0" y1="0" x2="1" y2=".25">
          <stop stopColor="#130f45"/><stop offset=".36" stopColor="#372778"/><stop offset=".6" stopColor="#50439b" stopOpacity="0"/>
        </linearGradient>
        <radialGradient id={id+"glow"}>
          <stop stopColor="white"/><stop offset=".41" stopColor="#fffbb8"/><stop offset="1" stopColor="#ffef8e" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <rect width="500" height="300" fill={paint("sky")}/>
      {dawn && <>
        <circle cx="331" cy="164" r="174" fill={paint("glow")}/>
        <path fill="#ffffde" opacity=".55" d="M331 171L-80 6H44ZM331 171L130 0H190ZM331 171L277 0H303ZM331 171L381 0H448ZM331 171L500 40V85ZM331 171L500 136V157Z"/>
      </>}
      {pictures.has("sun") && <g transform={setting ? "translate(397 140)" : "translate(392 67)"}>
        <circle r="98" fill={paint("glow")}/>
        {Array.from({length:12},(_,i)=><path key={i} transform={"rotate("+i*30+")"} d="M0 45v11" stroke="#fff9ab" strokeWidth="7" strokeLinecap="round"/>)}
        <circle r="36" fill="#ffcf43" stroke="#fff6a5" strokeWidth="6"/>
      </g>}
      {pictures.has("clouds") && <g className="genesis-new" fill="#fff" opacity={setting ? ".5" : ".92"}>
        <path d="M-20 65Q-7 29 27 39Q37-1 70 17Q106-22 136 28Q185 26 185 65Z"/>
        <path d="M280 44Q286 24 306 28Q329-3 345 29Q363 26 368 44ZM430 95Q437 73 458 78Q482 42 511 75V95Z"/>
      </g>}
      {dawn && pictures.has("clouds") && <g fill="#98eeff" stroke="#fff" strokeWidth="2">
        {[23,60,99,138,166,303,339,460,486].map((x,i) =>
          <path key={x} transform={"translate("+x+" "+(96+i%3*17)+")"} d="M0-13Q-15 7 0 8Q15 7 0-13"/>)}
      </g>}
      <rect y={sea} width="500" height={300-sea} fill={paint("sea")}/>
      {[0,1,2,3].map(i=><path key={i} transform={"translate("+(-50+i*14)+" "+(sea+18+i*31)+")"} d="M0 0q32-18 68 0t68 0t68 0t68 0t68 0t68 0t68 0t68 0t68 0v150H0Z" fill="#005e9f" opacity=".18" stroke="#dafcff" strokeWidth="4"/>)}
      {Array.from({length:28},(_,i)=><path key={i} d={"M"+(i*137%502)+" "+(sea+8+i*39%120)+"h"+(i%3*9+7)} stroke="#cbffff" strokeWidth="3" strokeLinecap="round" opacity=".67"/>)}
      {(dawn || setting) && <g transform={"translate("+(setting ? 396 : 330)+" "+sea+")"} fill="#fff6ae">
        <path d="M-89 0H92L18 7L65 15H-66L-26 9ZM-32 22H47L5 29L35 34H-57L-6 28ZM-20 45H46L12 51L-39 48ZM-39 67H30L-17 73ZM-10 94H17L3 98Z"/>
      </g>}
      {pictures.has("land") && <Meadow pictures={pictures}/>}
      {(dawn || moon) && <rect width="500" height="300" fill={paint("shade")} opacity=".96"/>}
      {moon && <>
        <path fill="#ffefaf" d="M103 20a43 43 0 1 0 27 62Q69 93 103 20"/>
        {pictures.has("stars") && Array.from({length:16},(_,i)=>
          <path key={i} transform={"translate("+(12+i*117%220)+" "+(10+i*43%121)+") scale("+(i%3+1)*.37+")"} fill="#fff8c2" d="M0-10Q1 0 9 0Q0 1 0 10Q-1 0-9 0Q0-1 0-10"/>)}
      </>}
      {pictures.has("people") && <g className="genesis-new" fill="#35212a"><Person longHair/><Person longHair={false}/></g>}
    </svg>
    {animals.map(([animal,x,y,size]) => <span className="genesis-new" key={animal} style={{left:x/5+"%",top:y/3+"%",width:size/5+"%"}}>
      <CreatureArt animal={animal}/>
    </span>)}
  </span>;
}
