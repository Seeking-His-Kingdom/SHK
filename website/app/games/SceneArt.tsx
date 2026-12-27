import { useId } from "react";
import { FishingBoat } from "./FishingArt";
import { BoardingArk } from "./ArkArt";
import type { Animal } from "./arkRound";

// Only the continuous terrain and water change shape. Each object has its
// own viewBox inside a percentage-based frame, so circles stay circular.
function Skyline({ lake }: { lake: boolean }) {
  const id = useId();
  return <svg className="scene-sky" aria-hidden="true">
    <defs>
      <linearGradient id={id} x2="0" y2="1">
        <stop stopColor={lake ? "#98ddf5" : "#7bd5f5"}/>
        <stop offset="1" stopColor={lake ? "#ffce88" : "#fff8cf"}/>
      </linearGradient>
      <g id={id+"cloud"}>
        <path d="M0 64Q10 44 42 49C49 6 99 0 120 36Q147 22 168 53Q191 49 200 64Z" fill="#fffef0"/>
        <path d="M16 64Q35 50 58 58Q80 33 113 52Q140 46 155 64" fill="#e4f5f3"/>
      </g>
    </defs>
    <rect width="100%" height="100%" fill={"url(#"+id+")"}/>
    <svg x={lake ? "7%" : "73%"} y="3%" width="22%" height="65%" viewBox="-80 -80 160 160">
      <circle r="79" fill="#fff6be" opacity=".34"/>
      {Array.from({ length: 12 }, (_, i) => <path key={i} d="M0-58V-69" stroke="#fff6b9"
        strokeWidth="7" strokeLinecap="round" transform={"rotate("+i*30+")"}/>)}
      <circle r="46" fill="#ffdc59" stroke="#fff3b2" strokeWidth="6"/>
      <circle cx="-5" cy="-5" r="37" fill="#ffed84"/>
      <path d="M-30-12Q-26-28-6-31" fill="none" stroke="#ffffd6" strokeWidth="7" strokeLinecap="round"/>
    </svg>
    <svg x="-3%" y="9%" width="34%" height="41%" viewBox="0 0 200 68" preserveAspectRatio="xMinYMid meet">
      <use href={"#"+id+"cloud"}/>
    </svg>
    <svg x="68%" y="30%" width="35%" height="36%" viewBox="0 0 200 68" preserveAspectRatio="xMaxYMid meet">
      <use href={"#"+id+"cloud"}/>
    </svg>
    <svg x={lake ? "62%" : "15%"} y="16%" width="17%" height="31%" viewBox="0 0 140 55">
      <path d="M5 27Q23 21 37 38Q44 19 63 20M67 9Q81 4 92 16Q96 5 110 4M97 44Q108 38 118 48Q126 36 137 38"
        fill="none" stroke="#395c74" strokeWidth="4" strokeLinecap="round"/>
    </svg>
    <svg width="100%" height="100%" viewBox="0 0 1000 260" preserveAspectRatio="none">
      <path fill="#80bcb3" d="M0 189Q90 209 209 158T437 194Q509 234 630 185T864 193L1000 146V260H0Z"/>
      <path fill={lake ? "#508e93" : "#529c80"} d="M0 144Q64 139 166 206T434 212Q526 196 639 225Q717 239 870 177Q955 146 1000 171V260H0Z"/>
      <path fill={lake ? "#297477" : "#5aaf67"} d="M0 172Q59 177 153 223L341 260H0ZM1000 184Q925 186 858 237L717 260H1000Z"/>
    </svg>
  </svg>;
}

function Garden() {
  const flower = useId();
  return <g>
    <defs>
      <g id={flower}>
        <path d="M0 4v20m0-4q-14-1-14-10q11-1 14 10" fill="#448047" stroke="#448047" strokeWidth="2"/>
        <path d="M0-5C-9-21-16-2-6 0C-21 7-5 17 0 6C8 19 19 3 7 0C16-11 2-17 0-5" fill="#fffbe0"/>
        <circle r="4.5" fill="#ffad38"/>
      </g>
    </defs>
    <path d="M0 11Q60-3 57 65Q114 36 109 98Q162 77 181 135H0Z" fill="#2d865d"/>
    <path d="M0 56Q35 31 44 75Q104 65 100 114Q154 89 180 134H0Z" fill="#76bf52"/>
    <path d="M0 81Q45 65 61 107Q77 84 113 130H0Z" fill="#499943"/>
    <use href={"#"+flower} x="31" y="91"/><use href={"#"+flower} x="75" y="110"/>
    <use href={"#"+flower} x="131" y="108"/>
  </g>;
}

