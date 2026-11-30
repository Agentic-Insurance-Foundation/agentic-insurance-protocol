// Runs one whole sale on this machine, as an AI agent with the skill would: the
// registry with its test data, and Example Pets, the sandbox seller that the customer names. It calls
// each tool in the order of section 1.2 of the spec, checks each result against
// schema.json, and approves on the approval page as the customer. On the way it
// checks rules of a live server that the examples cannot show (open point 10).
// Run it with `bun run e2e`. It needs the ports 4100 and 4300.
import Ajv from "ajv";
import addFormats from "ajv-formats";
import { join } from "node:path";
import { examplePath } from "./example-files";

const root = join(import.meta.dir, "..");
const REGISTRY_PORT = 4300;
const SELLER_PORT = 4100;
const REGISTRY = `http://localhost:${REGISTRY_PORT}`;

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
ajv.addSchema(await Bun.file(join(root, "spec", "schema.json")).json(), "aip");

/* The two servers */

const env = { ...process.env, FICTIONAL_ORIGIN: `http://{label}.example.localhost:${SELLER_PORT}` };
const servers = [
  Bun.spawn(["bun", "registry/src/index.ts"], { cwd: root, env: { ...env, TEST_DATA: "1", PORT: String(REGISTRY_PORT), PUBLIC_URL: REGISTRY }, stdout: "ignore", stderr: "inherit" }),
  Bun.spawn(["bun", "sandbox/seller/src/server.ts"], { cwd: root, env: { ...env, PORT: String(SELLER_PORT) }, stdout: "ignore", stderr: "inherit" }),
];
const stop = () => servers.forEach((server) => server.kill());
process.on("SIGINT", () => {
  stop();
  process.exit(130);
});

async function waitFor(url: string): Promise<void> {
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      if ((await fetch(url, { headers: { accept: "application/json" } })).ok) return;
    } catch {
      // Not up yet.
    }
    await Bun.sleep(100);
  }
  throw new Error(`${url} did not start`);
}

/* A small client of the MCP Streamable HTTP transport */

class Mcp {
  private id = 1;
  private session: string | undefined;

  constructor(readonly url: string) {}

  private async send(body: object): Promise<{ result?: { structuredContent?: unknown; isError?: boolean }; error?: unknown } | undefined> {
    const response = await fetch(this.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        "mcp-protocol-version": "2025-11-25",
        ...(this.session ? { "mcp-session-id": this.session } : {}),
      },
      body: JSON.stringify(body),
    });
    this.session ??= response.headers.get("mcp-session-id") ?? undefined;
    const text = await response.text();
    if (!text) return undefined;
    const json = response.headers.get("content-type")?.includes("text/event-stream")
      ? text
          .split(/\r?\n/)
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trim())
          .at(-1)
      : text;
    return json ? JSON.parse(json) : undefined;
  }

  async open(): Promise<void> {
    await this.send({ jsonrpc: "2.0", id: this.id++, method: "initialize", params: { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "aip-e2e", version: "0.1.0" } } });
    await this.send({ jsonrpc: "2.0", method: "notifications/initialized" });
  }

  /** The `structuredContent` of a tool result, and whether it is an error. */
  async call(name: string, args: object): Promise<{ data: Record<string, unknown>; isError: boolean }> {
    const message = await this.send({ jsonrpc: "2.0", id: this.id++, method: "tools/call", params: { name, arguments: args } });
    if (!message?.result) throw new Error(`${name}: no result (${JSON.stringify(message?.error)})`);
    return { data: (message.result.structuredContent ?? {}) as Record<string, unknown>, isError: message.result.isError === true };
  }
}

/* Checks */

let failures = 0;
function check(what: string, ok: boolean, detail = ""): void {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}${!ok && detail ? `: ${detail}` : ""}`);
  if (!ok) failures++;
}

function matches(definition: string, value: unknown): boolean {
  const validate = ajv.getSchema(`aip#/definitions/${definition}`);
  if (!validate) throw new Error(`schema.json has no definition ${definition}`);
  const valid = validate(value) as boolean;
  if (!valid) console.log(`     ${definition}: ${ajv.errorsText(validate.errors)}`);
  return valid;
}

async function example<T>(name: string): Promise<T> {
  return Bun.file(examplePath(name as never)).json();
}

/* The sale */

