import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const aip = join(root, "..");

const countries = join(aip, "skills", "agentic-insurance-protocol", "references", "countries");
const files = readdirSync(countries, { recursive: true, encoding: "utf8" })
  .filter((path) => path.endsWith(".md"))
  .sort();
const entries = files.map((path) => `  ${JSON.stringify(path)}: ${JSON.stringify(readFileSync(join(countries, path), "utf8"))},`);

writeFileSync(
  join(root, "src", "generated", "rules-files.ts"),
  `export const RULES_FILES: Record<string, string> = {\n${entries.join("\n")}\n};\n`,
);

const skill = join(aip, "skills", "agentic-insurance-protocol");
const skillFiles = readdirSync(skill, { recursive: true, encoding: "utf8" })
  .filter((path) => path.endsWith(".md") && !path.startsWith("evals"))
  .sort();
const skillEntries = skillFiles.map((path) => `  ${JSON.stringify(path)}: ${JSON.stringify(readFileSync(join(skill, path), "utf8"))},`);

writeFileSync(
  join(root, "src", "generated", "skill-files.ts"),
  `export const SKILL_FILES: Record<string, string> = {\n${skillEntries.join("\n")}\n};\n`,
);

mkdirSync(join(root, "public", "fonts"), { recursive: true });
copyFileSync(join(aip, "website", "public", "aip-mark.svg"), join(root, "public", "aip-mark.svg"));
copyFileSync(join(aip, "website", "app", "tokens.css"), join(root, "public", "tokens.css"));
for (const font of ["IBMPlexSans-Variable.woff2", "IBMPlexMono-Regular.woff2"]) {
  copyFileSync(join(aip, "website", "app", "fonts", font), join(root, "public", "fonts", font));
}
const touchIcon = readFileSync(join(aip, "website", "app", "apple-icon.png"));
writeFileSync(join(root, "public", "apple-touch-icon.png"), touchIcon);

const header = Buffer.alloc(6);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
const entry = Buffer.alloc(16);
entry.writeUInt8(touchIcon.readUInt32BE(16) % 256, 0);
entry.writeUInt8(touchIcon.readUInt32BE(20) % 256, 1);
entry.writeUInt16LE(1, 4);
entry.writeUInt16LE(32, 6);
entry.writeUInt32LE(touchIcon.length, 8);
entry.writeUInt32LE(header.length + entry.length, 12);
writeFileSync(join(root, "public", "favicon.ico"), Buffer.concat([header, entry, touchIcon]));

console.log(`registry: ${files.length} rules files, ${skillFiles.length} files of the skill, and the mark`);
