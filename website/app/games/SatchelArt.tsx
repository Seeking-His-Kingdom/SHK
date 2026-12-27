import { useId } from "react";
import type { Item } from "./satchelRound";

function Drawing({ item, gold, wood }: { item: Item; gold: string; wood: string }) {
  switch (item) {
    case "Crown": return <>
      <path fill="#ab453a" d="m15 39 17-16 17 24 19-24 17 17-13 30H24Z"/>
      <path fill={gold} d="m8 31 24 17 18-30 18 30 24-17-13 44H21Z"/>
      <path fill="#fffa9b" stroke="none" d="m14 39 17 14 16-25-10 29H22Zm69 4-7 13-8 1Z"/>
      <path fill={gold} d="M20 67Q50 61 80 67L79 81Q50 75 21 81Z"/>
      <path fill="#ef5359" d="m50 39 9 13-9 10-9-10Z"/>
      <path stroke="#fff6de" strokeWidth="2" d="m47 51 3-5"/>
      {[10,50,90].map(x=><circle key={x} cx={x} cy={x===50?17:30} r="5" fill="#ffd359"/>)}
      {[30,50,70].map(x=><circle key={x} cx={x} cy={x===50?71:73} r="3.7" fill="#30ccce" strokeWidth="2"/>)}
    </>;
    case "Harp": return <>
      <path stroke="#a04a1b" strokeWidth="3" d="M33 29v41m9-38v37m9-36v38m9-36v40m9-48v52"/>
      <path fill={gold} d="M23 23q7-16 28-5 18 11 28-3l5 10q-10 18-34 7-18-9-19 0Z"/>
      <path fill={wood} d="M77 24q-19 35-45 48L19 34q-10-22 12-22c12 0 18 15 6 19q-7 2-8-6c-7 6 3 24 16 40 15-2 32-31 32-41Z"/>
      <path fill={gold} d="m34 75 42-47 8 6-32 44Z"/>
      <path fill="#d87b26" d="M74 15q9-11 16 0L80 35 68 25Z"/>
      <path fill={gold} d="M28 73h32l4 12H21Z"/><path stroke="#fff6af" d="m47 69 21-24"/>
      <circle cx="45" cy="79" r="3" fill="#13acb1" strokeWidth="1.5"/>
    </>;
    case "Sling": return <>
      <path fill="none" stroke="#582d24" strokeWidth="8" d="M25 62Q-3 39 27 16 54-3 69 25T85 53M40 72Q73 73 71 46T80 19"/>
      <path fill="none" stroke="#e6964e" strokeWidth="3" d="M25 62Q-3 39 27 16 54-3 69 25T85 53M40 72Q73 73 71 46T80 19"/>
      <path fill={wood} d="M15 54Q36 45 51 74L41 83Q18 79 15 54Z"/>
      <path stroke="#ffe4a4" strokeDasharray="2 4" fill="none" strokeWidth="2" d="M20 57Q27 76 43 77"/>
      <path fill="#aabfc4" d="M26 48q5-16 19-9t2 21q-15 6-21-12ZM63 73q14-15 24 1t-19 10Z"/>
      <path stroke="white" d="m33 46 5-3m34 31 5-1"/>
    </>;
    case "Basket": return <>
      <path fill="#38957b" d="M20 75Q3 49 14 15q6 35 18 42Q28 30 48 12q-9 27-4 52M72 72q-7-36 14-53L83 62"/>
      <path fill="#774021" d="M12 44Q50 23 88 44L76 74H24Z"/>
      <path fill="#70cacb" d="M25 55q2-28 26-27 22 4 25 30Z"/>
      <path fill="#fff1c6" d="M29 48q13-19 38-10L56 57Z"/>
      <path fill={gold} d="M10 45Q50 55 90 45L77 79Q52 88 23 79Z"/>
      <path stroke="#ab5726" fill="none" strokeWidth="2.5" d="M19 58Q50 65 81 58M22 69Q50 77 78 69M33 54l6 27m11-28v28m17-27-6 27"/>
      <path stroke="#f4b34b" d="M12 46Q50 58 88 46" strokeWidth="6"/>
    </>;
    case "Staff": return <>
      <path fill={wood} d="m19 86 29-58q5-13 17-15 16-2 20 14 1 13-11 20l-6-9q8-6 4-11t-11 2L29 91Z"/>
      <path fill="none" stroke="#ffe8a2" d="m29 77 28-53q8-10 17-3"/>
      <path fill="#16a9b8" d="m37 47 16 9-6 12-16-9Z"/><path stroke="#ffe58b" d="m38 55 8 4"/>
    </>;
    case "Stone tablets": return <>
      {[-1,1].map(n=><g key={n} transform={"translate(50 13) rotate("+n*7+") scale("+n+" 1)"}>
        <path fill="#8794a5" d="M1 70V20Q1 0 20 0t19 20v50Z"/>
        <path fill="#dee6e4" d="M1 64V20Q1 0 19 0t15 20v44Z"/>
        <path fill="none" stroke="#737789" d="M9 21h17M10 31h15M9 41h17M10 51h13"/>
        <path stroke="white" fill="none" d="M7 15q3-10 13-10"/>
      </g>)}
    </>;
    case "Letter": return <g transform="rotate(-12 50 50)">
      <path fill="#efa954" d="M25 14h58q12 0 8 15H32Z"/>
      <path fill="#ffe9ad" d="M25 14Q12 14 15 33l6 45 59 4-5-51q-2-15 8-17Z"/>
      <path fill="#f9ca73" d="M12 70h54q0 16 14 12-1 6-13 6H23Q8 87 12 70Z"/>
      <path stroke="#ad6943" fill="none" d="M28 30h34M29 40h33m-32 9h16"/>
      <path fill="#c94235" d="m57 61-7 23 10-5 7 5 3-24"/>
      <circle cx="62" cy="57" r="12" fill="#e55841"/><path fill="#ffca57" stroke="none" d="m62 49 6 8-6 7-6-7Z"/>
    </g>;
    case "Scepter": return <g transform="rotate(34 50 50)">
      <rect x="46" y="34" width="9" height="57" rx="4" fill={gold}/>
      <path fill={gold} d="m36 28 14-22 14 22-14 15Z"/>
      <path fill="#48d2d1" d="m50 15 7 12-7 9-7-9Z"/>
      <path fill={wood} d="M42 66h16v18H42Z"/>
      {[39,65,84].map(y=><rect key={y} x="40" y={y} width="20" height="7" rx="3" fill={gold}/>)}
    </g>;
    case "Ark": return <>
      <path fill={wood} d="M7 47h86Q91 78 71 79H28Q12 75 7 47Z"/>
      <path fill="#ffcd78" d="M24 28h52v20H24Z"/>
      <path fill="#d46536" d="M16 31 36 15h30l18 16Z"/>
      <path stroke="#492f2e" strokeWidth="6" d="M33 39h1m10 0h1m10 0h1m10 0h1"/>
      <path fill="none" stroke="#f9bd63" d="M14 55h72m-68 9h64"/>
      <path fill="#32b2d1" stroke="#225684" d="M8 74q10 9 21 0 11 9 21 0 11 9 21 0 10 9 21 0l-9 11H19Z"/>
    </>;
    case "Dove": return <>
      <path fill="#dae9ed" d="m44 46 1-34Q72 24 67 49Z"/>
      <path fill={gold} d="m78 37 17 8-17 6Z"/>
      <path fill="#fffef5" d="M55 48Q64 21 79 35q9 11-1 25-12 17-40 10L20 81 5 67l23-8Q11 37 12 13q20 4 43 35Z"/>
      <path fill="#c7e3e6" stroke="none" d="m22 33 25 15L25 23l31 28q-14 7-22 2Z"/>
      <circle cx="74" cy="42" r="2.7" fill="#273548" stroke="none"/>
      <path stroke="#9cbbcb" fill="none" d="M27 61q12 5 23 2"/>
    </>;
    case "Olive leaf": return <>
      <path stroke="#285d42" fill="#78b645" d="M18 78Q7 25 88 14 81 78 18 78Z"/>
      <path fill="#ade04e" stroke="none" d="M20 71Q17 27 81 18Z"/>
      <path stroke="#295c3f" strokeWidth="4" fill="none" d="M11 88Q28 56 79 23M32 60l5-22M46 49l22-2"/>
    </>;
    case "Ship": return <>
      <path d="M47 10v57" strokeWidth="6"/>
      <path fill="#fa7147" d="m48 9 23 6-23 7Z"/>
      <path fill="#fffdf2" d="M41 19Q19 34 12 55L41 50Zm12 7q22 5 31 29L54 50q10-9-1-24Z"/>
      <path fill={wood} d="m7 56 31 5 55-5-13 21-52 2Z"/>
      <path stroke="#ffce6f" d="m26 66 48 1"/>
      <path stroke="#225684" fill="#32b2d1" d="M7 76q10 7 21 0t22 0 22 0 21 0l-6 10H17Z"/>
    </>;
    case "Storm": return <>
      <path fill="#7089a7" d="M22 54a14 14 0 0 1-2-28q7-24 29-10 19-6 27 13a13 13 0 0 1 0 26Z"/>
      <path fill="none" stroke="#c3e2f6" d="M26 30q6-17 21-7"/>
      <path stroke="#2465a7" strokeWidth="6" d="m24 65-6 10m19-11-4 6m45-6-9 16"/>
      <path fill={gold} d="m52 39 17 1-14 21h11L38 91l8-24H35Z"/>
    </>;
    case "Great fish": return <>
      <path fill="#1698ab" d="M26 40Q69 6 92 49 72 84 26 61L8 76q8-29 0-50Z"/>
      <path fill="#98e1c9" stroke="none" d="M18 55q31 10 70-5-20 29-60 7Z"/>
      <path fill="#25c0c6" d="m40 34 5-19 16 13M49 51 32 57l16 10Z"/>
      <circle cx="70" cy="42" r="8" fill="white"/><circle cx="73" cy="42" r="4" fill="#162e49" stroke="none"/>
      <path d="M77 56q7 2 12-5" fill="none"/>
    </>;
    case "Fishing net": return <>
      <path fill="#b5e1dd" d="M30 17 87 63Q41 102 12 53Z"/>
      <path fill="none" stroke="#297486" strokeWidth="2" d="m25 31 48 43M18 42l42 39M14 55l30 26m-4-54-22 32m34-22L28 71m35-25L39 77m35-21L54 79"/>
      <path stroke="#8e5027" fill="none" strokeWidth="6" d="M29 16Q14 29 13 53q27 47 76 10Z"/>
      {[0,1,2,3].map(k=><circle key={k} cx={29+19*k} cy={16+15*k} r="6" fill={gold}/>)}
    </>;
    case "Coin": return <>
      <circle cx="50" cy="52" r="38" fill="#c17a30"/><circle cx="50" cy="48" r="37" fill={gold}/>
      <circle cx="50" cy="48" r="28" fill="none" stroke="#ad621c" strokeDasharray="1 6"/>
      <path fill="#fff0a0" stroke="#a96325" d="m50 27 5 14 15 6-14 5-6 16-6-16-14-5 15-6Z"/>
    </>;
    case "Rooster": return <>
      <path fill="#0f8990" d="M31 67Q13 75 6 46l11 6Q6 36 9 27q23 6 30 29Z"/>
      <path fill="#e84835" d="M45 29q-8-19 3-16 9-16 14 1 16-8 9 12L54 38Zm21 5 9 18q0 9-14 8L51 38Z"/>
      <path fill={gold} d="m72 28 17 8-19 6Z"/>
      <path fill="#faac38" d="M20 55Q42 58 42 31q20-20 30 1-6 12-3 31-9 20-32 13Z"/>
      <path fill="#d45b27" d="M21 54q27-11 34 4-9 19-34-4Z"/>
      <path fill="none" d="M43 77v10h7m5-12v11h6"/>
      <circle cx="61" cy="31" r="3" fill="#263647" stroke="none"/>
    </>;
  }
}

