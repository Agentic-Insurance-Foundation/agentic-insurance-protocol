import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = join(import.meta.dirname, "..");
const aip = join(root, "..");

const source = join(aip, "skills", "agentic-insurance-protocol");
const copy = join(root, "skill");
const files = readdirSync(source, { recursive: true, encoding: "utf8" })
  .filter((path) => path.endsWith(".md") && !path.startsWith("evals"))
  .sort();
rmSync(copy, { recursive: true, force: true });
for (const path of files) {
  mkdirSync(dirname(join(copy, path)), { recursive: true });
  copyFileSync(join(source, path), join(copy, path));
}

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

console.log(`registry: ${files.length} files of the skill in skill/, and the mark`);
