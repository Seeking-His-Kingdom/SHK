import type { ReactElement } from "react";
import { HubPicture as Picture, Spark } from "../shared/HubPage";
import { previews } from "./previews";
import { relatedGames } from "./relatedGames";
import { RolePortrait } from "./RolePortrait";

function Disciples() {
  return (
    <Picture light="#fdb774" dark="#6c315a">
      <circle cx="48" cy="33" r="23" fill="#ffdd83" />
      <circle cx="48" cy="33" r="18" fill="#fff0ba" />
      <path fill="#ad4d45" d="m0 28 13 5 25 18 22-9 18-13 22-4v75H0Z" />
      <path fill="#582e4a" d="M0 62h33V48h6v-6h6v6h4V35h4v-6h6v6h2v15h4V39h6v13h29v48H0Z" />
      <path fill="#ffc579" d="M40 51h3v5h-3zm12-12h3v6h-3z" />
      <path d="M12 14h22m-14 5h11m22 3h28" stroke="#ffefd1" strokeWidth="1.7" opacity=".65" />
      <g transform="translate(88 -1) scale(-.52 .52)"><RolePortrait role="Disciple" /></g>
      <g transform="translate(11 0) scale(.53)"><RolePortrait role="Pharisee" /></g>
    </Picture>
  );
}

function Charades() {
  return <Picture light="#925792" dark="#281d50">
    <g stroke="#291c41" strokeWidth="2.6">
      <g transform="rotate(18 66 42)">
        <path fill="#228797" d="M40 15q24 8 50-2v23q-1 23-24 36Q42 62 40 36Z" />
        <path fill="#6ad6ca" stroke="none" d="M44 20q18 6 41-1v12q-2 23-21 34Q45 54 44 36Z" />
        <path d="M49 33q7 2 11-3-3 11-11 3m22-3q7 5 11 3-8 8-11-3M55 52q10-15 21 0-10-5-21 0" fill="#291c41" />
      </g>
      <g transform="rotate(-16 40 58)">
        <path fill="#ec883b" d="M10 26q27 9 59 0v23q-1 31-30 43Q11 80 10 49Z" />
        <path fill="#ffd372" stroke="none" d="M13 30q24 8 50 1v17q-1 25-26 38Q14 75 13 49Z" />
        <path d="M18 36q18 5 34 1" fill="none" stroke="#fff0b5" strokeWidth="3" />
        <path d="M19 51q8-15 15-2-8-3-15 2m25-2q7-13 15 2-7-5-15-2M23 60q15 9 32 0-14 29-32 0Z" fill="#291c41" />
        <path d="M33 70q6-3 12 0-6 6-12 0" fill="#ef7d71" stroke="none" />
      </g>
    </g>
    <Spark x={24} y={15} size={1.1}/><Spark x={83} y={80}/><Spark x={75} y={89} size={.5}/>
  </Picture>;
}

function Drawing() {
  return <Picture light="#50bfb7" dark="#18416a">
    <g transform="rotate(-9 42 51)" stroke="#183650" strokeWidth="2.6">
      <rect x="12" y="16" width="64" height="75" rx="6" fill="#ec8750" />
      <rect x="12" y="12" width="64" height="74" rx="6" fill="#fff2ce" />
      <path d="M17 25h54" stroke="#ebc999" strokeWidth="2" />
      <path d="M24 8v9m13-9v9m13-9v9m13-9v9" strokeWidth="4" />
      <g fill="none" stroke="#245978">
        <path d="m20 57 44-1-9 11-25 1Zm21-1V30L23 51l18-1m6-14 11 14H47Z" />
        <path d="M19 73q4 4 9 0t9 0 9 0 9 0M55 32l2 2 4-3" />
      </g>
    </g>
    <g transform="rotate(34 53 80)" stroke="#35283c" strokeWidth="2.4">
      <path d="M45 59V5q0-4 4-4h8q4 0 4 4v54l-8 21Z" fill="#ffcf4d" />
      <path d="M55 15h5v44l-5 3Z" fill="#ef822e" stroke="none" />
      <path d="M49 19v36" stroke="#fff4b4" />
      <path d="M45 59l5 3 3-3 4 3 4-3-8 21Z" fill="#ffdfaf" />
      <path d="M50 72h6l-3 8Z" fill="#35283c" />
      <path d="M45 11V5q0-4 4-4h8q4 0 4 4v6Z" fill="#fa8587" />
      <path d="M45 10h16v6H45Z" fill="#bddde4" />
    </g>
    <Spark x={87} y={69} /><Spark x={81} y={80} size={.6} />
  </Picture>;
}

