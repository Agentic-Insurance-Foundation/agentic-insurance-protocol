// Writes src/generated/example.ts from the worked example of the spec and from
// tools.json, so that this seller and the docs give the same product, the same
// questions, the same prices and the same tool descriptions. The seller reads
// nothing outside its own folder at run time, as on Vercel.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const spec = join(root, "..", "..", "spec");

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

const quote = example("insurance-07-quote.result.offers") as { offers: unknown[] };
const needsInput = example("insurance-05-quote.result.needs_input") as { answers_schema: unknown };
const noOffer = example("insurance-08-quote.result.no_offer") as { no_offer: unknown };

const values: Record<string, unknown> = {
  TOOLS: Object.fromEntries(tools.map((tool) => [tool.name, { description: tool.description, readOnlyHint: tool.annotations?.readOnlyHint ?? false }])),
  DISTRIBUTOR: example("insurance-01-get_distributor.result"),
  PRODUCTS: (example("insurance-03-list_products.result") as { products: unknown[] }).products,
  ANSWERS_SCHEMA: needsInput.answers_schema,
  OFFERS: quote.offers,
  AGE_NO_OFFER: noOffer.no_offer,
};

const body = Object.entries(values)
  .map(([name, value]) => `export const ${name} = ${JSON.stringify(value, null, 2)};`)
  .join("\n\n");
writeFileSync(
  join(root, "src", "generated", "example.ts"),
  `// Written by scripts/generate.ts from spec/examples/ and spec/tools.json. Do not edit by hand.\n\n/** The origin of Example Pets in the worked example. The seller puts its own origin in its place. */\nexport const EXAMPLE_ORIGIN = "https://pets.example.com";\n\n${body}\n`,
);
console.log(`sandbox seller: ${tools.length} tools and the worked example`);
