import { useId, type ReactNode } from "react";
import { absent, palette, starter, type Child, type Outfit, type Part } from "./wardrobe";

const ink = "#48202a", skin = "#ffbd83", gold = "#ffce48", paper = "#fff2cc";
const reflect = ["", "scale(-1 1)"];

export function Village() {
  const id = useId();
  return <svg aria-hidden="true" className="dress-village" viewBox="0 0 600 480" preserveAspectRatio="xMidYMax slice">
    <defs>
      <linearGradient id={id} x2="0" y2="1">
        <stop stopColor="#83d1fc"/><stop offset=".57" stopColor="#fff5c6"/><stop offset="1" stopColor="#ffcd83"/>
      </linearGradient>
      <g id={id+"home"}>
        <path fill="#ffd28c" d="M0 0h64v57H0z"/>
        <path fill="#d8955b" d="M0 0h15v57H0z"/>
        <path fill="#fff0c0" d="M-3-5h70v8H-3z"/>
        <path fill="#a85e43" d="M26 57V33a8 8 0 0 1 16 0v24M48 21v-8a4 4 0 0 1 8 0v8Z"/>
      </g>
      <g id={id+"tree"}>
        <path d="M0 0q-6-56 6-103M-1-38l-27-28M0-61l28-22" stroke="#92502b" strokeWidth="12" strokeLinecap="round" fill="none"/>
        <path fill="#69883d" d="M-18-65C-78-60-57-125-29-118Q-9-172 27-125C69-131 69-70 31-77Q12-51-18-65Z"/>
        <path fill="#94b643" d="M-46-78q-25-42 14-45 27-50 60-4 31-4 30 26-33-19-45 3-34-12-59 20"/>
        <path fill="#cddd6a" d="M-36-107q-2-16 17-14-2 15-17 14M8-116q-2-17 19-7-4 13-19 7"/>
      </g>
    </defs>
    <rect width="600" height="480" fill={"url(#"+id+")"}/>
    <circle cx="416" cy="114" r="45" fill="#ffef9c"/><circle cx="416" cy="114" r="35" fill="#fffbcc"/>
    <path fill="#fffce8" d="M38 115q2-19 28-18 17-46 53-21 25-5 36 18 28-2 31 21ZM433 150q5-14 20-14 21-41 51-12 26-4 34 26Z"/>
    <path fill="#f1ba77" d="M0 235Q85 169 204 245T430 215Q525 156 600 188V346H0Z"/>
    <path fill="#ffdf99" d="M0 256Q101 208 260 275T600 201V377H0Z"/>
    <g fill="#79a352">
      <path d="M403 273q-5-101 11-76l8 38q24-125 27 40M122 296q3-83 20-58 19-90 16 49Z"/>
      <path fill="#f7bd74" d="M434 230a26 26 0 0 1 52 0Z"/>
      <use href={"#"+id+"home"} x="429" y="230"/><use href={"#"+id+"home"} x="470" y="251"/>
      <use href={"#"+id+"home"} x="380" y="265"/><use href={"#"+id+"home"} x="151" y="259"/>
    </g>
    <path fill="#b7bb59" d="M0 329V278Q115 263 236 309T600 265V357Z"/>
    <path fill="#ffe1a5" d="M0 268Q251 352 600 285V480H0Z"/>
    <path fill="#ffd08c" d="M0 371Q159 332 331 389T600 338V480H0Z"/>
    <use href={"#"+id+"tree"} x="129" y="325"/>
    <use href={"#"+id+"tree"} transform="translate(538 317) scale(.72)"/>
    {[[162,366],[432,401],[77,449],[520,355],[127,306]].map(([x,y]) =>
      <g key={x} transform={`translate(${x} ${y})`}>
        <path fill="#7f9a38" d="M-12 0q-24-28 2-10 1-35 11-1 22-28 9 9Z"/>
        <path fill="#dc9756" d="M3 1q11-25 26 0Z"/><path d="M8 3h25m-54 6h12" stroke="#ffeebb" strokeWidth="4" strokeLinecap="round"/>
      </g>)}
  </svg>;
}

