import { currentSiteMap } from "./site-map/current";
import { requireDestinationUrl, type NavigationNode } from "./site-map/projection";

declare const __SHK_CONTENT__: boolean;

export const contactEmail = "contact@seekinghiskingdom.org";
export const feedbackFormUrl = "https://forms.gle/UBscseB8BNC2V3W4A";
const disclaimersPath = requireDestinationUrl(currentSiteMap, "disclaimers");
export const aiDisclaimerHref = disclaimersPath + "#ai-disclaimer";
export const privacyNoticeHref = disclaimersPath + "#privacy";

type SocialPlatform = { label: string; url: string | null };

export const socialLinks = {
  youtube: { label: "YouTube", url: "https://www.youtube.com/@Seeking-His-Kingdom" },
  instagram: { label: "Instagram", url: "https://instagram.com/seekinghiskingdom" },
  x: { label: "X/Twitter", url: "https://x.com/seeking_his" },
  facebook: { label: "Facebook", url: null },
  discord: { label: "Discord", url: null },
  tiktok: { label: "TikTok", url: "https://www.tiktok.com/@Seeking.His.Kingdom" },
} satisfies Record<string, SocialPlatform>;

export type SocialPlatformId = keyof typeof socialLinks;

function destination<Icon extends string>(id: string, label: string, icon: Icon) {
  return { id, path: requireDestinationUrl(currentSiteMap, id), label, icon };
}

function retainedShortcut<Icon extends string>(id: string, label: string, icon: Icon) {
  return { id, path: currentSiteMap.find((entry) => entry.id === id)?.url, label, icon };
}

export const destinations = {
  account: retainedShortcut("account", "Account", "account"),
  daily: destination("daily", "Daily", "calendar"),
  bible: destination("bible", "Bible", "bible"),
  tools: destination("tools", "Tools", "blocks"),
  games: destination("games", "Games", "gamepad"),
  testimony: retainedShortcut("testimony-wall", "Testimony", "crook"),
  about: destination("about", "About", "info"),
  help: destination("help", "Help", "question"),
} as const;

const allDestinations = Object.values(destinations);
const bibleTab = import.meta.env.DEV || __SHK_CONTENT__
  ? destination("immersive-bible", "Bible", "bible")
  : destinations.bible;

export const desktopDestinations = [
  destinations.daily,
  destinations.tools,
  bibleTab,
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
    case "favorite-verses": return "bible";
    case "parallel-gospel": return "bible";
    case "red-letter-bible": return "bible";
    case "testament-connections": return "connections";
    case "biblical-languages": return "languages";
    case "greek-learning": return "greek";
    case "hebrew-learning": return "hebrew";
    case "translations": return "stack";
    case "historical-writings": return "scroll";
    case "articles": return "pen";
    case "random-verse": return "shuffle";
    case "strongs-search": return "search";
    case "childrens-games": return "lion";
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
  destinations.tools,
  destinations.daily,
  bibleTab,
  destinations.testimony,
];
