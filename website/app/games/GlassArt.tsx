import { useId } from "react";
import { colors, type Drawing } from "./glass";
import type { Picture } from "./glassScenes";

import { windowFrame } from "./glassPuzzle";

export function Motif({ index }: { index: number }) {
  switch (colors[index]!.motif) {
    case "stars": return <path d="M12 1 15 9 23 12 15 15 12 23 9 15 1 12 9 9Z" />;
    case "rings": return <circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" strokeWidth="3.5" />;
    case "hearts": return <path d="M12 21 4 13C-3 5 7 0 12 7 17 0 27 5 20 13Z" />;
    case "diamonds": return <path d="M12 1 22 12 12 23 2 12Z" />;
    case "waves": return <path d="M1 8Q6 3 12 8T23 8M1 16Q6 11 12 16T23 16" fill="none" stroke="currentColor" strokeWidth="3.4" />;
    case "dots": return <><circle cx="7" cy="7" r="4" /><circle cx="17" cy="17" r="4" /></>;
    case "leaves": return <path d="M3 21Q-1 5 22 2Q20 22 6 21L16 9Z" />;
    case "squares": return <rect x="4" y="4" width="16" height="16" rx="3" />;
    case "flowers": return <path d="M12 6C6-3 0 6 6 12c-6 6 0 15 6 6 6 9 12 0 6-6 6-6 0-15-6-6Z" />;
    case "stripes": return <path d="M-1 13 13-1M11 25 25 11" fill="none" stroke="currentColor" strokeWidth="4" />;
  }
}

function Inlays({ picture }: { picture: Picture }) {
  if (picture.panel) return <g strokeLinecap="round" strokeLinejoin="round">
    {picture.panel.inlays.map(({ path, fill, stroke, width, opacity }, i) =>
      <path key={i} d={path} fill={fill ?? "none"} stroke={stroke} strokeWidth={width} opacity={opacity} />)}
  </g>;
  const scene = picture.detail;
  if (scene === "star") return <>
    <path d="M180 24 180 121 75 122 139 104 119 68 160 88Z M180 121 289 122 222 141 239 180 198 160 180 201Z" fill="#fffee3" opacity=".4" />
    <path d="M36 357v-29a16 16 0 0 1 32 0v29ZM288 357v-29a16 16 0 0 1 32 0v29Z" fill="#fff1a2" stroke="#142945" strokeWidth="5" />
    <path d="M52 354v-43m252 43v-43" stroke="#142945" strokeWidth="4" />
    {[ [54,171], [95,86], [257,69], [318,175], [272,201], [86,206] ].map(([x,y],i) =>
      <path key={i} transform={`translate(${x} ${y})`} fill="#fff8c0" d="M0-10 3-3 10 0 3 3 0 10-3 3-10 0-3-3Z" />)}
  </>;
  if (scene === "sheep") return <>
    <path d="M110 308v26q16 9 29 0v-18M237 315v19q16 9 29 0v-25" fill="#24324b" stroke="#24324b" strokeWidth="6" strokeLinejoin="round" />
    <path d="M58 200q20-9 37 3-15 25-37-3M214 205q10-12 32-6-11 25-32 6" fill="#f8898b" />
    <g fill="#24304a">
      <ellipse cx="130" cy="239" rx="7.5" ry="10" /><ellipse cx="177" cy="239" rx="7.5" ry="10" />
      <path d="M143 252Q154 248 165 252Q154 272 143 252" />
    </g>
    <g fill="#fff"><circle cx="132" cy="236" r="3"/><circle cx="179" cy="236" r="3"/></g>
    <path d="M154 259v6m-13 2q6 9 13-2 8 11 14 2" stroke="#24304a" fill="none" strokeWidth="4" strokeLinecap="round" />
    <path d="M72 126q9-7 21 2 6-13 19-9m103-23q11-10 23-3 6-14 20-13" fill="none" stroke="#1e3557" strokeLinecap="round" strokeWidth="4" />
    {[[46,286],[308,352],[67,359]].map(([x,y],i) =>
      <g key={i} transform={`translate(${x} ${y})`}>
        {[0,72,144,216,288].map(a=><ellipse key={a} cy="-8" rx="6" ry="8" fill="#fffdec" transform={`rotate(${a})`} />)}
        <circle r="6" fill="#ffb431" />
      </g>)}
  </>;
  return <>
    <path d="M177 50V251" stroke="#172c44" strokeWidth="9" strokeLinecap="round" />
    <path d="M177 43Q147 28 113 53L145 56 135 73Q150 58 177 66Z" stroke="#172c44" strokeWidth="5" fill="#f84263" />
    <path d="M110 38q12-8 26 3 7-16 24-15M274 153q9-7 21 2 6-13 19-9M74 274Q172 296 296 275" fill="none" stroke="#1e3557" strokeLinecap="round" strokeWidth="5" />
    <path d="M72 157Q100 114 145 87L114 216 52 224ZM194 129Q246 161 288 214L260 209Z" fill="#ffffdf" opacity=".27" />
    <path d="M274 317q23-10 55-5M43 366q32-4 64 7M207 335l14-3" fill="none" stroke="#fff" strokeWidth="6" opacity=".7" strokeLinecap="round" />
  </>;
}

