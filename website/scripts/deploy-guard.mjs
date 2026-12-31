import { gameImages, gameInput } from "./game-images.mjs";
import { checkReleaseTrivia } from "./release-trivia.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import console from "node:console";
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath, URL } from "node:url";
import { actualRoutes } from "./site-map/routes.mjs";
import { createScriptureLookup } from "../app/shared/scripture/lookup.ts";
import { buildKjvConcordance } from "./kjv-concordance.mjs";
import { buildKjvSearchCorpus, kjvSearchSource } from "./kjv-search-corpus.ts";
import { redLetterChapterIndexPath, verifyRedLetterChapterIndex } from "./red-letter-chapters.mjs";
import { buildScsUsage, scsUsagePinName } from "./scs-usage.mjs";
import { addGreekStudyAssets } from "./verify-greek-study.mjs";
import { addInterlinearAssets } from "./verify-interlinear.mjs";
import { buildGreekVocabulary, greekAlphabetPath, greekVocabularyPath, serializeGreekVocabulary, validateGreekAlphabet } from "./greek-vocabulary.mjs";
import { buildHebrewVocabulary, hebrewAlphabetPath, hebrewVocabularyPath, validateHebrewAlphabet } from "./hebrew-vocabulary.mjs";
import { requireLinux, requireBranchTip } from "./linux-proof.mjs";
import { includesContent, coloringRewrite, checkBuild, checkText, checkWorker, coloringFiles, coloringSource, deployment, gameAsset, readerAsset, verifyArtifact } from "./deploy-policy.mjs";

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
const browserAsset = /^assets\/(?:about|account|articles|beliefs|bible|ConfirmedHub|ContactActions|MissionIndex|NavigationIcon|PlatformLinks|biblical-languages|build|christian-basics|community|contact-feedback|current|daily|daily-games|destination-placeholder|disclaimers|entry\.client|find|find-church|free-bibles|games|gospel-parallels|group-games|groups|grow|help|historical-writings|home|HubPage|PageHeading|immersive-bible|involvement|jsx-runtime|legal|lib|literature|manifest|ministries|misc-games|mission|navigation|online-resources|preview-disabled|quiz-games|random-verse|red-letter-bible|resources|root|salvation|sources-and-attributions|shk-social|start-here|strongs|strongs-greek|strongs-hebrew|study-groups|team|testimony-wall|testament-connections|tools|translations|website-help|word-games)-[A-Za-z0-9_-]+\.js$|^assets\/root-[A-Za-z0-9_-]+\.css$|^assets\/(?:cinzel-600-latin|inter-latin)-[A-Za-z0-9_-]+\.woff2$/u;
const workerAsset = /^bundle\/assets\/(?:fog-of-war|rolldown-runtime|server-build)-[A-Za-z0-9_-]+\.js$|^bundle\/assets\/server-build-[A-Za-z0-9_-]+\.css$/u;
const strongsRouteAsset = /^assets\/(?:StrongsIndexRoute|strongs-search)-[A-Za-z0-9_-]{8}\.js$/u;
const learningRouteAsset = /^assets\/(?:language-learning|greek-vocabulary|hebrew-vocabulary)-[A-Za-z0-9_-]{8}\.js$/u;
const translationCatalogAsset = /^assets\/(?:scripture-attributions\.v1|ModalDialog)-[A-Za-z0-9_-]{8}\.js$/u;
const headingStyle = /^assets\/PageHeading-[A-Za-z0-9_-]{8}\.css$/u;
const favoriteVersesRoute = /^assets\/favorite-verses-[A-Za-z0-9_-]{8}\.js$/u;

async function artifactPaths(directory, prefix = "") {
  const entries = await readdir(directory, { withFileTypes: true });
  const children = await Promise.all(entries.map((entry) => {
    const name = prefix + entry.name;
    if (entry.isDirectory()) return artifactPaths(join(directory, entry.name), name + "/");
    assert(entry.isFile(), "Unexpected artifact entry: " + name);
    return [name];
  }));
  return children.flat();
}

async function walk(directory) {
  assert((await lstat(directory)).isDirectory(), "Artifact directory must be a real directory");
  const paths = await artifactPaths(directory);
  const files = [];
  for (let start = 0; start < paths.length; start += 96) {
    files.push(...await Promise.all(paths.slice(start, start + 96).map(async (relative) => {
      const path = join(directory, relative);
      const info = await lstat(path);
      assert(info.isFile() && info.nlink === 1, "Nonregular or linked artifact: " + relative);
      const bytes = await readFile(path);
      assert(bytes.length > 0, "Empty artifact: " + relative);
      return { relative, bytes, sha256: sha256(bytes) };
    })));
  }
  return files.sort((a, b) => a.relative.localeCompare(b.relative, "en"));
}

