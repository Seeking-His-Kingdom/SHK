import type { NavigationNode } from "./site-map/projection";

export const destinations = {
  daily: { path: "/daily", label: "Daily", icon: "calendar" },
  bible: { path: "/bible", label: "Bible", icon: "bible" },
  tools: { path: "/tools", label: "Tools", icon: "blocks" },
  games: { path: "/games", label: "Games", icon: "gamepad" },
  literature: { path: "/literature", label: "Literature", icon: "books" },
  testimony: { path: "/testimony-wall", label: "Testimony", icon: "crook" },
  about: { path: "/about", label: "About", icon: "info" },
} as const;

const allDestinations = Object.values(destinations);

export const desktopDestinations = [
  destinations.daily,
  destinations.bible,
  destinations.testimony,
  destinations.tools,
  destinations.games,
];

export function destinationIcon(node: NavigationNode) {
  switch (node.id) {
    case "home": return "home";
    case "help": return "question";
    case "start-here": return "compass";
    case "christian-basics": return "bible";
    case "salvation": return "cross";
    case "website-help": return "support";
    case "contact-feedback": return "mail";
    case "community": return "team";
    case "find-church": return "church";
    case "study-groups": return "study";
    case "groups": return "people";
    case "ministries": return "hands";
    case "shk-social": return "share";
    case "resources": return "stack";
    case "free-bibles": return "reader";
    case "online-resources": return "globe";
    case "immersive-bible": return "reader";
    case "biblical-languages": return "languages";
    case "translations": return "stack";
    case "historical-writings": return "scroll";
    case "articles": return "pen";
    case "pps": return "chain";
    case "heavenly-father": return "sun";
    case "random-verse": return "shuffle";
    case "group-games": return "people";
    case "quiz-games": return "question";
    case "word-games": return "letters";
    case "misc-games": return "puzzle";
    case "daily-games": return "calendar";
    case "mission": return "compass";
    case "beliefs": return "cross";
    case "team": return "team";
    case "involvement": return "people";
    case "legal": return "scales";
    default:
      return allDestinations.find(({ path }) => path === node.url)?.icon ??
        (node.url ? "page" : "group");
  }
}

export const bottomDestinations: typeof desktopDestinations = [
  destinations.games,
  destinations.tools,
  destinations.daily,
  destinations.bible,
  destinations.testimony,
];