function Shore({ meadow }: { meadow: boolean }) {
  const id = useId();
  return <svg className="scene-land" aria-hidden="true">
    <defs>
      <linearGradient id={id} x2=".2" y2="1">
        <stop stopColor="#e2ef8e"/><stop offset=".76" stopColor="#9cd55b"/><stop offset="1" stopColor="#76bb57"/>
      </linearGradient>
    </defs>
    <svg width="100%" height="100%" viewBox="0 0 1000 600" preserveAspectRatio="none">
      {meadow ? <>
        <path d="M0 168H1000V253H0Z" fill="#45adba"/>
        <path d="M0 185H170m40 11h195m243-12h272m-216 22h90M113 203h105" stroke="#9be1da" strokeWidth="5" strokeLinecap="round"/>
        <path d="M0 198Q162 224 441 215T1000 202V600H0Z" fill={"url(#"+id+")"}/>
        <path d="M0 248Q223 193 483 246T1000 228V257Q761 315 498 270T0 281Z" fill="#9acd57" opacity=".72"/>
      </> : <>
        <path d="M0 256H498Q520 319 488 373T513 470Q545 513 492 600H0Z" fill="#fff3c0"/>
        <path d="M0 256H480Q508 315 467 381T489 479Q525 532 469 600H0Z" fill="#edc471"/>
        <path d="M0 256H461Q481 306 440 368T457 493Q501 534 440 600H0Z" fill={"url(#"+id+")"}/>
        <path d="M0 258Q167 242 409 329Q140 282 0 356" fill="#acd658"/>
      </>}
      <path d="M6 521Q117 478 218 519T435 543L410 562Q226 507 123 545T0 566" fill="#e8ef79" opacity=".35"/>
    </svg>
    {!meadow && <svg x="-4%" y="23%" width="29%" height="36%" viewBox="0 0 180 200" preserveAspectRatio="xMinYMax meet">
      <ellipse cx="80" cy="185" rx="71" ry="10" fill="#639948" opacity=".6"/>
      <path d="M61 185Q82 148 52 80H95L87 128L133 76L93 149L108 185Z" fill="#955123"/>
      <path d="M0 75Q-1 45 33 43C38-6 104-12 121 36Q179 32 174 88C165 131 102 99 81 120Q59 134 41 110Q4 122 0 75" fill="#32874b"/>
      <path d="M1 72Q3 41 33 43C38-6 104-12 121 36Q162 32 170 72Q134 107 97 78Q40 114 1 72" fill="#74c541"/>
      <path d="M41 45Q65-21 115 33Q75 19 70 48" fill="#c6e95a"/>
      <g fill="#ff7646"><circle cx="39" cy="63" r="8"/><circle cx="99" cy="87" r="9"/><circle cx="139" cy="53" r="7"/></g>
    </svg>}
    {[false, true].map(right => <g key={String(right)}>
      {meadow && <svg x={right ? "77%" : "0"} y="14%" width="23%" height="27%" viewBox="0 0 180 135"
        preserveAspectRatio={right ? "xMaxYMax meet" : "xMinYMax meet"}>
        <g transform={right ? "translate(180) scale(-1 1)" : undefined}><Garden/></g>
      </svg>}
      {(!right || meadow) && <svg x={right ? "81%" : "0"} y="79%" width="19%" height="21%" viewBox="0 0 180 135"
        preserveAspectRatio={right ? "xMaxYMax meet" : "xMinYMax meet"}>
        <g transform={right ? "translate(180 45) scale(-1 1)" : "translate(0 45)"}><Garden/></g>
      </svg>}
    </g>)}
  </svg>;
}

