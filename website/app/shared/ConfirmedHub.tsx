import type { ReactElement } from "react";
import { HubPage } from "./HubPage";
import { currentSiteMap, favoriteVersesName, parallelGospelsName } from "./site-map/current";

declare const __SHK_STAGING__: boolean;

type Hub = {
  heading: string;
  children: readonly { id: string; name: string }[];
};

// Hub cards include confirmed destinations and links to related pages.
const hubs = {
  "bible": {
    heading: "Bible",
    children: [
      { id: "immersive-bible", name: "Immersive Bible" },
      { id: "parallel-gospel", name: parallelGospelsName },
      { id: "biblical-languages", name: "Biblical Languages" },
      { id: "translations", name: "Bible Translations" },
    ],
  },
  "biblical-languages": {
    heading: "Biblical Languages",
    children: [
      { id: "strongs", name: "Strong’s Concordance" },
      { id: "language-learning", name: "Biblical Language Learning" },
    ],
  },
  "language-learning": {
    heading: "Biblical Language Learning",
    children: [
      { id: "greek-learning", name: "Greek Strong’s Vocabulary" },
      { id: "hebrew-learning", name: "Hebrew Strong’s Vocabulary" },
    ],
  },
  "strongs-greek": {
    heading: "Greek Strong’s Index",
    children: [
      { id: "strongs-greek-entries", name: "Greek Strong’s word and definition entries" },
    ],
  },
  "strongs-hebrew": {
    heading: "Hebrew Strong’s Index",
    children: [
      { id: "strongs-hebrew-entries", name: "Hebrew Strong’s word and definition entries" },
    ],
  },
  "tools": {
    heading: "Tools",
    children: [
      { id: "random-verse", name: "Random Verse" },
      ...((import.meta.env.DEV || __SHK_STAGING__) ? [{ id: "favorite-verses", name: favoriteVersesName }] : []),
      { id: "parallel-gospel", name: parallelGospelsName },
      { id: "red-letter-bible", name: "Red Letter Bible" },
      { id: "testament-connections", name: "Testament Connections" },
      ...((import.meta.env.DEV || __SHK_STAGING__) ? [{ id: "strongs-search", name: "Strong’s Concordance Search" }] : []),
    ],
  },
  "games": {
    heading: "Games",
    children: [
      { id: "childrens-games", name: "Children’s Games" },
      { id: "group-games", name: "Group Games" },
      { id: "quiz-games", name: "Quiz Games" },
      { id: "word-games", name: "Word Games" },
      { id: "misc-games", name: "Miscellaneous Games" },
      { id: "daily-games", name: "Daily Games" },
    ],
  },
  "group-games": {
    heading: "Group Games",
    children: [],
  },
  "quiz-games": {
    heading: "Quiz Games",
    children: [],
  },
  "word-games": {
    heading: "Word Games",
    children: [],
  },
  "misc-games": {
    heading: "Miscellaneous Games",
    children: [],
  },
  "daily-games": {
    heading: "Daily Games",
    children: [],
  },
  "community": {
    heading: "Community",
    children: [
      { id: "find-church", name: "Find a Church" },
    ],
  },
  "resources": {
    heading: "Resources",
    children: [
      { id: "free-bibles", name: "Free Bibles" },
    ],
  },
  "about": {
    heading: "About",
    children: [
      { id: "mission", name: "Mission & Vision" },
      { id: "beliefs", name: "Beliefs" },
      { id: "team", name: "Team" },
      { id: "shk-social", name: "SHK Social Media" },
      { id: "involvement", name: "Get Involved" },
      { id: "legal", name: "Legal & Policies" },
    ],
  },
  "legal": {
    heading: "Legal & Policies",
    children: [
      { id: "sources-and-attributions", name: "Sources and Attributions" },
      { id: "terms", name: "Terms of Use" },
      { id: "disclaimers", name: "Disclaimers & Safety" },
      { id: "community-guidelines", name: "Community Guidelines" },
      { id: "user-content-policy", name: "User Content Policy" },
      { id: "privacy", name: "Privacy" },
    ],
  },
  "help": {
    heading: "Help",
    children: [
      { id: "start-here", name: "Start Here" },
      { id: "christian-basics", name: "Christian Basics" },
      { id: "salvation", name: "Salvation" },
      { id: "website-help", name: "Website Help" },
      { id: "contact-feedback", name: "Contact & Feedback" },
    ],
  },
  "christian-basics": {
    heading: "Christian Basics",
    children: [],
  },
  "website-help": {
    heading: "Website Help",
    children: [
      { id: "website-guides", name: "Website Guides" },
      { id: "site-documentation", name: "Site Documentation" },
      { id: "technical-support", name: "Technical Support" },
      { id: "faqs", name: "Website FAQs" },
    ],
  },
} as const satisfies Record<string, Hub>;

const destinationPaths = new Map(currentSiteMap.map(({ id, url }) => [id, url]));
const shareableHubs = new Set<keyof typeof hubs>([
  "bible", "biblical-languages", "language-learning", "tools", "games", "community", "about", "help",
]);

export function ConfirmedHub({ id, artwork }: { id: keyof typeof hubs; artwork?: Partial<Record<string, ReactElement>> }) {
  const { heading, children }: Hub = hubs[id];
  const items = children.map((child) => {
    const url = destinationPaths.get(child.id);
    const card = { ...child, artwork: artwork?.[child.id] };
    return url ? { ...card, url } : { ...card, inactive: true as const };
  });
  return <HubPage heading={heading} share={shareableHubs.has(id)} groups={[{ id, items }]} />;
}
