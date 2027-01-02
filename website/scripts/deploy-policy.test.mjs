import assert from "node:assert/strict";
import { test } from "node:test";
import { checkBuild, checkLocalBranch, checkText, checkWorker, coloringFiles, coloringSource, deployment, gameAsset, readerAsset, verifyArtifact } from "./deploy-policy.mjs";

const sha = "a".repeat(40);
const targets = ["staging", "rehearsal", "production"];
const branches = { staging: "staging", rehearsal: "react", production: "main" };
const production = { SHK_DEPLOY_TARGET: "production", WORKERS_CI_BRANCH: "main", WORKERS_CI_COMMIT_SHA: sha };

test("versioned Website branches can review locally but cannot deploy", () => {
  for (const target of ["staging", "production"]) {
    for (const branch of ["dev-v0.3.1", "dev-v0.3.2", "dev-v0.4.0"]) {
      checkLocalBranch(target, branch);
      assert.throws(() => checkBuild(target, sha, { ...production, SHK_DEPLOY_TARGET: target, WORKERS_CI_BRANCH: branch }));
    }
    checkLocalBranch(target, "staging");
    for (const branch of ["", "dev-v1", "games-v0.4.0", "dev-v0.3.2-other"]) {
      assert.throws(() => checkLocalBranch(target, branch));
    }
  }
});

test("only a matching target, branch and commit may build, with a single revision for rehearsal", () => {
  for (const target of targets) {
    const env = { ...production, SHK_DEPLOY_TARGET: target, SHK_REHEARSAL_COMMIT: sha,
      WORKERS_CI_BRANCH: branches[target] };
    checkBuild(target, sha, env);
    for (const other of targets.filter(t => t !== target)) assert.throws(() => checkBuild(other, sha, env));
    for (const branch of [...Object.values(branches), "dev-v0.3.0", "games-v0.3.0", "games-v0.4.0"]) {
      if (branch !== branches[target]) {
        assert.throws(() => checkBuild(target, sha, { ...env, WORKERS_CI_BRANCH: branch }), /Unexpected build branch/u);
      }
    }
    for (const change of [{ SHK_MASTER_SITE_MAP: "private" }, { SHK_CURRENT_SITE_MAP: "private" },
      { WORKERS_CI_COMMIT_SHA: "b".repeat(40) }]) {
      assert.throws(() => checkBuild(target, sha, { ...env, ...change }));
    }
    if (target === "rehearsal") {
      for (const pin of [undefined, "b".repeat(40)]) {
        assert.throws(() => checkBuild(target, sha, { ...env, SHK_REHEARSAL_COMMIT: pin }));
      }
    }
  }
  for (const invalid of [undefined, "", "local", "constructor"]) assert.throws(() => deployment(invalid));
});

test("production only accepts the dedicated Worker and bare domain with all preview URLs off", () => {
  const worker = {
    name: "shk-website-production", compatibilityDate: "2026-12-08",
    domains: [{ hostname: "seekinghiskingdom.org", production: true, previews: false }],
    workersDev: false, previewUrls: false,
    assets: { notFoundHandling: "404-page", runWorkerFirst: false },
    manifest: { type: "partial", mainModule: "index.js", modules: {} },
  };
  checkWorker("production", worker);
  for (const target of ["staging", "rehearsal"]) assert.throws(() => checkWorker(target, worker));
  for (const change of [{ name: "shk-react-staging" }, { previewUrls: true }, { workersDev: true },
    { domains: [{ ...worker.domains[0], hostname: "www.seekinghiskingdom.org" }] }]) {
    assert.throws(() => checkWorker("production", { ...worker, ...change }));
  }
});

test("deploy verification rejects changed output, revision, target or Linux evidence", () => {
  const saved = { target: "staging", branch: "staging", commit: sha,
    artifactSha256: "a".repeat(64), linux: { run: 13, attempt: 1 } };
  verifyArtifact(saved, { ...saved });
  for (const change of [{ artifactSha256: "b".repeat(64) }, { commit: "b".repeat(40) },
    { target: "rehearsal" }, { branch: "react" }, { linux: { run: 13, attempt: 2 } }]) {
    assert.throws(() => verifyArtifact(saved, { ...saved, ...change }), /changed after validation/u);
  }
});

