import type { Role } from "./deal";

// Both fictional roles share the sitter, lighting and palette. Only the costume changes.
export function RolePortrait({ role }: { role: Role }) {
  const formal = role === "Pharisee";
  return (
    <g>
      {/* Mantle, linen tunic and collar */}
      <path fill="#132b3e" d="M47 217q4-37 15-49l40-24 47-4 39 21q14 9 18 56Z" />
      <path fill="#36616b" d="m50 215 13-44 43-28 47 4 34 17 15 51Z" />
      <path fill="#f5d296" d="m80 215 16-65 48-6 22 71Z" />
      <path fill="#ba7950" d="m101 145 42-4 10 24-30 28Z" />
      <path fill="#b05e3b" d="M102 113h42l4 40-27 28-23-25Z" />
      <path fill="#793827" d="M105 123h39l1 19-31 30-12-17Z" />
      <path fill="#ffedbc" d="m95 147 27 35 29-36 5 10-34 40-32-36Z" />
      <path fill="#224354" d="m63 171 22-13-16 58H57Zm93-25 30 17-9 52h-41Z" />
      <path fill="#4d8184" d="m152 143 22 13-30 60h-23Z" />
      <path fill="#96b6a2" d="m152 143 5 3-30 69h-6Z" />
      {formal && (
        <g>
          <path fill="#172f4b" d="m91 147 15 8-11 61H68Zm66 0-17 12-9 57h28Z" />
          <path fill="none" stroke="#e7b760" strokeWidth="3" d="m94 149-21 65m30-59-12 60m53-57-9 57m19-66 1 66" />
          <path fill="none" stroke="#ffdb84" strokeWidth="3" d="m92 166-7 9 2 9 7-9Zm-8 28-7 9 3 9 6-10Zm63-30-5 10 4 9 5-10Zm-2 29-6 10 5 9 6-10Z" />
        </g>
      )}
      {/* Hair and face */}
      <path fill="#312331" d="M85 104Q72 61 105 53q42-15 55 19 11 19-4 54l-15 12Z" />
      <path fill="#d68150" d="M90 82q8-26 33-20 27 2 27 34l-4 25-30 27-24-21-6-24Z" />
      <path fill="#f4ab68" d="m90 82 15-14 20 6-10 22 4 14-23 9-9-17Z" />
      <path fill="#ad5639" d="m132 79 13 4 5 20-11 18-9-4 7-20Z" />
      <path fill="#de8752" d="M143 101q12-12 12 0-1 13-13 14Z" />
      <path fill="#9c452e" d="M146 104q8-9 5 1l-5 5Z" />
      <path fill="#7c3c2d" d="m109 97-7 15 10 2-6-4Z" />
      <path fill="#382632" d="M88 96q4-10 17-3l-1 3q-8-4-16 0m26-3q11-8 20 1l-1 2q-9-4-18 1Z" />
      <path fill="#ffdfac" d="M90 101q5-6 13 0-8 4-13 0m26-1q7-7 15 0-8 5-15 0" />
      <g fill="#241e2a">
        <circle cx="96" cy="100" r="2.8" />
        <circle cx="122" cy="99.5" r="3" />
      </g>
      <path fill="#332230" d="M89 104q5 17 15 13l6-1 9 1q16 3 23-21l3 12q-2 36-30 45-26-8-26-49" />
      <path fill="#5c3432" d="M94 118q7 15 12 15l8 14q-18-10-20-29m29 14q11-3 16-16-1 18-21 29Z" />
      <path fill="#e99464" d="M101 124q8-5 20-1-10 8-20 1" />
      <path fill="#301f2b" d="M85 94q-11-7-6-19-2-12 10-16 2-12 18-11 16-13 32 0 18-1 20 16 15 15-2 35-6-6-14 1l-7-19q-14 2-28-13-6 10-19 12Z" />
      {formal ? (
        <g>
          <path fill="#efce91" d="M78 89q-11-18-2-36 8-17 46-19 54 2 47 55l9 65-22-6-3-55-24-17-40 5Z" />
          <path fill="#b67745" d="m151 67 17 14 7 66-14-7-6-49Z" />
          <path fill="#fff0bd" d="M75 61q29-18 87-6-18-32-68-13Z" />
          <path fill="#d1a06b" d="M75 62q51-4 79-14l8 8q-28 13-87 13Z" />
          <path fill="#18344a" stroke="#e6b657" strokeWidth="3" d="M76 67q44-14 89 5l-3 15q-44-21-84-6Z" />
          <path fill="#f6cf76" d="m109 59 8 9-8 10-8-10Zm-22 9 4 3-3 4-4-3Zm46 0 4 4-4 3-4-4Zm17 4 4 4-4 3-4-4Z" />
        </g>
      ) : (
        <path fill="#694036" d="M84 70q-2-11 14-10-9 1-14 10m19-11q6-16 24-7-13-1-24 7m15 1q13 1 22 12-19-4-22-12m25 0q18 2 11 20-1-13-11-20" />
      )}
    </g>
  );
}