try {
  await Promise.all([waitFor(`${REGISTRY}/`), waitFor(`http://pets.example.localhost:${SELLER_PORT}/`)]);
  const registry = new Mcp(`${REGISTRY}/mcp`);
  await registry.open();

  // 1. The rules of France, for the pet line.
  const rules = await registry.call("get_country_rules", { country: "FR", line: "pet" });
  check("get_country_rules gives the rules of France", !rules.isError && matches("GetCountryRulesResult", rules.data));

  // 2. The customer names Example Pets. The registry gives no list of sellers, so the AI agent
  // finds the server from the seller's domain, then asks the registry to check that domain.
  const domain = `pets.example.localhost`;
  const document = (await (await fetch(`http://${domain}:${SELLER_PORT}/.well-known/aip.json`)).json()) as { domain: string; mcp_url: string };
  check("the aip.json of the domain gives its MCP server, on that domain", document.domain === domain && new URL(document.mcp_url).hostname === domain, document.mcp_url);
  const pets = { domain, mcp_url: document.mcp_url };
  const seller = new Mcp(pets.mcp_url);
  await seller.open();

  const distributor = await seller.call("get_distributor", {});
  check("get_distributor gives the domain of the server", matches("GetDistributorResult", distributor.data) && distributor.data.domain === pets.domain);

  const sellerCheck = await registry.call("verify_licence", { capacity: "distributor", subject: { domain }, country: "FR", line: "pet" });
  const sellerOutcome = (sellerCheck.data as { outcome?: { verdict?: string }; subject?: { listed?: boolean; mcp_url?: string } });
  check(
    "verify_licence of the seller is licensed, before any answer",
    matches("VerifyLicenceResult", sellerCheck.data) && sellerOutcome.outcome?.verdict === "licensed",
    JSON.stringify(sellerOutcome.outcome),
  );
  check("the registry confirms the listed server of the domain", sellerOutcome.subject?.listed === true && sellerOutcome.subject.mcp_url === pets.mcp_url);

  // 3. The products for a cat in France.
  const products = await seller.call("list_products", { country: "FR", line: "pet", insured_family: "pet", insured_kind: "cat" });
  const product = (products.data.products as { product_id: string }[] | undefined)?.[0];
  check("list_products gives Essentiel", matches("ListProductsResult", products.data) && product?.product_id === "pet-fr-essentiel");

  // 4. The licence of the insurer.
  const provider = await registry.call("verify_licence", await example("registry-11-verify_licence.params.provider"));
  check("verify_licence of the insurer is licensed", matches("VerifyLicenceResult", provider.data) && (provider.data as { outcome?: { verdict?: string } }).outcome?.verdict === "licensed");

  // 5. The quote loop: the questions that are still open, then the offers.
  const first = await seller.call("quote", await example("insurance-04-quote.params.first"));
  check("the first quote asks for the missing answers", matches("QuoteResult", first.data) && first.data.status === "needs_input");

  const complete = await example<{ product_id: string; answers: Record<string, unknown>; answer_sources: Record<string, unknown> }>("insurance-06-quote.params.complete");
  const { breed: _breed, ...sourcesWithoutBreed } = complete.answer_sources;
  const noSource = await seller.call("quote", { ...complete, answer_sources: sourcesWithoutBreed });
  check("an answer with no source gives answers_invalid", noSource.isError && (noSource.data.error as { code?: string })?.code === "answers_invalid");

  const quote = await seller.call("quote", complete);
  const offers = (quote.data.offers as { offer_id: string; tier: string }[] | undefined) ?? [];
  check("the complete quote gives one offer for each tier", matches("QuoteResult", quote.data) && offers.length === 2);
  const offer = offers.find((item) => item.tier === "essentiel-70");
  if (!offer) throw new Error("No offer for Essentiel 70, so the sale stops here");

  // 6. The application.
  const params = await example<{ parties: unknown[] }>("insurance-10-submit_application.params");
  const submitted = await seller.call("submit_application", { offer_id: offer.offer_id, parties: params.parties, language: "en" });
  const application = submitted.data as { application_id: string; application_key: string; url: string };
  check("submit_application gives the approval page", matches("SubmitApplicationResult", submitted.data));
  const page = new URL(application.url);
  check("the approval page is on the seller's domain", page.hostname === pets.domain, page.hostname);
  check("its token is not the application_id or the key", !page.pathname.includes(application.application_id) && !page.pathname.includes(application.application_key));

  const read = (key = application.application_key) => seller.call("get_application", { application_id: application.application_id, application_key: key });
  const state = async () => ((await read()).data as { state?: string }).state;
  check("the application waits for the customer", (await state()) === "waiting");

  const wrongKey = await read("not-the-key-of-this-application");
  check("another key gives application_not_found", wrongKey.isError && (wrongKey.data.error as { code?: string })?.code === "application_not_found");

  // 7. The customer on the seller's page. A GET only shows the page.
  const shown = await fetch(application.url);
  const html = await shown.text();
  check("a GET shows the page and approves nothing", shown.ok && html.includes("Approve your application") && (await state()) === "waiting");
  check("the page shows the firm price and the documents", html.includes("14.90 EUR a month") && html.includes("IPID"));

  const form = (fields: [string, string][]) => fetch(application.url, { method: "POST", body: new URLSearchParams(fields) });
  const unconfirmed = await form([["action", "approve"]]);
  check("an approval without the unchecked answers confirmed is refused", unconfirmed.status === 422 && (await state()) === "waiting");

  const approved = await form([
    ["action", "approve"],
    ["confirm", "breed"],
    ["confirm", "date_of_birth"],
  ]);
  check("the customer approves with each unchecked answer confirmed", approved.ok && (await state()) === "approved");

  const final = await read();
  check("get_application gives approved", matches("GetApplicationResult", final.data) && (final.data as { state?: string }).state === "approved");
} catch (error) {
  failures++;
  console.log(`FAIL ${error instanceof Error ? error.message : String(error)}`);
} finally {
  stop();
}

console.log(failures ? `\n${failures} check(s) failed` : "\nThe whole sale works end to end.");
process.exit(failures ? 1 : 0);
