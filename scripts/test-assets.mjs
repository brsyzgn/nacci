import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { MANIFEST_PATH, missingReferences, publicAssets, referencedAssets } from "./asset-integrity.mjs";

test("every asset the site references exists, with the exact filename case", async () => {
  const refs = await referencedAssets();
  assert.ok(refs.length > 40, `expected the catalogue of gem, coin, metal and photograph paths, got ${refs.length}`);
  const missing = await missingReferences(refs);
  assert.deepEqual(missing, [], missing.map((m) => `${m.path} (${m.reason})`).join("\n"));
});

test("public media matches the committed manifest (no silent add, delete or edit)", async () => {
  const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
  const disk = await publicAssets();
  const byPath = new Map(disk.map((row) => [row.path, row]));
  const expected = new Map(manifest.files.map((row) => [row.path, row]));

  const missing = [...expected.keys()].filter((p) => !byPath.has(p));
  const extra = [...byPath.keys()].filter((p) => !expected.has(p));
  const changed = [...expected.keys()].filter((p) => {
    const a = expected.get(p);
    const b = byPath.get(p);
    return b && (a.sha256 !== b.sha256 || a.bytes !== b.bytes);
  });

  assert.deepEqual(missing, [], `deleted:\n${missing.join("\n")}`);
  assert.deepEqual(extra, [], `unlisted:\n${extra.join("\n")}\nUpdate the manifest only after reviewing the new file.`);
  assert.deepEqual(changed, [], `content changed:\n${changed.join("\n")}`);
});
