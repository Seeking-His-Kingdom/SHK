import assert from "node:assert/strict";
import console from "node:console";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath, URL } from "node:url";
import { createScriptureLookup } from "../app/shared/scripture/lookup.ts";
import { checkReleaseTrivia, hasTriviaException, usesPinnedTrivia } from "./release-trivia.mjs";

const assets = fileURLToPath(new URL("../staging-assets/", import.meta.url));
const [sourceFolder, targetVersion, buildVersion, deploymentTarget, exportedAt, releaseTag] = process.argv.slice(2);
assert(sourceFolder, "Pass the private source folder, target version, build version, deployment target and export timestamp.");
assert(/^v\d+\.\d+\.\d+$/.test(targetVersion), "Expected the target version");
assert(buildVersion?.startsWith(targetVersion), "Build version must be under the selected target");
assert(["staging", "production"].includes(deploymentTarget), "Use staging or production");
assert.equal(new Date(exportedAt).toISOString(), exportedAt, "Use a UTC ISO export timestamp");
if (deploymentTarget === "production") assert.equal(releaseTag, targetVersion, "Use the final release tag for a production snapshot");

const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const json = value => JSON.stringify(value, null, 2) + "\n";

async function readSource(filename, dateKey) {
  const raw = await readFile(join(sourceFolder, filename));
  const data = JSON.parse(raw);
  return { data, source: { date: data[dateKey], sha256: hash(raw) } };
}
function metadata(sources) {
  return { targetVersion, buildVersion, deploymentTarget, exportedAt, releaseTag: releaseTag ?? null, sources };
}

const key = await readSource("SHK_GAME_VERSE_INTAKE.json", "as_of");
const daily = await readSource("SHK_DAILY_VERSES.json", "updated");
const subjects = await readSource("SHK_GAME_SUBJECTS_PILOT.json", "as_of");
const trivia = await readSource("SHK_TRIVIA_QUESTION_BANK.json", "updated");
const pinFile = join(assets, "kjv.json");
const indexFile = join(assets, "scripture", "index.json");
const pin = JSON.parse(await readFile(pinFile, "utf8"));
const index = JSON.parse(await readFile(indexFile, "utf8"));
const manifestBytes = await readFile(join(assets, "scripture", "kjv", pin.revision, "manifest.json"));
assert.equal(hash(manifestBytes), pin.manifestSha256, "KJV manifest differs from the reviewed pin");
const manifest = JSON.parse(manifestBytes);
const lookup = createScriptureLookup(manifest, name => readFile(join(assets, name)));

async function selection(id) {
  const match = /^([0-9A-Z]{3})\.([1-9]\d*)\.([1-9]\d*)(?:-([1-9]\d*))?$/.exec(id);
  assert(match, "Invalid approved Scripture ID " + id);
  const [, book, chapter, first, last] = match;
  const start = [book, chapter, first].join(".");
  const end = [book, chapter, last ?? first].join(".");
  const reading = await lookup.getRange(start, end);
  assert(reading.ok, "Unreadable approved Scripture " + id);
  assert.equal(reading.value.length, Number(last ?? first) - Number(first) + 1, "Incomplete selection " + id);
  assert(reading.value.every(({ verse }, i) => verse.label === String(Number(first) + i) && verse.text.trim()),
    "Unreadable or mismatched address " + id);
  const name = manifest.books[book].name.replace(/^Psalms$/, "Psalm");
  return { reference: name + " " + chapter + ":" + first + (last ? "–" + last : ""),
    text: reading.value.map(row => row.verse.text).join(" ") };
}

