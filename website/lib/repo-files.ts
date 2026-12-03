import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const REPO_ROOT = existsSync(join(process.cwd(), "spec")) ? process.cwd() : join(process.cwd(), "..");

export function readRepoFile(path: string): string {
  return readFileSync(join(REPO_ROOT, path), "utf8");
}

export function readRepoJson<T>(path: string): T {
  return JSON.parse(readRepoFile(path)) as T;
}
