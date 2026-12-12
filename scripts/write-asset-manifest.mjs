// Writes qa/asset-manifest.json. Run this only after a deliberate, reviewed asset change.
// The test suite never calls it.
import { mkdir, writeFile } from "node:fs/promises";
import { MANIFEST_PATH, publicAssets } from "./asset-integrity.mjs";

const files = await publicAssets();
await mkdir("qa", { recursive: true });
const manifest = {
  description: "SHA-256 of every media file under public/. Tests fail when this drifts. Do not regenerate it to silence a failure.",
  files,
};
await writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`wrote ${files.length} assets to ${MANIFEST_PATH}`);
