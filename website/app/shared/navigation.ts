import { currentSiteMap } from "./site-map/current";
import { requireDestinationUrl, type NavigationNode } from "./site-map/projection";

export const feedbackFormUrl = "https://forms.gle/UBscseB8BNC2V3W4A";

function destination<Icon extends string>(id: string, label: string, icon: Icon) {
  return { id, path: requireDestinationUrl(currentSiteMap, id), label, icon };
}

export const destinations = {
  account: destination("account", "Account", "account"),
  daily: destination("daily", "Daily", "calendar"),
  bible: destination("bible", "Bible", "bible"),
  tools: destination("tools", "Tools", "blocks"),
  games: destination("games", "Games", "gamepad"),
  testimony: destination("testimony-wall", "Testimony", "crook"),
  about: destination("about", "About", "info"),
  help: destination("help", "Help", "question"),
} as const;

const allDestinations = Object.values(destinations);

export const desktopDestinations = [
  destinations.daily,
  destinations.bible,
  destinations.testimony,
  destinations.games,
];

export function destinationIcon(node: Pick<NavigationNode, "id" | "url">) {
  switch (node.id) {
    case "home": return "home";
    case "find": return "compass";
    case "grow": return "grow";
    case "build": return "church";
    case "literature": return "books";
    case "start-here": return "compass";
    case "christian-basics": return "grow";
    case "salvation": return "cross";
    case "website-help": return "support";
    case "contact-feedback": return "mail";
    case "community": return "community";
    case "find-church": return "church";
    case "study-groups": return "study";
    case "groups": return "people";
    case "ministries": return "hands";
    case "shk-social": return "share";
    case "resources": return "stack";
    case "free-bibles": return "free-bible";
    case "online-resources": return "globe";
    case "immersive-bible": return "bible";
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
    case "team": return "community";
    case "involvement": return "people";
    case "legal": return "scales";
    default:
      return allDestinations.find(({ id }) => id === node.id)?.icon ??
        (node.url ? "page" : "group");
  }
}

export const bottomDestinations: typeof desktopDestinations = [
  destinations.games,
  destinations.daily,
  destinations.bible,
  destinations.testimony,
];
