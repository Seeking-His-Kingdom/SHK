import process from "node:process";
import { coloringRewrite } from "./deploy-policy.mjs";
import assert from "node:assert/strict";
import console from "node:console";
import { writeFile } from "node:fs/promises";
import { URL } from "node:url";

// Render through the finished server bundle so the error boundary, shared frame
// and hashed client assets always come from this build. No public route is added.
const output = new URL("../.cloudflare/output/v1/workers/default/", import.meta.url);
const { default: worker } = await import(new URL("bundle/index.js", output));
// Exercise the compiled fallback separately from the navigation below.
for (const method of ["GET", "HEAD"]) {
  for (const path of ["/missing-resource", "/assets/missing.png", "/favicon.ico"]) {
    const miss = await worker.fetch(new globalThis.Request(new URL(path, "https://localhost"), { method }));
    assert.equal(miss.status, 404);
    assert.equal(miss.body, null, "Resource misses should skip page rendering");
  }
}

console.log("Rendering the static 404. React Router will report the intentional unmatched /404 request.");
const response = await worker.fetch(new globalThis.Request("https://localhost/404", {
  headers: { "Sec-Fetch-Mode": "navigate" },
}));
assert.equal(response.status, 404, "Expected the missing-page response");
const html = await response.text();
assert.match(html, /class="not-found"/u);
assert.match(html, /name="robots" content="noindex, nofollow"/u);
await writeFile(new URL("assets/404.html", output), html, { flag: "wx" });
console.log("Generated assets/404.html from the shared error boundary.");

// Protected preview only. The address stays intact while Cloudflare serves
// the same pre-rendered HTML for every collection and picture.
if (process.env.SHK_DEPLOY_TARGET === "staging") {
  await writeFile(new URL("assets/_redirects",output),coloringRewrite,{flag:"wx"});
}
