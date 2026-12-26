import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import console from "node:console";
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath, URL } from "node:url";
import { actualRoutes } from "./site-map/routes.mjs";
import { requireLinux, requireBranchTip } from "./linux-proof.mjs";
import { checkBuild, checkText, checkWorker, deployment, verifyArtifact } from "./deploy-policy.mjs";

const website = fileURLToPath(new URL("../", import.meta.url));
const cf = join(website, ".cloudflare");
const output = join(cf, "output", "v1");
const [target, mode] = process.argv.slice(2);
const { branch } = deployment(target);
const preflight = join(cf, `shk-${target}-preflight.json`);
const attestation = join(cf, `shk-${target}-artifact.json`);
const local = mode === "--local";
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const json = async (path) => JSON.parse(await readFile(path, "utf8"));
const git = (...args) => execFileSync("git", args, { cwd: website, encoding: "utf8" }).trim();

async function absent(path) {
  try { await lstat(path); return false; } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return true;
  }
}

function sourceIdentity() {
  assert.equal(process.env.SHK_DEPLOY_TARGET, target, "Deployment target must match the requested guard");
  assert.equal(process.version, "v24.22.3", "Unexpected Node version");
  assert.match(process.env.npm_config_user_agent ?? "", /^npm\/11\.19\.1(?:\s|$)/u, "Unexpected npm version");
  const commit = git("rev-parse", "HEAD");
  if (local) {
    const localBranch = git("branch", "--show-current");
    assert(localBranch === deployment("staging").branch || localBranch === branch, "Unexpected local review branch");
  } else {
    checkBuild(target, commit, process.env);
    assert.equal(git("status", "--porcelain", "--untracked-files=all"), "", "CI source must remain clean");
  }
  return commit;
}

// Deliberately narrow: adding a public asset family requires review of this guard.
const publicFiles = new Set([
  "branding/shk-cross-icon-compact.svg", "branding/shk-cross-icon-full.svg",
  "branding/shk-cross-icon-solid.svg",
  "branding/shk-cross.webp", "branding/shk-path-icon.svg", "branding/shk-path.webp",
  "font-licenses/cinzel-ofl.txt", "font-licenses/inter-ofl.txt",
  "icons/arrow-right.svg", "icons/church.svg", "icons/community.svg",
  "icons/compass.svg", "icons/grow.svg", "icons/people.svg",
]);
const browserAsset = /^assets\/(?:about|account|articles|beliefs|bible|ConfirmedHub|ContactActions|MissionIndex|NavigationIcon|PlatformLinks|biblical-languages|build|christian-basics|community|contact-feedback|current|daily|daily-games|destination-placeholder|entry\.client|find|find-church|free-bibles|games|group-games|groups|grow|heavenly-father|help|historical-writings|home|HubPage|immersive-bible|involvement|jsx-runtime|legal|lib|literature|manifest|ministries|misc-games|mission|navigation|online-resources|pps|preview-disabled|quiz-games|random-verse|resources|root|salvation|shk-social|start-here|strongs|strongs-greek|strongs-hebrew|study-groups|team|testimony-wall|tools|translations|website-help|word-games)-[A-Za-z0-9_-]+\.js$|^assets\/root-[A-Za-z0-9_-]+\.css$|^assets\/(?:cinzel-600-latin|inter-latin)-[A-Za-z0-9_-]+\.woff2$/u;
const workerAsset = /^bundle\/assets\/(?:fog-of-war|rolldown-runtime|server-build)-[A-Za-z0-9_-]+\.js$|^bundle\/assets\/server-build-[A-Za-z0-9_-]+\.css$/u;

async function walk(directory, prefix = "") {
  const files = [];
  assert((await lstat(directory)).isDirectory(), "Artifact directory must be a real directory");
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = prefix + entry.name;
    const path = join(directory, entry.name);
    const info = await lstat(path);
    assert(!info.isSymbolicLink(), `Symlink in artifact: ${relative}`);
    if (info.isDirectory()) files.push(...await walk(path, relative + "/"));
    else {
      assert(info.isFile() && info.nlink === 1, `Nonregular or linked artifact: ${relative}`);
      const bytes = await readFile(path);
      assert(bytes.length > 0, `Empty artifact: ${relative}`);
      files.push({ relative, bytes, sha256: sha256(bytes) });
    }
  }
  return files.sort((a, b) => a.relative.localeCompare(b.relative, "en"));
}

async function stagingScriptureAssets(files) {
  const release = await json(join(website, "staging-assets", "kjv.json"));
  assert.match(release.revision, /^v1-[0-9a-f]{24}$/u, "Invalid staging Scripture revision");
  const base = "scripture/kjv/" + release.revision + "/";
  const manifestPath = base + "manifest.json";
  const manifestFile = files.find(({ relative }) => relative === "workers/default/assets/" + manifestPath);
  assert.equal(manifestFile?.sha256, release.manifestSha256, "Missing or changed Scripture manifest");
  assert(manifestFile, "Missing staging Scripture manifest");
  const manifest = JSON.parse(manifestFile.bytes.toString("utf8"));
  assert.equal(manifest.revision, release.revision, "Unexpected Scripture manifest revision");
  assert.equal(manifest.edition, "kjv", "Unexpected Scripture edition");
  const assets = new Map([[manifestPath, release.manifestSha256], [base + "selections.json", release.selectionsSha256]]);
  for (const [book, { chapters }] of Object.entries(manifest.books)) {
    assert.match(book, /^[A-Z1-3][A-Z]{2}$/u, "Invalid Scripture book");
    for (const chapter of chapters) {
      const chapterPath = base + book + "/" + String(chapter.number).padStart(3, "0") + ".json";
      assert.equal(chapter.path, chapterPath, "Unexpected Scripture chapter path");
      assert(!assets.has(chapterPath), "Duplicate Scripture chapter path");
      assets.set(chapterPath, chapter.sha256);
    }
  }
  assert.equal(assets.size, 1191, "Expected 1189 reading chapters, manifest, and selections");
  return assets;
}

