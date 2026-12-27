import { useId } from "react";
import type { Fish } from "./netRound";

const paints = {
  "orange stripes": ["#ffb53d", "#fa622a", "#9e311e"],
  "purple spots": ["#e5a8ff", "#a86bf9", "#562a90"],
  "yellow diamond": ["#fff98c", "#ffcb28", "#9a4c10"],
} as const;

export function LittleFish({ kind }: { kind: Fish }) {
  const id = useId();
  const [light, base, deep] = paints[kind];
  return <svg className="nets-fish" viewBox="0 0 144 100" aria-hidden="true">
    <defs>
      <linearGradient id={id} x2="0" y2="1">
        <stop stopColor={light} /><stop offset=".62" stopColor={base} /><stop offset="1" stopColor={light} />
      </linearGradient>
    </defs>
    <g stroke="#183451" strokeWidth="3.8" strokeLinejoin="round" fill={base}>
      <path d="M51 30Q47 15 56 6Q60 18 73 10Q87 1 99 24M54 71Q44 84 62 94L89 77" />
      <g className="nets-tail">
        <path d="M42 51Q21 18 6 24Q3 34 12 51Q3 67 6 79Q24 81 42 51Z" />
        <path d="M15 37 29 49M14 66 27 55" stroke={deep} strokeWidth="3" strokeLinecap="round" />
      </g>
      <path fill={`url(#${id})`} d="M31 51Q49 17 85 17C114 16 138 34 138 54S112 88 84 85Q47 81 31 51Z" />
    </g>
    <path d="M48 64Q99 83 134 54C131 72 108 83 84 82Q65 80 48 64" fill="#fff3c9" opacity=".73" />
    {kind === "orange stripes" ? <path fill={deep} d="M48 33Q53 29 61 25Q52 51 63 78L50 71Q42 51 48 33M73 20Q80 19 88 19Q76 48 88 83L75 81Q61 48 73 20" /> :
      kind === "purple spots" ? <g fill={deep}>
        <circle cx="52" cy="48" r="9" /><circle cx="74" cy="33" r="9" /><circle cx="79" cy="61" r="11" />
      </g> : <path fill={deep} stroke="#fff6bb" strokeWidth="3" d="m69 23 23 26-23 28-23-28Z" />}
    <path d="M95 58Q98 81 79 76Q82 62 95 58" fill={light} stroke={deep} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M86 26Q96 24 104 28" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".6" />
    <circle cx="110" cy="44" r="13" fill="white" stroke="#19324b" strokeWidth="2.8" />
    <circle cx="114" cy="44" r="8.8" fill="#182847" /><circle cx="116" cy="40" r="3.4" fill="white" />
    <ellipse cx="105" cy="61" rx="6" ry="3.6" fill="#e45955" opacity=".72" />
    <path d="M117 60Q123 70 132 58" fill="none" stroke="#382036" strokeWidth="3.5" strokeLinecap="round" />
  </svg>;
}

function Fisher({ x, scarf }: { x: number; scarf: string }) {
  return <g transform={`translate(${x} 101)`}>
    <path fill={scarf} d="M-27 34Q-24-2 0-3Q24-3 27 34" />
    <path fill="#fae3b9" d="M-14 1 7 30 16 28-5-3Z" />
    <rect x="-19" y="-25" width="38" height="41" rx="18" fill="#623b31" />
    <rect x="-15" y="-27" width="30" height="33" rx="13" fill="#e79d59" />
    <path d="M-17-14Q-18-43 2-39Q20-40 18-15Q-1-19-5-25Z" fill="#4a2a27" />
    <path d="M-19-20Q-4-26 19-20" stroke={scarf} fill="none" strokeWidth="7" strokeLinecap="round" />
    <path d="M-9-11v3M8-11v3M-4-2Q0 2 4-2" stroke="#39281f" strokeWidth="3.1" fill="none" strokeLinecap="round" />
  </g>;
}

