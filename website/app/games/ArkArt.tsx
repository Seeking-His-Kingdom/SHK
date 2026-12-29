import { useId } from "react";
import type { Animal } from "./arkRound";

// Small, self-contained illustrations also used on the collection and mode cards.
function Eyes({ y = 52, spread = 16 }: { y?: number; spread?: number }) {
  return <>{[-1, 1].map(side => <g key={side} transform={`translate(${50 + side * spread} ${y})`}>
    <ellipse rx="3.65" ry="4.7" fill="#392635" />
    <circle cx="-1" cy="-1.7" r="1.4" fill="#fff" />
    <ellipse cx={side * 5} cy="8" rx="5.5" ry="3.3" fill="#f7847b" opacity=".64" />
  </g>)}</>;
}

function Smile() {
  return <g fill="none" stroke="#542e30" strokeWidth="2.1" strokeLinecap="round">
    <path d="M50 64v3m-8 1q4 6 8-1 4 7 8 1" />
    <path fill="#663530" d="M45 61q5-2 10 0l-5 4Z" />
  </g>;
}

export function AnimalArt({ animal }: { animal: Animal }) {
  return <svg className="ark-animal" width="100" height="100" viewBox="0 0 100 100" aria-hidden="true">
    {animal === "Lion" && <>
      <path fill="#a64624" d="M27 12Q43 -2 57 9Q77 3 80 21Q100 26 94 46Q106 62 88 75Q88 93 68 91Q51 105 35 93Q13 97 12 77Q-4 70 5 51Q-3 31 16 25Q14 14 27 12Z" />
      <path fill="#d96129" d="M30 10Q47 -4 60 10Q77 4 79 23Q98 23 91 43Q104 57 87 68Q91 88 70 83Q57 99 45 85Q29 97 21 79Q2 80 9 62Q-5 47 12 37Q7 19 26 22Z" />
      <path fill="#f58636" d="M23 24Q30 9 42 16Q54 0 67 18Q82 16 81 31L58 46L21 39Z" />
      {[25, 75].map(x => <g key={x}><circle cx={x} cy="32" r="11" fill="#ffbd4a" /><circle cx={x} cy="32" r="6.5" fill="#a54123" /></g>)}
      <path fill="#ffbb43" d="M50 23C27 23 20 39 18 55C15 73 32 83 50 83S85 73 82 55C80 39 73 23 50 23" />
      <path fill="#ffda78" d="M26 46Q30 26 52 26L46 32L56 31Q30 35 26 46" />
      <path fill="#ffe2a2" d="M23 60Q25 79 50 81Q75 79 77 60Q64 65 50 55Q36 66 23 60" />
      <Eyes y={49} />
      <ellipse cx="43" cy="65" rx="11" ry="10" fill="#fff2cc" /><ellipse cx="57" cy="65" rx="11" ry="10" fill="#fff2cc" />
      <Smile />
    </>}
    {animal === "Rabbit" && <>
      <g stroke="#996a62" strokeWidth="2.6" fill="#fff8df">
        <path d="M32 52C7 30 16 0 25 3Q39 4 43 43M60 44Q65 0 79 4C93 9 79 44 69 52" />
        <path fill="#fec69f" stroke="none" d="M35 42Q17 10 25 10Q32 9 39 42M64 43Q74 7 79 12Q84 19 70 43" />
        <path d="M50 34Q22 34 18 59C0 80 26 94 50 94S100 80 82 59Q78 34 50 34Z" />
      </g>
      <path fill="#edd6ba" d="M14 70Q27 86 50 86T86 70Q85 92 50 92T14 70" />
      <Eyes y={60} spread={15} />
      <g transform="translate(0 8)"><path fill="#fff" stroke="#a68a7c" d="M46 70v7h8v-7" /><Smile /></g>
      <g stroke="#9b7560" strokeWidth="1.6" strokeLinecap="round"><path d="m9 69 15 3m-12 6 12-2m67-7-15 3m12 6-12-2" /></g>
    </>}
    {animal === "Brachiosaurus" && <g stroke="#21564a" strokeWidth="2.4" strokeLinejoin="round">
      <path fill="#5bb87c" d="M7 77Q20 85 29 71Q35 61 54 62L53 30L73 32L76 68Q90 71 89 88L80 88L74 78L61 77L59 89H49L47 81Q23 95 7 77Z" />
      <path fill="#7ed483" d="M28 91Q26 71 47 65L48 28L73 29L76 69Q85 76 82 91H70L66 82H48L44 91Z" />
      <path fill="#ffed9e" stroke="none" d="M66 45L72 41L74 72Q79 77 79 83H69Q66 77 56 78Q67 74 66 45Z" />
      <path fill="#25876b" stroke="none" d="M49 46q13 6 0 11M49 59q11 5-1 10M37 72q7-8 9-1t-9 1" />
      <path fill="#7ed483" d="M30 31C30 9 50 5 63 9Q82 15 80 36Q80 56 53 55Q23 54 30 31Z" />
      <path fill="#b5eb95" stroke="none" d="M39 21Q46 9 62 14Q47 15 39 21" />
      <g stroke="none" transform="translate(4 0)"><Eyes y={28} spread={12} /></g>
      <ellipse cx="50" cy="46" rx="23" ry="13" fill="#d5ee94" />
      <path fill="none" strokeLinecap="round" d="M42 41v1m15-1v1M42 48q8 8 16 0" />
    </g>}
    {animal === "Giraffe" && <>
      {[-1, 1].map(side => <g key={side} transform={`translate(50 0) scale(${side} 1)`}>
        <path fill="#ffbc39" stroke="#944720" strokeWidth="2.5" d="M15 35Q27 13 46 21Q44 43 21 43Z" />
        <path fill="#ee8052" d="M24 37Q32 24 41 25Q36 37 24 37" />
        <path stroke="#d17a21" strokeWidth="8" d="M10 31L16 11" />
        <circle cx="16" cy="10" r="7" fill="#88412a" />
      </g>)}
      <path fill="#ffca4e" stroke="#994522" strokeWidth="2.5" d="M50 19Q80 19 80 51L78 74H22L20 51Q20 19 50 19Z" />
      <path fill="#b45b29" d="M42 20q9-3 16 1l-1 9-10 4-7-6ZM22 42q1-8 7-13l7 7-3 7ZM77 40l-10 1-4-7 6-7q7 5 8 13M44 48l7-8 8 6-3 9-10 1Z" />
      <Eyes y={51} />
      <ellipse cx="50" cy="76" rx="32" ry="19" fill="#ffe6a6" stroke="#994522" strokeWidth="2.5" />
      <path fill="none" stroke="#763321" strokeWidth="3" strokeLinecap="round" d="M37 68l2 3m24-3-2 3M42 80q8 9 16 0" />
    </>}
    {animal === "Zebra" && <g stroke="#303048" strokeWidth="2.5">
      <path fill="#303048" d="M37 30L31 10Q40 9 45 13L44 3Q64 6 65 30" />
      <path fill="#fffaf2" d="M30 42Q4 38 8 10Q32 13 35 34M70 42Q96 38 92 10Q68 13 65 34" />
      <path stroke="none" fill="#ffab9e" d="M27 35Q15 33 14 18Q26 22 27 35M73 35Q85 33 86 18Q74 22 73 35" />
      <path fill="#fffaf2" d="M50 20C10 20 14 56 24 78H76C86 56 90 20 50 20Z" />
      <path fill="#303048" stroke="none" d="M42 20L50 47 58 20M30 25L42 41 22 35M70 25L58 41 78 35M19 42L31 48 18 51M81 42L69 48 82 51M19 56L32 60 21 66M81 56L68 60 79 66" />
      <g stroke="none"><Eyes y={51} spread={13} /></g>
      <ellipse cx="50" cy="77" rx="30" ry="18" fill="#62647f" />
      <path fill="none" strokeWidth="4" strokeLinecap="round" d="M37 72l2 2m24-2-2 2" />
      <path stroke="white" strokeLinecap="round" fill="none" d="M43 82q7 7 14 0" />
    </g>}
    {animal === "Panda" && <>
      {[22, 78].map(x => <g key={x}><circle cx={x} cy="24" r="17" fill="#262943" /><circle cx={x} cy="25" r="10" fill="#686186" /></g>)}
      <path fill="#fffcf3" stroke="#33324b" strokeWidth="3" d="M50 16C19 16 11 36 7 57Q2 91 50 91T93 57C89 36 81 16 50 16Z" />
      <path fill="#dddeee" d="M9 63Q19 83 50 83T91 63Q89 90 50 90T9 63" />
      {[-1, 1].map(side => <g key={side} transform={`translate(50 0) scale(${side} 1)`}>
        <ellipse cx="20" cy="51" rx="13" ry="17" transform="rotate(-34 20 51)" fill="#33324b" />
        <circle cx="17" cy="50" r="7" fill="white" />
      </g>)}
      <Eyes y={50} spread={17} />
      <g transform="translate(0 2)"><Smile /></g>
    </>}
    {animal === "Elephant" && <>
      {[0, 1].map(i => <g key={i} transform={i ? "translate(100 0) scale(-1 1)" : undefined}>
        <path fill="#5076a3" d="M40 33Q0 -1 2 42Q-1 93 38 72Z" />
        <path fill="#83abcd" d="M38 29Q0 1 3 43Q5 83 35 69Z" />
        <path fill="#ecaaa8" d="M29 34Q8 15 10 44Q12 65 25 64Z" />
      </g>)}
      <path fill="#608ebc" d="M20 55Q18 12 51 12T80 55Q80 78 50 81Q20 78 20 55" />
      <path fill="#9fc9df" d="M21 51Q21 13 50 13T79 51Q79 74 50 74T21 51" />
      <path fill="#608ebc" d="M44 16Q35 3 51 11Q68 2 54 18" />
      <path fill="none" stroke="#d9edf4" strokeWidth="3.3" strokeLinecap="round" d="M31 35Q34 26 42 24" />
      <Eyes y={50} />
      <path d="M38 61Q40 92 57 93Q72 95 74 78L63 75Q58 88 61 61" fill="#9fc9df" stroke="#537daa" strokeWidth="2.5" strokeLinejoin="round" />
      <path stroke="#7097bb" strokeWidth="2.4" strokeLinecap="round" d="M42 62h9m-8 7h7m-5 7h6" />
      <ellipse fill="#527aa6" cx="68.5" cy="75" rx="6.5" ry="3.7" />
    </>}
  </svg>;
}

