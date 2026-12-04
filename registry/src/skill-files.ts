import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const SKILL_DIR = join(import.meta.dirname, "..", "skill");
const COUNTRIES = "references/countries/";

export const SKILL_FILES: Record<string, string> = Object.fromEntries(
  readdirSync(SKILL_DIR, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(".md"))
    .map((path) => path.split("\\").join("/"))
    .sort()
    .map((path) => [path, readFileSync(join(SKILL_DIR, path), "utf8")]),
);

export const RULES_FILES: Record<string, string> = Object.fromEntries(
  Object.entries(SKILL_FILES)
    .filter(([path]) => path.startsWith(COUNTRIES))
    .map(([path, text]) => [path.slice(COUNTRIES.length), text]),
);
