import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { BespokeReferenceImage, BespokeRequest } from "@/types/bespoke";
import type { FileStorage, RequestRepository, StoredFile } from "./types";

/**
 * DEVELOPMENT-ONLY persistence: JSON file + files on local disk under ./.data
 * (git-ignored). `getServices()` refuses to use this in production — it is not
 * durable, not concurrent-safe, and not a real integration.
 */
const root = path.join(process.cwd(), ".data", "bespoke");
const requestsFile = path.join(root, "requests.json");

interface Row {
  request: BespokeRequest;
  images: BespokeReferenceImage[];
}

async function readRows(): Promise<Row[]> {
  try {
    return JSON.parse(await readFile(requestsFile, "utf8")) as Row[];
  } catch {
    return [];
  }
}

export class DevFileRepository implements RequestRepository {
  async create(request: BespokeRequest, images: BespokeReferenceImage[]) {
    await mkdir(root, { recursive: true });
    const rows = await readRows();
    rows.push({ request, images });
    await writeFile(requestsFile, JSON.stringify(rows, null, 2), "utf8");
  }
}

export class DevFileStorage implements FileStorage {
  async put({ key, body }: { key: string; body: Uint8Array; contentType: string }): Promise<StoredFile> {
    // Keys are server-generated (uuid/uuid.ext) — still guard against traversal.
    const target = path.join(root, "uploads", key);
    if (!target.startsWith(path.join(root, "uploads") + path.sep)) throw new Error("Invalid storage key");
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, body);
    return { url: `dev-fs://${key}` };
  }

  async remove(keys: string[]) {
    await Promise.all(keys.map((k) => rm(path.join(root, "uploads", k), { force: true })));
  }
}
