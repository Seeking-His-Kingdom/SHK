import { HubPage } from "./HubPage";
import { currentSiteMap } from "./site-map/current";
import { requireDestinationUrl } from "./site-map/projection";

// This branch uses the approved direct children of each Launch Site Map entry.
const branch = {
  bible: {
    heading: "Bible",
    children: [
      { id: "immersive-bible", name: "Immersive Bible", inactive: true },
      { id: "biblical-languages", name: "Biblical Languages" },
      { id: "translations", name: "Bible Translations", inactive: true },
    ],
  },
  "biblical-languages": {
    heading: "Biblical Languages",
    children: [
      { id: "strongs", name: "Strong’s Concordance" },
      { id: "language-learning", name: "Biblical Language Learning", inactive: true },
    ],
  },
  strongs: {
    heading: "Strong’s Concordance",
    children: [
      { id: "strongs-greek", name: "Greek Strong’s Index" },
      { id: "strongs-hebrew", name: "Hebrew Strong’s Index" },
    ],
  },
  "strongs-greek": {
    heading: "Greek Strong’s Index",
    children: [
      { id: "strongs-greek-entries", name: "Greek Strong’s word and definition entries", inactive: true },
    ],
  },
  "strongs-hebrew": {
    heading: "Hebrew Strong’s Index",
    children: [
      { id: "strongs-hebrew-entries", name: "Hebrew Strong’s word and definition entries", inactive: true },
    ],
  },
} as const satisfies Record<string, {
  heading: string;
  children: readonly { id: string; name: string; inactive?: true }[];
}>;

export function BibleHub({ id }: { id: keyof typeof branch }) {
  const { heading, children } = branch[id];
  const items = children.map((child) => "inactive" in child
    ? child
    : { ...child, url: requireDestinationUrl(currentSiteMap, child.id) });
  return <HubPage heading={heading} groups={[{ id, items }]} />;
}