// Keep the boat and lake independent of the round so other fishing activities can share them.
export function FishingLake() {
  const id = useId();
  return <svg className="nets-lake" viewBox="0 0 600 600" aria-hidden="true">
    <defs>
      <linearGradient id={id+"sky"} x2="0" y2="1">
        <stop stopColor="#83d6f2" /><stop offset=".68" stopColor="#ffe09d" /><stop offset="1" stopColor="#ffb879" />
      </linearGradient>
      <linearGradient id={id+"lake"} x2=".15" y2="1">
        <stop stopColor="#62e9d8" /><stop offset=".29" stopColor="#12b6c1" />
        <stop offset=".76" stopColor="#0877a4" /><stop offset="1" stopColor="#0e417a" />
      </linearGradient>
      <linearGradient id={id+"light"} x2="0" y2="1">
        <stop stopColor="#fffcc2" stopOpacity=".35" /><stop offset="1" stopColor="#dcffff" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path fill={`url(#${id}sky)`} d="M0 0H600V165H0Z" />
    <circle cx="470" cy="73" r="63" fill="#ffea9e" opacity=".5" />
    <circle cx="470" cy="73" r="44" fill="#fffac7" />
    <path fill="#fffeeb" d="M-10 54Q-2 37 22 41C24 9 77 9 81 35Q108 20 122 45Q147 42 155 54ZM502 54Q509 41 535 43Q557 6 591 35L607 37V54Z" />
    <path d="M0 83Q52 50 146 91T352 83Q421 64 477 102L600 72V140H0" fill="#9fb6b4" />
    <path d="M0 89Q35 60 109 102T309 117Q388 79 464 105Q558 54 600 72V145H0Z" fill="#548f92" />
    <path d="M0 90Q29 89 71 109T178 129H0M600 89Q554 91 499 113L402 128H600Z" fill="#2a7376" />
    <path d="M84 83q12-12 22 1 7-13 18-8M120 59q7-7 13 0 4-10 14-7M417 42q9-9 17 0 6-12 17-6" fill="none" stroke="#425269" strokeWidth="4" strokeLinecap="round" />
    <path fill={`url(#${id}lake)`} d="M0 128H600V600H0Z" />
    <path fill="#bbfff0" d="M0 128H600V159Q570 170 540 158T480 158T420 158T360 158T300 158T240 158T180 158T120 158T60 158T0 158Z" />
    <path d="M0 133h126m29 0h67m196 0h124m-76 10h56m-470-2h51m443-2h56m-465 9h76m197-1h38" stroke="#fff5c5" strokeWidth="5" strokeLinecap="round" />
    <path d="M0 159Q30 171 60 159T120 159T180 159T240 159T300 159T360 159T420 159T480 159T540 159T600 159" stroke="#e6fff5" strokeWidth="6" fill="none" />
    <path d="M84 166 0 429V179L23 164ZM120 166 6 572H38L150 164ZM398 157 162 600H51L293 160ZM436 163 284 586 319 600 462 165ZM523 158 453 568 594 576 566 164Z" fill={`url(#${id}light)`} />
    <FishingBoat />
    <path d="M0 555Q56 525 128 558T282 566Q364 529 435 544T600 527V600H0" fill="#105784" />
    <path d="M0 559Q50 547 148 578Q210 599 351 568Q505 544 600 570V600H0" fill="#ebbc82" />
    <path d="M0 565Q50 555 148 584Q210 605 351 574Q507 550 600 576V600H0" fill="#ffe4a6" />
    {[false,true].map(right => <g key={String(right)} transform={right ? "translate(600 0) scale(-1 1)" : undefined}>
      <path d="M0 570V390Q32 414 14 481Q60 452 23 529Q62 498 43 536Q32 550 32 576" fill="#126769" />
      <path d="M8 571Q38 502 1 454Q15 505 8 571M20 580Q27 487 63 492Q37 504 40 570M42 566Q54 525 79 528Q60 540 56 577" fill="#60c279" />
      <path d="M71 575q-24-18-16-37m10 29q-23-7-26-17m20 7q13-6 10-16" fill="none" stroke="#ff8e75" strokeWidth="11" strokeLinecap="round" />
      <path d="M0 586V564Q30 531 59 569Q94 558 116 593Z" fill="#34587a" />
      <path d="M3 568Q30 539 54 568Q32 558 3 568M66 574Q88 560 111 589Z" fill="#7997a3" />
    </g>)}
    <path d="M140 587h8m10-4h4m214-3h17m15-9h8m12 10h6" stroke="#dfac77" strokeWidth="6" strokeLinecap="round" />
    {[[32,290,8],[19,311,4],[187,456,6],[196,436,10],[399,523,7],[555,318,5],[569,298,11],[583,280,5],[24,223,4],[410,349,6],[119,548,5],[468,429,4],[570,458,6]].map(([x,y,r],i) =>
      <g key={i} transform={`translate(${x} ${y})`}>
        <circle r={r} stroke="#c6ffff" fill="#fff3" strokeWidth="2" opacity=".72" />
        <circle cx="-2" cy="-2" r="2" fill="#fff" />
      </g>)}
  </svg>;
}