test("private content is blocked everywhere and reviewer content stays on staging", () => {
  const robots = '<meta name="robots" content="noindex, nofollow"/>';
  for (const target of targets) {
    checkText(target, "index.html", robots);
    for (const invalid of ["", robots.replace("noindex", "index"), robots + robots]) {
      assert.throws(() => checkText(target, "index.html", invalid));
    }
    assert.throws(() => checkText(target, "bundle/index.js", "private_notes"));
    for (const marker of ["daily-trivia", "daily-scriptle", "satchel-03-08"]) {
      const scan = () => checkText(target, "assets/game.js", marker);
      if (target === "rehearsal") assert.throws(scan);
      else scan();
    }
    for (const marker of ["Quick Access", "shk.development.notes.v1", "roadmap-history", ".viewport-helper", "local-preview/", "reviewerSnapshot", "SHK_AI_CONTENT_DOCUMENTATION"]) {
      const scan = () => checkText(target, "assets/root.js", marker);
      if (target === "staging") scan();
      else assert.throws(scan);
    }
  }
});

test("game navigation and feedback ship only as hashed scripts on content builds", () => {
  for (const module of ["children-games", "GameRoute", "useGameSession", "useAnswerSound", "useGameFeedback", "NotFoundPage"]) {
    for (const root of ["assets", "bundle"]) {
      const file = root + "/assets/" + module + "-abCd_123";
      for (const target of targets) {
        assert.equal(gameAsset(target, file + ".js"), target !== "rehearsal" && (root === "assets" || module !== "NotFoundPage"));
      }
      for (const ext of [".css", ".js.map", "-extra.js"]) assert(!gameAsset("staging", file + ext));
    }
  }
});

test("game code and styles ship on staging and production", () => {
  for (const path of ["assets/assets/GroupGamesPreview-abCd_12-.js", "bundle/assets/ChildrenPreview-34X.css",
    "assets/assets/book-catalog-mKyTEBB-.js", "assets/assets/SoundToggle-AbCdEF12.js", "bundle/assets/SoundToggle-X3.js",
    "assets/assets/Scriptle-T1.js", "assets/assets/react-dom-m492Ty.js", "assets/assets/preload-helper-a.js", "bundle/assets/twenty-X.js"]) {
    assert(gameAsset("staging", path));
    assert(gameAsset("production", path));
    for (const target of ["rehearsal", "unknown"]) assert(!gameAsset(target, path));
  }
  for (const path of ["assets/assets/SoundToggle-a.css", "bundle/assets/SoundToggle-a.js.map",
    "bundle/assets/book-catalog-mKyTEBB-.js", "assets/assets/book-catalog-mKyTEBB-.js.map",
    "assets/assets/book-catalog-mKyTEBB-.css", "assets/assets/book-catalog-extra-mKyTEBB-.js",
    "assets/assets/private-a.js", "bundle/assets/react-dom-a.js", "assets/assets/react-dom-a.js.map", "bundle/assets/preload-helper-a.js",
    "assets/assets/GroupGamesPreview-a.js.map", "assets/assets/Scriptle-data.json",
    "assets/assets/Scriptle-a/b.js", "assets/GamePage-a.js", "bundle/assets/bookOrder-b.css"]) {
    assert(!gameAsset("staging", path));
  }
});

