// Static gallery derivatives only. The studio and file exports always load
// the untouched source PNG, including when a completed page is reopened.
import { fileURLToPath, URL } from "node:url";
import sharp from "sharp";
import { cainPictures } from "../app/games/cainArt.ts";

for (const picture of cainPictures) {
  const scene=await picture.load();
  const {original,thumbnail}=scene.engraving;
  const output=fileURLToPath(new URL(thumbnail));
  if (!output.endsWith(".webp")) throw Error("Expected a gallery thumbnail");
  await sharp(fileURLToPath(new URL(original))).resize(640,640).webp({quality:91}).toFile(output);
}