type GlassProps = {
  picture: Picture;
  drawing?: Drawing;
  onFill?: (index: number) => void;
  partial?: boolean;
  numberedColors?: readonly number[];
  highlight?: number;
  puzzle?: boolean;
};

export function GlassArt({ picture, drawing, onFill, partial, numberedColors, highlight, puzzle }: GlassProps) {
  const id = useId();
  const arch = windowFrame(picture);
  const tone = drawing?.tone ?? "bright";
  return <svg viewBox="-19 -19 398 438" className="light-glass" data-square={picture.panel ? true : undefined}
    aria-hidden={!onFill && !drawing ? true : undefined} role={onFill ? "group" : "img"}
    aria-label={picture.name + " stained glass"}>
    <defs>
      <clipPath id={id+"arch"}><path d={arch} /></clipPath>
      {puzzle && <mask id={id+"details"}>
        {picture.panes.map((p, i) => <path key={p.name} d={p.path} fill={drawing?.panes[i] == null ? "black" : "white"} />)}
      </mask>}
      <linearGradient id={id+"brass"} x2=".7" y2="1">
        <stop stopColor="#ce8031" /><stop offset=".2" stopColor="#fff3ab" />
        <stop offset=".48" stopColor="#d48c39" /><stop offset=".7" stopColor="#ffe28d" /><stop offset="1" stopColor="#aa5e23" />
      </linearGradient>
      <linearGradient id={id+"facets"} x1="0" y1="0" x2=".82" y2="1">
        <stop stopColor="#fffee4" stopOpacity=".55" /><stop offset=".45" stopColor="#fff" stopOpacity="0" />
        <stop offset=".53" stopColor="#fff" stopOpacity=".2" /><stop offset=".54" stopColor="#fff" stopOpacity=".08" />
        <stop offset=".95" stopColor="#15275c" stopOpacity=".25" />
      </linearGradient>
      {colors.map((_, i) => <pattern key={i} id={id+i} width="36" height="36" patternUnits="userSpaceOnUse">
        <g color="#fff" fill="currentColor" transform="translate(8 8) scale(.84)"><Motif index={i} /></g>
      </pattern>)}
    </defs>
    <path d={arch} stroke={`url(#${id}brass)`} strokeWidth="36" fill="#d9eafa" strokeLinejoin="round" />
    <path d={arch} stroke="#153252" strokeWidth="24" fill="none" strokeLinejoin="round" />
    <path d={arch} stroke="#ffdf91" strokeWidth="18" strokeDasharray="3 17" fill="none" strokeLinejoin="round" />
    <g clipPath={`url(#${id}arch)`}>
      {picture.panes.map(({ name, path, sample }, index) => {
        const paint = drawing ? drawing.panes[index] : partial && [1,3,5,9,10,11].includes(index) ? null : sample;
        const color = paint == null ? null : colors[paint];
        const label = puzzle ? name + (color ? ", placed" : ", opening") : name + ", " + (color ? color.name + " " + color.motif : numberedColors ? "number " + (numberedColors.indexOf(sample) + 1) + ", " + colors[sample]!.name : "clear");
        return <g key={name}>
          <path d={path} className="light-pane" fill={color?.[tone] ?? (puzzle ? highlight === index ? "#ffdb75" : "#d5e6ef" : "#f5f7ef")}
            role={onFill ? "button" : undefined} tabIndex={onFill ? 0 : undefined}
            aria-label={onFill ? label : undefined}
            onClick={onFill && (event => { if (!puzzle || !event.detail) onFill(index); })}
            onKeyDown={onFill && (event => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                if (!event.repeat) onFill(index);
              }
            })} />
          <g pointerEvents="none" aria-hidden="true">
            {color && <path d={path} fill={`url(#${id}${paint})`} opacity=".25" />}
            <path d={path} fill={`url(#${id}facets)`} stroke={puzzle && highlight === index ? "#b36a08" : "#182841"} strokeWidth={puzzle && highlight === index ? 8 : 5} strokeLinejoin="round" />
          </g>
        </g>;
      })}
      <g pointerEvents="none" aria-hidden="true" mask={puzzle ? "url(#" + id + "details)" : undefined}><Inlays picture={picture} /></g>
      {numberedColors && picture.panes.map(({ name, label: [x, y], sample }, i) =>
        drawing?.panes[i] === null && <g key={name} transform={`translate(${x} ${y})`}
          className="light-number" aria-hidden="true" pointerEvents={onFill ? "all" : "none"}
          onClick={onFill && (() => onFill(i))}>
          {highlight === i && <circle r="22" pointerEvents="none" fill="#ffcb49" stroke="#8c4107" strokeWidth="2" />}
          <circle r={picture.panel ? 13.5 : 15} fill="#fffdf6" stroke="#52637b" strokeWidth="1.5" />
          <text y={picture.panel ? 7 : 8} fill="#172d4b" fontWeight="800" fontSize={picture.panel ? 20 : 23} textAnchor="middle">{numberedColors.indexOf(sample) + 1}</text>
        </g>)}
    </g>
    <path d={arch} fill="none" strokeLinejoin="round" stroke="#11243b" strokeWidth="6" pointerEvents="none" />
  </svg>;
}

