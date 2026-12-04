import { readSkillAsset, skillFiles } from "@/lib/skill-content";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return skillFiles().map((file) => ({ path: file.split("/") }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  const type = path.endsWith(".json") ? "application/json" : path.endsWith(".md") ? "text/markdown" : "text/plain";
  return new Response(readSkillAsset(path), { headers: { "Content-Type": `${type}; charset=utf-8` } });
}
