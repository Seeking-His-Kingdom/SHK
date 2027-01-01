import assert from "node:assert/strict";
import test from "node:test";
import { URL } from "node:url";
import { existsSync, readFileSync } from "node:fs";
import { createScriptureLookup } from "../shared/scripture/lookup.ts";
import { chapterAddress, readReaderPassages, parseReaderLocation } from "../shared/scripture/reader-location.ts";
import { stories } from "./satchelRound.ts";
import { stories as shuffleStories } from "./shuffleRound.ts";
import { days, animalsIn, opening, read, spread } from "./creationDays.ts";
import { habitats } from "./homesRound.ts";
import { animalSets } from "./animalSets.ts";
import { routes } from "./mailRound.ts";
import { pictures } from "./glassScenes.ts";
import { revision } from "./verseSelections.ts";
import { parseCitation, parseCitations, prepareReading, loadReading } from "../shared/scripture/citation.ts";
import { templateQuestions } from "./triviaTemplates.ts";
import { questionsWithPreview } from "./triviaAI.ts";

test("every Trivia citation opens the exact passage and highlights the same verses in its KJV chapter", async () => {
  const path = new URL("../../staging-assets/games/trivia-extra.v1.json", import.meta.url);
  const preview = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined;
  for (const { source, edition } of [...templateQuestions, ...questionsWithPreview(preview)]) {
    const ref = parseCitation(source, edition);
    assert.ok(ref, source);
    const { groups, chapters, query } = await loadReading(kjv, [ref]);
    assert.equal(query.get("edition"), "kjv");
    const verses = groups[0].verses;
    assert.deepEqual(verses.map(v => Number(v.label)), Array.from({ length: ref.last - ref.first + 1 }, (_, i) => ref.first+i), source);
    const cited = chapters.get(groups[0].chapter).verses.filter(v => v.cited);
    assert.deepEqual(cited, verses.map(({ label, text }) => ({ label, text, cited: true })), source);
  }
  assert.deepEqual(parseCitation("Psalm 23:1", "KJV"), {edition:"KJV", book:"Psalms", chapter:23, first:1, last:1});
  assert.deepEqual(parseCitation("1 Samuel 26:7–12", "KJV"), {edition:"KJV", book:"1 Samuel", chapter:26, first:7, last:12});
});

test("unsupported editions and ambiguous or reversed ranges never fall back to KJV", () => {
  assert.equal(parseCitation("Proverbs 3:5", "UNKNOWN"), null);
  for (const source of ["John 0:4", "John 1:2–1", "John 1:2–2:4", "Mark 1:1, 3", "John 1:1; 2:3"]) {
    assert.equal(parseCitation(source, "KJV"), null);
  }
});

const verses = ["A", "¶ B", "C", "D"].map((text, i) => ({ label: String(i + 1), text }));
test("passage contains exactly the cited verses and the chapter marks the same range", () => {
  const { passage, chapter } = prepareReading(parseCitation("John 3:2–3", "KJV"), verses);
  assert.deepEqual(passage.map(v => v.text), ["¶ B", "C"]);
  assert.deepEqual(chapter.map(v => v.cited), [false, true, true, false]);
  assert.deepEqual(chapter.map(v => v.text), verses.map(v => v.text));
  assert.equal(prepareReading(parseCitation("John 3:3", "KJV"), verses).passage.length, 1);
});

test("no partial readings when the cited verses are missing, empty or duplicated", () => {
  const citation = parseCitation("John 3:2-4", "KJV");
  for (const broken of [verses.slice(0,3), [verses[1],verses[1],verses[3]],
    [...verses.slice(0,3), {label:"4", text:" "} ]]) {
    assert.throws(() => prepareReading(citation, broken), /Incomplete/);
  }
});

test("chapter citations show all verses without marking an arbitrary selection", () => {
  const chapter = parseCitation("Psalm 23", "KJV");
  assert.deepEqual(chapter, { edition: "KJV", book: "Psalms", chapter: 23 });
  assert.deepEqual(parseCitation("2 Kings 6", "KJV"), { edition: "KJV", book: "2 Kings", chapter: 6 });
  const reading = prepareReading(chapter, verses);
  assert.deepEqual(reading.passage, reading.chapter);
  assert.deepEqual(reading.passage.map(v => v.text), verses.map(v => v.text));
  assert.ok(!reading.chapter.some(v => v.cited));
  assert.throws(() => prepareReading(chapter, []), /Empty/);
  assert.equal(parseCitation("John 0", "KJV"), null);
  assert.equal(parseCitation("John 3", "WLC"), null);
});

