import { defineConfig, defineWorker } from "cf/config";
import process from "node:process";

const deployTarget = process.env.SHK_DEPLOY_TARGET;
if (deployTarget !== undefined && deployTarget !== "staging" &&
    deployTarget !== "rehearsal" && deployTarget !== "production") {
  throw new Error("Unsupported SHK_DEPLOY_TARGET");
}
const targets = {
  staging: { name: "shk-react-staging", hostname: "staging.seekinghiskingdom.org" },
  rehearsal: { name: "shk-website-rehearsal", hostname: "rehearsal.seekinghiskingdom.org" },
  production: { name: "shk-website-production", hostname: "seekinghiskingdom.org" },
};
const target = deployTarget === undefined ? undefined : targets[deployTarget];

export default defineConfig({
  worker: defineWorker({
    name: target?.name ?? "shk-website-local",
    entrypoint: "./workers/app.ts",
    compatibilityDate: "2026-12-08",
    ...(target ? {
      domains: [{ hostname: target.hostname, production: true, previews: false }],
      workersDev: false,
      previewUrls: false,
    } : {}),
    assets: {
      notFoundHandling: "404-page",
      runWorkerFirst: false,
    },
  }),
});