test("Bible in Color permits only the released modules and reviewed browser pictures", () => {
  for (const root of ["assets/assets/", "bundle/assets/"]) {
    for (const ext of ["css", "js"]) {
      const name = root + "MiscGamesPreview-abCd_123." + ext;
      for (const target of targets) assert.equal(gameAsset(target, name), target !== "rehearsal");
      assert(!gameAsset("staging", name + ".map"));
    }
  }
  for(const file of ["bible-in-color", "BibleInColor", "bible-color", "openEyesArt", "shepherdFields", "cain-field", "noah-entry"]){
    for(const target of targets)assert.equal(gameAsset(target,"assets/assets/"+file+"-abCd_123.js"),target!=="rehearsal");
  }
  for(const file of ["noah-extra-abCd_123.js","noah-extra.texture-abCd_123.bin","noah-call.areas-abCd_123.svg","not-an-Art-abCd_123.js"]){
    assert(!gameAsset("staging","assets/assets/"+file));
  }
  assert.equal(new Set(coloringFiles).size, 76);
  for (const source of coloringFiles) {
    const file = source.replace(/\.(png|webp|svg|bin)$/u, "-C-z_geW7.$1");
    const path = "assets/assets/" + file;
    assert.equal(coloringSource("staging", path), source);
    for (const target of targets) assert.equal(gameAsset(target, path), target !== "rehearsal");
    assert(!gameAsset("staging", "bundle/assets/" + file));
  }
  for (const file of ["cain-extra-abcdefgh.png", "farmer.areas-abcdefgh.png", "farmer-abcdefgh.bin",
    "farmer-abcdefg.webp", "original/shepherd-abcdefgh.png", "cain-nod.areas-abcdefgh.bin.map"]) {
    assert(!gameAsset("staging", "assets/assets/" + file));
  }
});

test("shared game subjects, reader styles and picker match approved outputs", () => {
  for (const root of ["assets", "bundle"]) {
    for (const file of ["gameSubjects-DrXDagi5.js", "subjects.v1-D8Km-6P7.js", "bookOrder-B76j_7Ae.css",
      "ChoicePicker-CwFcxs0v.js", "ChoicePicker-CzKO_8Tp.css"]) {
      const path = root + "/assets/" + file;
      assert.equal(gameAsset("staging", path), root === "assets" || !file.startsWith("ChoicePicker-"));
      for (const target of ["rehearsal", "unknown"]) assert(!gameAsset(target, path));
      assert(!gameAsset("staging", path + ".map"));
      assert(!gameAsset("staging", root + "/" + file));
    }
  }
  for (const file of ["subjects.v1-DrXDagi5.json", "subjectsXv1-DrXDagi5.js", "subjects.v1-DrXDagi5.css",
    "gameSubjects-DrXDagi5.css", "gameSubjects-123.js", "ChoicePicker-123456789.css", "bookOrder-123.css"]) {
    assert(!gameAsset("staging", "assets/assets/" + file));
  }
});

test("standalone See Scripture files are limited to the two approved asset folders", () => {
  for (const root of ["assets", "bundle"]) {
    for (const file of ["SeeScripture-DOiCTZLv.js", "SeeScripture-B76j_7Ae.css"]) {
      const path = root + "/assets/" + file;
      assert(gameAsset("staging", path));
      assert(gameAsset("production", path));
      for (const target of ["rehearsal", "unknown"]) assert(!gameAsset(target, path));
      assert(!gameAsset("staging", root + "/" + file));
      assert(!gameAsset("staging", path + ".map"));
    }
    for (const file of ["SeeScripture-123.css", "SeeScripture-123456789.js", "SeeScripture-12345678.json",
      "SeeScriptureOther-12345678.js", "nested/SeeScripture-12345678.js"]) {
      assert(!gameAsset("staging", root + "/assets/" + file));
    }
  }
});

