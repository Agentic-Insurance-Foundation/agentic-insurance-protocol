import { Router } from "express";
import { escape, origin, swap } from "./fictional.js";
import { ENTRIES } from "./generated/world.js";

interface Register {
  name: string;
  country: string;
  regulator: string;
  identifier: string;
  real: string;
}

export const REGISTERS: Record<string, Register> = {
  orias: { name: "ORIAS", country: "France", regulator: "ACPR", identifier: "ORIAS number", real: "https://www.orias.fr/" },
  regafi: { name: "REGAFI", country: "France", regulator: "ACPR", identifier: "LEI", real: "https://www.regafi.fr/" },
  nipr: { name: "NIPR Producer Database", country: "United States", regulator: "State insurance departments", identifier: "NPN", real: "https://nipr.com/" },
};

type Entry = (typeof ENTRIES)[number];

function entriesOf(label: string): (Entry & { url: string })[] {
  return swap(ENTRIES.filter((entry) => entry.register === label)).map((entry) => ({ ...entry, url: `${origin(label)}/entries/${entry.identifier}` }));
}

const STYLE = `
  :root { color-scheme: light; --ink: #1c1917; --muted: #57534e; --line: #d6d3d1; --surface: #f5f5f4; --bg: #fff; }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 15px/1.55 Georgia, "Times New Roman", serif; }
  header { border-bottom: 1px solid var(--line); background: var(--surface); }
  header div, main { max-width: 760px; margin: 0 auto; padding: 16px; }
  main { display: grid; gap: 20px; padding-top: 24px; }
  h1 { font-size: 26px; margin: 0; } h2 { font-size: 18px; margin: 0 0 8px; }
  p { margin: 0; } .muted { color: var(--muted); font-size: 14px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 8px 8px 8px 0; border-bottom: 1px solid var(--line); vertical-align: top; }
  th { width: 38%; font-weight: normal; color: var(--muted); }
  form { display: flex; gap: 8px; flex-wrap: wrap; } input { font: inherit; padding: 6px 8px; } button { font: inherit; padding: 6px 12px; }
`;

function layout(register: Register, title: string, body: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${escape(title)}</title><style>${STYLE}</style></head><body>
<header><div><strong>${escape(register.name)}</strong> · sandbox copy. A fictional register of the AIP sandbox: every entry is fictional. The real register is at <a href="${register.real}">${escape(register.real)}</a>.</div></header>
<main>${body}</main></body></html>`;
}

function row(name: string, value: string | undefined): string {
  return value ? `<tr><th>${escape(name)}</th><td>${escape(value)}</td></tr>` : "";
}

function entryTable(entry: Entry & { url: string }): string {
  return `<table>
${row("Name", entry.name)}
${row("Status", entry.status)}
${row("Role", "role" in entry ? entry.role : undefined)}
${row("Categories", "categories" in entry ? entry.categories?.join(", ") : undefined)}
${row("States", "subdivisions" in entry ? entry.subdivisions?.join(", ") : undefined)}
${row("Lines", "lines" in entry ? entry.lines?.join(", ") : undefined)}
${row("Valid until", "valid_until" in entry ? entry.valid_until : undefined)}
${row("Website", "website" in entry ? entry.website : undefined)}
</table>`;
}

export function registerRouter(label: string): Router {
  const register = REGISTERS[label];
  if (!register) throw new Error(`No register ${label}`);
  const router = Router();

  router.get("/api/entries", (req, res) => {
    const { identifier, website } = req.query as { identifier?: string; website?: string };
    const entries = entriesOf(label).filter(
      (entry) => (identifier === undefined || entry.identifier === identifier) && (website === undefined || ("website" in entry && entry.website === website)),
    );
    res.json({ register: register.name, entries });
  });

  router.get("/entries/:identifier", (req, res) => {
    const entries = entriesOf(label).filter((entry) => entry.identifier === req.params.identifier);
    if (entries.length === 0) {
      res.status(404).type("html").send(layout(register, "No entry", `<h1>No entry</h1><p>${escape(register.name)} has no entry with the ${escape(register.identifier)} ${escape(req.params.identifier)}.</p>`));
      return;
    }
    const tables = entries.map((entry) => entryTable(entry)).join("");
    res.type("html").send(layout(register, `${register.name} ${req.params.identifier}`, `<h1>${escape(register.identifier)} ${escape(req.params.identifier)}</h1>${tables}`));
  });

  router.get("/", (req, res) => {
    const query = typeof req.query.identifier === "string" ? req.query.identifier.trim() : "";
    if (query) {
      res.redirect(`/entries/${encodeURIComponent(query)}`);
      return;
    }
    const list = entriesOf(label)
      .map((entry) => `<tr><td><a href="/entries/${escape(entry.identifier)}">${escape(entry.identifier)}</a></td><td>${escape(entry.name)}</td><td>${escape(entry.status)}${"subdivisions" in entry && entry.subdivisions ? ` (${escape(entry.subdivisions.join(", "))})` : ""}</td></tr>`)
      .join("");
    res.type("html").send(
      layout(
        register,
        register.name,
        `<h1>${escape(register.name)}</h1><p class="muted">${escape(register.country)}. Regulator: ${escape(register.regulator)}.</p>
<form action="/" method="get"><label>${escape(register.identifier)} <input name="identifier" inputmode="numeric"></label><button type="submit">Search</button></form>
<section><h2>Every entry</h2><table>${list}</table></section>`,
      ),
    );
  });

  return router;
}
