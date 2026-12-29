import { HubPicture as Picture, Spark } from "../shared/HubPage";

function Children() {
  return (
    <Picture light="#fff6b9" dark="#52bdde">
      <g fill="none" strokeWidth="7">
        <path stroke="#f56358" d="M2 59a48 48 0 0 1 96 0" />
        <path stroke="#ffcb51" d="M9 59a41 41 0 0 1 82 0" />
        <path stroke="#49c8aa" d="M16 59a34 34 0 0 1 68 0" />
      </g>
      <path fill="#fffce9" d="M0 36q8-5 13 4 14-2 14 13H0Zm100 1q-11-6-15 4-13 0-12 12h27Z" />
      <path fill="#86cb66" d="M0 61Q29 48 100 79v21H0Z" />
      <path fill="#349d78" d="M0 90q79-36 100-28v38H0Z" />
      <g stroke="#793b28" strokeWidth="2.3">
        <path fill="#c76226" d="M50 28q13-10 22 3 16-1 15 17 13 9 2 22 4 14-13 17-7 14-26 7-18 7-26-7Q7 84 11 70 0 57 13 48q-1-18 15-17 9-13 22-3Z" />
        <path fill="#f28f2f" stroke="none" d="M50 32q15-9 21 5 15-1 11 14 13 10 0 20-3 15-17 11-15 15-30 0-15 4-17-11Q5 61 18 51q-4-15 11-14 6-14 21-5Z" />
        <circle cx="28" cy="45" r="9" fill="#ffcc51" /><circle cx="72" cy="45" r="9" fill="#ffcc51" />
        <path fill="#ffcf59" d="M23 62Q25 37 50 37t27 25q3 24-27 24T23 62Z" />
      </g>
      <ellipse cx="50" cy="72" rx="17" ry="12" fill="#fff2be" />
      <path fill="none" stroke="#f39157" strokeWidth="5" d="M30 66h4m32 0h4" />
      <g fill="#432331">
        <ellipse cx="37" cy="58" rx="3.4" ry="4.6" /><ellipse cx="63" cy="58" rx="3.4" ry="4.6" />
        <path d="M44 66q6-3 12 0 0 4-6 6-6-2-6-6" />
        <path fill="none" stroke="#432331" strokeWidth="2.4" d="M42 74q4 5 8-2 4 7 8 2" />
      </g>
      <path stroke="white" strokeWidth="2.4" d="M36 56h.1M62 56h.1" />
      <Spark x={10} y={87} size={.8} /><Spark x={91} y={27} size={.65} />
    </Picture>
  );
}

function Pawn({ x, y, color, shade }: { x: number; y: number; color: string; shade: string }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke="#342040" strokeWidth="2.5">
      <ellipse cy="46" rx="19" ry="6" stroke="none" fill="#412344" opacity=".5" />
      <path fill={shade} d="M-17 39q0-4 5-6h24q5 2 5 6v5c0 8-34 8-34 0Z" />
      <path fill={color} d="M-7 8H7q-1 16 8 24 9 11-15 11t-15-11q9-8 8-24Z" />
      <path fill={shade} stroke="none" d="M-7 14h13q0 14 9 21 4 5-12 6 4-19-10-22Z" />
      <circle r="13" fill={shade} />
      <circle cx="-2" cy="-2" r="10.5" fill={color} stroke="none" />
      <path d="M-7-4q1-3 4-4M-6 26l-4 8" fill="none" stroke="#fff4ce" strokeWidth="3" />
    </g>
  );
}

function Group() {
  return (
    <Picture light="#d59cef" dark="#532573">
      <path d="M0 61 100 48v52H0Z" fill="#f6bb76" />
      <path d="m0 61 20-3-7 16-13 2Zm13 13 23-3-3 21-28 4Zm23-3 2-15 21-3 3 15Zm26-3 22-3 10 18-28 5Zm22-3-7-14 23-3v16ZM33 92l33-4 2 12H32Z" fill="#ad5b58" />
      <Pawn x={24} y={29} color="#58ded2" shade="#169397" />
      <Pawn x={76} y={24} color="#ff827a" shade="#d83f59" />
      <Pawn x={50} y={45} color="#ffdf65" shade="#ed8e26" />
      <Spark x={47} y={15} /><Spark x={91} y={43} size={.7} />
    </Picture>
  );
}

