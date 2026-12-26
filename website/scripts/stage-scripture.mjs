import { cp } from "node:fs/promises";
import process from "node:process";
import { URL } from "node:url";

if (process.env.SHK_DEPLOY_TARGET === "staging") {
  const input = new URL("../staging-assets/scripture/", import.meta.url);
  const output = new URL("../.cloudflare/output/v1/workers/default/assets/scripture/", import.meta.url);
  await cp(input, output, { recursive: true, force: false, errorOnExist: true });
}
