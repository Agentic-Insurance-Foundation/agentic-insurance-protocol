import { createHash } from "node:crypto";
import { SKILL_FILES } from "./generated/skill-files.js";

export const SKILLS_EXTENSION_ID = "io.modelcontextprotocol/skills";
export const SKILL_NAME = "agentic-insurance-protocol";

export function skillUri(path: string): string {
  return `skill://${SKILL_NAME}/${path}`;
}

function sha256(text: string): string {
  return `sha256:${createHash("sha256").update(text).digest("hex")}`;
}

function unquote(value: string): string {
  return value.trim().replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1");
}

export function frontMatter(markdown: string): Record<string, unknown> {
  const block = /^---\n([\s\S]*?)\n---/.exec(markdown)?.[1] ?? "";
  const result: Record<string, unknown> = {};
  let parent: Record<string, string> | undefined;
  for (const line of block.split("\n")) {
    const nested = /^ {2}([\w-]+):\s*(.*)$/.exec(line);
    if (nested && parent) {
      parent[nested[1] as string] = unquote(nested[2] ?? "");
      continue;
    }
    const top = /^([\w-]+):\s*(.*)$/.exec(line);
    if (!top) continue;
    const [, key = "", value = ""] = top;
    if (value.trim() === "") {
      parent = {};
      result[key] = parent;
    } else {
      parent = undefined;
      result[key] = unquote(value);
    }
  }
  return result;
}

export interface SkillResource {
  uri: string;
  digest: string;
  size: number;
  mediaType: string;
}

export interface Skill {
  uri: string;
  name: string;
  description: string;
  version?: string;
  frontmatter: Record<string, unknown>;
  resources: SkillResource[];
  size: number;
  digest: string;
}

export const SKILL_RESOURCES: (SkillResource & { path: string; text: string })[] = Object.entries(SKILL_FILES)
  .sort(([a], [b]) => (a === "SKILL.md" ? -1 : b === "SKILL.md" ? 1 : a.localeCompare(b)))
  .map(([path, text]) => ({ path, text, uri: skillUri(path), digest: sha256(text), size: Buffer.byteLength(text), mediaType: "text/markdown" }));

function buildSkill(): Skill {
  const frontmatter = frontMatter(SKILL_FILES["SKILL.md"] ?? "");
  const metadata = frontmatter.metadata as Record<string, string> | undefined;
  const body = {
    uri: skillUri("SKILL.md"),
    name: String(frontmatter.name ?? SKILL_NAME),
    description: String(frontmatter.description ?? ""),
    ...(metadata?.version ? { version: metadata.version } : {}),
    frontmatter,
    resources: SKILL_RESOURCES.map(({ uri, digest, size, mediaType }) => ({ uri, digest, size, mediaType })),
    size: SKILL_RESOURCES.reduce((total, resource) => total + resource.size, 0),
  };
  return { ...body, digest: sha256(JSON.stringify(body)) };
}

export const SKILL: Skill = buildSkill();