test("parent citations keep the BBE edition, exact ranges and chapter highlights", () => {
  for (const [source, book, chapter, first, last] of [
    ["Genesis 7:9", "Genesis", 7, 9, 9],
    ["John 21:6–8", "John", 21, 6, 8],
    ["Genesis 1:20–25", "Genesis", 1, 20, 25],
    ["Genesis 9:12–17", "Genesis", 9, 12, 17],
    ["Psalm 100:1", "Psalms", 100, 1, 1],
  ]) {
    const citation = parseCitation(source, "BBE");
    assert.deepEqual(citation, { edition: "BBE", book, chapter, first, last });
    const rows = Array.from({ length: last + 1 }, (_, i) => ({ label: String(i+1), text: "Verse " + (i+1) }));
    const reading = prepareReading(citation, rows);
    assert.deepEqual(reading.passage.map(row => row.text), rows.slice(first - 1, last).map(row => row.text));
    assert.deepEqual(reading.chapter.filter(row => row.cited), reading.passage);
    assert.equal(parseCitation(source, "KJV").edition, "KJV");
  }
});

test("the single citation parser never flattens separate selections or spans", () => {
  for (const source of ["Matthew 2:1–2, 9–10", "Jonah 1:17–2:1", "John 21:8–6"]) {
    assert.equal(parseCitation(source, "BBE"), null);
  }
});

function localCatalog(edition) {
  const root = new URL("../../staging-assets/", import.meta.url);
  const path = "scripture/" + edition + "/" + revision(edition) + "/manifest.json";
  const data = JSON.parse(readFileSync(new URL(path, root), "utf8"));
  const lookup = createScriptureLookup(data, async file => readFileSync(new URL(file, root)));
  const bookNames = new Map(Object.entries(data.books).map(([key, value]) => [key, value.name]));
  return { ...data, lookup, bookNames };
}

const bbe = localCatalog("bbe");
const kjv = localCatalog("kjv");

test("Open in Bible uses the loaded book code, cited edition and exact selection", async () => {
  for (const [source, edition, expected] of [
    ["Genesis 7:9", "BBE", "edition=bbe&ref=GEN.7.9"],
    ["John 21:6–8", "BBE", "edition=bbe&ref=JHN.21.6-8"],
    ["Psalm 100:1", "BBE", "edition=bbe&ref=PSA.100.1"],
    ["1 Samuel 17:40–50", "KJV", "edition=kjv&ref=1SA.17.40-50"],
    ["Psalm 23", "KJV", "edition=kjv&ref=PSA.23"],
    ["John 3:16-16", "KJV", "edition=kjv&ref=JHN.3.16"],
  ]) {
    const reading = await loadReading(edition === "KJV" ? kjv : bbe, parseCitations(source, edition));
    assert.equal(reading.query.toString(), expected);
  }
});

test("each window uses its printed BBE selection in the popup, chapter and full reader", async () => {
  const expected = {
    Bethlehem: { refs: ["MAT.2.1-2", "MAT.2.9-10"], verses: [[1, 2], [9, 10]] },
    "Lost Sheep": { refs: ["LUK.15.4-6"], verses: [[4, 5, 6]] },
    "Calm Sea": { refs: ["MRK.4.35-41"], verses: [[35, 36, 37, 38, 39, 40, 41]] },
  };
  assert.equal(pictures.length, 3);
  for (const { name, reference } of pictures) {
    const { groups, chapters, query } = await loadReading(bbe, parseCitations(reference, "BBE"));
    assert.equal(query.get("edition"), "bbe");
    assert.deepEqual(query.getAll("ref"), expected[name].refs);
    assert.deepEqual(groups.map(block => block.verses.map(v => Number(v.label))), expected[name].verses);
    assert.equal(chapters.size, 1);
    const chapter = chapters.get(groups[0].chapter);
    assert.deepEqual(chapter.verses.filter(v => v.cited).map(v => Number(v.label)), expected[name].verses.flat());
    if (name === "Bethlehem") {
      assert.deepEqual(groups.map(g => g.heading), ["Matthew 2:1–2", "Matthew 2:9–10"]);
      assert.equal(chapter.verses.length, 23);
      const entries = await readReaderPassages(bbe, query.getAll("ref").map(parseReaderLocation));
      assert.deepEqual(entries.map(e => e.result.value.map(row => row.verse.text)), groups.map(g => g.verses.map(row => row.text)));
    }
  }
});