function Quiz() {
  return (
    <Picture light="#388cba" dark="#102b59">
      <path fill="#8ce9dc" opacity=".23" d="M46 63 7 34l1-13Zm5 4L80 4l10 14Zm4-1 44-35v12Z" />
      <path d="M5 55q27-6 45 5 18-11 45-5v34q-23-4-45 5-22-9-45-5Z" fill="#da6652" stroke="#122440" strokeWidth="3" />
      <path d="M9 49q23-4 41 9 18-13 41-9v34q-23-4-41 6-18-10-41-6Z" fill="#fff3cb" stroke="#302643" strokeWidth="2.5" />
      <path d="M50 59v28Q40 77 11 78V51q24 4 39 8" fill="#ffd98b" />
      <path d="M50 61v26M16 62q12-1 23 5m-23 4q12-1 23 4m45-13q-12-1-23 5m23 4q-12-1-23 4" fill="none" stroke="#c18c56" strokeWidth="2.4" />
      <path d="M68 75v22l6-5 6 3V73Z" fill="#ef5c47" />
      <path d="M34 27C35 6 68 5 68 24c0 13-17 12-17 23M51 59v.5" fill="none" stroke="#263453" strokeWidth="16" />
      <path d="M34 26C35 5 68 4 68 23c0 13-17 12-17 23M51 58v.5" fill="none" stroke="#ffcb46" strokeWidth="11" />
      <path d="M32 23q5-17 24-13" stroke="#fff2a3" strokeWidth="3" fill="none" />
      <Spark x={16} y={33} /><Spark x={82} y={16} size={1.2} />
    </Picture>
  );
}

function Words() {
  return (
    <Picture light="#72d6bd" dark="#046574">
      <path fill="#c2fff1" opacity=".15" d="M0 48 100 0v10L0 59Zm0 26 100-49v29L0 100Z" />
      {[
        { x: 11, y: 15, angle: -12, glyph: "M9 29 18 8l9 21m-14-8h10" },
        { x: 53, y: 10, angle: 10, glyph: "M11 8h8c11 0 11 10 0 10h-8m8 0c12 0 11 11 0 11h-8V8" },
        { x: 32, y: 51, angle: -4, glyph: "M26 11C8-2 5 38 26 26" },
      ].map(({ x, y, angle, glyph }) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${angle} 18 18)`} stroke="#442a32" strokeWidth="2.3">
          <rect y="5" width="36" height="36" rx="6" fill="#c27741" />
          <rect width="36" height="36" rx="6" fill="#ffdf96" />
          <path d="M4 12V7q0-3 4-3h20" stroke="#fff7d7" strokeWidth="3" fill="none" />
          <path d={glyph} strokeWidth="4" fill="none" />
        </g>
      ))}
      <Spark x={15} y={75} /><Spark x={83} y={67} size={1.3} />
    </Picture>
  );
}

function Miscellaneous() {
  return (
    <Picture light="#ffc467" dark="#bc4254">
      <g transform="rotate(-12 50 50)" stroke="#442649" strokeWidth="2.4">
        <rect x="15" y="21" width="70" height="70" rx="6" fill="#6d344b" />
        <path fill="#58d4bf" d="M15 21q0-6 6-6h29v13c14-9 14 18 0 9v13H37c9 14-18 14-9 0H15Z" />
        <path fill="#ffe169" d="M15 50h13c-9 14 18 14 9 0h13v13c-14-9-14 18 0 9v13H21q-6 0-6-6Z" />
        <path fill="#6990ed" d="M50 50h13c-9-14 18-14 9 0h13v29q0 6-6 6H50V72c-14 9-14-18 0-9Z" />
        <path fill="#fb8476" transform="translate(5 -6)" d="M50 15h29q6 0 6 6v29H72c9-14-18-14-9 0H50V37c14 9 14-18 0-9Z" />
        <path fill="none" stroke="#fff9cb" strokeWidth="3" d="M20 35V23q0-3 4-3h12m24-6h20M20 55v13m35-13h5" />
      </g>
      <Spark x={11} y={14} /><Spark x={90} y={83} size={1.1} />
    </Picture>
  );
}

function Daily() {
  return (
    <Picture light="#ffe095" dark="#eb7941">
      <path d="M0 9 100 85v15H76ZM0 79 100 5v24L29 100H0Z" fill="#fff5c7" opacity=".26" />
      <g transform="rotate(6 50 52)" stroke="#462942" strokeWidth="2.5">
        <rect x="15" y="21" width="70" height="71" rx="8" fill="#a04952" />
        <rect x="15" y="17" width="70" height="70" rx="8" fill="#fff7dd" />
        <path d="M15 36V25q0-8 8-8h54q8 0 8 8v11Z" fill="#ec5143" />
        <rect x="29" y="9" width="8" height="18" rx="4" fill="#83d4da" />
        <rect x="63" y="9" width="8" height="18" rx="4" fill="#83d4da" />
        <g stroke="#ec8527" strokeWidth="3.8">
          <path d="M50 43v4m0 28v4M32 61h4m28 0h4M37 48l3 3m20 20 3 3M37 74l3-3m20-20 3-3" />
          <circle cx="50" cy="61" r="9" fill="#ffda4e" strokeWidth="2.5" />
        </g>
      </g>
      <Spark x={9} y={23} /><Spark x={92} y={69} />
    </Picture>
  );
}

export const gameHubArt = {
  "childrens-games": <Children />,
  "group-games": <Group />,
  "quiz-games": <Quiz />,
  "word-games": <Words />,
  "misc-games": <Miscellaneous />,
  "daily-games": <Daily />,
};
