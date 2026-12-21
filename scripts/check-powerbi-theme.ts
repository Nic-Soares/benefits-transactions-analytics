// Validates powerbi/theme.json against Microsoft's published report theme
// schema (ADR-003). The schema is pinned to a commit and checked by SHA-256;
// it is downloaded once into node_modules/.cache, not versioned here.
// To move to a newer schema, change the three constants together
// (docs/runbooks/dependency-upgrades.md).

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { Ajv } from "ajv";

const SCHEMA_VERSION = "2.160";
const SCHEMA_URL =
  "https://raw.githubusercontent.com/microsoft/powerbi-desktop-samples/5b70f4219e748558394ecec59ba08c8fdd05e964/Report%20Theme%20JSON%20Schema/reportThemeSchema-2.160.json";
const SCHEMA_SHA256 =
  "95d0e1e3d7db5e461feceb1d0a3410f57f69a60e6a40e687ee05d6ba2002e1c0";
const CACHE = `node_modules/.cache/powerbi-theme-schema-${SCHEMA_VERSION}.json`;
const THEME = "powerbi/theme.json";

const sha256 = (text: string) =>
  createHash("sha256").update(text).digest("hex");

async function schemaText(): Promise<string> {
  const cached = await readFile(CACHE, "utf8").catch(() => null);
  if (cached !== null && sha256(cached) === SCHEMA_SHA256) return cached;
  const response = await fetch(SCHEMA_URL);
  if (!response.ok) {
    throw new Error(`${SCHEMA_URL}: ${response.status} ${response.statusText}`);
  }
  const text = await response.text();
  if (sha256(text) !== SCHEMA_SHA256) {
    throw new Error(
      `Power BI theme schema ${SCHEMA_VERSION}: SHA-256 mismatch`,
    );
  }
  await mkdir(dirname(CACHE), { recursive: true });
  await writeFile(CACHE, text);
  return text;
}

async function main(): Promise<void> {
  const schema = JSON.parse(await schemaText());
  const theme = JSON.parse(await readFile(THEME, "utf8"));
  // validateSchema off: the published schema repeats items in some enums,
  // which strict JSON Schema forbids but which doesn't change what it accepts
  const ajv = new Ajv({
    allErrors: true,
    strict: false,
    validateSchema: false,
  });
  const valid = ajv.validate(schema, theme);
  if (!valid) {
    for (const error of ajv.errors ?? []) {
      console.error(`${error.instancePath || "/"} ${error.message}`);
    }
    throw new Error(`${THEME} does not match schema ${SCHEMA_VERSION}`);
  }
  console.log(`${THEME} matches the Power BI theme schema ${SCHEMA_VERSION}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
