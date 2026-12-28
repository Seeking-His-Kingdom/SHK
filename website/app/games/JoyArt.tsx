import { useId } from "react";
import { instruments } from "./joyRound";
import type { Pad } from "./instruments";

function Drum() {
  return <g transform="rotate(-8 60 64)">
    <path fill="#cc4246" d="M14 50h92v42c-4 24-88 24-92 0Z" />
    <path fill="#ff7053" stroke="none" d="M24 58h42v47q-30 0-42-9Z" />
    <path fill="#982f46" stroke="none" d="M91 56h13v36l-13 7Z" />
    <path fill="none" stroke="#ffe39a" strokeWidth="4" d="m17 60 14 39 14-33 16 38 16-38 13 32 14-41" />
    <path fill="#279aa2" d="M14 84c5 18 86 20 92 0v9c-5 22-88 22-92 0Z" />
    <path fill="#ffc754" d="M14 48c4 18 88 18 92 0v10c-6 19-86 19-92 0Z" />
    <ellipse cx="60" cy="48" rx="46" ry="15" fill="#ffeca8" />
    <ellipse cx="60" cy="48" rx="37" ry="10" fill="#fff8da" stroke="#d99052" strokeWidth="2.5" />
    <path strokeWidth="10" d="m11 10 36 34m60-29L71 44" />
    <path strokeWidth="4" stroke="#ffa752" d="m11 10 36 34m60-29L71 44" />
    <circle cx="46" cy="43" r="8" fill="#eb7654" /><circle cx="72" cy="43" r="8" fill="#eb7654" />
    <path stroke="#ffcc89" d="m42 42 2-2m24 2 2-2" />
  </g>;
}

function Bell() {
  return <g transform="rotate(13 60 60)">
    <path fill="#ae632a" d="M49 34 51 9Q60-1 69 9l2 25Z" />
    <path stroke="#ffbf70" d="m57 12-1 12" />
    <path fill="#f8a428" d="M13 86c31-26 4-58 47-58s16 32 47 58Z" />
    <path fill="#ffda46" stroke="none" d="M22 84C45 57 29 31 60 31c20 0 10 33 26 53Z" />
    <path d="M41 62q1-16 9-20m-12 31 1-3" stroke="#fff4b5" strokeWidth="7" fill="none" />
    <path fill="#ffdc48" d="M19 80h82c19 8 9 21-41 21S0 88 19 80Z" />
    <ellipse fill="#9a502b" cx="60" cy="95" rx="38" ry="7" />
    <circle cx="60" cy="100" r="10" fill="#ee8530" />
    <path fill="#38c1d0" d="M60 28Q31 1 29 20t31 8Q92 1 91 21t-31 7Z" />
    <circle cx="60" cy="27" r="7" fill="#85e1da" />
  </g>;
}

function Shakers() {
  return <>{[-1, 1].map(side =>
    <g key={side} transform={"translate(" + (60 + side * 24) + " 41) rotate(" + side * 20 + ")"}>
      <path fill="#eb884d" d="M-6 24h12l3 38c0 12-18 12-18 0Z" />
      <path fill="#34bda8" d="M0-32c-30 0-27 63 0 63S30-32 0-32Z" />
      <path fill="#137e86" stroke="none" d="M9-26C36 18-5 29-9 20 9 46 30-9 9-26Z" />
      <path fill="#ffe473" d="M-20-9q20 6 40 0v15q-20 7-40 0Z" />
      <path fill="none" stroke="#cb4a4c" strokeWidth="3" d="m-17-3 7 7L0-1 10 4l7-7" />
      <path stroke="#a5ffda" strokeWidth="5" d="m-10-16 4-6m-6 37 3 4" />
      <path stroke="#ffca62" d="m-2 37-1 24" />
    </g>)}</>;
}

