const iconArtwork = {
  modes: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  columns: "M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM12 3v18",
  star: "m12 2 3.1 6.3L22 9.4l-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3L7 14.3 2 9.4l6.9-1.1Z",
  support: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20Zm0 6a4 4 0 1 0 0 8 4 4 0 1 0 0-8ZM5 5l4 4m6 6 4 4M5 19l4-4m6-6 4-4",
  mail: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 7l9 6 9-6",
  study: "M8 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm8 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM4 11q4-5 8 0 4-5 8 0M12 14q-4-3-10-2v7q6-1 10 2 4-3 10-2v-7q-6-1-10 2v7",
  hands: "M8 21v-2l-5-5V6a1.5 1.5 0 0 1 3 0v5m2 3-2-2a1.5 1.5 0 0 1 2-2l4 4 4-4a1.5 1.5 0 0 1 2 2l-2 2m2-3V6a1.5 1.5 0 0 1 3 0v8l-5 5v2m-4-7v7",
  share: "M6 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm12-7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm0 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM9 10.5l6-4m-6 7 6 4",
  globe: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20Zm0 0c-5 4-5 16 0 20 5-4 5-16 0-20ZM2 12h20",
  languages: "M2 6h12M8 3v3m4 0Q10 14 3 17M5 9q2 4 6 6m1 6 5-12 5 12m-8-4h6",
  stack: "M20 3H6a3 3 0 0 0 0 6h14V3ZM20 9H4v6h16a3 3 0 0 0 0-6ZM19 15H6a3 3 0 0 0 0 6h13v-6ZM7 6h13M4 12h14M7 18h12",
  scroll: "M5 3h13a2 2 0 0 1 2 2v12M7 7H3V5a2 2 0 0 1 4 0v14a2 2 0 0 1-2 2h13a2 2 0 0 0 2-2v-2H7M3 19a2 2 0 0 0 2 2M11 8h5m-5 4h4",
  pen: "m3 21 5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4 16zM14 6l4 4M4 16l4 4M13 21h8",
  chain: "M10 13a4.5 4.5 0 0 0 6.6.4l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4l-1.8 1.8M14 11a4.5 4.5 0 0 0-6.6-.4l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.8-1.8",
  connections: "M4 17C6 5 18 5 20 17M8 17c1-5 7-5 8 0M4 18h.01M8 18h.01M16 18h.01M20 18h.01",
  sun: "M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5",
  shuffle: "M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2c2 0 3.5-1.2 5-3m4-6c1.5-1.8 3-3 5-3h2m-3-3 3 3-3 3",
  question: "M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14m0 3h.01",
  letters: "M3 4h10v12H3zM5.5 13l2.5-6 2.5 6M6.5 11h3M16 8h5v12H11v-1m5-8h2l-2 6h2",
  puzzle: "M3 5h6a2.5 2.5 0 0 1 5 0h5v5a2.5 2.5 0 0 1 0 5v5h-5a2.5 2.5 0 0 0-5 0H3v-5a2.5 2.5 0 0 0 0-5z",
  cross: "M10 3h4v5h5v4h-5v9h-4v-9H5V8h5z",
  scales: "M12 3v17m-5 0h10M4 7l8-2 8 2M5 7l-3 7h6L5 7Zm14 0-3 7h6l-3-7ZM2 14q3 5 6 0m8 0q3 5 6 0",
  calendar: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4",
  bible: "M12 6C9.2 4 6.1 4 3 5v13c3.1-1 6.2-1 9 1 2.8-2 5.9-2 9-1V5c-3.1-1-6.2-1-9 1Zm0 0v13m-5-9 2 .5m-2 3 2 .5m6-3.5 2-.5m-2 4 2-.5",
  "free-bible": "M12 6C9.2 4 6.1 4 3 5v13c3.1-1 6.2-1 9 1 2.8-2 5.9-2 9-1V5c-3.1-1-6.2-1-9 1Zm0 0v13m-5-9 2 .5m-2 3 2 .5M17 9v5m-2.5-2.5h5",
  blocks: "M8 4h8v7H8zM3 13h8v7H3zM13 13h8v7h-8zM10 4V2m4 2V2M5 13v-2m4 2v-2m6 2v-2m4 2v-2",
  lion: "M8 4q4-5 8 0 6 0 5 6 3 4-1 7 0 4-5 4l-3 2-3-2q-5 0-5-4-4-3-1-7-1-6 5-6ZM8.5 7.5Q12 6 15.5 7.5C19 4 20 9 18 10c2 9-14 9-12 0-2-1-1-6 2.5-2.5ZM9 10.5v.4m6-.4v.4m-4.1 1.8 1.1.7 1.1-.7M12 13.4v1.2m-2 0q1 .9 2 0 1 .9 2 0",
  gamepad: "M8 7h8c1.9 0 3.5 1.3 4 3.1l1.4 5.4c.7 2.5-1.8 3.8-3.4 2.1L15.5 15h-7L6 17.6c-1.6 1.7-4.1.4-3.4-2.1L4 10.1A4.2 4.2 0 0 1 8 7Zm0 2.7v4m-2-2h4m5.6.5h.1m2.1-2h.1",
  books: "M4 4h4v16H4zM8 5h4v15H8zM13.5 5.1l3.8-1 4.1 14.5-3.9 1.1zM5.4 8h1.2m2.8 1h1.2m5.6.2 1.4-.4M4 20h17",
  crook: "M7.5 21.5c1-5 .5-9.5.5-14 0-6.5 10-6 10-.5 0 1.5-.75 2.75-2 3.5",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 8v5m0-8h.01",
  group: "M3 7h7l2 2h9v10H3zM3 7V5h7l2 2h7v2",
  page: "M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6",
  chevron: "m9 5 7 7-7 7",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "m6 6 12 12M18 6 6 18",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.1 15.1 20 20",
  settings: "M4 6h5m4 0h7M4 12h10m4 0h2M4 18h2m4 0h10M9 6a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM14 12a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM6 18a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z",
  account: "M12 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM5 20v-1.5c0-2.6 3.1-4.5 7-4.5s7 1.9 7 4.5V20",
  "arrow-right": { href: "/icons/arrow-right.svg#icon" },
  "church": { href: "/icons/church.svg#icon" },
  "community": { href: "/icons/community.svg#icon" },
  "compass": { href: "/icons/compass.svg#icon" },
  "grow": { href: "/icons/grow.svg#icon" },
  "people": { href: "/icons/people.svg#icon" },
} as const;