// All garments and portraits use the same anchors, with the chin at (0,0).
function Ink({ children }: { children: ReactNode }) {
  return <g stroke={ink} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round">{children}</g>;
}

function Face({ child }: { child: Child }) {
  const girl = child === "Girl";
  return <g>
    {reflect.map(t => <g key={t} transform={t}>
      <ellipse cx="58" cy="-41" rx="14" ry="16" fill={skin}/>
      <path fill="none" stroke="#dc7e4e" strokeWidth="3.5" d="M60-41q7-10 8 0"/>
    </g>)}
    <path d="M-59-41Q-67-120 0-122Q68-120 59-41C54 16-53 16-59-41Z" fill={skin}/>
    {girl ? <>
      <path fill="#d9912c" d="M-58-41Q-90-95-42-124Q-20-140 1-130C39-146 91-87 58-42Q53-64 30-78Q4-92 0-105Q-8-90-39-75Q-55-67-58-41Z"/>
      {reflect.map(t=><g key={t} transform={t} stroke="none">
        <path fill="#b45e22" d="M0-112Q-19-91-41-81Q-58-74-61-55Q-48-76-38-77Q-9-90 0-107Z"/>
        <ellipse transform="rotate(-26 -33 -108)" cx="-33" cy="-108" rx="16" ry="4" fill="#ffcf72"/>
        <path d="M-2-129Q2-121 0-110Q-3-119-25-118Z" fill="#ad601d"/>
      </g>)}
    </> : <>
      <path fill="#69311d" d="M-58-45Q-84-105-36-130Q7-158 41-128C75-120 78-77 58-45L54-74Q53-98 24-107Q-26-84-49-98L-51-51Z"/>
      <path fill="#763921" d="M40-107Q5-108-13-96Q-54-83-64-124Q-48-120-23-136Q16-154 42-127" />
      <path d="M-53-121Q-36-95-5-110L23-119Q-36-108-53-121" fill="#552316" stroke="none"/>
      <path d="M-45-122Q4-149 32-126Q9-134-23-122Z" fill="#9e5532" stroke="none"/>
      <ellipse cx="-30" cy="-116" rx="10" ry="3.5" transform="rotate(-14 -30 -116)" stroke="none" fill="#a9653a"/>
    </>}
    {reflect.map(t=><g key={t} transform={t}>
      <path d={girl ? "M-34-65Q-27-72-18-69" : "M-35-69Q-25-78-17-73"}
        stroke={girl ? "#9e501e" : ink} strokeWidth={girl ? 4.3 : 6} fill="none"/>
      <ellipse cx="-22" cy="-48" rx="7.5" ry="9.5" fill={ink} stroke="none"/>
      <circle cx="-20" cy="-51" r="2.4" fill="white" stroke="none"/>
      <ellipse cx="-39" cy="-31" rx="10" ry="8" fill="#ff9266" opacity=".75" stroke="none"/>
    </g>)}
    <path d="M-4-37q4-4 8 0" stroke="#ce673b" strokeWidth="2.7" fill="none"/>
    <path d={girl ? "M-14-27Q0-24 14-27Q1-2-14-27Z" : "M-17-27Q0-23 17-27Q0-2-17-27Z"} fill="white" strokeWidth="3.4"/>
    {girl && reflect.map(t=><g key={t} transform={t}>
      <path d="M-49-10C-76-4-74 46-40 39Q-31 37-29 30Q-41 31-36 14Q-33-2-49-10Z" fill="#d9912c"/>
      <path d="M-51-4Q-62 31-39 34Q-53 21-45-5Z" fill="#af5b22" stroke="none"/>
      <path d="M-54 1q-11 9-6 23" fill="none" stroke="#ffcd6b" strokeWidth="4"/>
      <path fill="#476fc0" d="M-51-14Q-74-29-71-12Q-69-4-51-8Q-33 3-33-10Q-34-19-51-14Z" strokeWidth="3.5"/>
      <circle fill="#638ee0" cx="-51" cy="-12" r="5" strokeWidth="3"/>
    </g>)}
  </g>;
}

