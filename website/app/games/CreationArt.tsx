import { useId } from "react";
import { AnimalArt } from "./ArkArt";
import { LittleFish } from "./FishingArt";
import type { Creature } from "./homesRound";

type Bird = "Bluebird" | "Parrot" | "Dove";

function FlyingBird({ kind }: { kind: Bird }) {
  const [body, shade, wing, tips, beak] = {
    Bluebird: ["#69ccff", "#1775c2", "#3b9bed", "#254b92", "#ffa92c"],
    Parrot: ["#ff7453", "#be3544", "#ffd241", "#187982", "#fac152"],
    Dove: ["#fffdf5", "#cccfed", "#f1ecff", "#918dba", "#ef9257"],
  }[kind];
  return <svg viewBox="0 0 156 132" aria-hidden="true">
    <g stroke="#273557" strokeWidth="3.2" strokeLinejoin="round">
      <path fill={shade} d="M83 73Q63 19 91 3Q100 10 93 30Q109 8 113 17Q121 26 103 50L107 65Z" />
      <path fill={tips} d="M54 70Q24 72 7 92Q-1 102 26 97Q10 118 25 114Q37 112 47 97Q34 126 47 124Q67 118 75 90" />
      <path fill={body} d="M26 68Q61 71 83 42Q102 15 129 32C159 52 141 99 109 111Q65 127 26 68Z" />
      <path stroke="none" fill={shade} d="M30 70Q86 96 130 81Q125 104 99 112Q58 116 30 70" />
      <path stroke="none" fill={kind === "Dove" ? "#fff" : "#fff0c2"}
        d="M83 97Q78 73 106 72Q137 72 139 60Q136 103 98 111Q85 113 83 97Z" />
      <path fill={beak} d={kind === "Parrot" ? "M131 54Q157 52 151 79L141 73L129 68Z" : "M132 55 153 61 132 70Z"} />
      {kind === "Parrot" && <ellipse cx="111" cy="55" rx="19" ry="18" fill="#ffedc0" stroke="none" />}
      <circle cx="114" cy="54" r="9.5" fill="#273557" stroke="none" />
      <circle cx="117" cy="50" r="3.4" fill="white" stroke="none" />
      <ellipse cx="102" cy="68" rx="8" ry="4" fill="#fa8c83" stroke="none" />
      <path d="M117 73q6 6 12-1" strokeLinecap="round" fill="none" />
      <g className="homes-wing">
        <path fill={wing} d="M81 71Q81 42 23 9Q15 8 20 24L29 37Q-2 19 8 41L25 59Q-2 51 14 70Q43 92 69 86Q82 84 81 71Z" />
        <path fill={tips} stroke="none" d="M22 13Q19 23 43 49Q29 43 10 34Q6 41 37 65Q7 53 13 65Q31 83 61 84Q46 73 52 67Q40 58 50 53Q42 39 50 33Z" />
        <path fill="none" stroke="#fff" opacity=".6" strokeLinecap="round" d="M55 42Q70 54 72 65" />
      </g>
    </g>
  </svg>;
}

function Face({ x = 50, y = 50, gap = 12 }: { x?: number; y?: number; gap?: number }) {
  return <g transform={`translate(${x} ${y})`} stroke="none">
    {[-1, 1].map(side => <g key={side} transform={`translate(${gap * side} 0)`}>
      <ellipse rx="3.8" ry="5" fill="#273557" />
      <circle cx="-1" cy="-1.7" r="1.5" fill="white" />
      <ellipse cx={side * 3} cy="7" rx="4.8" ry="2.6" fill="#ff827e" />
    </g>)}
    <path d="M-4 6q4 6 8 0" stroke="#273557" fill="none" strokeLinecap="round" />
  </g>;
}

function Owl() {
  return <>
    <path fill="#bf713e" d="M35 43Q18 24 3 34Q1 51 12 52Q9 69 23 63L38 69M65 43Q82 24 97 34Q99 51 88 52Q91 69 77 63L62 69" />
    <path fill="#ffb531" d="M36 80q-7 11 3 12l7-9m18-3q7 11-3 12l-7-9" />
    <ellipse cx="50" cy="62" rx="28" ry="24" fill="#ffd895" />
    <path d="M38 68l4 4 4-4m8 0 4 4 4-4m-16 7 4 4 4-4" fill="none" stroke="#bd6635" />
    <path fill="#9f5333" d="M20 11L35 20Q50 15 65 20L80 11L78 31Q95 65 50 65T22 31Z" />
    {[36,64].map(x => <g key={x} stroke="none">
      <circle cx={x} cy="41" r="16" fill="#fff5d4" />
      <circle cx={x} cy="41" r="10" fill="#29314f" />
      <circle cx={x-3} cy="38" r="3.5" fill="white" />
    </g>)}
    <path fill="#ffb624" d="M44 50L50 58 56 50 50 47Z" />
  </>;
}