test("chapter changes, spans and different books keep separate contexts in reading order", async () => {
  const source = "Exodus 31:18, 32:15; Jonah 1:17–2:1";
  const { groups, chapters, query } = await loadReading(bbe, parseCitations(source, "BBE"));
  assert.deepEqual(groups.map(g => g.heading), ["Exodus 31:18", "Exodus 32:15", "Jonah 1:17", "Jonah 2:1"]);
  assert.deepEqual(query.getAll("ref"), ["EXO.31.18", "EXO.32.15", "JON.1.17", "JON.2.1"]);
  assert.equal(chapters.size, 4);
  for (const group of groups) {
    const cited = chapters.get(group.chapter).verses.filter(v => v.cited);
    assert.deepEqual(cited.map(v => v.text), group.verses.map(v => v.text));
  }
});

test("malformed or unavailable parts cannot turn into a partial or substituted reading", async () => {
  for (const source of ["Matthew 2:1,", "Luke 15, 4", "Luke 15:4; 6", "Luke 15:4, 8–3", "John 3:4–2:5"]) {
    assert.equal(parseCitations(source, "BBE"), null, source);
  }
  assert.equal(parseCitations("Matthew 2:1–2, 9–10", "LXX2012"), null);
  await assert.rejects(loadReading(kjv, parseCitations("Matthew 2:1–2, 9–10", "BBE")), /Invalid edition/);
  await assert.rejects(loadReading(bbe, parseCitations("Matthew 2:1–2, 99", "BBE")), /unavailable/);
  await assert.rejects(loadReading(bbe, parseCitations("Matthew 2:1–2; Unknown 1:1", "BBE")), /Unknown book/);
});

async function checkReading(citation, refs) {
  const { groups, chapters, query } = await loadReading(bbe, parseCitations(citation, "BBE"));
  assert.equal(query.get("edition"), "bbe");
  assert.deepEqual(query.getAll("ref"), refs, citation);
  const passages = await readReaderPassages(bbe, refs.map(parseReaderLocation));
  const verses = passages.map(p => p.result.value.map(row => row.verse));
  assert.deepEqual(groups.map(group => group.verses), verses, citation);
  const keys = passages.map(p => chapterAddress(p.passage));
  assert.deepEqual(groups.map(group => group.chapter), keys, citation);
  assert.deepEqual([...chapters.keys()], [...new Set(keys)], citation);
  for (const [key, chapter] of chapters) {
    const cited = chapter.verses.filter(row => row.cited);
    const expected = verses.filter((_, i) => keys[i] === key).flat();
    assert.deepEqual(cited.map(row => row.label), expected.map(row => row.label), citation);
  }
}

test("the seven creation days cover Genesis 1 through 2:3 in order with exact BBE highlights", async () => {
  const readings = ["GEN.1.1-5", "GEN.1.6-8", "GEN.1.9-13", "GEN.1.14-19", "GEN.1.20-23", "GEN.1.24-31", "GEN.2.1-3"];
  assert.equal(days.length, readings.length);
  for (const [index, day] of days.entries()) {
    await checkReading(day.reference, [readings[index]]);
  }
});

test("the book unlocks only the next phrase and requires every action before turning", () => {
  let state = opening;
  const sequence = [
    ["light"], ["clouds", "sky"], ["land", "grass", "plants", "tree"],
    ["sun", "moon", "stars"], ["seaLife", "birds", "many"], ["animals", "people"], ["rest"],
  ];
  const expected = [];
  for (const [page, steps] of sequence.entries()) {
    assert.equal(state.page, page);
    for (const key of steps) {
      const view = spread(state);
      assert.equal(view.next, key);
      assert.equal(view.gallery, undefined);
      assert.deepEqual([...view.pictures], expected);
      assert.equal(read(state, "forward"), state);
      for (const other of sequence.flat()) {
        if (other !== key) assert.equal(read(state, other), state);
      }
      state = read(state, key);
      expected.push(key);
    }
    const end = spread(state);
    assert.equal(end.complete, true);
    assert.deepEqual([...end.pictures], expected);
    assert.deepEqual(end.gallery, page === 4 ? ["Sea", "Sky"] : page === 5 ? ["Land"] : undefined);
    state = read(state, "forward");
  }
  assert.deepEqual(state, opening);
  assert.equal(spread(state).pictures.size, 0);
});

