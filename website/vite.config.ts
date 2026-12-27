import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

import { createHash } from "node:crypto";
import { readFile, realpath } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { isAbsolute, relative, resolve, sep } from "node:path";
import type { Plugin } from "vite";
import index from "./staging-assets/scripture/index.json" with { type: "json" };
import greek from "./staging-assets/strongs-greek.json" with { type: "json" };
import hebrew from "./staging-assets/strongs-hebrew.json" with { type: "json" };
import kjvGreek from "./staging-assets/kjv-greek-strongs.json" with { type: "json" };
import kjvHebrew from "./staging-assets/kjv-hebrew-strongs.json" with { type: "json" };
import hebrewConcordance from "./staging-assets/kjv-hebrew-concordance.json" with { type: "json" };

const prefix = "/__shk-scripture-preview/";
const stagingAssets = fileURLToPath(new URL("./staging-assets/", import.meta.url));

function inside(root: string, file: string) {
  const path = relative(root, file);
  return path !== "" && !isAbsolute(path) && path !== ".." && !path.startsWith(".." + sep);
}

function localRequest(request: IncomingMessage) {
  return ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(request.socket.remoteAddress ?? "")
    && /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/.test(request.headers.host ?? "");
}

function send(response: ServerResponse, status: number, body: string | Buffer) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(body);
}

async function loadLocalAssets() {
  const root = await realpath(stagingAssets);
  const paths = new Set([index.selections.path, greek.path, hebrew.path]);
  for (const edition of index.editions) {
    const name = "scripture/" + edition.id + "/" + edition.revision + "/manifest.json";
    const file = await realpath(resolve(root, name));
    if (!inside(root, file)) throw new Error("Unexpected local manifest location");
    const bytes = await readFile(file);
    if (createHash("sha256").update(bytes).digest("hex") !== edition.manifestSha256) {
      throw new Error("Local Scripture manifest differs from the reviewed export");
    }
    paths.add(name);
    const manifest = JSON.parse(bytes.toString("utf8")) as {
      books: Record<string, { chapters: Array<{ path: string }> }>;
    };
    for (const { chapters } of Object.values(manifest.books)) {
      for (const { path } of chapters) paths.add(path);
    }
  }
  for (const pin of [kjvGreek, kjvHebrew]) {
    const layerFile = await realpath(resolve(root, pin.path));
    if (!inside(root, layerFile)) throw new Error("Unexpected KJV word links location");
    const layerBytes = await readFile(layerFile);
    if (createHash("sha256").update(layerBytes).digest("hex") !== pin.sha256) {
      throw new Error("Local KJV word links differ from the reviewed export");
    }
    const layer = JSON.parse(layerBytes.toString("utf8")) as { chapters: Record<string, { path: string }> };
    paths.add(pin.path);
    for (const chapter of Object.values(layer.chapters)) paths.add(chapter.path);
  }
  const concordancePath = await realpath(resolve(root, hebrewConcordance.path));
  if (!inside(root, concordancePath)) throw new Error("Unexpected Hebrew concordance location");
  const concordanceBytes = await readFile(concordancePath);
  if (createHash("sha256").update(concordanceBytes).digest("hex") !== hebrewConcordance.sha256) {
    throw new Error("Local Hebrew concordance differs from the reviewed export");
  }
  const concordance = JSON.parse(concordanceBytes.toString("utf8")) as { shards: Record<string, { path: string }> };
  paths.add(hebrewConcordance.path);
  for (const shard of Object.values(concordance.shards)) paths.add(shard.path);
  return { root, paths };
}

function scripturePreviewPlugin(): Plugin {
  let assets: ReturnType<typeof loadLocalAssets> | undefined;
  async function handle(request: IncomingMessage, response: ServerResponse, name: string) {
    if (!localRequest(request)) return send(response, 403, "{}");
    if (request.method !== "GET") return send(response, 405, "{}");
    try {
      assets ??= loadLocalAssets().catch((error: unknown) => {
        assets = undefined;
        throw error;
      });
      const { root, paths } = await assets;
      if (!paths.has(name)) return send(response, 404, "{}");
      const file = await realpath(resolve(root, name));
      if (!inside(root, file)) return send(response, 404, "{}");
      return send(response, 200, await readFile(file));
    } catch {
      return send(response, 503, '{"error":"Local Scripture files are unavailable."}');
    }
  }

  return {
    name: "shk-local-scripture-preview",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = request.url?.split("?", 1)[0];
        if (!pathname?.startsWith(prefix)) return next();
        void handle(request, response, pathname.slice(prefix.length));
      });
    },
  };
}

const staging = process.env.SHK_DEPLOY_TARGET === "staging";

export default defineConfig(({ command, isPreview }) => ({
  define: {
    __SHK_STAGING__: JSON.stringify(staging),
  },
  // Hiding the component alone leaves roadmap initialization in the server bundle.
  resolve: {
    alias: [
      ...(command === "build" && !staging ? [{
        find: /^\.\.\/shared\/scripture\/preview$/u,
        replacement: fileURLToPath(new URL("./app/shared/scripture/preview-disabled.ts", import.meta.url)),
      }] : []),
      ...(command === "build" && !staging ? [{
        find: /^\.\/ViewportHelper$/u,
        replacement: fileURLToPath(new URL("./app/shared/PublicViewportHelper.ts", import.meta.url)),
      }] : []),
    ],
  },
  plugins: [
    command === "serve" && !isPreview && !process.env.SHK_DEPLOY_TARGET && scripturePreviewPlugin(),
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    reactRouter(),
  ],
}));
