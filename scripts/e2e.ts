// Runs one whole sale on this machine, as an AI agent with the skill would: the
// registry with its test data, and Example Pets, the sandbox seller that the customer names. It calls
// each tool in the order of section 1.4 of the spec, checks each result against
// schema.json, confirms the answers in the form of section 9.1 as the host would,
// and opens the continue_url of an offer as the customer. On the way it checks rules
// of a live server that the examples cannot show (section 3.2 of the spec).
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

type ToolResult = {
  resultType?: string;
  structuredContent?: unknown;
  isError?: boolean;
  inputRequests?: Record<string, { method: string; params: Record<string, unknown> }>;
  requestState?: string;
};

/**
 * Speaks MCP 2025-11-25 with a session (the registry), or MCP 2026-07-28 with no
 * session (the seller), where each request carries its own envelope and a tool
 * can return `input_required`. `capabilities` are the client's, sent in each
 * 2026 request: `{ elicitation: { form: {} } }` lets the seller ask for the form.
 */
class Mcp {
  private id = 1;
  private session: string | undefined;

  constructor(
    readonly url: string,
    readonly era: "2025" | "2026" = "2025",
    readonly capabilities: object = {},
  ) {}

  private async send(body: { jsonrpc: "2.0"; id?: number; method: string; params?: Record<string, unknown> }): Promise<{ result?: ToolResult; error?: unknown } | undefined> {
    const modern = this.era === "2026";
    const params = modern
      ? {
          ...body.params,
          _meta: {
            "io.modelcontextprotocol/protocolVersion": "2026-07-28",
            "io.modelcontextprotocol/clientInfo": { name: "aip-e2e", version: "0.1.0" },
            "io.modelcontextprotocol/clientCapabilities": this.capabilities,
          },
        }
      : body.params;
    const name = typeof body.params?.name === "string" ? body.params.name : undefined;
    const response = await fetch(this.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        "mcp-protocol-version": modern ? "2026-07-28" : "2025-11-25",
        ...(modern ? { "mcp-method": body.method, ...(name ? { "mcp-name": name } : {}) } : {}),
        ...(this.session ? { "mcp-session-id": this.session } : {}),
      },
      body: JSON.stringify({ ...body, ...(params ? { params } : {}) }),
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
    if (this.era === "2026") return;
    await this.send({ jsonrpc: "2.0", id: this.id++, method: "initialize", params: { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "aip-e2e", version: "0.1.0" } } });
    await this.send({ jsonrpc: "2.0", method: "notifications/initialized" });
  }

  /** The whole result of a tool call. `retry` carries the responses to the input requests of an earlier result. */
  async result(name: string, args: object, retry?: { inputResponses: object; requestState?: string | undefined }): Promise<ToolResult> {
    const message = await this.send({ jsonrpc: "2.0", id: this.id++, method: "tools/call", params: { name, arguments: args, ...retry } });
    if (!message?.result) throw new Error(`${name}: no result (${JSON.stringify(message?.error)})`);
    return message.result;
  }

  /** The `structuredContent` of a tool result, and whether it is an error. */
  async call(name: string, args: object): Promise<{ data: Record<string, unknown>; isError: boolean }> {
    const result = await this.result(name, args);
    return { data: (result.structuredContent ?? {}) as Record<string, unknown>, isError: result.isError === true };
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
  const seller = new Mcp(pets.mcp_url, "2026", { elicitation: { form: {} } });
  await seller.open();

  const sellerInfo = await seller.call("get_seller_info", {});
  check("get_seller_info gives the domain of the server", matches("GetSellerInfoResult", sellerInfo.data) && sellerInfo.data.domain === pets.domain);

  const sellerCheck = await registry.call("verify_licence", { subject: { domain }, country: "FR", line: "pet" });
  const sellerOutcome = (sellerCheck.data as { outcome?: { verdict?: string }; subject?: { listed?: boolean; mcp_url?: string } });
  check(
    "verify_licence of the seller is licensed, before any answer",
    matches("VerifyLicenceResult", sellerCheck.data) && sellerOutcome.outcome?.verdict === "licensed",
    JSON.stringify(sellerOutcome.outcome),
  );
  check("the registry confirms the listed server of the domain", sellerOutcome.subject?.listed === true && sellerOutcome.subject.mcp_url === pets.mcp_url);

  // 3. The lines of the seller: pet insurance in France.
  const lines = sellerInfo.data.lines as { line: string; countries: string[] }[] | undefined;
  check("get_seller_info lists pet insurance in France", lines?.some((item) => item.line === "pet" && item.countries.includes("FR")) === true);

  // 4. The quote loop: the questions that are still open, then the offers.
  const elsewhere = await seller.call("get_quote", { answers: { line: "pet", country: "GB" } });
  const refused = (elsewhere.data.missing_fields as { field: string; issue: string }[] | undefined) ?? [];
  check(
    "a country that get_seller_info does not list gets needs_input, with country not_accepted",
    matches("GetQuoteResult", elsewhere.data) && refused.some((issue) => issue.field === "country" && issue.issue === "not_accepted"),
  );

  const first = await seller.call("get_quote", await example("insurance-04-get_quote.params.first"));
  check("the first quote asks for the missing answers", matches("GetQuoteResult", first.data) && first.data.status === "needs_input");
  const schema = (first.data.answers_schema ?? {}) as { properties?: Record<string, Record<string, unknown>> };
  const simple = new Set(["string", "number", "integer", "boolean"]);
  check(
    "its answers_schema is flat: each question has a simple type, and no keyword of logic",
    Object.keys(schema).every((keyword) => ["type", "properties", "required"].includes(keyword)) &&
      Object.values(schema.properties ?? {}).every((question) => simple.has(String(question.type)) && !("if" in question) && !("properties" in question)),
  );

  const complete = await example<{ answers: Record<string, unknown> }>("insurance-06-get_quote.params.complete");
  const errorCode = (result: ToolResult) => ((result.structuredContent as { error?: { code?: string } } | undefined)?.error?.code);
  const asks = await seller.result("get_quote", complete);
  const request = asks.inputRequests?.confirm_answers;
  check(
    "with every answer, quote asks for the confirmation form and gives no price yet",
    asks.resultType === "input_required" && request?.method === "elicitation/create" && asks.structuredContent === undefined,
    JSON.stringify(asks).slice(0, 300),
  );
  const form = request?.params ?? {};
  check("the form matches AnswersConfirmation", matches("AnswersConfirmation", form));
  const message = String(form.message ?? "");
  check(
    "the form names each answer, and asks to confirm only true and complete answers",
    message.includes("true and complete") && ["69003", "Miso", "European shorthair", "female"].every((value) => message.includes(value)),
    message,
  );

  const accept = { inputResponses: { confirm_answers: { action: "accept", content: { answers_true: true } } }, requestState: asks.requestState };
  const declined = await seller.result("get_quote", complete, { ...accept, inputResponses: { confirm_answers: { action: "decline" } } });
  check("a declined form gives answers_not_confirmed", declined.isError === true && errorCode(declined) === "answers_not_confirmed");

  const changed = await seller.result("get_quote", { ...complete, answers: { ...complete.answers, pet_name: "Pixel" } }, accept);
  check("a confirmation does not hold for other answers: the seller asks again", changed.resultType === "input_required");

  const noForm = await new Mcp(pets.mcp_url, "2026", {}).result("get_quote", complete);
  check("a client with no form elicitation gets confirmation_unavailable", noForm.isError === true && errorCode(noForm) === "confirmation_unavailable");

  const priced = await seller.result("get_quote", complete, accept);
  const quote = { data: (priced.structuredContent ?? {}) as Record<string, unknown> };
  const offers = (quote.data.offers as { offer_id: string; tier_name: string; continue_url: string }[] | undefined) ?? [];
  check("after the customer confirms, the quote gives one offer for each tier", matches("GetQuoteResult", quote.data) && offers.length === 2);
  check("the quote gives the seller's statement of demands and needs", String(quote.data.demands_and_needs ?? "").includes("Miso"));
  const offer = offers.find((item) => item.tier_name === "Essentiel 70");
  if (!offer) throw new Error("No offer for Essentiel 70, so the sale stops here");

  // 5. The customer continues on the seller's site, at the continue_url of the offer.
  const page = new URL(offer.continue_url);
  check("the continue_url is on the seller's domain", page.hostname === pets.domain, page.hostname);
  check(
    "its token has 128 bits or more, and is not the offer_id",
    /\/[A-Za-z0-9_-]{22,}$/.test(page.pathname) && !page.pathname.includes(offer.offer_id),
    page.pathname,
  );

  // A GET only shows the page.
  const shown = await fetch(offer.continue_url);
  const html = await shown.text();
  check("a GET shows the page of the offer", shown.ok && html.includes("Your offer") && html.includes("Buy this offer"));
  check("the page shows the firm price and the documents", html.includes("14.90 EUR a month") && html.includes("IPID"));
  check("the page shows the confirmed answers", html.includes("You confirmed these answers") && html.includes("European shorthair"));
  const again = await (await fetch(offer.continue_url)).text();
  check("a GET buys nothing", again.includes("Buy this offer"));

  const bought = await fetch(offer.continue_url, { method: "POST", body: new URLSearchParams([["action", "buy"]]) });
  check("the customer buys with a form on the page", bought.ok && (await bought.text()).includes("You chose to buy this offer"));
} catch (error) {
  failures++;
  console.log(`FAIL ${error instanceof Error ? error.message : String(error)}`);
} finally {
  stop();
}

console.log(failures ? `\n${failures} check(s) failed` : "\nThe whole sale works end to end.");
process.exit(failures ? 1 : 0);
