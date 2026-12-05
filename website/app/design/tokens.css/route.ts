import { readRepoFile } from "@/lib/repo-files";

export const dynamic = "force-static";

export function GET() {
  return new Response(readRepoFile("website/app/design/reference-tokens.css"), {
    headers: {
      "Content-Type": "text/css; charset=utf-8",
      "Content-Disposition": 'attachment; filename="aip-tokens.css"',
    },
  });
}