test("looking back hides later details and preserves the unfinished page", () => {
  assert.equal(read(opening, "back"), opening);
  const state = ["light", "forward", "clouds", "sky", "forward", "land"].reduce(read, opening);
  assert.equal(spread(state).next, "grass");
  const previous = read(state, "back");
  assert.deepEqual([...spread(previous).pictures], ["light", "clouds", "sky"]);
  assert.equal(read(previous, "sky"), previous);
  assert.deepEqual(read(previous, "forward"), state);
  assert.deepEqual([...spread(read(previous, "back")).pictures], ["light"]);
});

test("the book gallery includes each shared animal once in its own habitat", () => {
  const seen = new Set();
  for (const home of habitats) {
    const names = animalsIn(home);
    assert.deepEqual(names, animalSets.map(set => set[home]));
    for (const animal of names) seen.add(animal);
  }
  assert.equal(seen.size, animalSets.length * habitats.length);
});

test("all six deliveries keep the letter and story separate, with exact BBE readings and chapter highlights", async () => {
  const expected = {
    PHP: [["PHP.1.1"], ["ACT.16.12", "ACT.16.23-26"]],
    "1CO": [["1CO.1.2"], ["ACT.18.1-3"]],
    ROM: [["ROM.1.7"], ["ACT.28.16", "ACT.28.30-31"]],
    EPH: [["EPH.1.1"], ["ACT.19.1", "ACT.19.9-10"]],
    COL: [["COL.1.2"], ["COL.4.16"]],
    "1TH": [["1TH.1.1"], ["ACT.17.1-3"]],
  };
  assert.deepEqual(Object.keys(routes).sort(), Object.keys(expected).sort());
  for (const [id, { address, source }] of Object.entries(routes)) {
    for (const [index, citation] of [address, source].entries()) {
      await checkReading(citation, expected[id][index]);
    }
  }
});

test("each satchel has three exact BBE object readings", async () => {
  const expected = {
    David: [["2SA.7.8-9"], ["1SA.16.23"], ["1SA.17.23", "1SA.17.40-50"]],
    Esther: [["EST.2.17", "EST.2.20"], ["EST.4.7-9"], ["EST.4.11", "EST.4.16", "EST.5.1-2", "EST.7.3-4"]],
    Moses: [["EXO.2.3-10"], ["EXO.3.2-4"], ["EXO.31.18", "DEU.4.13"]],
    Noah: [["GEN.6.14-22", "GEN.7.7-9"], ["GEN.8.8-9"], ["GEN.9.11-17"]],
    Jonah: [["JON.1.1-3"], ["JON.4.6"], ["JON.1.17", "JON.2.1"]],
    Peter: [["MAT.4.18-19"], ["MRK.3.16", "MAT.16.18"], ["MAT.26.69-75"]],
  };
  assert.deepEqual(Object.keys(stories).sort(), Object.keys(expected).sort());
  for (const [name, { clues }] of Object.entries(stories)) {
    const citations = clues.map(clue => clue[3]);
    assert.equal(citations.length, expected[name].length);
    for (const [i, citation] of citations.entries()) await checkReading(citation, expected[name][i]);
  }
});

const satchelPath = new URL("../../staging-assets/games/satchel.v1.json", import.meta.url);
test("all expanded Satchel clues open their exact passages and chapter highlights in BBE",
  { skip: !existsSync(satchelPath) && "No local Whose Satchel export" }, async () => {
    const { rounds } = JSON.parse(readFileSync(satchelPath, "utf8"));
    const codes = new Map([...bbe.bookNames].map(([code, name]) => [name, code]));
    for (const { clues } of rounds) {
      for (const { source } of clues) {
        const expected = source.split("; ").map(part => {
          const [, book, chapter, span] = part.match(/^(.+) (\d+):(\d+(?:–\d+)?)$/u);
          return [codes.get(book), chapter, span.replace("–", "-")].join(".");
        });
        await checkReading(source, expected);
      }
    }
  });