function Butterfly() {
  return <>
    {[-1, 1].map(side => <g key={side} transform={`translate(50 0) scale(${side} 1)`}>
      <path fill="#9652c5" d="M3 61C13 44 53 45 38 76S6 90 3 61Z" />
      <path fill="#ff799e" d="M5 38C32 -1 56 13 44 43Q39 60 11 59Z" />
      <path fill="#ffe881" stroke="none" d="M16 47Q31 23 38 28Q42 43 16 47Z" />
      <circle fill="#ffaacb" stroke="none" cx="25" cy="71" r="8" />
      <path fill="none" d="M4 38Q3 15 14 11" />
      <circle cx="14" cy="11" r="3" fill="#273557" />
    </g>)}
    <ellipse cx="50" cy="65" rx="8" ry="20" fill="#664895" />
    <circle cx="50" cy="44" r="17" fill="#ffe58d" />
    <Face y={42} gap={8} />
  </>;
}

function Bee() {
  return <>
    <path fill="#c1f5fc" d="M47 46C-10 14 44 -16 47 46C56 -14 108 22 47 46Z" />
    <path fill="#fff" stroke="none" d="M32 17q-9 5 3 14Q30 24 32 17M63 19q10 1 4 11Q68 22 63 19" />
    <path fill="#31334b" d="M15 53L2 58 17 64Z" />
    <ellipse cx="39" cy="58" rx="29" ry="23" fill="#ffbf27" />
    <path stroke="none" fill="#31334b" d="M23 39Q14 55 22 76L32 80Q23 56 35 35ZM45 36Q30 57 44 81L54 78Q43 56 56 40Z" />
    <path fill="none" d="M67 38Q61 16 55 22M78 35Q82 13 91 20" />
    <circle cx="55" cy="22" r="3" /><circle cx="91" cy="20" r="3" />
    <circle cx="71" cy="56" r="24" fill="#ffdb4e" />
    <Face x={71} y={54} />
  </>;
}

function Whale() {
  return <>
    <path fill="#74dcff" stroke="#2685c1" d="M62 35Q39 13 49 12Q56 9 62 35Q62 2 73 8Q79 12 62 35Z" />
    <path fill="#4277bf" d="M24 63Q12 63 10 46Q17 44 22 50Q23 38 34 39Q36 55 24 63Z" />
    <path fill="#5eaff0" d="M20 58Q34 69 36 52C41 14 95 20 95 57Q95 88 59 88Q25 88 20 58Z" />
    <path stroke="none" fill="#d6f9ff" d="M28 70Q46 78 61 72Q80 67 92 63Q88 86 59 86Q39 86 28 70" />
    <path fill="#4277bf" d="M49 65Q30 63 35 77Q44 83 53 72" />
    <Face x={67} y={54} gap={14} />
  </>;
}

function Octopus() {
  return <>
    {[-1, 1].map(side => <g key={side} transform={`translate(50 0) scale(${side} 1)`}>
      <path fill="#d74b7a" d="M18 52Q34 64 39 47C41 40 49 43 47 52Q42 73 20 66Z" />
      <path fill="#eb5988" d="M19 53Q27 71 39 67C47 64 49 74 41 78Q23 86 11 61Z" />
      <path fill="#ff7794" d="M12 54Q19 67 21 75C25 86 35 75 36 84Q36 93 23 91Q13 89 4 63Z" />
      <path fill="#ff8ca3" d="M1 59Q-1 70 3 83C7 98 22 92 16 85Q10 78 12 61Z" />
    </g>)}
    <path fill="#ff7794" d="M24 54C9 -6 91 -6 76 54Q78 67 50 67T24 54Z" />
    <path stroke="#ffcfcb" strokeWidth="4" strokeLinecap="round" fill="none" d="M32 28q4-7 12-8" />
    <Face y={43} gap={14} />
  </>;
}

