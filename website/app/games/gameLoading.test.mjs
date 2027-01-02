import { readFileSync } from "node:fs";
import { gameImages } from "../../scripts/game-images.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath, URL } from "node:url";
import { build } from "vite";
import { previews } from "./previews.ts";
import { relatedGames } from "./relatedGames.ts";
import { checkText, gameAsset } from "../../scripts/deploy-policy.mjs";

test("Daily and Quiz offer the same two daily games with separate return paths", () => {
  for (const [daily, quiz] of [[previews.dailyTrivia, previews.trivia], [previews.dailyScriptle, previews.scriptle]]) {
    assert.equal(daily.name, quiz.name);
    assert.equal(daily.parent_id, "daily-games");
    assert.equal(daily.url, "/games/daily/" + quiz.id);
    assert.equal(quiz.url, "/games/quiz/" + quiz.id);
  }
  assert.equal(relatedGames.dailyTrivia[0], previews.dailyScriptle);
  assert.equal(relatedGames.dailyScriptle[0], previews.dailyTrivia);
  assert.equal(relatedGames.trivia[0], previews.scriptle);
  assert.equal(relatedGames.scriptle[0], previews.trivia);
});

test("handpicked links use distinct playable destinations and exclude the current game", () => {
  const entries = Object.values(previews);
  for (const [source, links] of Object.entries(relatedGames)) {
    assert.ok(links.length > 0 && links.length <= 3, source);
    assert.equal(new Set(links.map(game => game.name)).size, links.length);
    for (const target of links) {
      assert.ok(entries.includes(target) && target !== previews.children);
      assert.notEqual(target.name, previews[source].name, source);
    }
  }
});

test("Bible Drawing and Charades offer each other first and keep their own addresses", () => {
  assert.equal(relatedGames.drawing[0], previews.charades);
  assert.equal(relatedGames.charades[0], previews.drawing);
  assert.notEqual(previews.drawing.url, previews.charades.url);
});

test("the content-disabled hubs exclude game routes, data and artwork", async () => {
  const { output } = await build({
    root: fileURLToPath(new URL("../../", import.meta.url)),
    configFile: false, publicDir: false, logLevel: "error",
    define: { __SHK_CONTENT__: "false" },
    build: {
      write: false, reportCompressedSize: false,
      rolldownOptions: {
        input: ["games", "daily-games", "group-games", "misc-games", "quiz-games", "word-games"]
          .map(name => "app/routes/" + name + ".tsx"),
        preserveEntrySignatures: "strict",
        external: id => /^(react|react-dom|react-router)(\/|$)/.test(id),
      },
    },
  });
  for (const part of output) {
    if (part.type === "chunk") {
      const files = Object.keys(part.modules).map(id => id.replaceAll("\\", "/"));
      assert(!files.some(id => /local-preview\/|staging-assets\/games\/|\/(GamePage\.tsx|noahArt\.ts)$/.test(id)));
      checkText("rehearsal", part.fileName, part.code);
    } else assert(!/\.(png|webp|svg|bin)$/.test(part.fileName), part.fileName);
  }
});

test("v0.3 includes all Memory Match objects, the shared Satchel pictures and no story scenes", async () => {
  const paths = await gameImages();
  assert.equal(paths.size, 72);
  for (const path of paths.keys()) assert.ok(path.startsWith("game-art/satchel/"), path);
  const load = name => JSON.parse(readFileSync(new URL("../../staging-assets/games/" + name + ".v1.json", import.meta.url)));
  const cards = [
    ...load("satchel").rounds.flatMap(r => r.clues.map(c => c.image).filter(Boolean)),
    ...load("shuffle").stories.flatMap(s => s.scenes.map(([art]) => art.image)),
  ];
  assert.deepEqual(new Set(load("memory").faces.map(face => "game-art/" + face.image)), new Set(paths.keys()));
  for (const path of cards) assert(paths.has("game-art/" + path), path);
});