function Imposter() {
  return <Picture light="#906598" dark="#2b214b">
    <path fill="#d5b2da" stroke="#322148" strokeWidth="2.5"
      d="M3 69v-7q0-12 12-15a11 11 0 1 1 10 0q12 3 12 15v7Zm61-16v-7q0-12 12-15a11 11 0 1 1 10 0q12 3 12 15v7Z" />
    <g stroke="#271e3e" strokeWidth="3">
      <path fill="#c37742" d="m61 68 9-9 24 21q5 5-1 11t-11 0Z" />
      <path stroke="#ffe0a0" d="m74 67 15 14" />
      <circle cx="44" cy="43" r="34" fill="#ffa74a" />
      <circle cx="44" cy="43" r="28" fill="#154560" />
      <path fill="#64d0bc" d="M22 57q2-8 14-11a14 14 0 1 1 16 0q12 3 14 11-22 28-44 0Z" />
      <path fill="#272540" d="M28 30q16 6 32 0-1 19-16 10-15 9-16-10Z" />
    </g>
    <path fill="#ffeca6" d="m33 34 8 2q-6 5-8-2m22 0-8 2q6 5 8-2" />
    <path fill="none" stroke="#fff4ca" strokeWidth="2.8" d="M16 32q7-17 25-19m5 0h2" />
    <Spark x={79} y={62} size={.85} /><Spark x={22} y={84} />
  </Picture>;
}

function Identity() {
  return <Picture light="#46b7a9" dark="#273054">
    <g transform="rotate(-12 46 51)">
      <rect x="16" y="14" width="56" height="72" rx="8" fill="#ec9451" stroke="#19304a" strokeWidth="3" />
    </g>
    <g transform="rotate(8 55 50)">
      <rect x="26" y="12" width="57" height="74" rx="8" fill="#ffebbc" stroke="#19304a" strokeWidth="3" />
      <path fill="#185566" d="M34 75q1-15 14-17l1-4a13 13 0 1 1 13 0l1 4q12 3 13 17Z" />
      <path fill="none" stroke="#fff4ce" strokeWidth="4" strokeLinecap="round" d="M49 39a6 6 0 1 1 10 5l-4 4v1m0 6v.4" />
    </g>
    <Spark x={14} y={21} size={.95} />
  </Picture>;
}

function Questions() {
  return (
    <Picture light="#45c5bd" dark="#074459">
      <path fill="#10354d" opacity=".35" d="m0 66 100-48v8L0 78zm0 18 100-51v35L9 100H0z" />
      <g transform="rotate(-9 39 36)">
        <path fill="#164055" d="M9 32q0-13 14-13h33q13 0 13 13v18q0 13-13 13H37L18 76l4-13Q9 62 9 50Z" />
        <path fill="#ffbc3d" stroke="#623429" strokeWidth="2" d="M9 27q0-13 14-13h33q13 0 13 13v18q0 13-13 13H36L18 70l4-12Q9 57 9 45Z" />
        <path fill="#ffe08a" d="M11 33v-6q0-11 12-11h33q10 0 11 10L11 47Z" />
        <path stroke="#fff6c9" strokeWidth="2.5" fill="none" d="M13 28q0-10 11-10h14" />
        <path stroke="#49304a" strokeWidth="5" fill="none" d="M20 31c0-10 14-10 14-1 0 6-13 10-14 17h15M51 24q-8 0-8 11t8 12q8 0 8-12t-8-11Z" />
      </g>
      <path fill="#082f41" d="M87 81l3 14-16-7Q46 91 45 67q0-24 25-24 23 0 23 23 0 9-6 15Z" />
      <path fill="#fff7dc" stroke="#133849" strokeWidth="2.5" d="M86 77l3 13-15-7Q45 86 45 62q0-23 25-23 23 0 23 23 0 9-7 15Z" />
      <path stroke="#116075" strokeWidth="5.5" fill="none" d="M61 55c1-10 17-10 17 0 0 6-9 6-9 11" />
      <circle fill="#116075" cx="69" cy="74" r="3.3" />
      <Spark x={81} y={18} /><Spark x={30} y={84} size={.7} />
    </Picture>
  );
}

