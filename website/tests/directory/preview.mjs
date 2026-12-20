// From website: node tests/directory/preview.mjs
// Keep review files out of app/routes, public and both deployable builds.
import { build, preview, runnerImport } from "vite";
import { log } from "node:console";
import { resolve } from "node:path";
import { argv } from "node:process";
import { pathToFileURL } from "node:url";

const { module: routes } = await runnerImport("./app/routes.ts", { configFile: false });
const config = {
  root: resolve("tests/directory"),
  publicDir: resolve("public"),
  configFile: false,
  define: {
    __SHK_STAGING__: "true",
    __REVIEW_ROUTES__: JSON.stringify(routes.default),
  },
  build: { outDir: resolve(".vite/directory-review") },
  preview: { host: "127.0.0.1", port: 4239, strictPort: true },
};

const outDir = resolve(".vite/directory-render");
await build({
  ...config,
  publicDir: false,
  build: {
    outDir,
    ssr: resolve("tests/directory/render.test.tsx"),
    rolldownOptions: { output: { entryFileNames: "verify.mjs" } },
  },
});
await import(pathToFileURL(resolve(outDir, "verify.mjs")).href);
log("Directory server rendering checks passed.");

if (!argv.includes("--check")) {
  await build(config);
  const server = await preview(config);
  server.printUrls();
  log("Open http://127.0.0.1:4239/directory-review");
}
