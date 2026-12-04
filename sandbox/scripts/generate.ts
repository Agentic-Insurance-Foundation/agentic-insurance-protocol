import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const spec = join(root, "..", "spec");

function example(name: string): unknown {
  return JSON.parse(readFileSync(join(spec, "examples", `${name}.json`), "utf8"));
}

interface Tool {
  name: string;
  description: string;
  annotations?: { readOnlyHint?: boolean };
}
const tools = (JSON.parse(readFileSync(join(spec, "tools.json"), "utf8")) as { servers: Record<string, { tools: Tool[] }> }).servers[
  "org.agenticinsuranceprotocol/aip"
]?.tools;
if (!tools) throw new Error("spec/tools.json has no AIP server");

const quote = example("insurance-07-get_quote.result.offers") as { offers: unknown[] };
const needsInput = example("insurance-05-get_quote.result.needs_input") as { answers_schema: unknown; instructions: string };
const noOffer = example("insurance-08-get_quote.result.no_offer") as { no_offer: unknown };

function write(file: string, values: Record<string, unknown>): void {
  const body = Object.entries(values)
    .map(([name, value]) => `export const ${name} = ${JSON.stringify(value, null, 2)};`)
    .join("\n\n");
  writeFileSync(join(root, "src", "generated", file), `${body}\n`);
}

write("example.ts", {
  EXAMPLE_ORIGIN: "https://pets.example.com",
  TOOLS: Object.fromEntries(tools.map((tool) => [tool.name, { description: tool.description, readOnlyHint: tool.annotations?.readOnlyHint ?? false }])),
  AIP_DOCUMENT: example("insurance-00-aip"),
  ANSWERS_SCHEMA: needsInput.answers_schema,
  INSTRUCTIONS: needsInput.instructions,
  OFFERS: quote.offers,
  AGE_NO_OFFER: noOffer.no_offer,
});

delete process.env.FICTIONAL_ORIGIN;
delete process.env.TEST_DATA;
const test = await import("../../registry/src/data/test-data.js");

const labelOf = (domain: string) => domain.replace(/\.example\.com$/, "");
const registerLabel: Record<string, string> = { ORIAS: "orias", REGAFI: "regafi", "NIPR Producer Database": "nipr" };

const sites = Object.fromEntries(Object.entries(test.AIP_JSON).filter(([domain]) => domain !== "pets.example.com").map(([domain, document]) => [labelOf(domain), document]));

const entries = test.ENTRIES.map((entry) => {
  const label = registerLabel[entry.register];
  if (!label) throw new Error(`No sandbox register for ${entry.register}`);
  const website = entry.domains.find((item) => item.link === "register")?.domain;
  return {
    register: label,
    identifier: entry.identifier,
    name: entry.name_in_register ?? entry.legal_name,
    status: entry.register_status,
    ...(entry.role ? { role: entry.role } : {}),
    ...(entry.categories ? { categories: entry.categories } : {}),
    ...(entry.lines ? { lines: entry.lines } : {}),
    ...(entry.subdivisions ? { subdivisions: entry.subdivisions } : {}),
    ...(entry.valid_until ? { valid_until: entry.valid_until } : {}),
    ...(website ? { website } : {}),
  };
});

write("world.ts", { SITES: sites, ENTRIES: entries });
console.log(`sandbox: ${tools.length} tools, the worked example, ${Object.keys(sites).length} other websites and ${entries.length} register entries`);
