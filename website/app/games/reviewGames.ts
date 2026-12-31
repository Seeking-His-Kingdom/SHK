// Only builds with the game player load the selected catalogs.
declare const __SHK_CONTENT__: boolean;
export const reviewGames = import.meta.env?.DEV ||
  (typeof __SHK_CONTENT__ !== "undefined" && __SHK_CONTENT__);

export function reviewImage(path: string, local: boolean) {
  if (import.meta.env.DEV) return (local ? "/local-preview/" : "/staging-assets/games/") + path;
  return "/game-art/" + path;
}
