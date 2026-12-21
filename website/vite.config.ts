import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const staging = process.env.SHK_DEPLOY_TARGET === "staging";

export default defineConfig(({ command }) => ({
  define: {
    __SHK_STAGING__: JSON.stringify(staging),
  },
  // Hiding the component alone leaves roadmap initialization in the server bundle.
  resolve: {
    alias: command === "build" && !staging ? [{
      find: /^\.\/ViewportHelper$/u,
      replacement: fileURLToPath(new URL("./app/shared/PublicViewportHelper.ts", import.meta.url)),
    }] : [],
  },
  plugins: [cloudflare({ viteEnvironment: { name: "ssr" } }), reactRouter()],
}));
