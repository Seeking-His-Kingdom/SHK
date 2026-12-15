export const destinations = {
  daily: { path: "/daily", label: "Daily", icon: "calendar" },
  bible: { path: "/bible", label: "Bible", icon: "bible" },
  tools: { path: "/tools", label: "Tools", icon: "blocks" },
  games: { path: "/games", label: "Games", icon: "gamepad" },
  literature: { path: "/literature", label: "Literature", icon: "books" },
  testimony: { path: "/testimony-wall", label: "Testimony", icon: "crook" },
  about: { path: "/about", label: "About", icon: "info" },
} as const;

export const desktopDestinations = Object.values(destinations);
export const bottomDestinations: typeof desktopDestinations = [
  destinations.games,
  destinations.tools,
  destinations.daily,
  destinations.bible,
  destinations.testimony,
];
export const menuDestinations = desktopDestinations.filter(
  (destination) => !bottomDestinations.includes(destination),
);