export function Portrait({ child }: { child: Child }) {
  return <svg aria-hidden="true" viewBox="-87 -157 174 185"><Ink><Face child={child}/></Ink></svg>;
}

type Garment = { style: number; color: string; overFestivalDress?: boolean };

function Tunic({ style, color }: Garment) {
  const clip = useId();
  const hem = [220, 168, 212, 224][style]!;
  const width = [79, 57, 70, 94][style]!;
  const outline = `M-31 76L-46 16Q0-6 46 16L31 76Q${width-19} 145 ${width} ${hem}Q0 ${hem+14} ${-width} ${hem}Q${19-width} 145-31 76Z`;
  const bottom = (offset: number) => `M${-width} ${hem-offset}Q0 ${hem-offset+14} ${width} ${hem-offset}`;
  return <g>
    <defs><clipPath id={clip}><path d={outline}/></clipPath></defs>
    <path fill={color} stroke="none" d={outline}/>
    <g clipPath={"url(#" + clip + ")"} fill="none" stroke={paper} strokeWidth="5">
      <path d={bottom(12)}/>
      {style !== 1 && <path d={bottom(22)} stroke={gold}/>}
      {style === 2 && <path d="M-21 17-16 68M21 17 16 68M-19 85-39 188M19 85 39 188M-10 85-18 191M10 85 18 191" strokeWidth="7" opacity=".7"/>}
      {style === 3 && <>
        <path d="M-16 87-57 190M16 87 57 190" strokeWidth="11" opacity=".35"/>
        {[-2,-1,0,1,2].map(i=><path key={i} d={`M${i*27} ${173-i*i}l9 10-9 9-9-9Z`} strokeWidth="3" fill={gold}/>)}
      </>}
    </g>
    <path d={outline} fill="none"/>
    <path d={style === 1 ? "M-20 11Q-15 21-6 20L0 35 6 20Q15 21 20 11" : "M-25 11Q0 40 25 11"}
      fill="none" stroke={paper} strokeWidth="9"/>
    {reflect.map(t=><g key={t} transform={t}>
      <path d="M36 12Q50 9 59 28L78 74Q58 89 41 87L32 59" fill={color}/>
      <path d="M43 77Q62 73 72 64" stroke={gold} strokeWidth="6" fill="none"/>
      <path d="M43 82Q62 78 73 69" stroke={paper} strokeWidth="4" fill="none"/>
    </g>)}
  </g>;
}

function Coat({ style, color, overFestivalDress }: Garment) {
  if (style === 2) return <g>
    <path fill={color} d="M-30 8Q-5 35 31 8Q61 9 73 59Q18 84-19 56L-56 72-71 45Q-58 10-30 8Z"/>
    <path d="M-63 42Q-13 25 6 48Q24 64 67 52M-50 59L-24 49" fill="none" stroke={gold}/>
    <circle cx="15" cy="50" r="10" fill={gold}/><circle cx="15" cy="50" r="4" fill={paper} stroke="none"/>
  </g>;
  // The festival skirt flares from the waist. Follow it down to the vest hem.
  const vestSide = overFestivalDress ? "Q61 117 78 165Q46 175 14 171" : "L62 165Q38 174 14 171";
  const vestTrim = overFestivalDress ? "Q44 168 71 161" : "Q38 168 56 162";
  return <g>
    {reflect.map(t=><g key={t} transform={t}>
      <path d={style === 1 ? `M13 8Q35 7 60 26L46 53 38 43 33 77${vestSide}L21 76Z` :
        "M15 9Q43-4 65 29L74 65 45 55 36 75 76 202Q51 218 26 215L16 83Z"} fill={color}/>
      <path d={style === 1 ? `M18 11 26 75 19 166${vestTrim}M48 22 39 41` :
        "M21 13 21 80 31 209Q48 210 69 199M37 17Q43 37 66 51"} fill="none" stroke={gold} strokeWidth="5"/>
      {style === 3 && <path d="M24 24Q43 60 55 62" fill="none" stroke={paper} strokeWidth="4"/>}
    </g>)}
  </g>;
}

