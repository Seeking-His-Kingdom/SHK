import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

import { createHash } from "node:crypto";
import { readFile, realpath } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { isAbsolute, relative, resolve, sep } from "node:path";
import type { Plugin } from "vite";
import kjv from "./staging-assets/kjv.json" with { type: "json" };

const prefix = "/__shk-scripture-preview/";
const pinnedManifest = "scripture/kjv/v1-fe56511047367be14c2335f2/manifest.json";
const pinnedDigest = "1c240249cf66d6b65289144d8ffab752e21bcade1c1c5eed42e0d5986af64d6e";
const defaultRoot = fileURLToPath(new URL("../../SHK-Scripture/wp8-kjv/", import.meta.url));
const selectionsPath = new URL("./staging-assets/scripture/kjv/" + kjv.revision + "/selections.json", import.meta.url);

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

async function loadEdition(rootPath: string) {
  const root = await realpath(rootPath);
  const manifestFile = await realpath(resolve(root, pinnedManifest));
  if (!inside(root, manifestFile)) throw new Error("Unexpected local manifest location");
  const manifest = await readFile(manifestFile);
  if (createHash("sha256").update(manifest).digest("hex") !== pinnedDigest) {
    throw new Error("Local Scripture manifest differs from the reviewed export");
  }
  // The verified WP8 manifest is the allowlist. This preview serves chapter text only.
  const parsed = JSON.parse(manifest.toString("utf8")) as {
    books: Record<string, { chapters: Array<{ path: string }> }>;
  };
  const chapterPaths = new Set(Object.values(parsed.books).flatMap(({ chapters }) => chapters.map(({ path }) => path)));
  return { root, manifest, chapterPaths };
}

function scripturePreviewPlugin(rootPath = process.env.SHK_KJV_EXPORT_ROOT || defaultRoot): Plugin {
  let edition: ReturnType<typeof loadEdition> | undefined;

  async function handle(request: IncomingMessage, response: ServerResponse, name: string) {
    if (!localRequest(request)) return send(response, 403, "{}");
    if (request.method !== "GET") return send(response, 405, "{}");
    try {
      if (name === "selections.json") {
        return send(response, 200, await readFile(selectionsPath));
      }
      edition ??= loadEdition(rootPath).catch((error: unknown) => {
        edition = undefined;
        throw error;
      });
      const { root, manifest, chapterPaths } = await edition;
      if (name === "manifest.json") return send(response, 200, manifest);
      if (!chapterPaths.has(name)) return send(response, 404, "{}");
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
