# Plan: a sale that ends at the quote

Started on 2 December 2026. This file tracks the work until the end-to-end demo is live. Tick a box when its PR is merged, and delete the file when every box is ticked.

## Decisions

- The sale ends at `continue_url`. The customer signs and pays on the seller's site. `submit_application`, `get_application`, the approval page and the levels go away.
- The seller serves two tools: `get_distributor` and `quote`. `list_products` goes away. `get_distributor` lists each line with its countries.
- `quote` takes `{ answers }`. `line` and `country` are answers with names that AIP fixes. The AI agent sends every answer in each call, and the model carries no token or id.
- The server keeps no state between calls. The only state that crosses the wire is `requestState`, which the host carries in the confirmation round. MCP 2026-07-28 has no session.
- `needs_input` gives every question that the current answers lead to, and at least one. `answers_schema` is a flat object with simple types. A conditional question says when to ask it in its `description`, and the seller checks it through `missing_fields`. An optional `instructions` field says how to ask the questions.
- The complete result can carry `demands_and_needs`: a sentence by the seller that the AI agent shows as the seller's words.
- The protocol does not forbid ranking or advice. The rules file of each country decides. The registry still lists and ranks no sellers.
- The sandbox seller becomes a fictional UK home insurer, authorised in a mock FCA Register. It replaces Example Pets, and the worked example follows it.
- The sandbox runs on subdomains of agenticinsuranceprotocol.org.
- Draft 0.1 stays 0.1.

## Part 1: the protocol

Each PR keeps `bun run check` green, so each one changes the schema, the examples, the docs, the skill, the template, the website and the sandbox seller together.

- [ ] **1a. The sale ends at `continue_url`.** Remove `submit_application`, `get_application`, the approval page (spec section 10) and the levels (section 4). Every offer has a `continue_url`. The sandbox seller loses its approval page, and `bun run e2e` stops at the offers.
- [ ] **1b. Two seller tools.** Remove `list_products`. `get_distributor` gets `lines`, each with its countries and, in the US, its states. `quote` takes `{ answers }`, with `line` and `country` as reserved keys. Each offer names its product and its tier.
- [ ] **1c. The questions.** `needs_input` gives every question that the current answers lead to. The flat schema subset, with a check in `scripts/validate.ts`. The `instructions` field. The `demands_and_needs` field. The example of a form with two paths in section 8, with a fictional insurer.
- [ ] **1d. Ranking and the diagram.** The ranking rule leaves section 12 and goes into the FR, GB and US rules files. Section 1.2 gets the diagram with four lanes: customer, AI agent, AIP registry, seller.

## Part 2: the end-to-end demo

- [ ] **2a. A mock FCA Register.** A small service that answers like the FCA Register API (`/Firm/{FRN}`, `/Firm/{FRN}/Permissions`), with the fictional insurer. Check its fields against the real API once we have a key from the FCA developer portal.
- [ ] **2b. The registry reads the FCA Register.** An FCA reader with a configurable base URL. The sandbox registry points it at the mock. The production registry points it at the real API.
- [ ] **2c. The UK insurer.** It replaces Example Pets in `sandbox/seller/`: `get_distributor`, and `quote` with a form that has two paths (tenant or owner), the confirmation, two tiers, and a `continue_url` that opens a page on its own domain. The worked example in the docs becomes the same sale.
- [ ] **2d. One conformance test.** `bun run e2e` takes a seller URL. It runs the whole sale, then the mistakes a model makes: a forgotten answer, a changed answer, a skipped conditional question, a declined form, and a client with no form support.
- [ ] **2e. Deployment.** The sandbox registry, the mock FCA Register and the insurer on Vercel, on subdomains of agenticinsuranceprotocol.org. A docs page that says how to connect the two MCP servers in an AI app.
- [ ] **2f. A test by hand.** The whole sale in each AI app that the site names, before the site links the demo. Write down which apps show the confirmation form.

## Part 3: the Waniwani SDK (in its own repository)

- [ ] **3a. An AIP adapter.** A run with no state that starts from every answer. The open questions up to the next branch on an unknown answer. Questions become `answers_schema`, a failed check becomes `missing_fields`, the end of the graph becomes the confirmation form, and the pricing node gives the offers. A cache for lookups. The two AIP tools from the same flow.
- [ ] **3b. The same test.** The adapter passes `bun run e2e` with the two-path car flow.

## Open

- Register on the FCA developer portal for an API key (Maxime).
- DNS records for the sandbox subdomains (Maxime).