function Passphrase() {
  return (
    <Picture light="#ffaf59" dark="#a92e43">
      <path fill="#ffbc50" opacity=".32" d="M0 54 100 8v10L0 69Zm0 29 100-49v24L19 100H0Z" />
      <path stroke="#ffe49d" strokeWidth="3" d="M8 41h22M3 54h31M13 67h15" />
      <g transform="rotate(15 55 54)">
        <g stroke="#43203d" strokeWidth="2.5">
          <path fill="#eaa444" d="M49 13h12v14H49zm27 15 7-8 7 7-7 8Z" />
          <rect x="44" y="5" width="22" height="11" rx="3" fill="#ffd677" />
          <circle cx="55" cy="56" r="34" fill="#bf5c31" />
          <circle cx="55" cy="53" r="34" fill="#ffcc55" />
          <circle cx="55" cy="53" r="27" fill="#173a51" />
        </g>
        <path fill="#35b3af" d="M55 53V28a25 25 0 0 1 23 35Z" />
        <path stroke="#fff5cd" strokeWidth="2.5" fill="none" d="M30 40q6-13 19-16M55 31v3m0 38v3M33 53h3m38 0h3" />
        <path d="m43 59 12-6 10-14" fill="none" stroke="#fff4cf" strokeWidth="4" />
        <circle cx="55" cy="53" r="4.5" fill="#ffbd3c" />
      </g>
      <path stroke="#67253b" strokeWidth="2" fill="#fff0b6" d="M5 80h25l-5-6 4-2 13 12-13 12-4-3 5-6H5l5-3Z" />
      <Spark x={20} y={20} />
    </Picture>
  );
}

function Volume({ x, y, cover, spine }: { x: number; y: number; cover: string; spine: string }) {
  return (
    <g transform={`translate(${x} ${y})`} strokeLinejoin="round">
      <path d="M10 0h60l-5 10 5 10H10C-3 20-3 0 10 0Z" fill={cover} stroke="#282544" strokeWidth="2.4" />
      <path d="M30 3h37q-4 7 0 14H30Z" fill="#ffecbc" />
      <path d="M31 11h33m-32 3h32" stroke="#cf9866" strokeWidth="1.3" />
      <path fill={spine} d="M10 1h21v18H10Q1 19 1 10T10 1Z" />
      <path d="M6 6q1-2 5-2h16M11 2v16m14-16v16" stroke="#ffda82" opacity=".85" strokeWidth="2" fill="none" />
      <path d="M40 6h14" stroke="#fff9ce" strokeWidth="1.8" />
    </g>
  );
}

function Books() {
  return (
    <Picture light="#91dcd9" dark="#205579">
      <path fill="#102e50" opacity=".55" d="M0 72 100 61v39H0Z" />
      <ellipse cx="53" cy="86" rx="41" ry="6" fill="#142442" opacity=".75" />
      <Volume x={10} y={65} cover="#cf5c48" spine="#b74134" />
      <Volume x={19} y={44} cover="#2fb9a2" spine="#137677" />
      <g transform="rotate(-9 46 40)">
        <path d="m10 23 16-9h57l-4 9-1 15-9 4Z" fill="#584685" stroke="#282544" strokeWidth="2.4" />
        <Volume x={7} y={22} cover="#704b9a" spine="#483973" />
        <path d="M23 19h49" stroke="#ac81ca" strokeWidth="2" />
        <path d="M54 32h11v24l-6-6-5 5Z" fill="#ffbb37" stroke="#833333" strokeWidth="1.6" />
      </g>
      <Spark x={11} y={15} /><Spark x={89} y={35} size={.8} />
    </Picture>
  );
}