function Sash({ style, color }: Garment) {
  return <g fill={color}>
    {style === 1 && <path d="M-34 66Q0 70 34 65L34 83Q0 90-34 82ZM17 78 12 151 30 155 32 165 54 160 33 76Z"/>}
    {style === 1 && <><path d="M24 90 30 151" fill="none" stroke="#682d29" opacity=".48"/>
      <path d="M12 65Q36 58 34 75Q34 88 13 84Q21 76 12 65Z"/></>}
    {style === 2 && <>
      <path d="M-35 62Q0 69 35 62L36 84Q0 91-36 84Z"/>
      <path d="M-33 71 32 79M-32 78 33 70" stroke={paper} strokeWidth="4"/>
      <rect x="-12" y="62" height="25" width="24" rx="6" fill={gold}/>
      <path d="M-4 75h8" fill="none"/>
    </>}
    {style === 3 && <>
      <path d="M-35 68q35 10 70 0v10q-35 10-70 0Z"/>
      <path d="M-13 81q-4 31-21 45l8 9Q-8 115-13 81ZM-11 80Q7 125 6 136l-11 1Z"/>
      <circle cx="-12" cy="77" r="8"/>
    </>}
  </g>;
}

function Hat({ style, color }: Garment) {
  if (style === 1) return <g>
    <path d="M-68-91Q-73-150 0-153Q73-150 68-91Q0-117-68-91Z" fill={color}/>
    <path d="M-64-118Q-20-115 36-142M-18-106Q14-108 57-128" fill="none" stroke={paper} strokeWidth="5"/>
    <path d="M-67-92Q0-114 67-92L67-82Q0-105-67-82Z" fill={gold} strokeWidth="3"/>
  </g>;
  if (style === 2) return <g>
    <path d="M-67-86Q0-129 67-86" stroke="#37662f" strokeWidth="10" fill="none"/>
    {[-2,-1,0,1,2].map(i=><g key={i} transform={`translate(${i*29} ${i*i*4-111}) rotate(${i*12})`}>
      <path fill="#6fac49" d="M0 0Q-8-23-26-15Q-21 5 0 0" strokeWidth="2.5"/>
      <path d="M-7-8C-7-22 9-20 8-8C24-7 20 11 8 8C6 23-8 20-8 8C-22 8-22-9-7-8Z" fill={color} strokeWidth="2.5"/>
      <circle r="6" fill={gold} strokeWidth="2"/>
    </g>)}
  </g>;
  return <g>
    <path d="M-69-83-78-153-35-132 0-167 35-132 78-153 69-83Q0-109-69-83Z" fill={color}/>
    <path d="M-72-100Q0-121 72-100L70-82Q0-106-70-82Z" fill={gold} strokeWidth="3"/>
    <path d="M0-150 12-133 0-117-12-133Z" fill="#ff796f" strokeWidth="3"/>
    {[-49,49].map(x=><circle key={x} cx={x} cy="-121" r="6" fill={paper} strokeWidth="2"/>)}
  </g>;
}

function Shoes({ style, color }: Garment) {
  return <g>
    {reflect.map(t=><g key={t} transform={t}>
      {style === 3 && <path d="M16 198H50V260H16Z" fill={color}/>}
      <path fill={style >= 2 ? color : skin} d="M17 244Q36 227 52 247L65 265Q69 281 39 282Q12 282 13 268Z"/>
      <path fill={color} d="M13 263Q20 277 65 265Q71 279 44 281Q10 284 13 263Z" strokeWidth="3.6"/>
      {style < 2 ? <>
        <path d="M15 254Q40 227 57 253L63 263Q39 243 14 265Z" fill={color} strokeWidth="3.5"/>
        {style === 1 && <path d="M22 242 45 223M22 223 44 242" fill="none" stroke={color} strokeWidth="6"/>}
      </> : <path d="M23 249q7-10 20-4" fill="none" stroke={paper} strokeWidth="4"/>}
      {style === 3 && <path fill={gold} d="M14 196H52V210H14Z" strokeWidth="3"/>}
    </g>)}
  </g>;
}

