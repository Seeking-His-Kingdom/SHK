import { defineConfig, defineWorker } from "cf/config";
import process from "node:process";

const deployTarget = process.env.SHK_DEPLOY_TARGET;
if (deployTarget !== undefined && deployTarget !== "staging") {
  throw new Error("Unsupported SHK_DEPLOY_TARGET; only the explicit staging target is authorized");
}
const staging = deployTarget === "staging";

export default defineConfig({
  worker: defineWorker({
    name: staging ? "shk-react-staging" : "shk-website-local",
    entrypoint: "./workers/app.ts",
    compatibilityDate: "2026-12-08",
    ...(staging ? {
      domains: [{ hostname: "staging.seekinghiskingdom.org", production: true, previews: false }],
      workersDev: false,
      previewUrls: false,
    } : {}),
    assets: {
      notFoundHandling: "404-page",
      runWorkerFirst: false,
    },
  }),
});
