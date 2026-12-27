import { useId } from "react";
import type { Letter } from "./mailRound";

function Envelope() {
  return <g stroke="#753b23" strokeWidth="4" strokeLinejoin="round">
    <rect x="3" y="4" width="134" height="89" rx="9" fill="#fbc264"/>
    <path fill="#ffe599" d="M5 87 70 31l65 56q-1 6-8 6H13q-7 0-8-6Z"/>
    <path fill="#fff9d9" d="M4 10q2-6 8-6h116q6 0 8 6L79 58q-9 8-18 0Z"/>
    <circle cx="70" cy="54" r="18" fill="#b63627"/>
    <circle cx="70" cy="51" r="14" fill="#ea4934" stroke="#ff8364" strokeWidth="2"/>
    <path fill="#ffdf72" stroke="none" d="m70 39 4 9 9 1-8 6 3 9-8-6-8 6 3-9-8-6 9-1Z"/>
  </g>;
}

export function MailIcon() {
  return <svg viewBox="0 0 140 98" aria-hidden="true" className="mail-icon"><Envelope/></svg>;
}

const sky = { PHP: "#31366b", ROM: "#f98a69", "1CO": "#49c9e3", EPH: "#a088d9", COL: "#43c0b8", "1TH": "#60a0ed" };

function Town({ letter }: { letter: Letter }) {
  const id = useId();
  const night = letter === "PHP";
  return <>
    <defs><linearGradient id={id} x2="0" y2="1">
      <stop stopColor={sky[letter]}/><stop offset=".8" stopColor={night ? "#a57baf" : "#ffeda4"}/>
    </linearGradient></defs>
    <path fill={"url(#"+id+")"} d="M0 0h200v120H0z"/>
    {night ? <path fill="#ffec9b" d="M23 9a16 16 0 1 0 17 22Q17 34 23 9M48 11l2 5 4 2-4 1-2 6-2-6-5-1 5-2Z"/> :
      <><circle cx="160" cy="28" r="19" fill="#fff49e"/><path fill="#fff9d9" d="M-4 29q5-11 18-7 16-20 31 0 13-2 17 7Zm137 12q5-10 13-6 11-14 23 1 11-3 15 5Z"/></>}
    <path fill={night?"#4c497c":"#cb8761"} d="M0 60q52-22 105-2t95-9v55H0Z"/>
    <path fill={night?"#30325a":"#ab5949"} d="M0 98V49h17v12h13V40h12v19h19v9h105V43h12v15h12V39h10v60Z"/>
    <path stroke="#ffd477" strokeWidth="5" d="M8 60v8m13 4v6m15-28v6m137-4v7m19-11v8m0 12v7"/>
    <path fill={night?"#6563a1":"#efa955"} d="M0 88q71-19 131 1 40 12 69-1v32H0Z"/>
    <path fill={night?"#423561":"#cd7440"} d="M0 109q89-23 200 0v11H0Z"/>
    <ellipse cx="100" cy="104" rx="74" ry="8" fill="#522c3b" opacity=".38"/>
  </>;
}