async function artifactIdentity(commit) {
  const files = await walk(output);
  const scripture = target === "staging" ? await stagingScriptureAssets(files) : new Map();
  const expected = await actualRoutes();
  const html = new Set([...expected].map((route) => route === "/" ? "index.html" : route.slice(1) + "/index.html"));
  html.add("404.html");
  const prefix = "workers/default/";
  const rootConfig = await json(join(output, "config.json"));
  assert.deepEqual(rootConfig, { producer: { name: "@cloudflare/vite-plugin", version: "2.0.3" }, buildContext: { isPreview: false, mode: "production" } });
  const worker = await json(join(output, prefix, "worker.config.json"));
  checkWorker(target, worker);
  const observedHtml = new Set();
  const observedPublic = new Set();
  let browserAssets = 0;
  let workerModules = 0;
  for (const file of files) {
    const { relative, bytes } = file;
    if (relative === "config.json" || relative === prefix + "worker.config.json") continue;
    assert(relative.startsWith(prefix), `Unexpected output: ${relative}`);
    const name = relative.slice(prefix.length);
    if (name.startsWith("assets/")) {
      const asset = name.slice("assets/".length);
      if (asset === "404.html") {
        const page = bytes.toString("utf8");
        assert.match(page, /class="not-found"/u, "Missing custom 404 content");
      }
      if (html.has(asset)) observedHtml.add(asset);
      else if (publicFiles.has(asset)) {
        observedPublic.add(asset);
        assert.equal(file.sha256, sha256(await readFile(join(website, "public", asset))), `Changed public file: ${asset}`);
      } else if (scripture.has(asset)) {
        assert.equal(file.sha256, scripture.get(asset), `Changed Scripture asset: ${asset}`);
        scripture.delete(asset);
      } else {
        const stagingScriptureModule = target === "staging" && /^assets\/(?:preview|bible-translation-preference)-[A-Za-z0-9_-]+\.js$/u.test(asset);
        assert(browserAsset.test(asset) || stagingScriptureModule, `Unapproved browser asset: ${asset}`);
        browserAssets++;
      }
    } else {
      assert(name === "bundle/index.js" || workerAsset.test(name), `Unapproved Worker module: ${name}`);
      workerModules++;
    }
    if (/\.(?:html|js|css|svg|txt)$/u.test(name)) {
      checkText(target, name, bytes.toString("utf8"));
    }
  }
  assert.equal(scripture.size, 0, "Missing Scripture assets: " + [...scripture.keys()].join(", "));
  assert.deepEqual(observedHtml, html, "Expected exactly the registered pages and the static 404");
  assert.deepEqual(observedPublic, publicFiles, "Approved static assets missing");
  assert(browserAssets > 0 && workerModules > 0 && files.some((f) => f.relative === prefix + "bundle/index.js"), "Missing browser or Worker runtime files");
  return { commit, branch, target, files: files.length, bytes: files.reduce((n, f) => n + f.bytes.length, 0),
    html: [...observedHtml].sort(), artifactSha256: sha256(JSON.stringify(files.map(({ relative, sha256 }) => [relative, sha256]))) };
}

async function main() {
  assert(["preflight", "check", "verify", "--local"].includes(mode), "Specify preflight, check, verify, or --local");
  const commit = sourceIdentity();
  if (mode === "preflight") {
    assert(await absent(output), "Fresh build required: previous output exists");
    assert(await absent(preflight) && await absent(attestation), "Previous attestation exists; use a fresh CI checkout");
    await mkdir(cf, { recursive: true });
    await writeFile(preflight, JSON.stringify({ commit, branch, target }), { flag: "wx" });
    console.log(`${target} CI preflight: ${commit}`);
    return;
  }
  if (!local) assert.deepEqual(await json(preflight), { commit, branch, target }, "Missing or mismatched fresh preflight");
  const linux = local ? undefined : await requireLinux(commit, branch);
  const identity = await artifactIdentity(commit);
  if (linux) identity.linux = linux;
  if (mode === "check") await writeFile(attestation, JSON.stringify(identity), { flag: "wx" });
  if (mode === "verify") {
    verifyArtifact(await json(attestation), identity);
    if (target !== "rehearsal") await requireBranchTip(commit, branch);
  }
  console.log(JSON.stringify({ mode, ...identity, deploymentAuthorized: false }));
}

try { await main(); } catch (error) {
  console.error(`${target} guard failed: ${error.message}`);
  process.exitCode = 1;
}
