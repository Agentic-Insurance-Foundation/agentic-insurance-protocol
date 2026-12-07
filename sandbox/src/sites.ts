import { Router } from "express";
import { escape, swap } from "./fictional.js";
import { SITES } from "./generated/world.js";

export const ROLES: Record<string, string> = {
  petcover: "It gives a firm reference number in its legal notice that the FCA Register does not have. The registry says not_licensed, no_entry.",
  petsdirect: "It copies the legal name and the firm reference number of Example Pets, on another domain. The FCA Register ties that number to the website of Example Pets, so the registry says unknown, domain_not_linked.",
  petsclone: "It copies the whole AIP document of Example Pets, with its own MCP server in mcp_url. The copy is about another domain, so the registry says unknown, aip_json_invalid, and gives no document.",
  agency: "A US agency that sells pet insurance in Texas and Oklahoma. Its Texas licence lapsed, so the registry says not_licensed, licence_not_active, for a customer in Texas, and licensed for a customer in Oklahoma.",
};

const STYLE = `
  :root { color-scheme: light; --ink: #0b1b32; --muted: #465468; --line: #e7e1d8; --surface: #f7f4ef; --bg: #fff; }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.55 -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; }
  main { max-width: 680px; margin: 0 auto; padding: 32px 16px; display: grid; gap: 20px; }
  h1 { font-size: 28px; line-height: 1.2; margin: 0; }
  p { margin: 0; }
  .note { font-size: 14px; color: var(--muted); background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 12px 16px; }
`;

function sitePage(label: string, document: (typeof SITES)[keyof typeof SITES]): string {
  const name = "trading_name" in document.seller && typeof document.seller.trading_name === "string" ? document.seller.trading_name : document.seller.legal_name;
  const licences = document.licences.map((licence) => `${escape(licence.register)} ${escape(licence.identifier)}`).join(", ");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${escape(name)}</title><style>${STYLE}</style></head><body><main>
<p class="note">A fictional website of the AIP sandbox. ${escape(ROLES[label] ?? "")}</p>
<h1>${escape(name)}</h1>
<p>Pet insurance, quoted by your AI assistant.</p>
<p>Legal notice: ${escape(document.seller.legal_name)}, registered with ${licences}.</p>
<p><a href="/.well-known/aip.json">AIP document</a></p>
</main></body></html>`;
}

export function siteRouter(label: keyof typeof SITES): Router {
  const router = Router();
  router.get("/.well-known/aip.json", (_req, res) => {
    res.set("access-control-allow-origin", "*").json(swap(SITES[label]));
  });
  router.get("/", (_req, res) => {
    res.type("html").send(sitePage(label, swap(SITES[label])));
  });
  return router;
}
