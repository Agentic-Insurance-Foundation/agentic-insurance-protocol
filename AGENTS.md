# Agentic Insurance Protocol

## Layout

`spec/` holds the protocol: the types, the schemas and the worked example. `docs/` holds the docs, a Mintlify site with the text of the specification, and the section "Docs" below gives its rules. `skills/` holds the AIP skill, and `install-aip-seller-mcp`, the skill that builds the MCP server of a seller from its template. `scripts/` generates and checks what `spec/`, `docs/` and `skills/` hold. `website/` is the website, and `website/AGENTS.md` gives its rules. `registry/` is the AIP registry, an MCP server. `sandbox/` is the sandbox: Example Pets, a fictional seller, the websites that the registry must catch, and fictional public registers. The website, the registry, the seller template and the sandbox are bun workspaces of the root package, with one `bun.lock`.

## Source of truth

`spec/schema.ts` holds every type of the seller tools and its rules, in RFC 2119 keywords. The registry server is the source of truth of the registry: `registry/src/schema.ts` defines each registry type as a zod schema, and the registry tools. `docs/0.1/registry.mdx` gives the rules. The server checks each call and each result with these schemas, and lists its tools from them. `spec/registry.ts` exports them again for the spec, the site and the scripts. `scripts/generate.ts` generates `spec/schema.json` from `spec/schema.ts` and `registry/src/schema.ts`, and `spec/tools.json`, the MCP definition of each tool. Its registry part is what the registry gives in `tools/list`. `scripts/examples.ts` writes the worked flow in `spec/examples/`. `sandbox/scripts/generate.ts` writes `sandbox/src/generated/example.ts` from the worked example and `tools.json`, and `sandbox/src/generated/world.ts` from the test data of the registry. `registry/scripts/generate.ts` copies the AIP skill into `registry/skill/`, which the registry reads at run time to serve the country rules and the whole skill through the MCP Skills extension (`src/skills.ts`), and `registry/vercel.json` ships with the function, and `registry/public/` from the mark, the tokens and the fonts of the website. `scripts/docs.ts` writes the schema reference `docs/0.1/reference.mdx`, the page of each country file in `docs/0.1/skill/`, the tables and lists in `docs/snippets/generated/`, the JSON of each example in `docs/snippets/examples/`, and `docs/favicon.png`, the chestnut of the website. Don't edit `schema.json`, `tools.json`, `examples/`, `registry/skill/`, these registry and sandbox files or these docs files by hand.

## Checks

After a change, run `bun run check` and commit what it writes. It type-checks the schema, the scripts, the website, the registry and the seller template (each example in `scripts/examples.ts` has its schema type), regenerates `schema.json`, `tools.json`, the examples, the registry files and the generated docs, validates the examples against both, runs the rule checks in `scripts/validate.ts`, and checks the docs with `mint validate` and `mint broken-links`. CI fails when `spec/schema.json`, `spec/tools.json`, `spec/examples/`, `registry/skill/`, the generated registry files or the generated docs differ from what the scripts write.

`bun run e2e` runs one whole sale on your machine: the sandbox registry on port 4300, the sandbox on port 4100, each tool in the order of section 1.4 of the spec, and the page of the offer at its `continue_url`. It checks each result against `schema.json`, and the rules of a live server that the examples cannot show. Run it after a change to a tool, to the registry or to the page of an offer.

When you add a MUST rule that a JSON Schema cannot express, add a check for it in `scripts/validate.ts` and list it in the section "Checks" of its page in the docs: the specification, the registry or the AIP skill.

## Docs

`docs/` is a Mintlify site. `docs/docs.json` sets its look and its navigation, and lists every page. `docs/style.css` does what `docs.json` cannot: the header, the sections of a tab with one page in the left column, and the tag of the draft above each page of a draft. Add a tag rule there for each new draft. `bun run docs` previews it at http://localhost:3000. The docs, the website, the registry page and the sandbox pages have no dark mode: they show a white background only, and `docs.json` locks the docs in light mode. The introduction, the install steps, the specification, the overview of the building blocks, the registry, the AIP skill, the evaluation and the worked example are MDX written by hand, in `docs/introduction.mdx`, `docs/install.mdx` and `docs/0.1/`. A script generates only what comes from the source: the types, the examples and the files of the skill. It copies no text from a README. A page imports a generated table or the JSON of an example from `docs/snippets/`, and shows it as a component, for example `<Tools />`.