function Trophy() {
  return (
    <Picture light="#b669cf" dark="#422269">
      <path fill="#f9ade7" opacity=".22" d="M50 58 0 42V23Zm0 0L18 0h11Zm0 0L62 0h17Zm0 0 50-40v14Zm0 0 50 8v19Z" />
      <path fill="#3c194e" opacity=".6" d="M12 86q40-9 76 0-36 13-76 0Z" />
      <path stroke="#70332b" strokeWidth="10" fill="none" d="M28 27H14q2 25 25 25m33-25h14q-2 25-25 25" />
      <path stroke="#ffca47" strokeWidth="5" fill="none" d="M28 27H14q2 25 25 25m33-25h14q-2 25-25 25" />
      <path fill="#ea8622" stroke="#682c32" strokeWidth="2.5" d="M25 21h50Q73 54 56 59q-3 9 9 13v6H35v-6q12-4 9-13Q27 53 25 21Z" />
      <path fill="#ffca3c" d="M27 22h40q-2 34-18 35Q31 53 27 22ZM47 59h5v10l9 4H38l9-5Z" />
      <path fill="#fff399" d="M31 22h8c0 13 1 21 6 28-9-6-12-15-14-28Z" />
      <rect x="22" y="15" width="56" height="9" rx="4" fill="#ffdb5f" stroke="#682c32" strokeWidth="2.5" />
      <path stroke="#fff6ae" strokeWidth="2" d="M27 18h35" />
      <path fill="#b53734" d="m50 28 3.5 7 8 1-6 6 1.5 8-7-4-7 4 1.5-8-6-6 8-1Z" />
      <rect x="29" y="74" width="42" height="13" rx="3" fill="#36203d" stroke="#211639" strokeWidth="2" />
      <rect x="39" y="77" width="22" height="7" rx="1" fill="#f9b947" />
      <Spark x={13} y={12} /><Spark x={83} y={62} /><Spark x={29} y={58} size={.65} />
      <path stroke="#45e5ce" strokeWidth="3" d="m86 14 3-5M14 67l4 5" />
    </Picture>
  );
}

function Scriptle() {
  return (
    <Picture light="#62c68e" dark="#08545b">
      <g transform="rotate(-10 50 50)" stroke="#113e48" strokeWidth="2">
        <rect x="10" y="12" width="63" height="76" rx="6" fill="#ffc86c" />
        <rect x="10" y="9" width="63" height="76" rx="6" fill="#fff5d3" />
        <path d="M19 67h34m-34 8h19" stroke="#c9824c" strokeWidth="3" />
      </g>
      <path d="m62 61 24 25" stroke="#192543" strokeWidth="16" />
      <path d="m62 61 24 25" stroke="#aa4930" strokeWidth="10" />
      <path d="m65 62 21 21" stroke="#f78d49" strokeWidth="3" />
      <circle cx="45" cy="42" r="31" fill="#ffc95d" stroke="#192543" strokeWidth="3" />
      <circle cx="45" cy="42" r="24.5" fill="#97e6e3" stroke="#905131" strokeWidth="2" />
      <path fill="#173753" d="M26 56q3-8 13-10v-3q-4-2-4-10c0-14 20-14 20 0q0 8-4 10v3q11 3 13 10a24 24 0 0 1-38 0Z" />
      <path d="M24 37q1-9 9-13" stroke="#fffbe1" strokeWidth="3" fill="none" />
      <g transform="rotate(8 78 27)">
        <rect x="65" y="13" width="27" height="27" rx="5" fill="#178254" stroke="#093e39" strokeWidth="2" />
        <path d="m71 26 5 6 10-12" stroke="#fff5bb" strokeWidth="4.5" fill="none" />
      </g>
      <Spark x={9} y={53} size={.8} /><Spark x={55} y={87} size={.7} />
    </Picture>
  );
}

function Rankings() {
  return (
    <Picture light="#4e88c1" dark="#181d53">
      <path fill="#05183b" opacity=".4" d="M0 75 100 53v47H0Z" />
      <g stroke="#142049" strokeWidth="2.6">
        <path fill="#72c0dd" d="M9 58h27v27H9Z" />
        <path fill="#e07a4b" d="M64 65h27v20H64Z" />
        <path fill="#f8ab34" d="M35 48h30v37H35Z" />
      </g>
      <path d="M12 62h19m38 7h18M39 53h22" stroke="#fff5c5" strokeWidth="2.5" />
      <path fill="#fff3a5" d="M37 50h20L37 76Z" opacity=".6" />
      <path d="m45 64 6-5v19m-5 0h10" fill="none" stroke="#79312b" strokeWidth="4.2" />
      <path d="M8 85h84" stroke="#142049" strokeWidth="4" />
      <g stroke="#79312b" strokeWidth="2.4">
        <path d="m25 19 15 9 10-15 10 15 15-9-6 22H31Z" fill="#ffcf45" />
        <path d="M31 38h38v6H31Z" fill="#f28f28" />
        {[25,50,75].map(x=><circle key={x} cx={x} cy={x===50?13:19} r="3.6" fill="#ffe883" />)}
      </g>
      <path fill="#ee543e" d="m50 23 5 6-5 6-5-6Z" />
      <Spark x={15} y={36} /><Spark x={82} y={42} /><Spark x={64} y={11} size={.55} />
    </Picture>
  );
}

