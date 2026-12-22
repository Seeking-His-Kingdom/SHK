const iconPaths = {
  support: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20Zm0 6a4 4 0 1 0 0 8 4 4 0 1 0 0-8ZM5 5l4 4m6 6 4 4M5 19l4-4m6-6 4-4",
  mail: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 7l9 6 9-6",
  church: "M12 2v6m-2-4h4M7 21V11l5-3 5 3v10M7 13l-4 2v6h18v-6l-4-2m-7 8v-4a2 2 0 0 1 4 0v4",
  study: "M8 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm8 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM4 11q4-5 8 0 4-5 8 0M12 14q-4-3-10-2v7q6-1 10 2 4-3 10-2v-7q-6-1-10 2v7",
  hands: "M8 21v-2l-5-5V6a1.5 1.5 0 0 1 3 0v5m2 3-2-2a1.5 1.5 0 0 1 2-2l4 4 4-4a1.5 1.5 0 0 1 2 2l-2 2m2-3V6a1.5 1.5 0 0 1 3 0v8l-5 5v2m-4-7v7",
  share: "M6 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm12-7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm0 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM9 10.5l6-4m-6 7 6 4",
  globe: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20Zm0 0c-5 4-5 16 0 20 5-4 5-16 0-20ZM2 12h20",
  reader: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14M15 4.6v8l2-1.8 2 1.8V4.4",
  languages: "M2 6h12M8 3v3m4 0Q10 14 3 17M5 9q2 4 6 6m1 6 5-12 5 12m-8-4h6",
  stack: "M20 3H6a3 3 0 0 0 0 6h14V3ZM20 9H4v6h16a3 3 0 0 0 0-6ZM19 15H6a3 3 0 0 0 0 6h13v-6ZM7 6h13M4 12h14M7 18h12",
  scroll: "M5 3h13a2 2 0 0 1 2 2v12M7 7H3V5a2 2 0 0 1 4 0v14a2 2 0 0 1-2 2h13a2 2 0 0 0 2-2v-2H7M3 19a2 2 0 0 0 2 2M11 8h5m-5 4h4",
  pen: "m3 21 5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4 16zM14 6l4 4M4 16l4 4M13 21h8",
  chain: "M10 13a4.5 4.5 0 0 0 6.6.4l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4l-1.8 1.8M14 11a4.5 4.5 0 0 0-6.6-.4l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.8-1.8",
  sun: "M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5",
  shuffle: "M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2c2 0 3.5-1.2 5-3m4-6c1.5-1.8 3-3 5-3h2m-3-3 3 3-3 3",
  question: "M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14m0 3h.01",
  letters: "M3 4h10v12H3zM5.5 13l2.5-6 2.5 6M6.5 11h3M16 8h5v12H11v-1m5-8h2l-2 6h2",
  puzzle: "M3 5h6a2.5 2.5 0 0 1 5 0h5v5a2.5 2.5 0 0 1 0 5v5h-5a2.5 2.5 0 0 0-5 0H3v-5a2.5 2.5 0 0 0 0-5z",
  compass: "M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM16.5 7.5l-3 6-6 3 3-6z",
  cross: "M10 3h4v5h5v4h-5v9h-4v-9H5V8h5z",
  team: "M9 8a3 3 0 1 0 6 0 3 3 0 0 0-6 0ZM6 20v-1a6 6 0 0 1 12 0v1M5 6a2.5 2.5 0 0 0 0 5m-3 6v-1a3 3 0 0 1 3-3M19 6a2.5 2.5 0 0 1 0 5m3 6v-1a3 3 0 0 0-3-3",
  scales: "M12 3v17m-5 0h10M4 7l8-2 8 2M5 7l-3 7h6L5 7Zm14 0-3 7h6l-3-7ZM2 14q3 5 6 0m8 0q3 5 6 0",
  calendar: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4",
  people: "M3 20v-1a6 6 0 0 1 12 0v1M9 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm7 1a3 3 0 0 1 0 6m1 2a5 5 0 0 1 4 5v2",
  bible: "M12 6C9.2 4 6.1 4 3 5v13c3.1-1 6.2-1 9 1 2.8-2 5.9-2 9-1V5c-3.1-1-6.2-1-9 1Zm0 0v13m-5-9 2 .5m-2 3 2 .5m6-3.5 2-.5m-2 4 2-.5",
  blocks: "M8 4h8v7H8zM3 13h8v7H3zM13 13h8v7h-8zM10 4V2m4 2V2M5 13v-2m4 2v-2m6 2v-2m4 2v-2",
  gamepad: "M8 7h8c1.9 0 3.5 1.3 4 3.1l1.4 5.4c.7 2.5-1.8 3.8-3.4 2.1L15.5 15h-7L6 17.6c-1.6 1.7-4.1.4-3.4-2.1L4 10.1A4.2 4.2 0 0 1 8 7Zm0 2.7v4m-2-2h4m5.6.5h.1m2.1-2h.1",
  books: "M4 4h4v16H4zM8 5h4v15H8zM13.5 5.1l3.8-1 4.1 14.5-3.9 1.1zM5.4 8h1.2m2.8 1h1.2m5.6.2 1.4-.4M4 20h17",
  crook: "M7.5 21.5c1-5 .5-9.5.5-14 0-6.5 10-6 10-.5 0 1.5-.75 2.75-2 3.5",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 8v5m0-8h.01",
  home: "m3 11 9-8 9 8M5.5 9v11h13V9M10 20v-6h4v6",
  group: "M3 7h7l2 2h9v10H3zM3 7V5h7l2 2h7v2",
  page: "M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6",
  chevron: "m9 5 7 7-7 7",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "m6 6 12 12M18 6 6 18",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.1 15.1 20 20",
  account: "M12 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM5 20v-1.5c0-2.6 3.1-4.5 7-4.5s7 1.9 7 4.5V20",
} as const;

const communityArtwork = (
  <>
    <circle cx="12" cy="6.5" r="3" />
    <circle cx="4.5" cy="9" r="2.25" />
    <circle cx="19.5" cy="9" r="2.25" />
    <path d="M6.5 21v-3a5.5 5.5 0 0 1 11 0v3M1 19v-1.5a4 4 0 0 1 4-4M23 19v-1.5a4 4 0 0 0-4-4" />
  </>
);

export function NavigationIcon({ name }: { name: keyof typeof iconPaths | "community" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {name === "community" ? communityArtwork : <path d={iconPaths[name]} />}
    </svg>
  );
}

const visionPathArtwork = {
  find: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m17 7-3 7-7 3 3-7Z" />
      <circle cx="12" cy="12" r=".7" fill="currentColor" />
    </>
  ),
  grow: (
    <>
      <path d="M12 21v-6C12 8 6 8 2 8c0 6 4 9 10 8M12 15C11 5 16 3 22 3c0 7-3 10-10 10M7 21h10" />
    </>
  ),
  build: <path d={iconPaths.church} />,
} as const;

export function VisionPathIcon({ name }: { name: keyof typeof visionPathArtwork }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {visionPathArtwork[name]}
    </svg>
  );
}
