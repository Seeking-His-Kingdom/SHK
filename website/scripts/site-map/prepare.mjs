import console from "node:console";

import { randomUUID } from "node:crypto";
import { readFile, realpath, rename, unlink, writeFile } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, relative, sep } from "node:path";
import { fileURLToPath, URL } from "node:url";
import process from "node:process";
import { generate, masterSchemaDigest, readingMarker, renderReading } from "./master.mjs";
import { encode, sha256, validateSnapshot, versions } from "./model.mjs";
import { actualRoutes } from "./routes.mjs";
import { planningFiles, planningMarker } from "./planning.mjs";
import { privateOutput, readPrivate, replacePrivate } from "./private-output.mjs";

const repository = await realpath(fileURLToPath(new URL("../../../", import.meta.url)));
const snapshotPath = fileURLToPath(new URL("../../app/shared/site-map/current.json", import.meta.url));

function outside(path) {
  const rel = relative(repository, path);
  return rel === ".." || rel.startsWith(".." + sep) || isAbsolute(rel);
}

async function readOptional(path) {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function replaceIfChanged(path, next, previous) {
  if (next === previous) return;
  const temporary = join(dirname(path), "." + basename(path) + "." + randomUUID());
  try {
    await writeFile(temporary, next, { encoding: "utf8", flag: "wx" });
    if (await readOptional(path) !== previous) throw new Error("Site map output changed during generation");
    await rename(temporary, path);
  } finally {
    await unlink(temporary).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
  }
}

async function prepare() {
  const routes = await actualRoutes();
  const master = process.env.SHK_MASTER_SITE_MAP;
  if (master === undefined) {
    if (process.argv.includes("--fresh") || process.env.SHK_CURRENT_SITE_MAP !== undefined) {
      throw new Error("SHK_MASTER_SITE_MAP is required for a fresh site map or a private reading view");
    }
    const bytes = await readFile(snapshotPath, "utf8");
    const snapshot = validateSnapshot(JSON.parse(bytes), routes);
    if (bytes !== encode(snapshot)) throw new Error("Portable site map is not in deterministic generated form");
    console.log("Site map: portable snapshot validated against React routes. Live Master freshness is unverified.");
    return;
  }

  if (!isAbsolute(master)) throw new Error("SHK_MASTER_SITE_MAP must be an absolute private file path");
  const masterPath = await realpath(master);
  const schemaPath = await realpath(join(dirname(masterPath), `SHK_SITE_MAP_SCHEMA_v${versions.schema}.json`));
  if (!outside(masterPath) || !outside(schemaPath)) throw new Error("Master and schema must be outside the checkout");
  const schemaBytes = await readFile(schemaPath);
  if (sha256(schemaBytes) !== masterSchemaDigest) throw new Error("Private Master schema does not match the supported revision");
  const masterBytes = await readFile(masterPath);
  const generated = generate(masterBytes, JSON.parse(schemaBytes), routes);

  const configuredOutput = process.env.SHK_CURRENT_SITE_MAP;
  if (configuredOutput !== undefined && !isAbsolute(configuredOutput)) {
    throw new Error("SHK_CURRENT_SITE_MAP must be an absolute private file path");
  }
  const output = await privateOutput(configuredOutput, sha256(masterPath).slice(0, 16));
  const destination = join(await realpath(dirname(output)), basename(output));
  if (!outside(destination) || destination === masterPath || destination === schemaPath) {
    throw new Error("The reading view must be a separate private file outside the checkout");
  }
  const priorView = await readPrivate(output);
  if (priorView !== null && !priorView.startsWith(readingMarker + "\n")) {
    throw new Error("The reading view destination contains unrelated data");
  }
  const plans = [];
  if (process.argv.includes("--fresh")) {
    for (const file of planningFiles(generated)) {
      const path = join(dirname(destination), file.name);
      if ([destination, masterPath, schemaPath].some(input => relative(path, input) === "")) {
        throw new Error("Private Site Map paths must be distinct");
      }
      const previous = await readPrivate(path);
      if (previous !== null && !previous.startsWith(planningMarker(file.name) + "\n")) {
        throw new Error("Planning output destination contains unrelated data");
      }
      plans.push({ path, previous, text: file.text });
    }
  }
  const priorSnapshot = await readOptional(snapshotPath);
  const view = renderReading(generated);
  const snapshot = encode(generated.snapshot);
  if (sha256(await readFile(masterPath)) !== generated.snapshot.source_sha256 ||
      sha256(await readFile(schemaPath)) !== masterSchemaDigest) {
    throw new Error("Private source changed during generation");
  }
  for (const file of plans) await replacePrivate(file.path, file.text, file.previous);
  await replacePrivate(output, view, priorView);
  await replaceIfChanged(snapshotPath, snapshot, priorSnapshot);
  console.log("Site map: fresh Master and React routes validated. Private reading view and portable snapshot are ready.");
}

try {
  await prepare();
} catch (error) {
  const message = error.code ? "a configured input or output is inaccessible (" + error.code + ")" : error.message;
  console.error("Site map preparation failed: " + message);
  process.exitCode = 1;
}