export function ArkBoat({ aboard }: { aboard: readonly Animal[] }) {
  const timber = useId();
  return <g>
    <defs>
      <linearGradient id={timber} x2=".1" y2="1">
        <stop stopColor="#ce7033" /><stop offset="1" stopColor="#863e26" />
      </linearGradient>
    </defs>
    <g stroke="#743f2a" strokeWidth="5" strokeLinejoin="round">
      <path fill="#e9a253" d="M120 83H480V200H120Z" />
      <path stroke="#cc783d" strokeWidth="3" d="M124 126H475M124 152H475" />
      <path fill="#be5030" d="M96 101L165 34H435L504 101Z" />
      <path fill="none" stroke="#ea7d3b" strokeWidth="8" d="M123 88H479M145 65H454M165 44H434" />
      <path stroke="#733426" strokeWidth="9" strokeLinecap="round" d="M99 101H501" />
    </g>
    {[0, 1, 2].map(i => {
      const a = aboard[i];
      return <g key={i} transform={`translate(${145 + 108*i} 112)`}>
        <rect width="94" height="67" rx="21" fill="#653722" stroke="#ffc765" strokeWidth="6" />
        <rect x="5" y="5" width="84" height="57" rx="17" fill="#3a2930" />
        {a && <g className="ark-arrival">
          <g transform="translate(0 13) scale(.48)"><AnimalArt animal={a} /></g>
          <g transform="translate(46 13) scale(.48)"><AnimalArt animal={a} /></g>
        </g>}
      </g>;
    })}
    <path d="M65 169Q300 188 535 169Q514 239 438 251H162Q86 239 65 169Z" fill={"url(#" + timber + ")"} stroke="#763e24" strokeWidth="6" />
    <path fill="none" stroke="#8b4126" strokeWidth="4" d="M76 191Q300 212 524 191M97 217Q300 235 504 217" />
    <path d="M65 169Q300 188 535 169" fill="none" stroke="#ffbe5b" strokeWidth="12" strokeLinecap="round" />
    {[126,165,204,396,435,474].map(x=><circle key={x} cx={x} cy="190" r="4" fill="#6e361e" />)}
  </g>;
}

