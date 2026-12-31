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
import greekConcordance from "./staging-assets/kjv-greek-concordance.json" with { type: "json" };
import greekStudy from "./staging-assets/greek-study.json" with { type: "json" };
import scsUsage from "./staging-assets/scs-usage.json" with { type: "json" };
import interlinear from "./staging-assets/interlinear.json" with { type: "json" };
import { buildKjvSearchCorpus, kjvSearchSource } from "./scripts/kjv-search-corpus.ts";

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

type LocalAsset = { path: string; sha256: string };

async function readLocalBytes(root: string, name: string) {
  const file = await realpath(resolve(root, name));
  if (!inside(root, file)) throw new Error("Unexpected Scripture asset location");
  return readFile(file);
}

async function readLocalAsset<T>(root: string, asset: LocalAsset): Promise<T> {
  const bytes = await readLocalBytes(root, asset.path);
  if (createHash("sha256").update(bytes).digest("hex") !== asset.sha256) {
    throw new Error("Local Scripture asset differs from its reviewed export");
  }
  return JSON.parse(bytes.toString("utf8")) as T;
}

async function loadLocalAssets() {
  const root = await realpath(stagingAssets);
  const paths = new Set([index.selections.path, "scripture/red-letter-chapters.v1.json", "scripture/curated/subjects.v1.json",
    "scripture/curated/trivia.v1.json", greek.path, hebrew.path,
    "scripture/strongs/greek-vocabulary/v1/course.json", "scripture/strongs/greek-vocabulary/v1/alphabet.json",
    "scripture/strongs/hebrew-vocabulary/v1/course.json", "scripture/strongs/hebrew-vocabulary/v1/alphabet.json"]);
  for (const edition of index.editions) {
    const path = "scripture/" + edition.id + "/" + edition.revision + "/manifest.json";
    const manifest = await readLocalAsset<{ books: Record<string, { chapters: LocalAsset[] }> }>(
      root, { path, sha256: edition.manifestSha256 },
    );
    paths.add(path);
    for (const book of Object.values(manifest.books)) {
      for (const chapter of book.chapters) paths.add(chapter.path);
    }
  }
  for (const pin of [kjvGreek, kjvHebrew]) {
    const layer = await readLocalAsset<{ chapters: Record<string, LocalAsset> }>(root, pin);
    paths.add(pin.path);
    for (const chapter of Object.values(layer.chapters)) paths.add(chapter.path);
  }
  for (const pin of [hebrewConcordance, greekConcordance]) {
    const concordance = await readLocalAsset<{ shards: Record<string, LocalAsset> }>(root, pin);
    paths.add(pin.path);
    for (const shard of Object.values(concordance.shards)) paths.add(shard.path);
  }
  const scs = await readLocalAsset<{ languages: Record<string, LocalAsset> }>(root, scsUsage);
  paths.add(scsUsage.path);
  for (const language of Object.values(scs.languages)) paths.add(language.path);
  const study = await readLocalAsset<{
    evidence: LocalAsset;
    codeIndex: LocalAsset;
    editions: Record<string, { chapters: Record<string, LocalAsset> }>;
  }>(root, greekStudy);
  paths.add(greekStudy.path);
  paths.add(study.evidence.path);
  paths.add(study.codeIndex.path);
  for (const edition of Object.values(study.editions)) {
    for (const chapter of Object.values(edition.chapters)) paths.add(chapter.path);
  }
  const alignment = await readLocalAsset<{ chapters: Record<string, LocalAsset>; referenceMap: LocalAsset }>(root, interlinear);
  paths.add(interlinear.path);
  paths.add(alignment.referenceMap.path);
  for (const chapter of Object.values(alignment.chapters)) paths.add(chapter.path);
  return { root, paths };
}

function scripturePreviewPlugin(): Plugin {
  let assets: ReturnType<typeof loadLocalAssets> | undefined;
  let searchCorpus: ReturnType<typeof buildKjvSearchCorpus> | undefined;
  const { pin, path } = kjvSearchSource(index);
  async function handle(request: IncomingMessage, response: ServerResponse, name: string) {
    if (!localRequest(request)) return send(response, 403, "{}");
    if (request.method !== "GET") return send(response, 405, "{}");
    try {
      assets ??= loadLocalAssets().catch((error: unknown) => {
        assets = undefined;
        throw error;
      });
      const { root, paths } = await assets;
      if (name === path) {
        searchCorpus ??= buildKjvSearchCorpus(pin, asset => readLocalBytes(root, asset)).catch((error: unknown) => {
          searchCorpus = undefined;
          throw error;
        });
        return send(response, 200, await searchCorpus);
      }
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
const content = staging || process.env.SHK_DEPLOY_TARGET === "production";

export default defineConfig(({ command, isPreview }) => ({
  define: {
    __SHK_STAGING__: JSON.stringify(staging),
    __SHK_CONTENT__: JSON.stringify(content),
  },
  // Hiding the component alone leaves roadmap initialization in the server bundle.
  resolve: {
    alias: [
      ...(command === "build" && !content ? [{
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
