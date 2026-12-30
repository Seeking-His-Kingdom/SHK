// The public routes omit the game player. Keep the data gate explicit as well.
declare const __SHK_STAGING__: boolean;
export const reviewGames = import.meta.env?.DEV ||
  (typeof __SHK_STAGING__ !== "undefined" && __SHK_STAGING__);

export function reviewImage(path: string, local: boolean) {
  if (import.meta.env.DEV) return (local ? "/local-preview/" : "/staging-assets/games/") + path;
  return "/game-art/" + path;
}
