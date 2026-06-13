// Rasterize extension/icons/icon.svg into the PNG sizes Chrome needs.
// Run: node scripts/gen-icons.mjs
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const svg = readFileSync(join(root, "extension/icons/icon.svg"));
const sizes = [16, 48, 128];

for (const size of sizes) {
  const out = join(root, `extension/icons/icon-${size}.png`);
  await sharp(svg, { density: 384 })
    .resize(size, size, { fit: "contain" })
    .png()
    .toFile(out);
  console.log(`wrote icon-${size}.png`);
}