const referenceIds = key.data.entries.filter(entry => entry.active === true).map(entry => entry.reference_id);
assert(referenceIds.length && new Set(referenceIds).size === referenceIds.length, "Key Scripture must have unique active IDs");
const catalog = new Map(await Promise.all(referenceIds.map(async id => [id, await selection(id)])));
const versesByDate = {};
for (const [date, { rotation }] of Object.entries(daily.data.days)) {
  if (!rotation?.length) continue;
  const id = rotation[0];
  const dateId = /^(\d{2})-(\d{2})$/.exec(date);
  assert(dateId && id.split(".").slice(1).join(".") === Number(dateId[1]) + "." + Number(dateId[2]),
    "Invalid approved Daily Verse for " + date);
  assert(catalog.has(id), "Daily choice is outside active Key Scripture " + id);
  versesByDate[date] = { id, reference: catalog.get(id).reference };
}
const selections = {
  metadata: metadata({ keyScripture: key.source, dailyVerse: daily.source }),
  versesByDate, referenceIds, references: referenceIds.map(id => catalog.get(id).reference),
};
const subjectId = reference => reference.replace(" ", ".").replace(":", ".");
const roster = subjects.data.subjects.map(({
  id, name, category, qualifier, playable_spelling, aliases, identity_refs, gender, verse_frequency, bibledata,
}) => ({
  id, name, category, ...(qualifier ? { qualifier } : {}), playableSpelling: playable_spelling,
  references: identity_refs.map(subjectId),
  aliases: aliases.map(({ value, refs, edition }) => ({
    value, references: refs.map(subjectId), ...(edition ? { edition } : {}),
  })),
  ...(gender ? { gender: { value: gender.value, references: gender.refs.map(subjectId) } } : {}),
  ...(verse_frequency ? {
    verseFrequency: {
      count: verse_frequency.count, metric: verse_frequency.metric, source: verse_frequency.source,
      ...(bibledata?.person_id ? { sourcePersonId: bibledata.person_id } : {}),
    },
  } : {}),
}));
assert(roster.length && new Set(roster.map(row => row.id)).size === roster.length, "Duplicate or empty subject roster");
for (const row of roster) {
  assert([row.id, row.name, row.category, row.playableSpelling].every(value => typeof value === "string" && value.trim()),
    "Invalid subject label");
  assert(row.aliases.every(alias => typeof alias.value === "string" && alias.value.trim()), "Invalid subject alias");
  if (row.gender) assert(["male", "female"].includes(row.gender.value), "Invalid gender for " + row.id);
  if (row.verseFrequency) {
    const { count, metric, source, sourcePersonId } = row.verseFrequency;
    assert(Number.isSafeInteger(count) && count > 0, "Invalid verse count for " + row.id);
    assert.equal(metric, "distinct-verse-references");
    assert.equal(source, "BibleData");
    assert(sourcePersonId, "Missing BibleData identity for " + row.id);
  }
}
const subjectReferences = [...new Set(roster.flatMap(row => [
  ...row.references,
  ...row.aliases.flatMap(alias => alias.references),
  ...(row.gender?.references ?? []),
]))];
// Check evidence in the private master without exporting role labels or citations.
for (const { id, roles } of subjects.data.subjects) {
  if (!roles?.length) continue;
  assert(roles.every(role => role.value?.trim() && role.refs.length), "Missing role label or evidence for " + id);
  assert(roles.filter(role => role.primary).length <= 1, "Multiple primary roles for " + id);
  for (const role of roles) subjectReferences.push(...role.refs.map(subjectId));
}
await Promise.all(subjectReferences.map(selection));
const bibleData = subjects.data.sources.BibleData;
const subjectExport = {
  metadata: metadata({ gameSubjects: subjects.source }),
  status: "pilot",
  attribution: {
    BibleData: {
      credit: bibleData.credit, doi: bibleData.doi, license: bibleData.license,
      licenseUrl: bibleData.license_url, people: bibleData.people, labels: bibleData.labels,
      personVerses: bibleData.person_verses, personVersesSha256: bibleData.person_verses_sha256,
      adaptation: bibleData.adaptation,
    },
  },
  subjects: roster,
};

const recipes = trivia.data.templates;
const title = row => row.blank ?? row.source.replace(/ \d+:\d+$/, "");
const templates = await Promise.all(recipes.map(async (row, position) => {
  const { text } = await selection(row.referenceId);
  const quote = text.replace(/^¶\s*/u, "");
  assert(!row.blank || quote.includes(row.blank), "Template answer is missing from " + row.referenceId);
  const label = title(row);
  const group = recipes.filter(other => Boolean(other.blank) === Boolean(row.blank)).map(title);
  const offset = group.indexOf(label);
  const choices = [...group, ...group].slice(offset, offset + Math.min(4, group.length))
    .map(value => ({ id: value, label: value }));
  assert(new Set(choices.map(choice => choice.id)).size === choices.length, "Duplicate template choice " + position);
  return {
    id: row.id, source: row.source, edition: "KJV", origin: "Template", review: "pending", choices,
    format: "Multiple choice",
    prompt: row.blank ? "Which word is missing? “" + quote.replace(row.blank, "____") + "”" :
      "Which book contains these words? “" + quote + "”",
    answers: [label], explanation: "“" + quote + "”",
  };
}));
const exception = hasTriviaException(targetVersion, trivia.source.sha256);
const ai = trivia.data.ai.filter(row => deploymentTarget === "staging" || row.review === "approved" || exception).map(row => {
  const { id, format, prompt, choices, answers, explanation, source, edition, origin, review } = row;
  assert.equal(origin, "AI");
  assert(["approved", "pending"].includes(review), "Invalid AI review state " + id);
  const exportedChoices = choices.map(choice => ({ id: choice.id, label: choice.label,
    ...(choice.aliases ? { aliases: [...choice.aliases] } : {}) }));
  assert(answers.length && answers.every(answer => exportedChoices.some(choice => choice.id === answer)),
    "Invalid Trivia answer " + id);
  return { id, format, prompt, choices: exportedChoices, answers, explanation, source, edition, origin, review };
});
assert.equal(new Set([...templates, ...ai].map(row => row.id)).size, templates.length + ai.length, "Duplicate Trivia IDs");
const triviaExport = { metadata: metadata({ trivia: trivia.source }), templates, ai };
if (deploymentTarget === "production" && usesPinnedTrivia(targetVersion)) {
  checkReleaseTrivia(triviaExport, await readFile(join(assets, "games/trivia-extra.v1.json")));
}

const curatedFolder = join(assets, "scripture", "curated");
await mkdir(curatedFolder, { recursive: true });
const selectionsJson = json(selections);
const selectionsPin = { path: index.selections.path, sha256: hash(selectionsJson) };
await writeFile(join(assets, selectionsPin.path), selectionsJson);
await writeFile(pinFile, json({ ...pin, selectionsSha256: selectionsPin.sha256 }));
const payload = { editions: index.editions, selections: selectionsPin };
await writeFile(indexFile, json({ format: index.format, revision: "v1-" + hash(JSON.stringify(payload)).slice(0, 24), ...payload }));
await writeFile(join(curatedFolder, "subjects.v1.json"), json(subjectExport));
await writeFile(join(curatedFolder, "trivia.v1.json"), json(triviaExport));
console.log(JSON.stringify({ buildVersion, targetVersion, deploymentTarget, exportedAt,
  key: referenceIds.length, daily: Object.keys(versesByDate).length, subjects: roster.length,
  templates: templates.length, ai: ai.length }));