function Triangle() {
  return <g transform="rotate(-7 60 60)">
    <path d="M41 93H18Q9 93 15 84L55 19Q61 9 67 20L108 87Q112 95 102 95H61"
      stroke="#182841" fill="none" strokeWidth="15" />
    <path d="M41 93H18Q9 93 15 84L55 19Q61 9 67 20L108 87Q112 95 102 95H61"
      stroke="#b9e8fc" fill="none" strokeWidth="8" />
    <path d="M15 85 54 21M65 20 105 87M21 91H40M62 93H99" stroke="#fff" strokeWidth="2.5" fill="none" />
    <path d="M60 10Q46-5 48 10L58 19Q71 18 71 8Q68 1 60 10Z" fill="#f95364" />
    <path d="M49 79 101 53" strokeWidth="10" />
    <path d="M49 79 101 53" strokeWidth="5" stroke="#ffecca" />
    <rect x="85" y="53" width="29" height="10" rx="4" transform="rotate(-30 85 53)" fill="#ff674f" />
  </g>;
}

function Harp() {
  return <g transform="rotate(7 60 60)">
    <path d="M21 24Q54 54 94 21L30 106Z" fill="#441b52" opacity=".4" />
    {[31,42,53,64,75,86].map((x, i) =>
      <path key={x} d={`M${x} ${i < 3 ? 20 + i * 6 : 39 - (i - 3) * 8}V${99 - i * 13}`}
        stroke={i % 3 === 0 ? "#ffac85" : "#fff6d2"} strokeWidth="3" />)}
    <path d="M17 19Q40-1 57 19T97 15Q108 5 108 22Q104 41 45 109H19Z" fill="none" strokeWidth="12" />
    <path d="M17 19Q40-1 57 19T97 15Q108 5 108 22Q104 41 45 109H19Z" fill="none" stroke="#ffbb3f" strokeWidth="6" />
    <path d="M29 99 107 20Q114 39 53 107H30Z" fill="#f48b30" />
    <path d="M10 100H53Q62 101 61 111H8Z" fill="#ffd958" />
    <path d="M13 29H25L26 91H12Z" fill="#ffdd72" />
    <circle cx="19" cy="20" r="9" fill="#4dd7ca" />
    <path d="M17 35V84M28 16Q42 10 53 23" strokeWidth="3" stroke="#fff9bd" fill="none" />
  </g>;
}

function WoodBlock() {
  return <g transform="rotate(-10 60 60)">
    <path d="M12 54 84 47 109 64V94L32 106 12 88Z" fill="#b45027" />
    <path d="M12 54 84 47 109 64 32 76Z" fill="#ffcd6a" />
    <path d="M32 76 109 64V94L32 106Z" fill="#ee8d3f" />
    <path d="M42 89 99 80" strokeWidth="7" />
    <path d="M25 56 81 51M40 99 84 92" stroke="#ffe598" strokeWidth="3" />
    <g transform="rotate(25 65 32)">
      <rect x="35" y="30" width="77" height="9" rx="4.5" fill="#ffe1a1" />
      <circle cx="31" cy="34" r="15" fill="#4bbbad" />
      <path d="M21 31Q23 24 30 24" fill="none" stroke="#d7fff2" />
    </g>
  </g>;
}

export function InstrumentArt({ name }: { name: Pad }) {
  return <svg className="joy-instrument" viewBox="0 0 120 120" aria-hidden="true"
    stroke="#392540" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
    {name === "Drum" ? <Drum /> : name === "Bell" ? <Bell /> : name === "Shakers" ? <Shakers /> :
      name === "Triangle" ? <Triangle /> : name === "Harp" ? <Harp /> : <WoodBlock />}
  </svg>;
}