export function ArkScene({ aboard = [], cover = false }: { aboard?: readonly Animal[]; cover?: boolean }) {
  const id = useId();
  const paint = (key: string) => "url(#" + id + key + ")";
  return <svg className="ark-scene" viewBox={cover ? "0 0 600 360" : "0 0 600 620"}
    preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id={id+"sky"} x2="0" y2="1">
        <stop stopColor="#80d5f5" /><stop offset="1" stopColor="#fff6cc" />
      </linearGradient>
      <linearGradient id={id+"grass"} x2=".3" y2="1">
        <stop stopColor="#dce987" /><stop offset="1" stopColor="#88c75e" />
      </linearGradient>
      <g id={id+"flower"}>
        <path d="M0 8v15m0-3q-8-12-12-7q1 6 12 7" fill="#498945" stroke="#498945" strokeWidth="2" />
        <path d="M0-4C-8-18-14-2-6 0C-19 7-4 15 0 6C8 17 16 3 6 0C13-10 2-15 0-4" fill="#fff9d4" />
        <circle r="4.5" fill="#ffac38" />
      </g>
    </defs>
    <path fill={paint("sky")} d="M0 0H600V270H0Z" />
    <circle cx="503" cy="67" r="51" fill="#fff4b4" opacity=".6" />
    <circle cx="503" cy="67" r="39" fill="#ffdf6d" />
    <path fill="#fffce7" d="M-24 85q8-33 41-25Q26 7 79 31q19 8 21 34q34-9 43 20ZM432 111q7-25 41-19q21-42 55-15q50-36 80 34Z" />
    <path fill="#82c5a0" d="M0 172Q74 55 225 172Q426 89 600 160V223H0Z" />
    <path fill="#549c78" d="M0 151Q66 135 157 191L484 183Q563 115 600 140V241H0Z" />
    <path fill="#4fadb9" d="M0 206Q322 189 600 204V300H0Z" />
    <g fill="none" stroke="#a7e4d6" strokeWidth="5" strokeLinecap="round">
      <path d="M12 223h58m6 16h47m377-17h34m-7 19h65M30 253h34" />
    </g>
    <path fill={paint("grass")} d="M0 242Q140 289 310 263T600 249V622H0Z" />
    <path fill="#b7d76a" d="M0 279Q172 245 285 280Q410 320 600 269V310Q437 357 274 310T0 325" />
    <BoardingArk aboard={aboard} />
    {[0,1].map(i=><g key={i} transform={i ? "translate(600) scale(-1 1)" : undefined}>
      <path fill="#439058" d="M0 159Q40 130 39 200Q65 165 71 226Q130 211 109 265L0 293" />
      <path fill="#6fbb55" d="M0 212Q51 181 51 247Q83 210 106 264Q142 230 180 279L0 300" />
      <path fill="#398748" d="M0 251Q29 212 44 266Q94 244 98 288Q43 288 0 314" />
      <use href={"#"+id+"flower"} x="38" y="264" /><use href={"#"+id+"flower"} x="124" y="272" />
      <path fill="#549447" d="M0 513Q29 571 20 600Q64 555 74 605Q105 583 144 622H0Z" />
      <use href={"#"+id+"flower"} x="49" y="592" />
    </g>)}
    {cover && <>
      <ellipse cx="300" cy="333" rx="147" ry="14" fill="#689347" opacity=".65" />
      <g transform="translate(154 192) scale(1.5)"><AnimalArt animal="Lion" /></g>
      <g transform="translate(305 192) scale(1.5)"><AnimalArt animal="Lion" /></g>
    </>}
  </svg>;
}

export function BoardingArk({ aboard }: { aboard: readonly Animal[] }) {
  return <>
    <ArkBoat aboard={aboard} />
    <path fill="#8ba950" d="M189 301Q319 331 424 290L329 244Z" />
    <path fill="#ffcb73" stroke="#87411f" strokeWidth="6" strokeLinejoin="round" d="M265 192H335L391 295H209Z" />
    <path stroke="#b36a38" strokeWidth="5" d="M260 209h81M251 225h98M241 243h118M231 264h138M220 284h160" />
    <path stroke="#ffdf88" strokeWidth="6" strokeLinecap="round" d="M266 196L214 293M334 196L386 293" />
  </>;
}