test("staging and production accept the emitted Bible Reader asset families", () => {
  for (const name of ["assets/assets/BibleReader-AbCdEF12.js", "bundle/assets/BibleReader-AbCdEF12.css",
    "assets/assets/bible-reader-AbCdEF12.js", "bundle/assets/bible-reader-AbCdEF12.css",
    "assets/assets/PassageBookOptions-AbCdEF12.js", "assets/assets/PassageBookOptions-AbCdEF12.css",
    "assets/assets/PassageVerses-AbCdEF12.js", "assets/assets/PassageVerses-AbCdEF12.css",
    "assets/assets/passage-picker-AbCdEF12.css", "bundle/assets/passage-picker-AbCdEF12.css",
    "assets/assets/GospelParallelsLayout-AbCdEF12.js", "bundle/assets/GospelParallelsLayout-AbCdEF12.css",
    "assets/assets/RandomVerseTool-AbCdEF12.js", "bundle/assets/RandomVerseTool-AbCdEF12.css",
    "assets/assets/ScsTool-AbCdEF12.js", "bundle/assets/ScsTool-AbCdEF12.css",
    "assets/assets/strongs-catalog-AbCdEF12.css", "bundle/assets/strongs-catalog-AbCdEF12.css",
    "assets/assets/StrongsOccurrencePreview-AbCdEF12.js",
    "assets/assets/StrongsCatalog-AbCdEF12.js", "bundle/assets/StrongsCatalog-AbCdEF12.css",
    "assets/assets/StrongsPreview-AbCdEF12.js", "assets/assets/citationChapter-AbCdEF12.js",
    "assets/assets/devotional-AbCdEF12.js", "bundle/assets/devotional-AbCdEF12.js",
    "assets/assets/devotional-link-AbCdEF12.js",
    "assets/assets/bible-in-a-year.v1-AbCdEF12.js", "assets/assets/greek-learner-meanings.v1-AbCdEF12.js",
    "bundle/assets/greek-learner-meanings.v1-AbCdEF12.js",
    "assets/assets/external-study-links-AbCdEF12.js", "assets/assets/useDailyDate-AbCdEF12.js",
    "assets/assets/split-verse-pairs-AbCdEF12.js", "bundle/assets/split-verse-pairs-AbCdEF12.js",
    "assets/assets/ReaderChapterButton-AbCdEF12.js", "bundle/assets/ReaderChapterButton-AbCdEF12.js",
    "assets/assets/red-letter-preference-AbCdEF12.js", "bundle/assets/red-letter-preference-AbCdEF12.js",
    "assets/assets/VerseSelection-AbCdEF12.js", "bundle/assets/VerseSelection-AbCdEF12.js",
    "assets/assets/VerseSelectionActions-AbCdEF12.js", "bundle/assets/VerseSelectionActions-AbCdEF12.js",
    "assets/assets/ReaderDialog-AbCdEF12.js", "bundle/assets/ReaderDialog-AbCdEF12.js",
    "assets/assets/words-of-jesus-AbCdEF12.js", "bundle/assets/words-of-jesus-AbCdEF12.js"]) {
    assert(readerAsset("staging", name));
    assert(readerAsset("production", name));
    for (const target of ["rehearsal", "unknown"]) assert(!readerAsset(target, name));
    assert(!readerAsset("staging", name + ".map"));
  }
  for (const target of ["production", "staging"]) {
    for (const name of ["external-study-links", "useDailyDate", "bible-in-a-year.v1"]) {
      assert(!readerAsset(target, "bundle/assets/" + name + "-AbCdEF12.js"));
      assert(!readerAsset(target, "assets/assets/" + name + "-AbCdEF12.css"));
      assert(!readerAsset(target, "assets/assets/" + name + "-AbCdEF12.json"));
      assert(!readerAsset(target, "assets/assets/" + name + "-draft-AbCdEF12.js"));
    }
    for (const root of ["assets", "bundle"]) {
      assert(!readerAsset(target, root + "/assets/greek-learner-meanings.v1-AbCdEF12.json"));
      assert(!readerAsset(target, root + "/assets/greek-learner-meanings.v1-draft-AbCdEF12.js"));
    }
    assert(!readerAsset(target, "assets/assets/split-verse-pairs-AbCdEF12.css"));
    assert(!readerAsset(target, "bundle/assets/split-verse-pairs-AbCdEF12.css"));
  }
  assert(!readerAsset("staging", "bundle/assets/PassageBookOptions-AbCdEF12.js"));
  assert(!readerAsset("staging", "bundle/assets/StrongsPreview-AbCdEF12.js"));
  assert(!readerAsset("staging", "bundle/assets/StrongsOccurrencePreview-AbCdEF12.js"));
  assert(!readerAsset("staging", "assets/assets/strongs-catalog-AbCdEF12.js"));
  assert(!readerAsset("staging", "assets/assets/passage-picker-AbCdEF12.js"));
  assert(!readerAsset("staging", "bundle/assets/citationChapter-AbCdEF12.js"));
  assert(!readerAsset("staging", "assets/assets/citationChapter-AbCdEF12.css"));
  assert(!readerAsset("staging", "assets/assets/BibleReader-extra-AbCdEF12.js"));
  assert(!readerAsset("staging", "assets/assets/words-of-jesus-AbCdEF12.css"));
  for (const name of ["assets/assets/words-of-jesus-AbCdEF12.css", "bundle/assets/words-of-jesus-AbCdEF12.css",
    "assets/assets/VerseSelectionActions-AbCdEF12.css", "bundle/assets/VerseSelectionActions-AbCdEF12.css",
    "assets/assets/passage-picker-AbCdEF12.js", "bundle/assets/passage-picker-AbCdEF12.js",
    "bundle/assets/strongs-catalog-AbCdEF12.js",
    "bundle/assets/ChoicePicker-AbCdEF12.css", "bundle/assets/ChoicePicker-AbCdEF12.js",
    "bundle/assets/citationChapter-AbCdEF12.js", "bundle/assets/StrongsOccurrencePreview-AbCdEF12.js",
    "bundle/assets/StrongsPreview-AbCdEF12.js", "bundle/assets/TranslationPicker-AbCdEF12.js"]) {
    assert(readerAsset("production", name));
    for (const target of ["staging", "rehearsal", "unknown"]) assert(!readerAsset(target, name));
    assert(!readerAsset("production", name + ".map"));
  }
  assert(!readerAsset("production", "bundle/assets/StrongsPreview-AbCdEF12.css"));
  assert(!readerAsset("production", "bundle/assets/devotional-link-AbCdEF12.js"));
  assert(!readerAsset("production", "assets/assets/devotional-AbCdEF12.css"));
  assert(!readerAsset("production", "bundle/assets/passage-picker-AbCdEF123.js"));
});