function Landmark({ letter }: { letter: Letter }) {
  switch (letter) {
    case "PHP": return <>
      <path fill="#9894aa" d="M42 104V66a49 49 0 0 1 98 0v38Z"/>
      <path fill="#202443" d="M57 104V65a34 34 0 0 1 68 0v39Z"/>
      <path d="M75 37v67m17-74v74m17-68v68" stroke="#696881" strokeWidth="7"/>
      <path stroke="#ffe375" strokeWidth="5" d="M136 74V29l32-11v45m-32-22 32-11"/>
      <g fill="#ffe375" stroke="#603c37" strokeWidth="2"><ellipse cx="128" cy="75" rx="11" ry="8"/>
        <ellipse cx="160" cy="63" rx="11" ry="8"/></g>
    </>;
    case "1CO": return <>
      <path fill="none" stroke="#81512e" strokeWidth="3" d="m21 104 59-73m95 69-36-48"/>
      <path fill="#f16d3d" d="M30 103 83 18l65 6 36 74-53 5Z"/>
      <path fill="#ffdb85" d="M30 103 83 18l49 85Z"/>
      <path fill="#563244" d="m56 103 27-59 23 59Z"/>
      <path d="m106 24 44 74m-15-72 34 70" stroke="#ffb140" strokeWidth="9"/>
      <path stroke="#7b4033" strokeWidth="6" d="M83 12v20m-61 63v13m157-18v16"/>
    </>;
    case "ROM": return <>
      <path fill="#ffe1a4" d="M37 103V41h86v62Z"/>
      <path fill="#c44834" d="M24 46 77 11l57 35Z"/>
      <path fill="#843e33" d="M66 102V76q0-21 14-21t14 21v26Z"/>
      <path fill="#467eac" d="M45 58h13v14H45Zm57 0h13v14h-13Z"/>
      <path fill="#ba4033" d="M126 104V64h26l6 40Z"/>
      <circle cx="139" cy="52" r="15" fill="#d89056"/>
      <path fill="#87aec0" d="M121 60V45q0-15 17-15t19 18h-26v12Z"/>
      <path stroke="#623240" strokeWidth="4" d="M142 54h1m7 0h1m16-14v61"/>
      <path fill="#a6cdda" d="m166 24-7 16h14Z"/>
      <circle cx="129" cy="80" r="16" fill="#ffbc54"/><circle cx="129" cy="80" r="6" fill="#ad4933"/>
    </>;
    case "EPH": return <>
      <path fill="#ad5341" d="M38 44h124v57H38Z"/>
      {[44,74,104,134].map(x=><rect key={x} fill="#fff0b6" x={x} y="42" width="17" height="58"/>)}
      <path fill="#ffc361" d="M23 44 99 9l78 35ZM32 99h136v9H32Z"/>
      <path fill="#fffbe1" d="M69 61q14-6 31 2 14-8 31-2v31q-15-6-31 2-16-8-31-2Z"/>
      <path d="M100 64v27m-23-20h14m-14 9h14m16-9h15m-15 9h15" strokeWidth="2.5"/>
    </>;
    case "COL": return <>
      <g transform="translate(15 37) rotate(-15) scale(.75)"><Envelope/></g>
      <g transform="translate(92 32) rotate(10) scale(.67)"><Envelope/></g>
    </>;
    case "1TH": return <>
      {[0,1,2].map(i=><g key={i} transform={"translate("+(21+i*54)+" "+(i===1?23:35)+")"}>
        <rect width="49" height="62" rx="6" fill="#ffefbb"/>
        <rect width="49" height="16" rx="4" fill="#c94337"/>
        <path strokeWidth="5" d="M12-4V6M36-4V6"/>
        <circle fill="#ffbf2d" cx="24" cy="38" r="12" stroke="#d07527"/>
      </g>)}
    </>;
  }
}

export function Destination({ letter }: { letter: Letter }) {
  return <svg className="mail-town" viewBox="0 0 200 120" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <Town letter={letter}/>
    <g stroke="#552e30" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      <Landmark letter={letter}/>
    </g>
  </svg>;
}

export function MailCover() {
  return <svg className="mail-cover" viewBox="0 0 200 120" aria-hidden="true">
    <Town letter="1CO"/>
    <path d="M0 86Q40 112 39 66T94 39 163 21" stroke="white" strokeDasharray="4 5" strokeLinecap="round" strokeWidth="3" fill="none"/>
    <path d="m157 30 5 11 10 4-10 4-5 12-4-12-10-4 10-4Z" fill="#ffed74" stroke="#b87531" strokeWidth="1.5"/>
    <g transform="translate(28 39) rotate(-12) scale(.87)"><Envelope/></g>
  </svg>;
}
