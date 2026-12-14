import { defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "shk-website-local",
    entrypoint: "./workers/app.ts",
    compatibilityDate: "2026-12-08",
    assets: {
      notFoundHandling: "none",
      runWorkerFirst: false,
    },
  }),
});