async function scriptureAssets(files) {
  const indexPath = "scripture/index.json";
  const indexBytes = await readFile(join(website, "staging-assets", indexPath));
  const index = JSON.parse(indexBytes.toString("utf8"));
  const legacyPin = await json(join(website, "staging-assets", "kjv.json"));
  const byPath = new Map(files.map(file => [file.relative, file]));
  const article = (name) => byPath.get("workers/default/assets/" + name);

  assert.equal(index.format, 1, "Unexpected Scripture release index format");
  const payload = { editions: index.editions, selections: index.selections };
  assert.equal(index.revision, "v1-" + sha256(JSON.stringify(payload)).slice(0, 24), "Changed Scripture release index identity");
  assert.deepEqual(index.editions.map(edition => edition.id), ["kjv", "web", "asv", "bsb", "wlc", "grctr", "grclxx", "lxx2012", "bbe"]);
  assert.equal(index.editions[0].revision, legacyPin.revision, "KJV baseline changed");
  assert.equal(index.editions[0].manifestSha256, legacyPin.manifestSha256, "KJV manifest changed");
  assert.deepEqual(index.selections, {
    path: "scripture/kjv/" + legacyPin.revision + "/selections.json", sha256: legacyPin.selectionsSha256,
  });
  const checksums = new Map([[indexPath, sha256(indexBytes)], [index.selections.path, index.selections.sha256]]);

  for (const edition of index.editions) {
    assert.match(edition.revision, /^v1-[0-9a-f]{24}$/u, "Invalid Scripture revision");
    assert.match(edition.manifestSha256, /^[0-9a-f]{64}$/u, "Invalid Scripture manifest checksum");
    const base = "scripture/" + edition.id + "/" + edition.revision + "/";
    const manifestPath = base + "manifest.json";
    const manifestFile = article(manifestPath);
    assert.equal(manifestFile?.sha256, edition.manifestSha256, "Missing or changed Scripture manifest: " + manifestPath);
    const manifest = JSON.parse(manifestFile.bytes.toString("utf8"));
    assert.equal(manifest.format, 1);
    assert.equal(manifest.edition, edition.id);
    assert.equal(manifest.revision, edition.revision);
    assert.equal(manifest.bookOrder.length, edition.bookCount);
    assert.deepEqual(new Set(Object.keys(manifest.books)), new Set(manifest.bookOrder));
    assert.equal(new Set(manifest.bookOrder).size, edition.bookCount);
    assert(manifest.metadata?.source?.title, "Scripture source credit is missing");
    checksums.set(manifestPath, edition.manifestSha256);

    let chapterCount = 0;
    for (const [book, { chapters }] of Object.entries(manifest.books)) {
      assert.match(book, /^[A-Z0-9]{3}$/u, "Invalid Scripture book");
      let previous = 0;
      for (const chapter of chapters) {
        assert(Number.isSafeInteger(chapter.number) && chapter.number > previous, "Invalid Scripture chapter order");
        previous = chapter.number;
        const chapterPath = base + book + "/" + String(chapter.number).padStart(3, "0") + ".json";
        assert.equal(chapter.path, chapterPath, "Unexpected Scripture chapter path");
        assert(!checksums.has(chapterPath), "Duplicate Scripture chapter path");
        assert.equal(chapter.strongs, undefined, "Unapproved annotation data");
        assert.match(chapter.sha256, /^[0-9a-f]{64}$/u, "Invalid Scripture chapter checksum");
        const file = article(chapterPath);
        assert.equal(file?.sha256, chapter.sha256, "Missing or changed Scripture chapter: " + chapterPath);
        const data = JSON.parse(file.bytes.toString("utf8"));
        assert.equal(data.edition, edition.id);
        assert.equal(data.revision, edition.revision);
        assert.equal(data.book, book);
        assert.equal(data.chapter, chapter.number);
        assert.deepEqual(data.metadata, manifest.metadata);
        checksums.set(chapterPath, chapter.sha256);
        chapterCount++;
      }
    }
    assert.equal(chapterCount, edition.chapterCount);
  }
  assert.equal(checksums.size, 9354, "Expected 9343 chapters, nine manifests, selections and the release index");

  const readScriptureAsset = async (path) => {
    const asset = article(path);
    assert(asset, "Missing Scripture data input: " + path);
    return asset.bytes;
  };
  const search = kjvSearchSource(index);
  const searchCorpus = await readScriptureAsset(search.path);
  assert(searchCorpus.equals(await buildKjvSearchCorpus(search.pin, readScriptureAsset)),
    "KJV search corpus differs from the pinned Scripture chapters");
  checksums.set(search.path, sha256(searchCorpus));

  await verifyRedLetterChapterIndex(index, readScriptureAsset);
  checksums.set(redLetterChapterIndexPath, sha256(await readFile(join(website, "staging-assets", redLetterChapterIndexPath))));

  const selections = JSON.parse(article(index.selections.path).bytes.toString("utf8"));
  const { metadata, references, referenceIds, versesByDate } = selections;
  assert.match(metadata?.targetVersion, /^v\d+\.\d+\.\d+$/u);
  assert(metadata.buildVersion.startsWith(metadata.targetVersion), "Invalid curated build version");
  assert.equal(new Date(metadata.exportedAt).toISOString(), metadata.exportedAt);
  assert(["staging", "production"].includes(metadata.deploymentTarget), "Invalid curated export target");
  if (target === "production") {
    assert.equal(metadata.deploymentTarget, "production");
    assert.equal(metadata.releaseTag, metadata.targetVersion);
  }
  assert(referenceIds.length > 0 && new Set(referenceIds).size === referenceIds.length);
  assert.equal(references.length, referenceIds.length);
  const gameKeys = await json(join(website, "app/data/key-scripture.v1.json"));
  assert.deepEqual(gameKeys.references, [...referenceIds].sort(), "Games and Website Key Scripture snapshots differ");
  assert(Object.values(versesByDate).every(({ id }) => referenceIds.includes(id)), "Unapproved Daily Verse ID");

  for (const name of ["subjects", "trivia"]) {
    const path = "scripture/curated/" + name + ".v1.json";
    const artifact = article(path);
    const digest = sha256(await readFile(join(website, "staging-assets", path)));
    assert.equal(artifact?.sha256, digest, "Missing or changed curated snapshot: " + path);
    const snapshot = JSON.parse(artifact.bytes.toString("utf8"));
    if (target === "production" && name === "trivia") {
      checkReleaseTrivia(snapshot, await readFile(join(gameInput, "trivia-extra.v1.json")));
    }
    for (const field of ["targetVersion", "buildVersion", "deploymentTarget", "exportedAt", "releaseTag"]) {
      assert.equal(snapshot.metadata[field], metadata[field], "Curated snapshot build does not match: " + path);
    }
    checksums.set(path, digest);
  }
  const greek = await addStrongsDictionary(article, checksums, { language: "greek", prefix: "G", count: 5624, license: "CC0-1.0", revision: 2 });
  const hebrew = await addStrongsDictionary(article, checksums, { language: "hebrew", prefix: "H", count: 8674, license: "CC BY 4.0", revision: 2 });
  assert.equal(hebrew.source.author, "Open Scriptures Hebrew Bible Project");
  assert.equal(hebrew.source.title, "Open Scriptures Hebrew Lexicon");
  assert.equal(hebrew.source.url, "https://github.com/openscriptures/HebrewLexicon");
  assert.equal(hebrew.source.licenseUrl, "https://creativecommons.org/licenses/by/4.0/");
  assert.match(hebrew.source.changes, /XML to JSONL.*JSON keyed by Strong/);
  const labels = hebrew.source.partsOfSpeech;
  assert.equal(labels.title, "Open Scriptures Hebrew Lexicon part-of-speech catalogs");
  assert.equal(labels.archivePath, "docs/data/v1/lit/strongs/he/pos/pos.jsonl");
  assert.equal(labels.archiveSha256, "6af7c4c08974f44e40a834c20bdc033fc8aa0a795f479d93d1e5d1ae23416427");
  assert.deepEqual(Object.keys(labels.catalogSha256), ["BDBPartsOfSpeech.xml", "PartsOfSpeech.xml"]);
  for (const checksum of Object.values(labels.catalogSha256)) assert.match(checksum, /^[0-9a-f]{64}$/u);
  assert.deepEqual(Object.keys(hebrew.partsOfSpeech), Object.keys(hebrew.entries));
  const values = Object.values(hebrew.partsOfSpeech);
  for (const labelList of values) {
    assert(Array.isArray(labelList) && labelList.length && labelList.every(label => typeof label === "string" && label.trim()));
  }
  assert.equal(values.length, 8674);
  assert.equal(values.length, labels.entries);
  assert.equal(values.filter(labelList => labelList.length > 1).length, 168);
  assert.equal(labels.multipleLabels, 168);
  const greekLinks = await addKjvWordLinks(article, index.editions[0], greek.entries, checksums, { language: "greek", chapters: 260, spans: 122112 });
  await addKjvConcordance(article, checksums, "greek", greekLinks, [5473, 122112, 104734, 57]);
  await addGreekStudyAssets(website, article, checksums, greek, index.editions.find(edition => edition.id === "grctr"));
  await addInterlinearAssets(website, article, checksums, index.editions);
  const hebrewLinks = await addKjvWordLinks(article, index.editions[0], hebrew.entries, checksums, { language: "hebrew", chapters: 929, spans: 226772, ids: 8574 });
  await addKjvConcordance(article, checksums, "hebrew", hebrewLinks, [8574, 226772, 205342, 87]);
  const scs = await buildScsUsage(
    name => json(join(website, "staging-assets", name)),
    path => {
      const file = article(path);
      assert(file, "Missing SCS input: " + path);
      return file.bytes;
    },
  );
  assert.deepEqual(await json(join(website, "staging-assets", scsUsagePinName)), scs.pin);
  for (const [path, contents] of scs.files) {
    const checksum = sha256(contents);
    assert.equal(article(path)?.sha256, checksum, "Unexpected SCS usage asset: " + path);
    checksums.set(path, checksum);
  }
  const courses = [
    { build: buildGreekVocabulary, coursePath: greekVocabularyPath, alphabetPath: greekAlphabetPath, validate: validateGreekAlphabet },
    { build: buildHebrewVocabulary, coursePath: hebrewVocabularyPath, alphabetPath: hebrewAlphabetPath, validate: validateHebrewAlphabet },
  ];
  for (const { build, coursePath, alphabetPath, validate } of courses) {
    const course = await build(
      name => json(join(website, "staging-assets", name)),
      path => {
        const file = article(path);
        assert(file, "Missing vocabulary input: " + path);
        return file.bytes;
      },
    );
    const courseChecksum = sha256(serializeGreekVocabulary(course));
    assert.equal(article(coursePath)?.sha256, courseChecksum, "Unexpected vocabulary course: " + coursePath);
    checksums.set(coursePath, courseChecksum);

    const alphabet = article(alphabetPath);
    assert(alphabet, "Missing alphabet guide: " + alphabetPath);
    assert.equal(alphabet.sha256, sha256(await readFile(join(website, "staging-assets", alphabetPath))));
    validate(JSON.parse(alphabet.bytes.toString("utf8")));
    checksums.set(alphabetPath, alphabet.sha256);
  }
  return checksums;
}