function Water() {
  const id = useId();
  return <svg className="scene-water" aria-hidden="true">
    <defs>
      <linearGradient id={id} x2=".12" y2="1">
        <stop stopColor="#64e6d7"/><stop offset=".32" stopColor="#14b6c2"/>
        <stop offset=".8" stopColor="#0874a2"/><stop offset="1" stopColor="#104578"/>
      </linearGradient>
      <linearGradient id={id+"light"} x2="0" y2="1">
        <stop stopColor="#ffffd6" stopOpacity=".31"/><stop offset="1" stopColor="#bfffff" stopOpacity="0"/>
      </linearGradient>
    </defs>
    <svg width="100%" height="100%" viewBox="0 0 1000 450" preserveAspectRatio="none">
      <rect width="1000" height="450" fill={"url(#"+id+")"}/>
      <path d="M0 0H1000V19Q975 30 950 19T850 19T750 19T650 19T550 19T450 19T350 19T250 19T150 19T50 19T0 19Z" fill="#c9fff2"/>
      <path d="M10 8H87m34 3h135m66-4h40m285 2h146m90 0h81" stroke="#fffbd7" strokeWidth="5" strokeLinecap="round"/>
      <path d="M77 20 0 241V63L28 20ZM134 20 0 410H75L183 20ZM470 19 256 429H94L355 19ZM638 17 481 428H519L665 17ZM862 20 792 411H982L921 20Z" fill={"url(#"+id+"light)"}/>
      <path d="M0 400Q85 371 265 428Q509 445 759 418T1000 405V450H0" fill="#0e5580"/>
      <path d="M0 417Q93 397 248 436Q467 454 730 431Q895 402 1000 422V450H0" fill="#ffdfa0" stroke="#e9bb78" strokeWidth="5"/>
    </svg>
    {[false,true].map(right => <svg key={String(right)} x={right ? "81%" : "0"} y="34%" width="19%" height="66%"
      viewBox="0 0 123 270" preserveAspectRatio={right ? "xMaxYMax meet" : "xMinYMax meet"}>
      <g transform={right ? "translate(123 0) scale(-1 1)" : undefined}>
        <path d="M0 252V64Q32 88 14 155Q60 126 23 203Q62 172 43 210Q32 224 32 250" fill="#10666b"/>
        <path d="M8 245Q38 176 1 128Q15 179 8 245M20 254Q27 161 63 166Q37 178 40 244M42 240Q54 199 79 202Q60 214 56 251" fill="#63ca86"/>
        <path d="M71 249q-24-18-16-37m10 29q-23-7-26-17m20 7q13-6 10-16" fill="none" stroke="#ff8e75" strokeWidth="11" strokeLinecap="round"/>
        <path d="M0 260V238Q30 205 59 243Q94 232 116 267Z" fill="#34587a"/>
        <path d="M3 242Q30 213 54 242Q32 232 3 242M66 248Q88 234 111 263Z" fill="#7997a3"/>
      </g>
    </svg>)}
    {[[5,29,6],[7,24,10],[12,45,8],[33,65,7],[60,77,9],[88,37,6],[92,26,10],[93,32,4],[69,50,5],[42,79,4]].map(([x,y,r],i) =>
      <circle key={i} cx={x+"%"} cy={y+"%"} r={(r ?? 5)/10+"%"} fill="#fff3" stroke="#ceffff" strokeWidth="1.6" opacity=".8"/>)}
  </svg>;
}

export function Scenery(props: { setting: "meadow"; aboard: readonly Animal[] } | { setting: "lake" | "homes" }) {
  return <div className="kids-scenery" aria-hidden="true">
    <Skyline lake={props.setting === "lake"}/>
    {props.setting !== "meadow" && <Water/>}
    {props.setting !== "lake" && <Shore meadow={props.setting === "meadow"}/>}
    {props.setting === "lake" && <svg className="scene-boat" viewBox="135 0 330 170"><FishingBoat/></svg>}
    {props.setting === "meadow" && <svg className="scene-ark" viewBox="40 22 520 292"><BoardingArk aboard={props.aboard}/></svg>}
  </div>;
}