function Dolphin() {
  return <>
    <path fill="#407eb2" d="M35 40Q39 22 26 15Q41 12 53 29M19 72Q0 65 3 85Q12 77 19 81Q24 94 35 91Q35 75 19 72Z" />
    <path fill="#69c6e4" d="M17 76C11 20 69 9 81 40Q107 44 92 54Q85 58 78 57Q66 72 42 64Q27 61 21 78Z" />
    <path fill="#dbf9ff" stroke="none" d="M21 72Q32 45 57 52Q79 60 94 48Q94 56 77 55Q62 70 43 62Q26 61 21 72" />
    <path fill="#469aca" d="M43 51Q35 66 50 78Q60 69 56 57" />
    <path strokeLinecap="round" d="M70 47Q74 54 86 50" fill="none" />
    <circle cx="62" cy="40" r="6" fill="#273557" />
    <circle stroke="none" cx="64" cy="38" r="2.5" fill="white" />
    <ellipse cx="62" cy="50" rx="6" ry="3" fill="#ff9691" stroke="none" />
  </>;
}

function Pterodactyl() {
  return <>
    <path fill="#ae5487" d="M41 59Q23 44 3 25L12 69Q27 60 43 78L54 71Q70 56 94 59L90 16Q77 40 51 48Z" />
    <path fill="#f89976" d="M44 63Q30 35 3 25Q15 45 12 69Q28 55 44 73M51 59Q79 36 90 16Q85 37 94 59Q74 48 58 71" />
    <path fill="none" stroke="#c6566d" d="M9 32L33 59M86 26L67 56" />
    <path fill="#af5078" d="M43 69L30 82L44 80L50 90L56 71Z" />
    <path fill="#eb6d63" d="M42 41Q36 36 38 29L28 16Q41 21 56 18Q74 16 75 35L65 45C48 56 75 75 49 78Q31 78 37 59Z" />
    <path stroke="none" fill="#ffe5ab" d="M58 48Q49 54 55 69Q57 76 48 76Q39 63 49 49Z" />
    <path fill="#ffc049" d="M62 35L97 48Q59 54 51 41Z" />
    <path fill="none" strokeLinecap="round" d="M60 42L85 47" />
    <circle fill="#283454" cx="55" cy="31" r="6" />
    <circle fill="#fff" stroke="none" cx="57" cy="29" r="2.4" />
    <ellipse fill="#ffaf88" stroke="none" cx="46" cy="37" rx="5" ry="3" />
  </>;
}

function Mosasaurus() {
  return <>
    <path fill="#387ca7" d="M34 61Q10 61 13 38Q1 43 6 59L2 72Q13 70 16 64L33 76M56 59Q68 80 78 75L71 57Z" />
    <path fill="#36b6b8" d="M12 56Q26 65 36 42Q45 21 67 28Q75 30 83 38L94 41Q100 46 95 52Q84 67 62 62Q49 59 40 67Q19 79 12 56Z" />
    <path fill="#8be1bd" stroke="none" d="M20 65Q31 70 42 58Q52 48 65 52L95 48Q85 64 63 60Q49 57 39 65Q28 72 20 65" />
    <path fill="#2c607f" stroke="none" d="M39 39L49 46L44 34M48 31L55 40L54 29M30 55L40 57L35 48" />
    <path fill="#36b6b8" d="M49 57Q32 63 35 82Q47 80 54 64" />
    <path fill="#285074" d="M63 48Q78 54 96 47Q94 59 76 58Q69 57 63 48Z" />
    <path fill="white" stroke="none" d="M69 51L73 56L76 52L80 57L84 51L87 55L91 50Q80 53 69 51" />
    <circle cx="64" cy="39" r="5.5" fill="#273557" />
    <circle cx="66" cy="37" r="2.3" stroke="none" fill="#fff" />
    <ellipse cx="56" cy="48" rx="5" ry="3" fill="#ff9490" stroke="none" />
    <circle cx="85" cy="43" r="1.6" stroke="none" fill="#273557" />
  </>;
}

const extraCreatures = { Pterodactyl, Mosasaurus, Owl, Butterfly, Bee, Whale, Octopus, Dolphin };

