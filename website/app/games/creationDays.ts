import { animalSets } from "./animalSets.ts";
import type { Creature, Habitat } from "./homesRound.ts";

interface Day {
  title: string;
  reference: string;
  intro?: string;
  actions: readonly [picture: string, words: string][];
  closing?: string;
  gallery?: readonly Habitat[];
}

export const days = [
  {
    title: "Light and darkness", reference: "Genesis 1:1–5",
    intro: "In the beginning, God made the heavens and the earth. It was dark over the water.",
    actions: [["light", "God spoke, and light shone!"]],
    closing: "He called the light Day and the darkness Night.",
  },
  {
    title: "A wide sky", reference: "Genesis 1:6–8",
    actions: [
      ["clouds", "God lifted the waters above."],
      ["sky", "He made a wide sky between them and the waters below."],
    ],
  },
  {
    title: "The land turns green", reference: "Genesis 1:9–13",
    actions: [
      ["land", "God gathered the waters into seas, and dry land appeared."],
      ["grass", "Grass grew."],
      ["plants", "Plants made seeds."],
      ["tree", "Trees grew fruit."],
    ],
  },
  {
    title: "Lights in the sky", reference: "Genesis 1:14–19",
    actions: [
      ["sun", "God made the sun to shine by day."],
      ["moon", "He made the moon to shine by night."],
      ["stars", "He made the stars, too."],
    ],
    closing: "These lights mark days, seasons and years.",
  },
  {
    title: "Fins and feathers", reference: "Genesis 1:20–23",
    actions: [
      ["seaLife", "God filled the waters with living creatures."],
      ["birds", "Birds flew across the sky."],
      ["many", "God blessed them so there would be many more."],
    ],
    gallery: ["Sea", "Sky"],
  },
  {
    title: "Animals and people", reference: "Genesis 1:24–31",
    actions: [
      ["animals", "God made animals of every kind to live on land."],
      ["people", "He made people in his own image."],
    ],
    closing: "God saw all he had made, and it was very good.",
    gallery: ["Land"],
  },
  {
    title: "A day of rest", reference: "Genesis 2:1–3",
    intro: "The heavens and the earth were finished.",
    actions: [["rest", "On the seventh day God rested from his work."]],
    closing: "He blessed the seventh day and made it holy.",
  },
] as const satisfies readonly Day[];

export type Picture = typeof days[number]["actions"][number][0];
export const opening = { page: 0, progress: 0 };
export type Reading = typeof opening;

export function spread({ page, progress }: Reading) {
  const day: Day = days[page]!;
  // Keep progress when looking back, but don't show anything from later days.
  const previous = days.slice(0, page).flatMap(d => d.actions.map(([key]) => key));
  const actions = days[page]!.actions;
  const count = Math.min(progress - previous.length, actions.length);
  const pictures = new Set<Picture>([...previous, ...actions.slice(0, count).map(([key]) => key)]);
  const description = actions[count - 1]?.[1] ?? days[page - 1]?.title ?? "Darkness";
  const complete = count === actions.length;
  return { day, pictures, description, count, complete, next: actions[count]?.[0],
    last: page === days.length - 1, gallery: complete ? day.gallery : undefined };
}

export function read(state: Reading, action: Picture | "back" | "forward"): Reading {
  const { page, progress } = state;
  const { complete, next, last } = spread(state);
  if (action === "back") return page ? { page: page - 1, progress } : state;
  if (action === "forward") {
    if (!complete) return state;
    return last ? opening : { page: page + 1, progress };
  }
  return next === action ? { page, progress: progress + 1 } : state;
}

export function animalsIn(habitat: Habitat): Creature[] {
  return animalSets.map(set => set[habitat]);
}
