import type { Artwork, Caption, Scene } from "./colorArt.ts";

export type Picture = Caption & { thumbnail?:string; load:()=>Promise<Scene> };

// Keep the catalog small. The browser imports a drawing's paths or numbered
// panes on demand. Share a pending load and allow a failed import to retry.
export function picture(caption:Caption, draw:()=>Promise<Artwork>, thumbnail?:string):Picture {
  let pending: Promise<Scene> | undefined;
  return {...caption,thumbnail,load(){
    return pending ??= draw().then(art=>({...caption,...art})).catch(error=>{
      pending=undefined;
      throw error;
    });
  }};
}