async function addStrongsDictionary(article, checksums, { language, prefix, count, license, revision = 1 }) {
  const pin = await json(join(website, "staging-assets", "strongs-" + language + ".json"));
  assert.equal(pin.path, "scripture/strongs/" + language + ".v" + revision + ".json");
  assert.match(pin.sha256, /^[0-9a-f]{64}$/u, "Invalid " + language + " dictionary checksum");
  const file = article(pin.path);
  assert.equal(file?.sha256, pin.sha256, "Missing or changed " + language + " dictionary");
  const dictionary = JSON.parse(file.bytes.toString("utf8"));
  assert.equal(dictionary.format, 1);
  assert.deepEqual(dictionary.source, pin.source, language + " dictionary source mismatch");
  assert.equal(pin.source.license, license, "Unapproved " + language + " dictionary license");
  assert.equal(pin.entryCount, count);
  assert.deepEqual(Object.keys(dictionary.entries), Array.from({ length: count }, (_, index) =>
    prefix + String(index + 1).padStart(4, "0")));
  for (const [id, entry] of Object.entries(dictionary.entries)) assert.equal(entry.id, id);
  assert(!checksums.has(pin.path), "Duplicate dictionary asset");
  checksums.set(pin.path, pin.sha256);
  return dictionary;
}