test("split game assets retain the target and output-root restrictions", () => {
  const components = ["GlassCovers", "RestoreVerse", "Imposter", "WhoAmI", "CardTurnPlay", "SubjectCategories", "WordSearch", "HangmanGame", "VerseUnscramble", "MostMentioned", "ReferenceGames", "TriviaGame", "PassphraseGame", "TwentyQuestions"];
  const scripts = ["SilentClues", "reviewGames", "GameArt", "relatedGames", "lazyGame", "ReferenceChapters", "searchVerses", "versePuzzle", "hangman", "useCover", "triviaRound", "satchelRound",
    "MemoryMatch", "StoryShuffleGame", "WhoseSatchel", "celebrationClips"];
  for (const root of ["assets", "bundle"]) {
    for (const name of [...components, ...scripts, "react", "router"]) {
      const file = root + "/assets/" + name + "-Abc_123-";
      const workerOnly = name === "react" || name === "router";
      assert.equal(gameAsset("staging", file + ".js"), !workerOnly || root === "bundle");
      assert.equal(gameAsset("staging", file + ".css"), components.includes(name));
      for (const ext of [".js.map", ".wav", ".json", ".webp", ".css.map"]) {
        assert(!gameAsset("staging", file + ext));
      }
      for (const target of ["rehearsal", "unknown"]) {
        assert(!gameAsset(target, file + ".js"));
        assert(!gameAsset(target, file + ".css"));
      }
    }
  }
  assert(!gameAsset("staging", "assets/assets/TriviaGame-unhashed-file.js"));
  assert(!gameAsset("staging", "assets/celebrationClips-Abc_123-.js"));
});
