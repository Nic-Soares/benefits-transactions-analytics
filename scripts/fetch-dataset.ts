// Downloads the dataset release pinned in dataset.version into data/.
//
// The files are assets of a corporate-benefits-transactions GitHub release
// (docs/data-contract.md): public, so no login is needed. Each file is
// checked against the SHA-256 digest GitHub publishes for it, and files
// already in data/ with the right digest are kept, so a second run only
// downloads what is missing or changed. Runs on macOS, Linux and Windows
// (Power BI reads the same folder).
//
// GITHUB_TOKEN, when set (as in CI), only raises the API rate limit.

import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import {
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream } from "node:stream/web";

const REPOSITORY = "Nic-Soares/corporate-benefits-transactions";
const DATA_DIR = "data";
// Written last: data/ holds a complete download of this tag
const MARKER = join(DATA_DIR, ".dataset-version");
const KEEP = new Set([".gitkeep", ".dataset-version"]);

interface Asset {
  name: string;
  size: number;
  digest: string | null;
  browser_download_url: string;
}

async function pinnedTag(): Promise<string> {
  const tag = (await readFile("dataset.version", "utf8")).trim();
  if (!/^v\d+\.\d+\.\d+$/.test(tag)) {
    throw new Error(`dataset.version must hold a tag vX.Y.Z, not "${tag}"`);
  }
  return tag;
}

async function releaseAssets(tag: string): Promise<Asset[]> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const url = `https://api.github.com/repos/${REPOSITORY}/releases/tags/${tag}`;
  const response = await fetch(url, { headers });
  if (!response.ok) {
    throw new Error(`${url}: ${response.status} ${response.statusText}`);
  }
  const release = (await response.json()) as { assets: Asset[] };
  if (release.assets.length === 0) {
    throw new Error(`Release ${tag} of ${REPOSITORY} has no files attached`);
  }
  return release.assets;
}

function expectedHash(asset: Asset): string {
  const [algorithm, hash] = asset.digest?.split(":") ?? [];
  if (algorithm !== "sha256" || !hash) {
    throw new Error(`${asset.name}: the release publishes no SHA-256 digest`);
  }
  return hash;
}

async function fileHash(path: string): Promise<string | null> {
  try {
    const hash = createHash("sha256");
    await pipeline(createReadStream(path), hash);
    return hash.digest("hex");
  } catch {
    return null;
  }
}

async function download(asset: Asset, hash: string): Promise<void> {
  const target = join(DATA_DIR, asset.name);
  const partial = `${target}.partial`;
  const response = await fetch(asset.browser_download_url);
  if (!response.ok || !response.body) {
    throw new Error(`${asset.name}: ${response.status} ${response.statusText}`);
  }
  const digest = createHash("sha256");
  const tee = new Transform({
    transform(chunk, _encoding, callback) {
      digest.update(chunk);
      callback(null, chunk);
    },
  });
  await pipeline(
    Readable.fromWeb(response.body as ReadableStream),
    tee,
    createWriteStream(partial),
  );
  const actual = digest.digest("hex");
  if (actual !== hash) {
    await rm(partial, { force: true });
    throw new Error(`${asset.name}: SHA-256 ${actual}, expected ${hash}`);
  }
  await rename(partial, target);
}

// Files of another dataset version, or left by an interrupted run
async function removeStale(names: Set<string>): Promise<void> {
  for (const entry of await readdir(DATA_DIR)) {
    if (!KEEP.has(entry) && !names.has(entry)) {
      await rm(join(DATA_DIR, entry), { recursive: true, force: true });
      console.log(`removed  ${entry}`);
    }
  }
}

function megabytes(bytes: number): string {
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

async function main(): Promise<void> {
  const tag = await pinnedTag();
  await mkdir(DATA_DIR, { recursive: true });
  const assets = await releaseAssets(tag);
  await rm(MARKER, { force: true });
  await removeStale(new Set(assets.map((asset) => asset.name)));

  for (const asset of assets) {
    const hash = expectedHash(asset);
    const path = join(DATA_DIR, asset.name);
    const present = await stat(path).catch(() => null);
    if (present?.size === asset.size && (await fileHash(path)) === hash) {
      console.log(`ok       ${asset.name}`);
      continue;
    }
    console.log(`download ${asset.name} (${megabytes(asset.size)})`);
    await download(asset, hash);
  }

  const total = assets.reduce((sum, asset) => sum + asset.size, 0);
  await writeFile(MARKER, `${tag}\n`);
  console.log(
    `${REPOSITORY} ${tag}: ${assets.length} files, ${megabytes(total)} in ${DATA_DIR}/`,
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