async function addKjvWordLinks(article, edition, dictionary, checksums, { language, chapters, spans, ids }) {
  const pin = await json(join(website, "staging-assets", "kjv-" + language + "-strongs.json"));
  const folder = "scripture/strongs/kjv-" + language + "/v1/";
  assert.equal(pin.path, folder + "index.json");
  assert.equal(pin.edition, edition.id);
  assert.equal(pin.revision, edition.revision);
  assert.equal(pin.chapterCount, chapters);
  assert.equal(pin.spanCount, spans);
  assert.equal(pin.idCount, ids);
  assert.match(pin.sha256, /^[0-9a-f]{64}$/u);
  const index = article(pin.path);
  assert.equal(index?.sha256, pin.sha256, "Missing or changed KJV " + language + " word links index");
  const layer = JSON.parse(index.bytes.toString("utf8"));
  assert.equal(layer.format, 1);
  assert.equal(layer.edition, pin.edition);
  assert.equal(layer.revision, pin.revision);
  assert.equal(layer.readingManifestSha256, edition.manifestSha256);

  const manifest = JSON.parse(article("scripture/kjv/" + pin.revision + "/manifest.json").bytes.toString("utf8"));
  const { annotationRevision, annotationManifestSha256, annotationEditionNotice, changes, ...source } = layer.source;
  assert.match(annotationRevision, /^v1-[0-9a-f]{24}$/u);
  assert.match(annotationManifestSha256, /^[0-9a-f]{64}$/u);
  assert.deepEqual(source, { ...manifest.metadata.source, rights: manifest.metadata.rights });
  assert.equal(manifest.bookOrder.indexOf("MAT"), 39);
  if (language === "hebrew") {
    assert.equal(annotationEditionNotice, "https://ebible.org/eng-kjv2006/copyright.htm");
    assert.match(changes, /rebound them to the current chapter checksums/);
  }
  const books = language === "hebrew" ? manifest.bookOrder.slice(0, 39) : manifest.bookOrder.slice(39);
  const expected = books.flatMap(book => manifest.books[book].chapters.map(chapter => ({ book, chapter })));
  assert.equal(expected.length, pin.chapterCount);
  assert.deepEqual(Object.keys(layer.chapters), expected.map(({ book, chapter }) => book + "." + chapter.number));

  const lookup = createScriptureLookup(manifest, async path => article(path).bytes, layer.chapters);
  checksums.set(pin.path, pin.sha256);
  let wordSpans = 0;
  const linkedIds = new Set();
  const annotations = [];
  for (const { book, chapter } of expected) {
    const ref = book + "." + chapter.number;
    const asset = layer.chapters[ref];
    assert.equal(asset.path, folder + book + "/" + String(chapter.number).padStart(3, "0") + ".json");
    assert(!checksums.has(asset.path), "Duplicate KJV " + language + " chapter link asset");
    const result = await lookup.getStrongs(ref);
    assert(result.ok, "Invalid KJV " + language + " word links at " + ref);
    assert.deepEqual(result.value.structure, {});
    annotations.push(result.value);
    for (const spans of Object.values(result.value.verses)) {
      let previous = 0;
      for (const span of spans) {
        assert(span.start >= previous && span.ids.every(id => Object.hasOwn(dictionary, id)), "Invalid " + language + " word span at " + ref);
        for (const id of span.ids) linkedIds.add(id);
        previous = span.end;
        wordSpans++;
      }
    }
    checksums.set(asset.path, asset.sha256);
  }
  assert.equal(wordSpans, pin.spanCount);
  if (ids !== undefined) assert.equal(linkedIds.size, ids);
  return { layer, sha256: pin.sha256, annotations };
}

