import { reviewGames } from "./reviewGames.ts";
import staged from "../../staging-assets/games/light.v1.json" with { type: "json" };
import { glassCatalog, type Panel, type Picture } from "./glassScenes";

async function localWindows() {
  const files = import.meta.glob<(Picture & Panel)[]>("../../local-preview/light.v1.json", { import: "default" });
  return Object.values(files)[0]?.();
}

const local = import.meta.env?.DEV ? await localWindows() : undefined;
export const pictures = glassCatalog(local ?? (reviewGames ? staged as (Picture & Panel)[] : undefined));