export function Stage() {
  const id = useId();
  return <svg className="joy-landscape" viewBox="0 0 600 360" aria-hidden="true" preserveAspectRatio="none">
    <defs>
      <linearGradient id={id + "sky"} x2="0" y2="1">
        <stop stopColor="#24245b" /><stop offset=".42" stopColor="#7955a1" />
        <stop offset=".8" stopColor="#ff9378" /><stop offset="1" stopColor="#ffdf9b" />
      </linearGradient>
      <linearGradient id={id + "stage"} x2="0" y2="1">
        <stop stopColor="#b85842" /><stop offset="1" stopColor="#f4a458" />
      </linearGradient>
      <radialGradient id={id + "glow"}>
        <stop stopColor="#fff9af" /><stop offset=".38" stopColor="#ffca60" stopOpacity=".5" />
        <stop offset="1" stopColor="#ffb93b" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="600" height="302" fill={"url(#" + id + "sky)"} />
    <g fill="#ffe68c">
      {[ [28,89],[165,114],[376,75],[442,123],[558,92],[211,54],[319,122],[70,150],[502,161] ].map(([x,y]) =>
        <path key={x} transform={"translate(" + x + " " + y + ")"} d="M0-10 3-2 8 0 2 3 0 10-2 3-8 0-3-2Z" />)}
      <path d="M414 33a27 27 0 1 0 33 34q-35 5-33-34" fill="#fff3bc" />
    </g>
    <g fill="#ffefbb">
      {Array.from({ length: 34 }, (_, n) => <circle key={n} cx={(n * 103) % 600} cy={12 + n * 47 % 151} r={n % 3 ? 1.5 : 2.4} />)}
    </g>
    <path fill="#754787" d="M0 120Q147 214 317 167T600 141V292H0Z" />
    <path fill="#423771" d="M0 168q126-40 300 45 155-63 300-39v121H0Z" />
    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i =>
      <g key={i} transform={"translate(" + (i * 59 - 16) + " " + (190 + (i * 31) % 47) + ")"}>
        <path d="M0 80V0h60v96Z" fill={i % 2 ? "#343263" : "#494075"} />
        {i % 3 !== 2 && <path d="M6 0a24 24 0 0 1 48 0Z" fill="#32305d" />}
        <path d="M14 30V17a5 5 0 0 1 10 0v13Zm22 0V17a5 5 0 0 1 10 0v13Z" fill="#ffbd69" />
      </g>)}
    <path fill="#142b4d" d="M0 158q9-63 22 87 8-66 21-36l13 60h481q11-114 22-48 20-180 41-53v145H0Z" />
    <path d="M0 270h600v90H0Z" fill={"url(#" + id + "stage)"} />
    <path stroke="#873a39" strokeWidth="3" opacity=".65" d="M0 282h600M0 301h600M0 329h600M25 282l35 19m89 0-16 28m95 0-5 31m200-59 11 28m79 0 24 31m-201-78v19" />
    <path stroke="#ffcf79" strokeWidth="6" d="M0 271h600" />
    <path fill="none" stroke="#161d40" strokeWidth="5" d="M0 6Q132 90 300-4 468 90 600 6" />
    {[0,1].map(n => <g key={n} transform={n ? "translate(600 0) scale(-1 1)" : undefined}>
      {[[22,26],[73,44],[131,53],[189,47],[246,31]].map(([x,y], i) =>
        <g key={x} transform={"translate(" + x + " " + y + ")"}>
          <path stroke="#171e41" strokeWidth="5" d="M0-16V2" />
          <circle r="27" fill={"url(#" + id + "glow)"} />
          <ellipse rx="7" ry="10" fill={["#ff9a83","#ffe78b","#9ffbdf"][i%3]} />
          <circle cx="-2" cy="-3" r="3" fill="#fffbdc" />
        </g>)}
    </g>)}
  </svg>;
}

export function JoyCover() {
  return <span className="joy-stage joy-cover" aria-hidden="true">
    <Stage />
    {instruments.map(name => <span className="joy-pad" key={name} data-lit={name === "Bell"}>
      <InstrumentArt name={name} />
    </span>)}
  </span>;
}