function Hangman() {
  return (
    <Picture light="#40656e" dark="#132339">
      <path d="M0 8 92 0M9 59 98 47M5 90l94-9" stroke="#b6ddd8" strokeWidth="10" opacity=".06" />
      <g fill="none" stroke="#ffda87" strokeWidth="4">
        <path d="M9 73h32M19 73V15h42m-42 19 19-19" />
        <path strokeWidth="2.5" d="M55 16v11" />
      </g>
      <g fill="none" stroke="#f6f3d9" strokeWidth="3.5">
        <circle cx="55" cy="36" r="9" />
        <path d="M55 45v13m-11-2 11-6 11 6M45 70l10-12 10 12M12 88h10m7 0h10m7 0h10m7 0h10" />
      </g>
      <path stroke="#a8ebbe" strokeWidth="2.2" d="m13 84 4-8 4 8m-6-2h4" fill="none" />
      <g transform="rotate(23 81 52)" stroke="#481f26" strokeWidth="2">
        <path fill="#ffd998" d="M74 20h14v52l-7 14-7-14Z" />
        <path fill="#fcb536" d="M74 30h14v42l-4-3-3 3-4-3-3 3Z" />
        <path stroke="#fff091" strokeWidth="3" d="M78 34v32" />
        <path fill="#f0756a" d="M74 25v-7q0-4 4-4h6q4 0 4 4v7Z" />
        <path fill="#86bef0" d="M74 24h14v7H74Z" />
        <path fill="#272d49" d="m78 80 3 6 3-6Z" />
      </g>
    </Picture>
  );
}

function Verse() {
  return (
    <Picture light="#ec9673" dark="#752c4c">
      <g transform="rotate(-9 50 50)" stroke="#783833" strokeWidth="2.2">
        <path fill="#d48444" d="M20 14h64q8 0 8 17H67V14Z" />
        <path fill="#fff0bd" d="M8 80q16 0 7-51-3-15 9-15h58q-10 3-7 22 9 49-10 49H10Z" />
        <path stroke="#ce753a" strokeWidth="3.3" d="M24 25h41M24 34h26m7 0h6" />
        <path fill="#ffc576" d="M8 72h50q-1 13 9 13H19Q8 85 8 72Z" />
      </g>
      <g transform="rotate(-13 34 58)">
        <rect x="13" y="42" width="36" height="36" rx="6" fill="#e99935" stroke="#883a29" strokeWidth="2.8" />
        <rect x="13" y="39" width="36" height="34" rx="6" fill="#ffdf70" stroke="#883a29" strokeWidth="2.5" />
        <path fill="none" stroke="#783034" strokeWidth="4" d="m23 65 8-18 8 18m-13-6h10" />
      </g>
      <g transform="rotate(10 69 63)">
        <rect x="54" y="48" width="36" height="36" rx="6" fill="#115468" stroke="#1c3349" strokeWidth="2.8" />
        <rect x="54" y="45" width="36" height="34" rx="6" fill="#16898b" stroke="#1c3349" strokeWidth="2.5" />
        <path fill="none" stroke="#fff4c8" strokeWidth="4" d="M66 53h7c9 0 9 9 0 9h-7m7 0c10 0 10 9 0 9h-7V53" />
      </g>
      <path fill="none" stroke="#fff2c3" strokeWidth="3.4" d="M77 32q9 0 13 10m-8-3 8 4 2-9M55 92q-10 3-18-3m2 7-3-8 9-1" />
      <Spark x={10} y={13} size={.85} />
    </Picture>
  );
}

function Distribution() {
  return <Picture light="#358c93" dark="#192c57">
    <path d="M9 29Q30 22 50 34Q70 22 91 29V77Q70 70 50 82Q30 70 9 77Z" fill="#df9446" stroke="#152846" strokeWidth="4"/>
    <path d="M12 23Q31 18 50 29Q69 18 88 23V71Q68 66 50 77Q32 66 12 71Z" fill="#fff0c8"/>
    <path d="M50 29V76" stroke="#be8a54" strokeWidth="3"/>
    <path fill="#176681" d="M17 62V46H23V62ZM26 62V31H32V62ZM35 63V52H41V63Z"/>
    <path fill="#c2633e" d="M58 63V53H64V63ZM67 62V37H73V62ZM76 62V48H82V62Z"/>
    <Spark x={49} y={13} size={.85} />
  </Picture>;
}

