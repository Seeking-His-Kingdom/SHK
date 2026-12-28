export const wardrobe = {
  tunic: ["Long tunic", "Short tunic", "Striped robe", "Festival dress"],
  coat: ["No coat", "Open vest", "Shoulder shawl", "Travel cloak"],
  sash: ["No sash", "Knotted sash", "Woven belt", "Rope belt"],
  hat: ["No hat", "Head wrap", "Flower wreath", "Crown"],
  shoes: ["Sandals", "Laced sandals", "Slippers", "Boots"],
  extra: ["No extra", "Basket", "Scroll", "Shepherd’s staff"],
} as const;

export const palette = [
  ["Blue", "#5376c5"], ["Teal", "#147f80"], ["Green", "#73ae55"], ["Gold", "#ffbd27"],
  ["Red", "#de5432"], ["Rose", "#e95a87"], ["Purple", "#9757bf"], ["Cream", "#ffebbf"],
  ["Brown", "#a9562e"], ["Sky", "#61c7ec"],
] as const;

export type Part = keyof typeof wardrobe;
export type Child = "Girl" | "Boy";
export type Piece = { style: number; color: number };
export type Outfit = Record<Part, Piece>;
export const parts = Object.keys(wardrobe) as Part[];

export function starter(child: Child): Outfit {
  const girl = child === "Girl";
  return {
    tunic: { style: girl ? 0 : 1, color: girl ? 0 : 7 },
    coat: { style: girl ? 0 : 1, color: 1 },
    sash: { style: 1, color: girl ? 3 : 4 },
    hat: { style: 0, color: girl ? 5 : 3 },
    shoes: { style: 0, color: 8 },
    extra: { style: 0, color: 3 },
  };
}

export function absent(part: Part, style: number) {
  return !style && part !== "tunic" && part !== "shoes";
}

export function randomOutfit(random = Math.random) {
  const result = {} as Outfit;
  for (const part of parts) {
    result[part] = {
      style: Math.floor(random() * wardrobe[part].length),
      color: Math.floor(random() * palette.length),
    };
  }
  return result;
}