export function CreatureArt({ animal }: { animal: Creature }) {
  switch (animal) {
    case "Lion": case "Elephant": case "Rabbit":
    case "Brachiosaurus": case "Giraffe": case "Zebra": case "Panda": return <AnimalArt animal={animal} />;
    case "Striped fish": return <LittleFish kind="orange stripes" />;
    case "Spotted fish": return <LittleFish kind="purple spots" />;
    case "Diamond fish": return <LittleFish kind="yellow diamond" />;
    case "Bluebird": case "Parrot": case "Dove": return <FlyingBird kind={animal} />;
    default: {
      const Picture = extraCreatures[animal];
      return <svg viewBox="0 0 100 100" aria-hidden="true">
        <g stroke="#273557" strokeWidth="2.5" strokeLinejoin="round"><Picture /></g>
      </svg>;
    }
  }
}

function Daisy({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M0 3v24Q-16 26-17 12Q-5 12 0 25Q6 11 17 13Q14 28 0 28" fill="#327644" stroke="#327644" strokeWidth="3" />
    {[0,72,144,216,288].map(a => <ellipse key={a} cy="-9" rx="6" ry="8" transform={`rotate(${a})`} fill="#fffbea" />)}
    <circle r="6" fill="#ffac29" />
  </g>;
}

export function Landscape({ cover = false }: { cover?: boolean }) {
  const id = useId();
  return <svg className="homes-art" viewBox={cover ? "0 111 600 360" : "0 0 600 600"} aria-hidden="true">
    <defs>
      <linearGradient id={id+"sky"} x2="0" y2="1">
        <stop stopColor="#45b8f1" /><stop offset=".67" stopColor="#adebfd" /><stop offset="1" stopColor="#fff7cd" />
      </linearGradient>
      <linearGradient id={id+"water"} x2=".18" y2="1">
        <stop stopColor="#76edd6" /><stop offset=".37" stopColor="#10c3d3" />
        <stop offset="1" stopColor="#1265a1" />
      </linearGradient>
      <linearGradient id={id+"grass"} x2="0" y2="1">
        <stop stopColor="#dfed76" /><stop offset=".72" stopColor="#9cd652" /><stop offset="1" stopColor="#6baf50" />
      </linearGradient>
    </defs>
    <path d="M0 0H600V278H0Z" fill={`url(#${id}sky)`} />
    <g transform={cover ? "translate(508 167) scale(.68)" : "translate(505 84)"}>
      <circle r="80" fill="#ffedab" opacity=".27" />
      {Array.from({length:12}, (_,i) => <path key={i} d="M0-57V-69" strokeWidth="8" strokeLinecap="round"
        stroke="#fff3a5" transform={`rotate(${15+i*30})`} />)}
      <circle r="47" fill="#ffde57" stroke="#fff5bd" strokeWidth="6" />
      <circle cx="-5" cy="-7" r="36" fill="#ffec78" />
      <path d="M-29-11Q-22-31-4-31" fill="none" stroke="#fffccf" strokeLinecap="round" strokeWidth="7" />
    </g>
    <g fill="#fffef2">
      <path d="M0 44Q20 32 45 52Q72 3 116 32Q136 42 136 63Q164 48 184 77Q220 74 222 94H0Z" />
      <path d="M0 156Q15 125 52 133Q82 75 135 119Q157 115 176 144Q201 145 206 156Z" opacity=".84" />
      <path d="M600 96Q578 73 547 101Q539 124 514 127Q488 122 480 146Q432 133 414 162H600Z" />
      <path d="M368 212Q383 197 409 199Q423 166 454 181Q474 175 479 192Q504 191 513 212Z" opacity=".8" />
    </g>
    <path fill="#dbf6ff" d="M0 78Q25 58 63 82Q90 57 124 74L149 90H0M600 131Q575 104 536 141Q520 133 488 156H600" />
    <g fill="none" stroke="#416382" strokeWidth="4.4" strokeLinecap="round">
      <path d="M69 75q14-9 28 4 5-13 22-13M142 105q14-5 21 7 9-11 20-7M413 69q8-9 18-3 3-10 14-11" />
    </g>
    <path fill="#70b1ad" d="M0 217Q70 183 121 216Q165 151 202 185L287 254Q374 207 404 226L464 259H0Z" />
    <path fill="#e6fbfc" d="M128 207Q164 151 202 185L232 210L190 195L181 205L164 189Z" />
    <path fill="#4c9980" d="M0 185Q54 169 103 203Q149 230 179 222Q210 208 249 235L340 279H0Z" />
    <path fill="#8bc65c" d="M0 225Q108 201 218 260L58 314H0Z" />
    <path fill="#5aaf7e" d="M600 221Q544 211 511 243Q475 232 438 258H600Z" />
    <path fill={`url(#${id}water)`} d="M0 256H600V600H0Z" />
    <path d="M403 263h38m64 0h93m-213 18h77m22 12h45m13-10h27m-124 27h48m-92 26h43m59-6h35" stroke="#e1fff1" strokeLinecap="round" strokeWidth="6" />
    <path fill="#e4fff2" opacity=".18" d="M355 354 320 600H234L316 351ZM399 354 359 527 449 355ZM547 345 425 600H503L579 345Z" />
    <path d="M306 347q20-18 40 0T386 347T426 347T466 347T506 347T546 347T586 347T626 347" fill="none" stroke="#b4fff3" strokeWidth="8" />
    <path fill="#fed68f" stroke="#cefff1" strokeWidth="12" d="M-20 256Q148 228 266 295Q349 339 304 426Q268 486 333 614H-20Z" />
    <path fill={`url(#${id}grass)`} d="M0 242Q171 218 284 315Q305 353 274 418T298 600H0Z" />
    <path fill="#80bf54" d="M0 290Q77 259 226 320Q177 285 172 275Q218 279 263 318L250 359Q63 317 0 392Z" />
    <ellipse cx="68" cy="378" rx="86" ry="19" fill="#52943f" opacity=".65" />
    <path d="M27 378Q59 314 15 245L41 261 57 304 93 243 74 319Q67 353 96 376L66 371 58 385 44 373Z" fill="#86512f" />
    <path d="M46 366Q59 347 49 287L59 313Q70 328 56 362Z" fill="#c17a39" />
    <path fill="#388755" d="M0 210Q14 174 63 193Q113 173 127 221Q185 241 150 288Q129 305 103 289Q51 326 20 280L0 292Z" />
    <path fill="#63b846" d="M0 190Q19 167 52 181Q85 153 119 182Q131 191 127 214Q160 207 171 241Q158 279 121 265Q95 284 62 264Q21 280 0 254Z" />
    <path fill="#a6da4a" d="M0 190Q19 167 52 181Q85 153 119 182Q131 191 127 214Q87 193 79 219Q49 192 26 226L0 217Z" />
    <g fill="#fc7663"><circle cx="35" cy="239" r="10" /><circle cx="88" cy="197" r="11" /><circle cx="125" cy="245" r="9" /></g>
    <path d="M18 425q-17-30-30-29M241 381q4-25 23-28M242 385q-5-15-14-17M148 375l-9-18m10 18 9-24" stroke="#6dad40" strokeWidth="7" strokeLinecap="round" />
    <path fill="#398455" d="M0 478Q47 476 40 527Q94 501 115 558Q202 587 253 537Q273 544 293 600H0Z" />
    <path d="M16 596Q4 565 29 542L57 566Q70 520 100 563Q120 530 151 575Q216 566 236 579L264 548Q284 561 298 600Z" fill="#65b44b" />
    <Daisy x={36} y={510}/><Daisy x={245} y={489} size={.68}/><Daisy x={86} y={555} size={1.2}/>
    <Daisy x={193} y={555} size={.82}/><Daisy x={261} y={547}/><Daisy x={163} y={349} size={.8}/>
    <path fill="#185887" d="M330 598Q392 557 437 579Q534 534 600 486V600H330Z" />
    <path fill="#148b8c" d="M600 489Q566 442 589 407Q528 434 562 493Q517 463 533 415Q494 436 515 505L554 595H600Z" />
    <path fill="#53d8a6" d="M600 560Q546 491 583 454Q530 470 567 547Q524 524 544 499Q509 512 521 559L554 592H600Z" />
    <path d="M424 599Q381 570 399 530M397 557Q376 565 371 542M401 577Q426 574 433 553M557 578Q516 564 520 531M527 552Q546 558 550 536" fill="none" stroke="#ff907b" strokeLinecap="round" strokeWidth="14" />
    <path d="M340 600Q350 566 393 586Q428 565 443 588Q503 559 569 573Q575 546 600 557V600Z" fill="#f6d393" />
    <g fill="#fff3" stroke="#bcfff4" strokeWidth="3">
      <circle cx="555" cy="370" r="10" /><circle cx="577" cy="395" r="5" />
      <circle cx="352" cy="409" r="8" /><circle cx="368" cy="390" r="4" />
      <circle cx="334" cy="488" r="11" /><circle cx="344" cy="510" r="5" />
      <circle cx="475" cy="542" r="8" />
    </g>
  </svg>;
}
