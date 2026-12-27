import { useId } from "react";
import { FishingLake } from "./FishingArt";
import type { Shape } from "./mendRound";

const cloth = {
  circle: ["M50 8a42 42 0 1 1 0 84 42 42 0 1 1 0-84", "#ff9667", "#dc422d"],
  triangle: ["M45 12Q50 3 55 12L94 81Q98 90 88 90H12Q2 90 6 81Z", "#ffe878", "#f3a51b"],
  square: ["M18 10H82Q90 10 90 18V82Q90 90 82 90H18Q10 90 10 82V18Q10 10 18 10Z", "#a7f88c", "#18b778"],
  heart: ["M50 91C41 82 6 57 6 33C6 9 34 0 50 22C66 0 94 9 94 33C94 57 59 82 50 91Z", "#ff9eb4", "#ed4272"],
  star: ["M50 5 63 34 95 37 71 59 78 92 50 75 22 92 29 59 5 37 37 34Z", "#fff98e", "#f49c19"],
  diamond: ["M50 5 92 50 50 95 8 50Z", "#d6afff", "#9253e7"],
} as const;

export function PieceArt({ shape, filled }: { shape: Shape; filled: boolean }) {
  const id = useId();
  const [d, light, dark] = cloth[shape];
  return <svg className="mend-piece" viewBox="0 0 100 100" aria-hidden="true" strokeLinejoin="round">
    <defs>
      <linearGradient id={id} x2=".22" y2="1">
        <stop stopColor={light}/><stop offset=".85" stopColor={dark}/>
      </linearGradient>
      <pattern id={id+"weave"} patternUnits="userSpaceOnUse" width="16" height="16">
        <path d="M0 0 16 16M16 0 0 16" stroke="#fffce1" opacity=".38" strokeWidth="1.8"/>
      </pattern>
    </defs>
    <path d={d} fill="#113455" stroke="#38283a" strokeWidth="8" transform="translate(0 1)"/>
    {filled ? <>
      <path d={d} fill={`url(#${id})`} stroke={dark} strokeWidth="4"/>
      <path d={d} fill={`url(#${id}weave)`} stroke={light} strokeWidth="2"/>
      <path d={d} transform="translate(7 7) scale(.86)" fill="none" stroke="#fffbe9"
        strokeWidth="2.8" strokeDasharray="4 5" strokeLinecap="round"/>
    </> : <path d={d} stroke="#fff4bd" strokeWidth="4.5" fill="#0b3451"/>}
  </svg>;
}

export function RepairNet() {
  const id = useId();
  const rim = "M39 204Q300 223 561 204L548 389Q300 493 52 389Z";
  return <svg className="mend-net" viewBox="0 0 600 600" aria-hidden="true">
    <defs>
      <pattern id={id} width="42" height="42" patternUnits="userSpaceOnUse">
        <path d="M0 0 42 42M42 0 0 42" stroke="#75432b" strokeWidth="7" opacity=".62"/>
        <path d="M0 0 42 42M42 0 0 42" stroke="#ffdf95" strokeWidth="4"/>
        <circle cx="21" cy="21" r="4.5" fill="#fff5c6"/>
      </pattern>
    </defs>
    <g className="mend-lines" fill="none" strokeLinecap="round">
      <path d="M180 137 39 204M420 137 561 204" stroke="#653328" strokeWidth="10"/>
      <path d="M180 137 39 204M420 137 561 204" stroke="#ffda7d" strokeWidth="6"/>
    </g>
    <path d={rim} fill="#077695" fillOpacity=".68" stroke="#56352c" strokeWidth="18"/>
    <path d={rim} fill={`url(#${id})`} stroke="#f1a540" strokeWidth="12"/>
    <path d={rim} fill="none" stroke="#fff0ae" strokeDasharray="6 9" strokeWidth="8"/>
    {[39, 169, 300, 431, 561].map((x, i) => <g key={x} transform={`translate(${x} ${214 - 2.5 * (i - 2) ** 2})`}>
      <rect x="-19" y="-14" width="38" height="28" rx="11" fill="#ff6742" stroke="#853027" strokeWidth="4"/>
      <path d="M-6-13H6V13H-6Z" fill="#fff6d9"/>
    </g>)}
  </svg>;
}

export function MendCover() {
  return <span className="mend-cover" aria-hidden="true">
    <FishingLake/><RepairNet/>
    <span><PieceArt shape="circle" filled/></span>
    <span><PieceArt shape="star" filled={false}/></span>
    <span><PieceArt shape="triangle" filled/></span>
  </span>;
}