function Timeline() {
  return <Picture light="#d76e4f" dark="#683d68">
    <path fill="#f6cd80" d="M9 22Q27 16 49 23T91 21V80Q75 87 50 80T9 81Z"/>
    <path fill="#ffeec3" d="M15 27Q27 23 49 29T85 27V75Q75 80 50 74T15 75Z"/>
    <path fill="none" stroke="#a55639" strokeWidth="4" strokeDasharray="6 4" d="M24 62Q37 30 48 53T75 42" />
    <circle cx="24" cy="62" r="6" fill="#136977" stroke="#183950" strokeWidth="2"/>
    <path fill="#17868c" stroke="#20314d" strokeWidth="2.8" d="M72 51Q57 33 57 27A15 15 0 1 1 87 27Q87 33 72 51Z"/>
    <circle cx="72" cy="27" r="6" fill="#ffecab"/>
    <Spark x={22} y={18} size={.9} />
  </Picture>;
}

function Restore() {
  return <Picture light="#6bbab1" dark="#225071">
    <g transform="rotate(-6 50 50)">
      <rect x="14" y="11" width="64" height="78" rx="8" fill="#b66034" stroke="#173349" strokeWidth="3" />
      <rect x="17" y="9" width="63" height="76" rx="6" fill="#fff0c9" stroke="#473241" strokeWidth="2" />
      <path d="M27 26h43M27 37h28m-28 24h34M27 72h15" fill="none" stroke="#916343" strokeWidth="4" strokeLinecap="round"/>
      <rect x="26" y="44" width="39" height="10" rx="3" fill="#c4e4d2" stroke="#0f726d" strokeDasharray="4 2" strokeWidth="2" />
    </g>
    <g transform="rotate(37 74 56)" stroke="#172d49" strokeWidth="2.5" strokeLinejoin="round">
      <path fill="#ffbb47" d="M65 25h16v59l-8 12-8-12Z" />
      <path fill="#ff8973" d="M65 36V26Q65 20 73 20T81 26V36Z"/>
      <path fill="#ffebbf" d="M65 84h16l-8 12Z"/>
      <path d="M73 39V80" stroke="#cf722a"/>
    </g>
    <Spark x={84} y={12} size={.8} />
  </Picture>;
}

function WordGrid() {
  return <Picture light="#49bda6" dark="#134467">
    <g transform="rotate(-7 50 50)">
      <rect x="11" y="10" width="78" height="80" rx="8" fill="#fff4ce" stroke="#164653" strokeWidth="3"/>
      <path d="M25 24L75 74" stroke="#fbb447" strokeWidth="19" strokeLinecap="round"/>
      <path d="M49 17l-7 14m7-14 7 14m-11-5h8M69 30l6-13 6 13m-10-5h8M20 42v14h11M69 43h12m-6 0v13M20 67h11l-11 13h11M43 68h12m-6 0v12" fill="none" stroke="#8f704b" strokeWidth="3.4"/>
      <path d="M18 31V17h5q12 7 0 14ZM43 56l6-14 6 14m-10-5h8M69 67l6 7 6-7m-6 7v7" fill="none" stroke="#144456" strokeWidth="3.6"/>
    </g>
    <Spark x={10} y={12} size={.8} />
  </Picture>;
}

const pictures = new Map<string, ReactElement>([
  [previews.disciples.id, <Disciples />],
  [previews.questions.id, <Questions />],
  [previews.passphrase.id, <Passphrase />],
  [previews.identity.id, <Identity />],
  [previews.charades.id, <Charades />],
  [previews.drawing.id, <Drawing />],
  [previews.imposter.id, <Imposter />],
  [previews.order.id, <Books />],
  [previews.trivia.id, <Trophy />],
  [previews.dailyTrivia.id, <Trophy />],
  [previews.scriptle.id, <Scriptle />],
  [previews.dailyScriptle.id, <Scriptle />],
  [previews.mentioned.id, <Rankings />],
  [previews.distribution.id, <Distribution />],
  [previews.timeline.id, <Timeline />],
  [previews.hangman.id, <Hangman />],
  [previews.verse.id, <Verse />],
  [previews.restore.id, <Restore />],
  [previews.search.id, <WordGrid />],
]);

export function gameCards(games: readonly (typeof previews)[keyof typeof previews][]) {
  return games.map(game => ({ ...game, artwork: pictures.get(game.id) }));
}

export function relatedCards(game: keyof typeof relatedGames) {
  return gameCards(relatedGames[game]);
}
