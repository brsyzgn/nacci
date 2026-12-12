// Asset integrity. The manifest is written only by `write-asset-manifest.mjs`.
// Tests compare the disk to that manifest; they never regenerate it to hide a failure.
import { createHash } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

export const MANIFEST_PATH = "qa/asset-manifest.json";
const ROOT = process.cwd();
const MEDIA = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".svg", ".gif", ".mp4", ".webm", ".glb", ".gltf", ".woff", ".woff2", ".ttf", ".otf"]);

export async function walkMedia(dir) {
  const out = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walkMedia(full)));
    else if (MEDIA.has(path.extname(entry.name).toLowerCase())) out.push(full);
  }
  return out;
}

export function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

/** Every media file under public/, relative to the repo root, sorted. */
export async function publicAssets() {
  const files = await walkMedia(path.join(ROOT, "public"));
  const rows = [];
  for (const full of files) {
    const buf = await readFile(full);
    rows.push({
      path: path.relative(ROOT, full).split(path.sep).join("/"),
      bytes: buf.byteLength,
      sha256: sha256(buf),
    });
  }
  rows.sort((a, b) => (a.path < b.path ? -1 : 1));
  return rows;
}

function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}

/** Paths the running site asks the browser to load. Missing one of these is a broken image. */
export async function referencedAssets() {
  const refs = new Set();
  const add = (rel) => refs.add(rel);

  const gems = stripComments(await readFile("data/gemstones.ts", "utf8"));
  for (const line of gems.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('g("')) continue;
    const strings = [...trimmed.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    if (!strings.length) continue;
    // id, cut, material, stone, and an optional assetId. The file name follows assetId when it is set.
    const id = strings.length > 4 ? strings[strings.length - 1] : strings[0];
    add(`public/images/gems/${id}.webp`);
    add(`public/images/gems/${id}-master.webp`);
  }

  const coin = stripComments(await readFile("components/forms/coin/visuals.ts", "utf8"));
  const groups = [
    ["SIZE_TILES", "size"],
    ["METAL_TILES", "metal"],
    ["FINISH_TILES", "finish"],
    ["ACCESSORY_TILES", "acc"],
    ["BOX_TILES", "box"],
  ];
  for (const [name, prefix] of groups) {
    const start = coin.indexOf(`export const ${name}`);
    const body = coin.slice(start, coin.indexOf("};", start));
    for (const match of body.matchAll(/^\s{2}"?([A-Za-z0-9-]+)"?\s*:/gm)) {
      add(`public/images/coin/${prefix}-${match[1]}.webp`);
    }
  }

  const metals = stripComments(await readFile("components/forms/configurator/stage/visuals.ts", "utf8"));
  const metalBody = metals.slice(metals.indexOf("export const METAL_VISUALS"), metals.indexOf("};"));
  for (const match of metalBody.matchAll(/"([a-z-]+)":/g)) add(`public/images/materials/ring-${match[1]}.webp`);

  const images = stripComments(await readFile("data/images.ts", "utf8"));
  const supplied = images.slice(images.indexOf("const supplied"), images.indexOf("]);"));
  for (const match of supplied.matchAll(/"([^"]+)"/g)) add(`public/images/${match[1]}.jpg`);

  const video = await readFile("components/leonardo/StoneVideo.tsx", "utf8");
  for (const match of video.matchAll(/"(\/(?:images|videos)\/[^"]+)"/g)) add(`public${match[1]}`);

  return [...refs].sort();
}

/** Case-sensitive existence. A different-cased neighbour is reported, because Linux will not find it. */
export async function missingReferences(refs) {
  const missing = [];
  for (const rel of refs) {
    try {
      const info = await stat(rel);
      if (!info.isFile() || info.size === 0) missing.push({ path: rel, reason: info.size === 0 ? "empty" : "not-a-file" });
    } catch {
      const dir = path.dirname(rel);
      let neighbour = null;
      try {
        const names = await readdir(dir);
        neighbour = names.find((name) => name.toLowerCase() === path.basename(rel).toLowerCase() && name !== path.basename(rel)) ?? null;
      } catch {
        neighbour = null;
      }
      missing.push({ path: rel, reason: neighbour ? `case-mismatch:${neighbour}` : "absent" });
    }
  }
  return missing;
}
