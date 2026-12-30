import { lazy, type ComponentType } from "react";

function RetryGame() {
  return <p role="alert">Couldn’t load the game. <button type="button" onClick={() => window.location.reload()}>Reload</button></p>;
}

// The hub route already provides Suspense. Keep that boundary outside the
// preview so its focus effect runs when the selected game's heading exists.
export function lazyGame<P extends object>(load: () => Promise<ComponentType<P>>) {
  return lazy(async () => {
    try {
      return { default: await load() };
    } catch {
      // A reload also refreshes the module URLs after a new release.
      return { default: RetryGame };
    }
  });
}