test("all 60 solved Story Shuffle scenes open the matching BBE passages and chapter highlights", async () => {
  const readings = {
    garden: ["GEN.2.7-15"], eve: ["GEN.2.21-23"], fruit: ["GEN.3.1-6"], hide: ["GEN.3.8-10"], east: ["GEN.3.23-24"],
    call: ["GEN.6.13-16"], build: ["GEN.6.17-22"], enter: ["GEN.7.7-16"], flood: ["GEN.7.17-24"],
    dove: ["GEN.8.6-12"], bow: ["GEN.8.15-19", "GEN.9.8-17"],
    bless: ["GEN.27.18-29"], flee: ["GEN.27.41-45", "GEN.28.1-5"], sheep: ["GEN.29.15-30", "GEN.31.38-41"],
    wrestle: ["GEN.31.3", "GEN.32.22-32"], hug: ["GEN.33.1-4"],
    dream: ["GEN.37.5-11"], pit: ["GEN.37.23-24"], egypt: ["GEN.37.25-28"],
    rule: ["GEN.41.14-45"], grain: ["GEN.42.1-8"], reveal: ["GEN.45.1-15"],
    bush: ["EXO.3.1-12"], refuse: ["EXO.5.1-2"],
    plagues: ["EXO.7.14-25", "EXO.8.1-32", "EXO.9.1-35", "EXO.10.1-29", "EXO.11.1-10", "EXO.12.1-30"],
    depart: ["EXO.12.31-36"], chase: ["EXO.14.5-9"], sea: ["EXO.14.21-31", "EXO.15.4"], calf: ["EXO.31.18", "EXO.32.1-8"],
    oil: ["1SA.16.1-13"], sling: ["1SA.17.4", "1SA.17.40-50"], spear: ["1SA.18.6-12", "1SA.19.1-10"],
    king: ["2SA.5.1-5"], order: ["2SA.11.14-27"], nathan: ["2SA.12.1-13"],
    law: ["DAN.6.4-9"], pray: ["DAN.6.10-11"], den: ["DAN.6.16-17"], angel: ["DAN.6.19-23"], praise: ["DAN.6.25-27"],
    mary: ["LUK.1.26-38"], manger: ["LUK.2.1-7"], visit: ["LUK.2.8-20"],
    gifts: ["MAT.2.1-12"], escape: ["MAT.2.13-15"], home: ["MAT.2.19-23"],
    supper: ["MAT.26.17-30"], gethsemane: ["MAT.26.36-46"], arrest: ["MAT.26.47-56"],
    trial: ["MAT.26.57-68", "MAT.27.1-2", "MAT.27.11-31"], cross: ["MAT.27.32-61"],
    risen: ["MAT.28.1-10", "LUK.24.36-49"], heaven: ["ACT.1.1-11"],
    prison: ["ACT.8.1-3"], road: ["ACT.9.1-9"], lead: ["ACT.9.8-9"], sight: ["ACT.9.10-19"],
    preach: ["ACT.9.19-22"], cyprus: ["ACT.13.1-13"], travel: ["ACT.14.21-28"],
  };
  const scenes = shuffleStories.flatMap(story => story.scenes);
  assert.deepEqual(scenes.map(([art]) => art).sort(), Object.keys(readings).sort());
  for (const [art, , citation] of scenes) await checkReading(citation, readings[art]);
});

const shufflePath = new URL("../../staging-assets/games/shuffle.v1.json", import.meta.url);
test("additional Story Shuffle cards link to the right BBE verses and chapter highlights",
  { skip: (!existsSync(shufflePath) || !JSON.parse(readFileSync(shufflePath, "utf8")).stories.length)
      && "No additional Story Shuffle stories selected" }, async () => {
    const { stories } = JSON.parse(readFileSync(shufflePath, "utf8"));
    const codes = new Map([...bbe.bookNames].map(([code, name]) => [name, code]));
    for (const { scenes } of stories) {
      for (const [, , source] of scenes) {
        const [, book, chapter, span] = source.match(/^(.+) (\d+):(\d+(?:–\d+)?)$/u);
        await checkReading(source, [[codes.get(book), chapter, span.replace("–", "-")].join(".")]);
      }
    }
  });

const lightPath = new URL("../../staging-assets/games/light.v1.json", import.meta.url);
test("the local Light pictures open their exact BBE readings and chapter highlights",
  { skip: !existsSync(lightPath) && "No local Light export" }, async () => {
    const expected = {
      "light-01": ["GEN.1.9-12", "GEN.1.14-19"],
      "light-02": ["GEN.2.8-10"],
      "light-03": ["GEN.7.7-10", "GEN.7.17-18"],
      "light-05": ["GEN.9.12-17"],
      "light-18": ["MAT.14.17-21"],
      "light-23": ["LUK.24.1-8"],
    };
    for (const { detail, reference } of JSON.parse(readFileSync(lightPath, "utf8"))) {
      await checkReading(reference, expected[detail]);
    }
  });