test("game hubs leave the catalogs and celebrations to the games that need them", async () => {
  // Check the compiled imports, including transitive imports through shared
  // components. The hash and chunk layout can change between builds.
  const hubs = ["WordGamesPreview", "GroupGamesPreview", "QuizGamesPreview", "DailyGamesPreview", "ChildrenPreview"];
  const { output } = await build({
    root: fileURLToPath(new URL("../../", import.meta.url)),
    configFile: false, publicDir: false, logLevel: "error",
    define: { __SHK_CONTENT__: "true" },
    build: {
      write: false, reportCompressedSize: false,
      rolldownOptions: {
        input: [...hubs, "BibleInColor"].map(name => "app/games/" + name + ".tsx"),
        preserveEntrySignatures: "strict",
        external: id => /^(react|react-dom|react-router)(\/|$)/.test(id),
      },
    },
  });

  const chunks = output.filter(part => part.type === "chunk");
  for (const part of output.filter(part => /^assets\/(?:SubjectCategories|CardTurnPlay|Imposter|SilentClues|RestoreVerse)-/.test(part.fileName))) {
    assert(gameAsset("production", "assets/" + part.fileName), part.fileName);
  }
  const modules = chunks.flatMap(c => Object.keys(c.modules)).map(id => id.replaceAll("\\", "/"));
  assert.equal(modules.filter(id => id.includes("/staging-assets/games/")).length, 7);
  assert.equal(modules.filter(id => /\/noah-[a-z]+\.ts$/.test(id)).length, 11);
  for (const part of chunks) {
    assert(!Object.keys(part.modules).some(id => id.includes("local-preview")));
    assert(!part.code.includes("/local-preview/"));
    if (Object.keys(part.modules).some(id => /[\\/](relatedGames\.ts|gameSubjects\.ts|subjects\.v1\.json|hangman\.ts|ReferenceGames\.tsx|ReferenceChapters\.tsx|searchVerses\.json|WordSearch\.tsx|WhoAmI\.tsx|Imposter\.tsx|imposterRound\.ts|SilentClues\.tsx|CardTurnPlay\.tsx|cardTurns\.ts|RestoreVerse\.tsx|verseRecall\.ts|verseLibrary\.ts|versePuzzle\.ts)$/.test(id))) {
      assert(gameAsset("production", "assets/" + part.fileName), part.fileName);
    }
  }
  const byName = new Map(chunks.map(part => [part.fileName, part]));
  function dependencies(entry) {
    const root = chunks.find(part => part.facadeModuleId?.replaceAll("\\", "/").endsWith("/games/" + entry));
    assert(root, "Missing entry " + entry);
    const seen = new Set();
    function visit(part) {
      if (!part || seen.has(part)) return;
      seen.add(part);
      for (const name of part.imports) visit(byName.get(name));
    }
    visit(root);
    return [...seen].flatMap(part => Object.keys(part.modules)).map(id => id.split(/[\\/]/).at(-1));
  }

  for (const name of ["QuizGamesPreview", "DailyGamesPreview"]) {
    const hub = chunks.find(c => c.name === name);
    for (const game of ["TriviaGame", "Scriptle"]) {
      const entry = chunks.find(c => c.name === game);
      assert.ok(hub.dynamicImports.includes(entry.fileName), name + " lazy loads " + game);
    }
  }

  // The illustrated shortcuts use the same art as the children's hub without
  // pulling the interactive games into the coloring book.
  const coloring = dependencies("BibleInColor.tsx");
  assert(coloring.includes("GlassCovers.tsx"));
  // Gallery metadata travels with the game. Only the selected page loads pane definitions.
  assert(coloring.includes("noahArt.ts"));
  assert(!coloring.some(name => /^noah-[a-z]+\.ts$/.test(name)));
  for (const module of ["WindowOfLight.tsx", "PiecesOfLight.tsx", "ChildrenPreview.tsx", "KidsSounds.tsx"]) {
    assert(!coloring.includes(module), "Bible in Color imports " + module);
  }

  const group = chunks.find(c => c.name === "GroupGamesPreview");
  const imposter = chunks.find(c => c.name === "Imposter");
  assert.ok(imposter && group.dynamicImports.includes(imposter.fileName), "Only Imposter needs the decoy pairs");
  const silent = chunks.find(c => c.name === "SilentClues");
  assert.ok(silent && group.dynamicImports.includes(silent.fileName), "Charades and Drawing share one on-demand game");

  const wordHub = chunks.find(c => c.name === "WordGamesPreview");
  const restore = chunks.find(c => c.name === "RestoreVerse");
  assert.ok(restore && wordHub?.dynamicImports.includes(restore.fileName), "Restore the Verse loads on demand");
  const searchGame = chunks.find(c => c.name === "WordSearch");
  const passages = chunks.find(c => c.name === "searchVerses");
  assert.ok(passages && searchGame?.dynamicImports.includes(passages.fileName), "Word Search lazy loads Key Verses");

  const catalogs = {
    "imposterRound.ts": ["Imposter"],
    "SubjectCategories.tsx": ["Imposter", "TwentyQuestions", "WhoAmI", "PassphraseGame", "SilentClues"],
    "cardTurns.ts": ["PassphraseGame", "SilentClues"],
    "CardTurnPlay.tsx": ["PassphraseGame", "SilentClues"],
    "passphrase.ts": ["PassphraseGame"],
    "game-subjects.v1.json": ["Imposter", "WordSearch", "HangmanGame", "PassphraseGame", "SilentClues", "TwentyQuestions", "WhoAmI"],
    "scriptle.v1.json": ["Scriptle"],
    "trivia-extra.v1.json": ["TriviaGame"],
    "satchel.v1.json": ["WhoseSatchel"],
    "shuffle.v1.json": ["StoryShuffleGame"],
    "memory.v1.json": ["MemoryMatch"],
    "verseRecall.ts": ["RestoreVerse"],
    "verse-word-counts.v1.json": ["VerseUnscramble", "RestoreVerse"],
    "subjects.v1.json": ["Imposter", "WordSearch", "HangmanGame", "PassphraseGame", "SilentClues", "TwentyQuestions", "WhoAmI", "Scriptle"],
    "trivia.v1.json": ["TriviaGame"],
    "searchVerses.json": [],
    "nameReferences.json": ["ReferenceGames"],
    "nameChapters.json": ["ReferenceChapters"],
    "names.json": ["MostMentioned"],
    "shuffleRound.ts": ["StoryShuffleGame"],
    "satchelRound.ts": ["WhoseSatchel", "MemoryMatch"],
    "memoryRound.ts": ["MemoryMatch"],
  };
  for (const game of new Set([...hubs, ...Object.values(catalogs).flat()])) {
    const modules = dependencies(game + ".tsx");
    for (const [data, consumers] of Object.entries(catalogs)) {
      assert.equal(modules.includes(data), consumers.includes(game), game + " loading " + data);
    }
    assert(!modules.some(name => /^(round|finish)\.wav/.test(name)), game + " loads celebrations before sound opt-in");
  }
  const sounds = dependencies("celebrationClips.ts");
  for (const clip of ["round", "finish"]) assert(sounds.some(name => name.startsWith(clip + ".wav")));
});
