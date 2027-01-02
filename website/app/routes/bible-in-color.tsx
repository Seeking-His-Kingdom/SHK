import { lazy, Suspense, useSyncExternalStore } from "react";

export const links=()=>[{rel:"icon",href:"/branding/shk-cross-icon-compact.svg",type:"image/svg+xml"}];

const Game=lazy(()=>import("../games/BibleInColor"));
const subscribe=()=>()=>{};
const browser=()=>true;
const prerender=()=>false;

// One static document hydrates at every bookmark. Only the browser knows
// the requested picture, mode and local drawings.
export default function ColoringPage() {
  const ready=useSyncExternalStore(subscribe,browser,prerender);
  const loading=<><title>Bible in Color | Seeking His Kingdom</title><p role="status">Opening Bible in Color…</p></>;
  return ready ? <Suspense fallback={loading}><Game/></Suspense> : loading;
}