export function Net() {
  const id = useId();
  const rim = "M40 15Q295 21 560 15L539 109Q298 141 61 109Z";
  return <svg className="nets-mesh" viewBox="0 0 600 135" aria-hidden="true">
    <defs>
      <pattern id={id} patternUnits="userSpaceOnUse" width="43" height="43">
        <path d="M0 0 43 43M0 43 43 0" fill="none" stroke="#ffe09b" strokeWidth="3.8" />
      </pattern>
    </defs>
    <path d={rim} fill="#123858" opacity=".62" stroke="#794322" strokeWidth="13" />
    <path d={rim} fill={`url(#${id})`} stroke="#ffbf5a" strokeWidth="9" />
    <path d={rim} fill="none" stroke="#fff0af" strokeWidth="5" strokeDasharray="5 9" />
    {[41, 170, 300, 430, 559].map(x => <g key={x} transform={`translate(${x} 16)`}>
      <rect x="-14" y="-11" width="28" height="22" rx="9" fill="#fa6b43" stroke="#873f2e" strokeWidth="3" />
      <path d="M-4-10H4V10H-4Z" fill="#fff9d3" />
    </g>)}
  </svg>;
}

export function FishingBoat() {
  return <>
    <g stroke="#52302b" strokeWidth="6" strokeLinejoin="round">
      <path d="M299 12V134" strokeWidth="10" strokeLinecap="round" />
      <path d="M303 17q32 7 55-1l-14 13 13 9q-29 6-54-2Z" fill="#ef5a36" stroke="none" />
      <path d="M292 22Q232 47 218 105Q254 96 292 105Z" fill="#fff3ca" stroke="#b9713e" strokeWidth="3" />
      <path d="M291 28Q264 65 261 99L291 103Z" fill="#f9d693" stroke="none" />
      <path d="M302 36Q341 52 351 94L302 101Z" fill="#fffbdf" stroke="#bd804d" strokeWidth="3" />
    </g>
    <Fisher x={209} scarf="#3b7383" /><Fisher x={381} scarf="#c94933" />
    <path d="M145 108Q295 147 455 108Q438 142 410 158H193Q160 140 145 108Z" stroke="#5d3634" strokeWidth="6" fill="#ad512c" />
    <path d="M148 109Q303 149 452 109M180 138Q290 160 420 138" fill="none" stroke="#ffb253" strokeWidth="7" strokeLinecap="round" />
    <path d="M169 157q14-8 31 1T232 158T264 158T296 158T328 158T360 158T392 158T424 158" fill="none" stroke="#edfff7" strokeWidth="8" strokeLinecap="round" />
  </>;
}
