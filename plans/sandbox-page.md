# Plan: a page where developers see AIP work

Started on 5 December 2026. This file tracks the work until a developer can land on one page and see an AIP sale work within five minutes, in the browser or in their own Claude, with nothing hidden. Tick a box when its PR is merged, and delete the file when every box is ticked.

## Why

Developers were skeptical of Poppy because it was hard to try. AIP has to prove it works before anyone reads the spec: the example sale must run in front of them, and every claim must be one they can check themselves.

## What already works

- The sandbox is live: the sandbox registry at `registry.sandbox.agenticinsuranceprotocol.org`, Example Pets at `aip-example-pets.vercel.app`, the comparison site, the fraud sites and the fictional registers on `aip-example-*.vercel.app`.
- Both registries serve the AIP skill over the MCP Skills extension.
- The playground runs the whole sale at `agenticinsuranceprotocol.org/sandbox`, but nothing links to it yet.
- A claude.ai session ran the whole sale with the two connectors, and Claude Code ran it with the skill. Both are on video in `sandbox/demo/`.

## The page

One entry point on the site, the page `/sandbox`, with three sections and one example. The customer asks for quotes for Miso from Example Pets, Pets Direct and Pet Cover Online, by their domains, so the AI agent needs no web search. The playground and section 2 use the same prompt, and the playground has no seller picker.

1. **Run it here, no setup.** The playground runs the example. It plays the rules of the country, the three licence checks (one licensed, two refused), the questions, the confirmation form, the offers and the `continue_url` page, and shows each MCP call and its JSON. After the offers, a link opens the offer page on the site of Example Pets, so the sale visibly ends where the spec says.
2. **Run it in your own AI app.** The page names no AI app: it works in any app that takes remote MCP servers. Two tracks, with a copy button for each URL and for the prompt.
   - Chat app: add the sandbox registry and Example Pets as remote MCP servers, paste the Miso prompt, and confirm the form when it appears. The skill comes from the registry when the app loads skills over MCP. Otherwise, the page links the skill zip.
   - Terminal: the two servers as an `mcpServers` list, the skill (from the registry, or with `bunx skills add`), then the prompt.
   - What you should see, step by step: three sellers checked, two refused with their reason, the open questions, the form, two offers with no ranking.
   - Known snags: some apps stop a tool call after 2 minutes, so confirm the form before then. On a work account, an admin may have to allow remote MCP servers or skills from them.
   - The docs page gives the exact steps for each app we tested (claude.ai, Claude Code, Codex and others), and what each one shows.
3. **Check it yourself.** Links to what the registry reads: the fictional ORIAS entry of Example Pets, its `aip.json`, and the copied `aip.json` of Pets Clone. The videos of Claude Code and claude.ai.

## Part 1: the page

- [ ] **1a. The instructions in the docs.** `docs/sandbox.mdx` holds sections 2 and 3 as text, since the text that a person reads goes in the docs, and the site links to it.
- [ ] **1b. The page on the site.** The playground, short summaries of sections 2 and 3 that link to the docs page, and copy buttons for the URLs and the prompt. The link to the offer page after the offers.
- [ ] **1c. The skill zip on the website.** The website serves `/skills/agentic-insurance-protocol.zip`, built from the repository, so the download never goes stale.
- [ ] **1d. The videos.** The two cuts in `website/public/`, shown in section 3.

## Part 2: going public

- [ ] **2a. The link.** A "Sandbox" link in the header of the site and on the home page. `/demo` redirects to `/sandbox`, so both names reach the page.

## Open

- Whether to link it from the header now. A claude.ai run and a headless run of the playground already tested it by hand (Maxime).
- Which videos to show: both, or only the claude.ai one (Maxime).
- Whether claude.ai loads the skill from the registry on a Max or Team account. A log line in the sandbox registry for each `skills/list`, `skills/get` and `skill://` read would answer it.
