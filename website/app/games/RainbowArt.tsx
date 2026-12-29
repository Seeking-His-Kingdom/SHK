import { useId } from "react";
import { ArkBoat } from "./ArkArt";
import { Motif } from "./GlassArt";
import { colors } from "./glass";
import { bands, sky, type Rainbow } from "./rainbowRound";

export function pigment(id: number) {
  const band = bands[id]!;
  const ink = colors[band.paint];
  return {
    name: band.name, motif: ink.motif, paint: band.paint,
    fill: band.name === "Indigo" ? "#443bb6" : ink.bright,
    contrast: band.name === "Yellow" || band.name === "Green" || band.name === "Orange" ? "#15354a" : "#fff",
  };
}

export function Stamp({ id }: { id: number }) {
  return <svg className="promise-stamp" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <Motif index={pigment(id).paint} />
  </svg>;
}

function arcPath(id: number) {
  const r = sky.outer - id * sky.step;
  return `M${sky.cx-r} ${sky.cy}a${r} ${r} 0 0 1 ${2*r} 0`;
}

function Stripe({ id, full, active }: { id: number; full: boolean; active: boolean }) {
  const r = sky.outer - id * sky.step;
  const { fill, contrast, paint } = pigment(id);
  const count = Math.floor(Math.PI * r / 50);
  return <g className="promise-arc" data-filled={full} data-active={active}>
    <path d={arcPath(id)} fill="none" stroke={fill} strokeWidth={sky.step - 2} />
    <g color={full ? contrast : fill} fill="currentColor">
      {Array.from({ length: count }, (_, i) => {
        const angle = (i + .5) * Math.PI / count;
        const x = sky.cx - r * Math.cos(angle);
        const y = sky.cy - r * Math.sin(angle);
        return <g key={i} transform={`translate(${x} ${y}) scale(.74) translate(-12 -12)`}>
          <Motif index={paint} />
        </g>;
      })}
    </g>
  </g>;
}

function PaintGuide({ id }: { id: number }) {
  const { fill, contrast, paint } = pigment(id);
  const y = sky.cy - sky.outer + id * sky.step;
  return <g transform={`translate(${sky.cx} ${Math.max(39, y)})`}>
    <circle r="38" fill="#14304b" opacity=".5" />
    <circle r="33" stroke="#fffef5" strokeWidth="6" fill={fill} />
    <g color={contrast} fill="currentColor" transform="translate(-22 -22) scale(1.833)">
      <Motif index={paint} />
    </g>
  </g>;
}