MDX reads `{`, `}` and `<` as code, so escape them in prose, and write a comment as `{/* … */}`, never as an HTML comment. A link starts from the root of the docs, with no `/docs` and no extension, for example `/0.1/registry#2-4-verdict`. Mintlify keeps the number of a section in its anchor. A type name in inline code links to its definition, for example ``[`Offer`](/0.1/reference#offer)``. `scripts/docs.ts` fails on inline code that names a type `schema.json` does not define, and when `docs.json` leaves a page out. `docs/logo/` holds the chestnut and the name, set in Ronzino Medium and turned into paths, as in the header of the website. Draw it again when the mark changes.

The docs are public, at docs.agenticinsuranceprotocol.org. Mintlify builds them on each push to `main`, from `docs.json` in the subdirectory `/docs`. Put each text that a person or an AI agent reads in the docs, and link to it from the website. Mintlify serves pages only, so `schema.json`, `tools.json` and the files of the skill stay on the website, in `/schemas/` and `/skills/`, and the docs link to them there.

## Registry

`registry/` runs on Node 24 on Vercel, from the Root Directory `registry`. `registry/src/` holds the server, with one file for each tool in `src/tools/`. `bun run dev` in `registry/` runs `src/index.ts` on your machine, and on Vercel the platform calls the app that it exports. Keep Bun APIs out of `registry/src/`. Vercel compiles each file of the registry on its own and keeps each import as written, so an alias such as `@spec/` passes on Bun and fails on Vercel. The registry imports nothing from outside `registry/`, and its `tsconfig.json` defines no alias, so `tsc` refuses one. Production serves no fictional data. `TEST_DATA=1` turns on the entries of `registry/src/data/test-data.ts`, and `bun run dev` sets it. Don't set it on Vercel.

## Seller template

`skills/install-aip-seller-mcp/template/` is a small Express app with an MCP server, which a seller copies out of this repository. `src/server.ts` holds the seller tool and the AIP document as shells. Keep it small, and keep its tool name and description the same as in `spec/schema.ts`.

## Sandbox

The sandbox lets anyone run a whole sale against live servers. It has three parts:

- **The sandbox registry** is the code of `registry/` with `SANDBOX=1`. It reads the `aip.json` of each domain and the fictional registers over HTTP, as production will read the real ones, and keeps in memory only the operator's own data: the listed domains and the domains it confirmed with a holder (`registry/src/data/sandbox.ts`).
- **The sandbox**, `sandbox/`, is one Express app. It sends each request to the fictional party of its host, by the label before the domain of `FICTIONAL_ORIGIN`: `pets` is Example Pets, `compare` is a fictional comparison website that lists three sellers (`src/compare.ts`), `petcover`, `petsdirect`, `petsclone` and `agency` are the websites that the registry must catch (`src/sites.ts`), and `fca` and `nipr` are the fictional registers, each with a page for each entry and a JSON API (`src/registers.ts`). The registry reads the same `FICTIONAL_ORIGIN`, so both agree on every address.
- **The playground** is the page `/sandbox` of the website. It runs the sale of the home page with live calls: Alice, in the United Kingdom, picks Example Pets from a web search, and the visitor plays Alice. It uses the stepper of the home page and its steps. The visitor's browser plays the host: a scripted AI agent makes every MCP call, "Show the calls" gives the real JSON of each one, and the page draws the confirmation form. `website/lib/sandbox.ts` gives the addresses.

`bun run sandbox` runs the registry and the sandbox on your machine, at `http://localhost:4300/mcp` and `http://{label}.example.localhost:4100`. Then `bun run dev` serves the playground at `http://localhost:3000/sandbox`.

Example Pets (`sandbox/src/seller/`) serves the seller tool with the data of the worked example, its `aip.json`, and the page of each offer at its `continue_url`, which follows section 5. Its `get_quote` asks the customer to confirm the answers with an MCP form before it prices (section 4.2), as an `input_required` result of MCP 2026-07-28, so the e2e script speaks MCP 2026-07-28 to it. It ties each confirmation to its answers with an HMAC: set `CONFIRMATION_SECRET` the same on every instance that serves it. It keeps its data in memory. The sandbox follows the rules of the registry: Node 24, no Bun APIs in `src/`, and no import from outside its folder. Its tool descriptions come from `tools.json`, so they stay the same as in `spec/schema.ts`. Keep the seller template a shell: Example Pets is a separate example, not a starting point for a seller.

On Vercel, the sandbox registry is a second project of `registry/`, at `registry.sandbox.agenticinsuranceprotocol.org`, with `SANDBOX=1` and `FICTIONAL_ORIGIN=https://aip-example-{label}.vercel.app`. The sandbox is a project of `sandbox/`, with the same `FICTIONAL_ORIGIN` and a `CONFIRMATION_SECRET`, on one `vercel.app` domain for each label, such as `aip-example-pets.vercel.app`. Each fictional company has its own root domain, so a host such as claude.ai shows each one under its own name and icon. Never set `SANDBOX` or `TEST_DATA` on the production registry.

`sandbox/demo/` records a real Claude Code session that buys through the live sandbox with the AIP skill: run `vhs quote.tape` in that folder. It connects Claude Code to the sandbox registry and to Example Pets, types the customer's request, ticks the confirmation form, and writes `aip-sandbox-quote.mp4` once the offers show. It needs `vhs`, Claude Code, and the AIP skill in your Claude skills folder.

## Imports

Import the spec with the `@spec/` alias, for example `@spec/schema` or `@spec/schema.json`. The root and the website both define it, so a file that both compile resolves it the same way. The registry is the exception, for the reason above. For the rest, `@/` points to the root of the repository in the scripts, and to `website/` in the website, for example `@/lib/site`. Use `./` only for a file in the same folder.

## Names

Don't name a real company anywhere in the specification, the code or the examples, and don't copy a company's tool names. This applies also when its server or API is public. Describe a source by its line, and by its country when it is one of the three countries of draft 0.1, for example "a pet insurer (FR)". The examples use fictional companies on `example.com`. The figures and the news on the home page follow the same rule: describe the company, for example "an online insurance marketplace", and link the source. The explainer video follows it too. Three places are the exception: "Why it exists" on the home page names the AI agents and the companies of the press release, "Launch partners" shows the logos of the partners, and the introduction to the safeguards, on the home page and in the docs, names the AI agent whose UK launch came with the FCA guidance. You can name public specifications (MCP, PAP, RFC 2119), laws (IDD) and public registers and regulators (ORIAS, ACPR, FCA).

## Writing

The README and the doc comments of `spec/schema.ts` use short sentences and plain words. Use the RFC 2119 keywords in capitals only for rules.

Never write that an AI agent buys, sells or advises. The customer buys, the seller sells, and only a licensed seller advises. Write that the AI agent helps the customer shop, gets quotes or assists a sale. A rule that forbids the act stays as it is, for example "The AI agent must not advise". A legal team of the launch partners asked for this, and the press release follows it.

## Comments

Write no comments in code: no `//`, no `/* */`, no JSDoc, no `{/* */}` in JSX, and none in CSS. A generator writes none in the files it generates. Name things so that the code says what it does, and put an explanation that a person needs in the README or the docs. Two files keep comments, because the scripts read them: `spec/schema.ts` keeps its JSDoc, which `scripts/generate.ts` turns into the descriptions and the rules of `schema.json`, and `registry/src/schema.ts` keeps its numbered section lines, such as `/* 2. Licence check */`, which `scripts/docs.ts` uses to group the schema reference.