export function NavigationIcon({ name }: { name: keyof typeof iconArtwork | "home" | "greek" | "hebrew" }) {
  if (name === "home") return <span className="cross-icon" aria-hidden="true" />;
  if (name === "greek" || name === "hebrew") {
    return <span className="navigation-language-glyph" lang={name === "greek" ? "grc" : "he"} aria-hidden="true">
      {name === "greek" ? "α" : "א"}
    </span>;
  }

  const artwork = iconArtwork[name];
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {typeof artwork === "string" ? <path d={artwork} /> : <use href={artwork.href} />}
    </svg>
  );
}

const socialArtwork = {
  youtube: <><rect x="1" y="4" width="22" height="16" rx="5" /><path fill="var(--social-icon-surface, var(--color-header))" d="M10 8v8l6-4z" /></>,
  instagram: <>
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="2" y="2" width="20" height="20" rx="6" />
        <circle cx="12" cy="12" r="4.5" />
      </g>
      <circle cx="18" cy="6" r="1.25" />
    </>,
  x: <path fillRule="evenodd" d="M2 2h6.5l5.1 7L20 2h2.3l-7.7 8.4L23 22h-6.5l-5.6-7.7L4 22H1.6l8.2-9.1zm3.3 1.7 12 16.6h2.4L7.6 3.7z" />,
  facebook: <path d="M14 23V13h3.4l.6-4h-4V6.6C14 5.4 14.6 5 16 5h2V1.4C17 1.2 16 1 14.6 1 11 1 9.5 3.2 9.5 6.5V9H6v4h3.5v10z" />,
  tiktok: <path d="M13 2h4a6 6 0 0 0 6 6v4a10 10 0 0 1-6-2v6a7 7 0 1 1-7-7h1v4.2a3 3 0 1 0 2 2.8z" />,
  discord: <path fillRule="evenodd" d="M5 4.5Q7 3.5 9.4 3l.6 1.3q2-.3 4 0l.6-1.3Q17 3.5 19 4.5q4.1 6 4 13.1-2.6 2-5.8 2.9l-1.3-2.1 2.2-1.1-.6-.5q-5.5 2.6-11 0l-.6.5 2.2 1.1-1.3 2.1Q3.6 19.6 1 17.6.9 10.5 5 4.5ZM10.4 12a2 2.3 0 1 0-4 0 2 2.3 0 1 0 4 0Zm7.2 0a2 2.3 0 1 0-4 0 2 2.3 0 1 0 4 0Z" />,
} as const;

export function SocialPlatformIcon({ name }: { name: keyof typeof socialArtwork }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      {socialArtwork[name]}
    </svg>
  );
}
