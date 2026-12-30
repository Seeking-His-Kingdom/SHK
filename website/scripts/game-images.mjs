import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath, URL } from "node:url";
import { join } from "node:path";

export const gameInput = fileURLToPath(new URL("../staging-assets/games/", import.meta.url));

// Only the illustrations are served as files. The seven play catalogs are
// imported by their individual games and never copied as a directory.
export async function gameImages() {
  const { faces } = JSON.parse(await readFile(join(gameInput, "memory.v1.json"), "utf8"));
  const paths = new Set(faces.map(face => face.image));
  assert.equal(paths.size, 144, "Expected the reviewed Satchel and Shuffle pictures");
  const images = new Map();
  for (const path of [...paths].sort()) {
    assert.match(path, /^(satchel|shuffle)\/[a-z0-9-]+\.webp$/u);
    const bytes = await readFile(join(gameInput, path));
    assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
    images.set("game-art/" + path, createHash("sha256").update(bytes).digest("hex"));
  }
  return images;
}
