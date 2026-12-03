import { readRepoFile } from "@/lib/repo-files";

export const dynamic = "force-static";

export function GET() {
  return new Response(readRepoFile("spec/tools.json"), { headers: { "Content-Type": "application/json" } });
}