export function ObjectArt({ item }: { item: Item }) {
  const id = useId();
  return <svg className="satchel-art" viewBox="0 0 100 100" aria-hidden="true"
    stroke="#542f28" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <linearGradient id={id+"gold"} x2=".35" y2="1">
        <stop stopColor="#fff6ad"/><stop offset=".4" stopColor="#ffda55"/><stop offset="1" stopColor="#f7951e"/>
      </linearGradient>
      <linearGradient id={id+"wood"} x2=".2" y2="1">
        <stop stopColor="#ffba62"/><stop offset=".55" stopColor="#c26a32"/><stop offset="1" stopColor="#8c3b23"/>
      </linearGradient>
    </defs>
    <Drawing item={item} gold={"url(#"+id+"gold)"} wood={"url(#"+id+"wood)"} />
  </svg>;
}

export function Valley() {
  const id = useId();
  const fill = (name: string) => "url(#" + id + name + ")";
  return <svg className="satchel-valley" viewBox="0 0 640 356" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id={id+"sky"} x2="0" y2="1">
        <stop stopColor="#48b5ce"/><stop offset=".43" stopColor="#a7e6df"/>
        <stop offset=".65" stopColor="#ffeab2"/><stop offset="1" stopColor="#ffb44e"/>
      </linearGradient>
      <linearGradient id={id+"ground"} x2="0" y2="1">
        <stop stopColor="#f7c365"/><stop offset=".4" stopColor="#ffdc89"/><stop offset="1" stopColor="#e68d49"/>
      </linearGradient>
      <radialGradient id={id+"sun"}>
        <stop stopColor="#fffbd3"/><stop offset="1" stopColor="#ffed9c" stopOpacity="0"/>
      </radialGradient>
      <linearGradient id={id+"leather"} x2=".12" y2="1">
        <stop stopColor="#ffbd64"/><stop offset=".28" stopColor="#ed9241"/><stop offset=".72" stopColor="#bb5628"/>
        <stop offset="1" stopColor="#7f301d"/>
      </linearGradient>
      <linearGradient id={id+"strap"} x2="0" y2="1">
        <stop stopColor="#ab4928"/><stop offset="1" stopColor="#622621"/>
      </linearGradient>
      <linearGradient id={id+"light"} x2="0" y2="1">
        <stop stopColor="#fff5a6" stopOpacity="0"/><stop offset="1" stopColor="#fffcbf"/>
      </linearGradient>
      <g id={id+"palm"}>
        <path d="M-13 3Q7-60 0-123 18-76 9 4Z" fill="#774127"/>
        <path d="m-8-18 16 4m-13-25 16 4m-13-26 13 5m-10-24 8 3" stroke="#ba6939" strokeWidth="4"/>
        <path fill="#14585a" d="M2-112q-37-39-78 13l32-13-5 8 27-6-4 6Zm1 0q-47-7-53 55l20-27-2 11 13-20 3 6Zm0 0q39-7 57 57L38-83l1 9-17-20 1 7Z"/>
        <path fill="#288876" d="M0-111q-43-65-78-34l35 8-10 2 24 9-5 4Zm-1-2q-1-54 47-60l-19 24 12-3-18 14 7 3Zm5 1q48-51 87 3l-35-11 7 7-25-5 3 6Z"/>
        <path d="M0-112q-24-81-46-63l14 17-9 1Zm1 0q40-50 68-17l-19 1 6 4-27 3Z" fill="#77ad57"/>
        <path fill="#1b6f66" d="M7-115q14 20-4 59l-4-22-5 8-5-19-4 3Z"/>
      </g>
      <g id={id+"house"}>
        <path d="M0 0h36v-35H0Z" fill="#ffe4a4"/><path d="m36-35 18 7V0H36Z" fill="#c77347"/>
        <path d="M-2-35h39" strokeWidth="4" stroke="#b05a42"/>
        <path d="M6-37a12 12 0 0 1 24 0" fill="#d87d45"/>
        <path d="M12 0v-13a6 6 0 0 1 12 0V0ZM5-26h5v7H5Zm22 0h5v7h-5Z" fill="#83442e"/>
      </g>
      <g id={id+"brush"}>
        <path d="M0 0q-23-49-67-44 22 4 43 43-42-31-57-5 35 5 44 23L15 11Z" fill="#18675e"/>
        <path d="M-8 9Q-36-42 0-67L3-9q6-40 39-44Q17-19 18-6q15-19 46-10Q44-11 30 11Z" fill="#3e8b62"/>
        <path d="M-21 8Q-47-48-41-66q22 12 32 68M6 15q23-47 54-43L25 21" fill="#87ad4e"/>
      </g>
      <path id={id+"star"} d="M0-14Q2-2 11 0 2 2 0 14-2 2-11 0-2-2 0-14Z"/>
    </defs>
    <rect width="640" height="356" fill={fill("sky")}/>
    <circle cx="395" cy="147" r="212" fill={fill("sun")}/>
    <circle cx="411" cy="101" r="27" fill="#fffacb"/>
    <g fill="#fffae2" opacity=".88">
      <path d="M0 56Q15 48 28 53 58 9 92 47q28-10 45 12l53 5H0Z"/>
      <path d="M450 50q27-11 54-12 20-29 50-8 27-12 41 9l45 6v7Z"/>
      <path d="m113 79 140-4-12 6Zm270-8 61 4-70 1Zm119 31 142-10v8Z"/>
    </g>
    <path d="M0 188 91 134l60 47 81-61 76 42 42-14 80 34 101-50 90 19 19-17v118H0Z" fill="#82b5a0"/>
    <path d="m125 189 108-69-17 30 14-3-23 22 34-9 47 38Zm298 4 110-61-28 28 23-7-20 26Z" fill="#a5c995"/>
    <path d="M0 154Q100 147 266 213L0 259ZM640 155Q551 157 393 223L640 252Z" fill="#edac68"/>
    <g>
      <use href={"#"+id+"house"} transform="translate(525 188) scale(.92)"/>
      <use href={"#"+id+"house"} transform="translate(562 190) scale(1.25)"/>
      <use href={"#"+id+"house"} transform="translate(585 214) scale(.85)"/>
      <use href={"#"+id+"house"} transform="translate(547 205) scale(.72)"/>
    </g>
    <path d="M0 177q113-4 240 42l400-8v107H0Z" fill="#8fa955"/>
    <path d="M0 214q87-33 238 14t402-41v141H0Z" fill="#427e63"/>
    <path d="M0 203q110 5 147 45t266 10q72-42 227-46v144H0Z" fill={fill("ground")}/>
    <path d="M0 212q102 6 156 49l-123-9Zm640 10q-120 2-179 57l179-40Z" fill="#ffe399"/>
    <use href={"#"+id+"palm"} transform="translate(24 238) rotate(8) scale(1.08)"/>
    <use href={"#"+id+"palm"} transform="translate(631 219) rotate(-6) scale(-.66 .66)"/>
    <path d="M0 277q117-35 220 28Q103 282 0 325ZM640 259q-68 19-134 16t-90 29q155-32 224 0Z" fill="#d98840" opacity=".58"/>
    <g fill="#b66933">
      <ellipse cx="151" cy="286" rx="9" ry="3"/><ellipse cx="172" cy="292" rx="4" ry="2"/>
      <ellipse cx="480" cy="302" rx="9" ry="3"/><ellipse cx="512" cy="296" rx="5" ry="2"/>
      <ellipse cx="111" cy="336" rx="15" ry="3"/><ellipse cx="403" cy="335" rx="12" ry="2"/>
    </g>
    <use href={"#"+id+"brush"} transform="translate(38 339) scale(1.5)"/>
    <use href={"#"+id+"brush"} transform="translate(625 340) scale(-1.68 1.68)"/>
    <g stroke="#e26d35" strokeWidth="4" fill="#ffe566">
      {[[76,319],[40,302],[568,331],[600,305]].map(([cx,cy])=><circle key={cx} cx={cx} cy={cy} r="6"/>)}
    </g>
    <g fill="none" stroke="#234c64" strokeWidth="2.7" strokeLinecap="round">
      <path d="M197 48q9-3 16 5 4-10 15-10m-42-11q6 0 10 5 4-7 10-7m227 2q6-1 11 5 3-7 10-9"/>
    </g>
    <ellipse cx="323" cy="313" rx="145" ry="16" fill="#8f431e" opacity=".38"/>
    <g stroke="#582c22" strokeWidth="5" strokeLinejoin="round">
      <path d="M240 245q-95-30-113 19-21 56 117 42m154-42q91-43 116-15 49 53-108 61" fill="none" strokeWidth="18"/>
      <path d="M240 245q-95-30-113 19-21 56 117 42m154-42q91-43 116-15 49 53-108 61" fill="none" stroke="#b45429" strokeWidth="10"/>
      <path d="M222 212q-6-43 23-46 74-9 151 0 27 4 21 46Z" fill={fill("leather")}/>
      <path d="M234 213v-23q0-11 14-12 73-7 144 0 14 1 13 14v21Z" fill="#873822"/>
      <path d="M232 212q-20 0-20 22l-4 47q0 21 25 22h171q27 0 27-26l-3-42q-1-24-22-23" fill={fill("strap")}/>
      <path d="M232 196Q320 176 408 196l10 29-192 2Z" fill="#381e24"/>
      <path d="M237 197Q304 188 401 197L488 96 408 97 320 18 221 87 136 87Z" fill={fill("light")} stroke="none"/>
      <ellipse cx="320" cy="204" rx="88" ry="9" fill="#fff2a2" stroke="none"/>
      <path d="M231 205q90 13 178 0l13 81q3 24-21 26-86 6-162 0-25-2-21-28Z" fill={fill("leather")}/>
      <path d="M234 222q95 12 170 0l8 63q1 15-15 16-62 5-154 0-14-2-14-16Z" fill="none" stroke="#ffcd7e" strokeDasharray="4 6" strokeWidth="2.4"/>
      <path fill="#479f9d" d="M223 205q97 13 194 0l-2 28-95 34-95-34Z"/>
      <path fill="none" stroke="#f8d378" strokeWidth="4" d="m227 226 93 32 93-32"/>
      <path d="M231 204q93 10 178 0" fill="none" stroke="#ffc56a" strokeWidth="7" strokeLinecap="round"/>
      {[251,368].map(x=><g key={x} transform={"translate("+x+" 0)"}>
        <path fill={fill("strap")} d="M0 209h20v71l-10 11-10-11Z" strokeWidth="3"/>
        <rect x="-4" y="238" width="28" height="25" rx="4" fill="none" stroke="#602916" strokeWidth="9"/>
        <rect x="-4" y="238" width="28" height="25" rx="4" fill="none" stroke="#ffd77b" strokeWidth="5"/>
        <path d="M10 254v12" stroke="#ffe29a" strokeLinecap="round"/>
        <circle cx="10" cy="220" r="3.5" fill="#ffdd9a" stroke="none"/>
      </g>)}
      <circle cx="320" cy="253" r="25" fill="#e8a03a" strokeWidth="4"/>
      <circle cx="320" cy="253" r="20" fill="#20716e" stroke="#ffe38b" strokeWidth="4"/>
      <use href={"#"+id+"star"} transform="translate(320 253) scale(1.2)" fill="#fff092" stroke="none"/>
    </g>
    <g fill="#fffcd4" stroke="#f6b74c" strokeWidth="1.4">
      {["229 126","263 156","382 152","417 123","320 181","200 204","446 195"].map(point=>
        <use key={point} href={"#"+id+"star"} transform={"translate("+point+")"}/>)}
    </g>
  </svg>;
}