async function addKjvConcordance(article, checksums, language, { layer, sha256: linksSha256, annotations }, expectedCounts) {
  const expected = buildKjvConcordance(language, layer, linksSha256, annotations);
  const pin = await json(join(website, "staging-assets", expected.pinName));
  assert.deepEqual(pin, expected.pin, language + " concordance does not match the accepted KJV links");
  assert.deepEqual([pin.terms, pin.occurrences, pin.verseLinks, pin.shardCount], expectedCounts);
  for (const [path, expectedContents] of expected.files) {
    const asset = article(path);
    assert(asset && !checksums.has(path), "Missing or duplicated concordance asset: " + path);
    assert.equal(asset.sha256, sha256(expectedContents), "Unexpected " + language + " concordance file: " + path);
    checksums.set(path, asset.sha256);
  }
}

async function artifactIdentity(commit) {
  const files = await walk(output);
  const scripture = includesContent(target) ? await scriptureAssets(files) : new Map();
  const illustrations = includesContent(target) ? await gameImages() : new Map();
  const coloring = new Set(includesContent(target) ? coloringFiles : []);
  const expected = await actualRoutes();
  const hasColoring = includesContent(target);
  if (hasColoring) expected.add("/games/bible-in-color");
  const html = new Set([...expected].map((route) => route === "/" ? "index.html" : route.slice(1) + "/index.html"));
  html.add("404.html");
  const prefix = "workers/default/";
  if (includesContent(target)) {
    const browserModules = new Set(files.filter(file => file.relative.startsWith(prefix + "assets/assets/"))
      .map(file => file.relative.slice((prefix + "assets/assets/").length).replace(/-[A-Za-z0-9_-]{8}\.js$/u, "")));
    for (const entry of ["BibleReader", "GospelParallelsLayout", "GreekVocabulary", "RandomVerseTool", "ScsTool",
      "TestamentConnectionsLayout", "ChildrenPreview", "DailyGamesPreview", "GroupGamesPreview", "QuizGamesPreview",
      "WordGamesPreview", "BibleInColor", "Scriptle", "TriviaGame"]) {
      assert(browserModules.has(entry), "Missing release module: " + entry);
    }
  }
  const rootConfig = await json(join(output, "config.json"));
  assert.deepEqual(rootConfig, { producer: { name: "@cloudflare/vite-plugin", version: "2.0.3" }, buildContext: { isPreview: false, mode: "production" } });
  const worker = await json(join(output, prefix, "worker.config.json"));
  checkWorker(target, worker);
  if (hasColoring) assert(files.some(file=>file.relative===prefix+"assets/_redirects"),"Missing coloring rewrite");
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
      const picture = coloringSource(target, name);
      if (picture) {
        assert(coloring.delete(picture), "Duplicate coloring asset: " + asset);
        assert.equal(file.sha256, sha256(await readFile(join(website, "app/games", picture))), "Changed coloring asset: " + asset);
      }
      if (asset === "404.html") {
        const page = bytes.toString("utf8");
        assert.match(page, /class="not-found"/u, "Missing custom 404 content");
      }
      if (hasColoring && asset==="_redirects") assert.equal(bytes.toString("utf8"),coloringRewrite,"Unexpected rewrite");
      else if (html.has(asset)) observedHtml.add(asset);
      else if (publicFiles.has(asset)) {
        observedPublic.add(asset);
        assert.equal(file.sha256, sha256(await readFile(join(website, "public", asset))), `Changed public file: ${asset}`);
      } else if (illustrations.has(asset)) {
        assert.equal(file.sha256, illustrations.get(asset), "Changed game illustration: " + asset);
        illustrations.delete(asset);
      } else if (scripture.has(asset)) {
        assert.equal(file.sha256, scripture.get(asset), `Changed Scripture asset: ${asset}`);
        scripture.delete(asset);
      } else {
        const scriptureModule = includesContent(target) && (
          /^assets\/(?:preview|bible-translation-preference)-[A-Za-z0-9_-]+\.js$/u.test(asset) ||
          /^assets\/TranslationPicker-[A-Za-z0-9_-]+\.(?:js|css)$/u.test(asset)
        );
        assert(browserAsset.test(asset) || strongsRouteAsset.test(asset) || learningRouteAsset.test(asset)
          || translationCatalogAsset.test(asset) || headingStyle.test(asset) || favoriteVersesRoute.test(asset) || scriptureModule
          || gameAsset(target, name) || readerAsset(target, name),
          `Unapproved browser asset: ${asset}`);
        browserAssets++;
      }
    } else {
      assert(name === "bundle/index.js" || workerAsset.test(name) || gameAsset(target, name) || readerAsset(target, name),
        `Unapproved Worker module: ${name}`);
      workerModules++;
    }
    if (/\.(?:html|js|css|svg|txt)$/u.test(name)) {
      checkText(target, name, bytes.toString("utf8"));
    }
  }
  assert.equal(scripture.size, 0, "Missing Scripture assets: " + [...scripture.keys()].join(", "));
  assert.equal(illustrations.size, 0, "Missing game illustrations");
  assert.equal(coloring.size, 0, "Missing coloring assets: " + [...coloring].join(", "));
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
