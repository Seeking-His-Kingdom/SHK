import { useId } from "react";
import type { Role } from "./deal";
import { RolePortrait } from "./RolePortrait";

function Cypress({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + scale + ")"}>
      <path d="M0 0Q-19-1 0-73Q18-1 0 0" />
      <path stroke="currentColor" strokeWidth="2" d="M0-40V12" />
    </g>
  );
}

export function CityCard({ role }: { role?: Role }) {
  const daylight = Boolean(role);
  const sky = useId();
  const arch = useId();
  return (
    <svg className="city-card" viewBox="0 0 240 226" aria-hidden="true">
      <defs>
        <linearGradient id={sky} x2="0" y2="1">
          <stop stopColor={daylight ? "#5097a0" : "#13203e"} />
          <stop offset=".6" stopColor={daylight ? "#ffdc93" : "#416c8c"} />
          <stop offset="1" stopColor={daylight ? "#e67348" : "#e39570"} />
        </linearGradient>
        <clipPath id={arch}>
          <path d="M20 211V112a100 100 0 0 1 200 0v99Z" />
        </clipPath>
      </defs>
      <path d="M13 217V112a107 107 0 0 1 214 0v105Z" stroke="#d8b56e" fill="none" />
      <g clipPath={"url(#" + arch + ")"}>
        <path fill={"url(#" + sky + ")"} d="M0 0h240v216H0z" />
        <g fill="#fff0bc">
          {daylight ? <circle cx="63" cy="83" r="19" /> : (
            <>
              <path d="M130 40a28 28 0 1 0 17 36A26 26 0 0 1 130 40" />
              <path d="m147 42 2 9 7 2-7 2-2 9-2-9-7-2 7-2zM67 62l2 6 5 2-5 1-2 7-2-7-5-1 5-2z" />
              {[[91,43],[166,76],[76,92],[114,26],[50,98],[182,60],[158,35],[88,65],[139,93],[193,89]].map(([x,y]) =>
                <circle key={x} cx={x} cy={y} r="1.3" />)}
            </>
          )}
        </g>
        <g fill="none" stroke="#ffebaf" opacity=".48">
          <circle cx={daylight ? 63 : 120} cy={daylight ? 83 : 67} r={daylight ? 25 : 37} />
          <path d="M18 110h63m-32-5h19m85-16h48m-40 6h57M72 118h63" />
        </g>
        <path fill="#966267" d="m0 135 34-12 38 9 20-9 20 3 57-20 45 9 26-10v110H0z" />
        <path fill="#664c5d" d="m0 123 32 10 48-6 43 12 53-13 64-12v100H0z" />
        <path fill="#d28c5e" d="M22 157h22v-19h12v7h29v-10h13v-6h10v6h21v-10h16v18h28v-13h22v85H22z" />
        <path fill="#ffce86" d="M49 156h22v-20a13 13 0 0 1 26 0v20h13v-12h18v-16a22 22 0 0 1 44 0v25h18v44H49z" />
        <path fill="#a65c46" d="M72 135h25v22H86v-19H72zm56-7h44v31h-16v-28h-28zm20-22q17 3 21 20h-11q-1-15-10-20" />
        <path fill="#523649" d="M52 149h18v13h27v-8h22v15h20v-21h30v-7h19v17h30v54H52zm85-7v-5a3 3 0 0 1 6 0v5z" />
        <g fill="#142639" color="#142639">
          <Cypress x={40} y={175} scale={1.25} />
          <Cypress x={55} y={180} scale={0.83} />
          <Cypress x={202} y={179} scale={1.35} />
          <Cypress x={185} y={180} scale={0.85} />
          <path d="M0 159h48v12h30v-13h20v19h27v-15h36v9h30v-6h30v-28h19v80H0z" />
        </g>
        <path fill="#ffd07b" d="M81 171v-5a2 2 0 0 1 4 0v5zm8 0v-5a2 2 0 0 1 4 0v5zm17-8h4v7h-4zm40-10h4v6h-4zm8 0h4v6h-4zm20-6h4v6h-4zm-39 35v-8a5 5 0 0 1 10 0v8z" />
        <path fill="#091829" d="M0 172q61 9 85 24 64-3 155-32v48H0z" />
        <path fill="#ba8256" d="M140 182q-54 10-11 17 31 5-36 13h33q45-10 10-16-30-5 4-14" />
        {role && <RolePortrait role={role} />}
      </g>
      <path fill="#f2d28c" d="m120 210 7 7-7 7-7-7z" />
    </svg>
  );
}
