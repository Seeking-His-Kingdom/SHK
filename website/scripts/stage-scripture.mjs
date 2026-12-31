import { gameImages, gameInput } from "./game-images.mjs";
import { constants } from "node:fs";
import { copyFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import process from "node:process";
import { fileURLToPath, URL } from "node:url";
import { join } from "node:path";
import { buildKjvSearchCorpus, kjvSearchSource } from "./kjv-search-corpus.ts";
import { prepareScriptureAttributions } from "./scripture-attributions.mjs";

async function stageGameImages() {
  const pictures = await gameImages();
  const assets = fileURLToPath(new URL("../.cloudflare/output/v1/workers/default/assets/", import.meta.url));
  for (const path of pictures.keys()) {
    const source = join(gameInput, path.slice("game-art/".length));
    const target = join(assets, path);
    await mkdir(join(target, ".."), { recursive: true });
    await copyFile(source, target, constants.COPYFILE_EXCL);
  }
}

async function collect(input, output) {
  await mkdir(output);
  const files = [];
  const nested = [];
  for (const entry of await readdir(input, { withFileTypes: true })) {
    const source = join(input, entry.name);
    const destination = join(output, entry.name);
    if (entry.isDirectory()) nested.push(collect(source, destination));
    else if (entry.isFile()) files.push([source, destination]);
    else throw new Error("Unexpected Scripture input: " + source);
  }
  return files.concat((await Promise.all(nested)).flat());
}

if (["staging", "production"].includes(process.env.SHK_DEPLOY_TARGET)) {
  await stageGameImages();
  await prepareScriptureAttributions();
  const assets = fileURLToPath(new URL("../staging-assets/", import.meta.url));
  const artifact = fileURLToPath(new URL("../.cloudflare/output/v1/workers/default/assets/", import.meta.url));
  const files = await collect(join(assets, "scripture"), join(artifact, "scripture"));
  for (let start = 0; start < files.length; start += 96) {
    await Promise.all(files.slice(start, start + 96).map(([source, target]) => copyFile(source, target, constants.COPYFILE_EXCL)));
  }
  const readAsset = (name) => readFile(join(assets, name));
  const release = JSON.parse((await readAsset("scripture/index.json")).toString("utf8"));
  const { pin, path } = kjvSearchSource(release);
  await writeFile(join(artifact, path), await buildKjvSearchCorpus(pin, readAsset), { flag: "wx" });
}