export function RainbowSky({ round, preview = false, cover = false, onBand, hovering }: {
  round?: Rainbow; preview?: boolean; cover?: boolean;
  onBand?: (id: number) => void; hovering?: boolean;
}) {
  const uid = useId();
  const paint = (name: string) => "url(#" + uid + name + ")";
  const next = round?.order[round.filled];
  const done = next === undefined;
  const random = round?.mode === "Random Order";
  const guide = !preview && (!random || round.hint);
  const active = guide || (!preview && (hovering || !!round?.misses));
  // The 5:3 card adds 60 units of scenery on each side of the 600 × 432 play area.
  const margin = cover ? 60 : 0;
  return <svg className="promise-landscape" viewBox={cover ? "-60 0 720 432" : "0 0 600 432"} aria-hidden={onBand ? undefined : true}
    role={onBand ? "group" : undefined} aria-label={onBand ? "Rainbow bands" : undefined}>
    <defs>
      <linearGradient id={uid + "sky"} x2="0" y2="1">
        <stop stopColor="#53c1f1" /><stop offset=".8" stopColor="#ebfcf9" />
      </linearGradient>
      <linearGradient id={uid + "lake"} x2=".15" y2="1">
        <stop stopColor="#65e2d6" /><stop offset="1" stopColor="#168bb8" />
      </linearGradient>
      <g id={uid + "cloud"}>
        <path fill="#d5efff" d="M0 0Q0-29 32-25Q49-65 90-46Q126-41 128-15Q165-23 173 0Z" />
        <path fill="#fffcf3" d="M0-5Q5-31 34-29Q41-68 87-61Q117-58 127-28Q154-34 169-5Z" />
      </g>
      <path id={uid+"spark"} fill="#fff9c1" d="M0-20 5-5 16 0 5 5 0 20-5 5-16 0-5-5Z" />
    </defs>
    <rect x={-margin} width={600 + 2 * margin} height="432" fill={paint("sky")} />
    <g className="promise-sun" transform={`translate(${519 + margin} 76)`}>
      {Array.from({length:12},(_,i) => <path key={i} transform={`rotate(${i*30})`} d="M0-47V-60" stroke="#fff3a8" strokeWidth="7" strokeLinecap="round" />)}
      <circle r="40" fill="#fff2ae" /><circle r="34" fill="#ffcf48" />
      <path d="M-16-4q4-8 8 0m15 0q4-8 8 0M-6 9q6 8 12 0" stroke="#713926" strokeWidth="4" strokeLinecap="round" fill="none" />
    </g>
    <g transform={cover ? "translate(-12 12)" : undefined} fill="none" stroke="#2c7797" strokeWidth="4.5" strokeLinecap="round">
      <path d="M42 102q12-4 21 9 7-17 20-16m-3-30q8-4 14 5 6-11 14-9" />
    </g>
    <path fill="#fffdf4" d="M19 302a281 281 0 0 1 562 0H392a92 92 0 0 0-184 0Z" />
    {bands.map((_, i) => <Stripe key={i} id={i}
      full={preview || !round || round.order.indexOf(i) < round.filled}
      active={active && i === next} />)}
    {guide && !done && <PaintGuide id={next} />}
    <g className="promise-clouds" data-clear={done}>
      <g className="promise-west"><use href={"#"+uid+"cloud"} x="-27" y="75" /></g>
      <g className="promise-east"><use href={"#"+uid+"cloud"} x="442" y="110" /></g>
    </g>
    <use href={"#"+uid+"cloud"} x="-44" y="309" />
    <use href={"#"+uid+"cloud"} x="470" y="309" />
    <g transform={cover ? "translate(-60 0) scale(1.2 1)" : undefined}>
      <path d="M0 300Q59 251 151 307Q247 280 332 319Q459 244 600 295V356H0Z" fill="#8cc965" />
      <path d="M0 299Q96 292 191 338H406Q506 260 600 303V356H0Z" fill="#49a572" />
      <path d="M0 337Q145 317 338 336T600 329V432H0Z" fill={paint("lake")} />
    </g>
    <ellipse cx="300" cy="366" rx="143" ry="15" fill="#177da3" opacity=".5" />
    <g transform={cover ? "translate(78 180) scale(.74)" : "translate(120 214) scale(.6)"}>
      <ArkBoat aboard={["Rabbit","Lion","Elephant"]} />
    </g>
    <g fill="none" stroke="#edffff" strokeWidth="6" strokeLinecap="round" opacity=".81">
      <path d="M10 360h81m424-10h45M83 378h67m298 1h71M198 396q21 7 57 0m76 9h42M263 384h61" />
    </g>
    {[0,1].map(i=><g key={i} transform={i ? `translate(${600 + margin}) scale(-1 1)` : `translate(${-margin})`}>
      <path fill="#186e67" d="M0 352Q32 342 37 392Q95 329 78 413Q129 380 137 442H0Z" />
      <path fill="#81c449" d="M0 388Q31 372 46 425Q73 383 99 435H0Z" />
      <path d="M42 432l-14-42m44 41 24-29" stroke="#36835c" strokeWidth="6" />
      {[ [28,389], [94,402] ].map(([x,y],j)=><g transform={`translate(${x} ${y})`} key={j}>
        {[0,72,144,216,288].map(a=><ellipse key={a} cy="-9" rx="6.5" ry="9" fill="#fffbed" transform={`rotate(${a})`} />)}
        <circle r="6" fill="#ffaf32" />
      </g>)}
    </g>)}
    {done && <g className="promise-glints">
      <use href={"#"+uid+"spark"} x="131" y="89" /><use href={"#"+uid+"spark"} x="448" y="181" />
      <use href={"#"+uid+"spark"} x="322" y="56" /><use href={"#"+uid+"spark"} x="69" y="216" />
    </g>}
    {onBand && bands.map(({ name }, id) => {
      const used = round && round.order.indexOf(id) < round.filled;
      return <path key={id} d={arcPath(id)} className="promise-target" role="button"
        aria-label={name + " band, " + pigment(id).motif + (used ? ", painted" : "")}
        aria-disabled={used} tabIndex={used ? -1 : 0}
        fill="none" stroke="transparent" strokeWidth={sky.step}
        onClick={event => {
          // Pointer taps use the same forgiving coordinates as drops.
          if (event.detail === 0 && !used) onBand(id);
        }}
        onKeyDown={event => {
          if (!used && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            if (!event.repeat) onBand(id);
          }
        }} />;
    })}
  </svg>;
}
