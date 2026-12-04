import { existsSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT, readRepoFile, readRepoJson } from "@/website/lib/repo-files";

const SKILL_DIR = "skills/agentic-insurance-protocol";
const COUNTRIES_DIR = `${SKILL_DIR}/references/countries`;
export const SPEC_FILES: Record<string, string> = { AIP: "docs/0.1/spec.mdx", Registry: "docs/0.1/registry.mdx" };

const EVALS_FILE_PATH = `${SKILL_DIR}/evals/evals.json`;

export interface EvalCase {
  id: number;
  name: string;
  country: string;
  risk: string;
  rules: string[];
  setup: string;
  prompt: string;
  expected_output: string;
  files: string[];
  assertions: string[];
}

export function evalFile(): { skill_name: string; evals: EvalCase[] } {
  return readRepoJson(EVALS_FILE_PATH);
}

export function evalCases(): EvalCase[] {
  return evalFile().evals;
}

export function sectionItems(markdown: string, heading: string): string[] | null {
  const section = markdown.split(/^## /m).find((part) => part.startsWith(`${heading}\n`));
  return section ? section.split("\n").filter((line) => /^(\d+\.|-) /.test(line)) : null;
}

export function countryRuleName(file: string, heading: string, number: number): string {
  return `${file}: ${heading}, ${number}`;
}

export function ruleExists(rule: string): boolean {
  const spec = /^(AIP|Registry) (\d+(?:\.\d+)?)$/.exec(rule);
  if (spec?.[1] && spec[2]) {
    const text = readRepoFile(SPEC_FILES[spec[1]] ?? "");
    return new RegExp(`^#{2,3} ${spec[2].replace(".", "\\.")}\\.? `, "m").test(text);
  }
  const item = /^([a-z0-9/._-]+\.md): (.+), (\d+)$/.exec(rule);
  if (!item?.[1] || !item[2] || !item[3]) return false;
  const path = item[1] === "guidelines.md" ? `${SKILL_DIR}/${item[1]}` : `${COUNTRIES_DIR}/${item[1]}`;
  if (!existsSync(join(REPO_ROOT, path))) return false;
  const items = sectionItems(readRepoFile(path), item[2]);
  const number = Number(item[3]);
  return items !== null && number >= 1 && number <= items.length;
}