export function Piece({ picture, index, view }: { picture: Picture; index: number; view: string }) {
  const id = useId();
  const arch = windowFrame(picture);
  const pane = picture.panes[index]!;
  return <svg className="shard" viewBox={view} aria-hidden="true">
    <defs>
      <clipPath id={id+"frame"}><path d={arch} /></clipPath>
      <mask id={id+"cut"} maskUnits="userSpaceOnUse" x="-4" y="-4" width="368" height="408">
        <path d={pane.path} fill="white" />
        {picture.panes.slice(index + 1).map(p => <path key={p.name} d={p.path} fill="black" stroke="black" strokeWidth="3" />)}
      </mask>
      <linearGradient id={id+"glass"} x2=".72" y2="1">
        <stop stopColor="#fff" stopOpacity=".6" /><stop offset=".47" stopColor="#fff" stopOpacity="0" />
        <stop offset=".5" stopColor="#fff" stopOpacity=".26" /><stop offset="1" stopColor="#132352" stopOpacity=".16" />
      </linearGradient>
    </defs>
    <g clipPath={"url(#"+id+"frame)"} mask={"url(#"+id+"cut)"}>
      <path d={pane.path} fill={colors[pane.sample]!.bright} />
      <path d={pane.path} fill={"url(#"+id+"glass)"} stroke="#182841" strokeWidth="5" />
      <Inlays picture={picture} />
    </g>
  </svg>;
}

export function drawingFor(picture: Picture, placed: number[]): Drawing {
  return { panes: picture.panes.map((p, i) => placed.includes(i) ? p.sample : null), tone: "bright", undo: [] };
}