function Extra({ style, color }: Garment) {
  if (style === 1) return <g>
    <path d="M50 157Q52 101 108 117Q125 122 124 157" stroke={ink} strokeWidth="12" fill="none"/>
    <path d="M50 157Q52 101 108 117Q125 122 124 157" stroke={color} strokeWidth="6" fill="none"/>
    <path fill={color} d="M44 148H132L123 190Q88 203 53 190Z"/>
    <path stroke={paper} strokeWidth="4" d="M55 169H121M58 180H118M68 160 71 189M88 160V191M106 160 103 189"/>
    <rect x="43" y="145" width="90" height="14" rx="7" fill={color}/>
  </g>;
  if (style === 2) return <g transform="rotate(-25 86 116)">
    <path d="M72 76H98V162H72Z" fill={paper}/>
    <ellipse cx="85" cy="76" rx="13" ry="7" fill={gold}/>
    <path d="M70 104H99V125H70Z" fill={color}/>
    <path d="M96 119 106 140M97 119 117 128" stroke={color} strokeWidth="7"/>
  </g>;
  return <g>
    <path d="M81 266V40C81-3 116-3 116 21Q116 36 105 35Q100 35 101 23Q93 17 93 42V266Q86 272 81 266Z" fill={color}/>
    <path d="M81 95H93V131H81Z" fill={gold} strokeWidth="3"/>
  </g>;
}

const layers = { tunic: Tunic, coat: Coat, sash: Sash, hat: Hat, shoes: Shoes, extra: Extra };

function Layer({ part, ...garment }: Garment & { part: Part }) {
  if (absent(part, garment.style)) return null;
  const Draw = layers[part];
  return <Draw {...garment}/>;
}

export function Doll({ child, outfit }: { child: Child; outfit: Outfit }) {
  const holding = !absent("extra", outfit.extra.style);
  function layer(part: Part) {
    const { style, color } = outfit[part];
    return <Layer part={part} style={style} color={palette[color]![1]}
      overFestivalDress={part === "coat" && outfit.tunic.style === 3}/>;
  }
  return <svg aria-hidden="true" className="dress-doll" viewBox="-145 -175 290 474">
    <ellipse cy="276" rx="99" ry="13" fill="#a85226" opacity=".28"/>
    <Ink>
      {reflect.map(t=><g key={t} transform={t} fill={skin}>
        <path d="M18 146H49L46 251H20Z"/>
        {/* End the arm at the wrist when the gripping hand is drawn over an item. */}
        <path d={holding && !t ? "M46 73 61 116Q76 123 84 110L67 65Z" :
          "M46 73 59 109Q57 120 65 132Q71 139 74 126Q83 149 90 129Q94 116 80 99L67 65Z"}/>
      </g>)}
      {layer("shoes")}
      {layer("tunic")}
      {layer("coat")}
      {layer("sash")}
      <path d="M-14-14V10Q0 25 14 10V-14" fill={skin}/>
      <Face child={child}/>
      {layer("hat")}
      {layer("extra")}
      {holding && <path fill={skin} strokeWidth="3.5"
        d="M64 105Q71 98 80 106L91 112Q98 119 90 125L78 127Q64 129 62 118" />}
    </Ink>
  </svg>;
}

const frames = {
  tunic: "-101 -6 202 244", coat: "-84 -5 168 227", sash: "-75 48 150 130",
  hat: "-89 -185 178 125", shoes: "-77 176 154 121", extra: "18 46 140 168",
};

export function PieceIcon({ part, style, color }: Garment & { part: Part }) {
  const frame = part === "extra" && style === 3 ? "-56 -7 300 288" :
    part === "shoes" && style < 2 ? "-80 199 160 98" :
    part === "sash" && style === 2 ? "-53 30 106 90" :
    part === "coat" && style === 2 ? "-80 -37 160 150" : frames[part];
  return <svg aria-hidden="true" viewBox={frame}>
    <g stroke={ink} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round">
      <Layer part={part} style={style} color={color}/>
    </g>
  </svg>;
}

export function DressCover() {
  return <span className="dress-cover" aria-hidden="true">
    <Village/>
    <Doll child="Girl" outfit={starter("Girl")}/>
    <Doll child="Boy" outfit={starter("Boy")}/>
  </span>;
}
