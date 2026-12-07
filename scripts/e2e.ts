import Ajv from "ajv";
import addFormats from "ajv-formats";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { examplePath } from "./example-files";

const root = join(import.meta.dir, "..");
const REGISTRY_PORT = 4300;
const SANDBOX_PORT = 4100;
const REGISTRY = `http://localhost:${REGISTRY_PORT}`;

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
ajv.addSchema(await Bun.file(join(root, "spec", "schema.json")).json(), "aip");

const { TEST_DATA: _testData, ...inherited } = process.env;
const env = { ...inherited, FICTIONAL_ORIGIN: `http://{label}.example.localhost:${SANDBOX_PORT}` };
const servers = [
  Bun.spawn(["bun", "registry/src/index.ts"], { cwd: root, env: { ...env, SANDBOX: "1", PORT: String(REGISTRY_PORT), PUBLIC_URL: REGISTRY }, stdout: "ignore", stderr: "inherit" }),
  Bun.spawn(["bun", "sandbox/src/server.ts"], { cwd: root, env: { ...env, PORT: String(SANDBOX_PORT) }, stdout: "ignore", stderr: "inherit" }),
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
    }
    await Bun.sleep(100);
  }
  throw new Error(`${url} did not start`);
}

type ToolResult = {
  resultType?: string;
  structuredContent?: unknown;
  isError?: boolean;
  inputRequests?: Record<string, { method: string; params: Record<string, unknown> }>;
  requestState?: string;
};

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

  async request(method: string, params: Record<string, unknown>): Promise<Record<string, unknown> | undefined> {
    const message = await this.send({ jsonrpc: "2.0", id: this.id++, method, params });
    return message?.result as Record<string, unknown> | undefined;
  }

  async result(name: string, args: object, retry?: { inputResponses: object; requestState?: string | undefined }): Promise<ToolResult> {
    const message = await this.send({ jsonrpc: "2.0", id: this.id++, method: "tools/call", params: { name, arguments: args, ...retry } });
    if (!message?.result) throw new Error(`${name}: no result (${JSON.stringify(message?.error)})`);
    return message.result;
  }

  async call(name: string, args: object): Promise<{ data: Record<string, unknown>; isError: boolean }> {
    const result = await this.result(name, args);
    return { data: (result.structuredContent ?? {}) as Record<string, unknown>, isError: result.isError === true };
  }
}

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

try {
  await Promise.all([waitFor(`${REGISTRY}/`), waitFor(`http://pets.example.localhost:${SANDBOX_PORT}/`)]);
  const registry = new Mcp(`${REGISTRY}/mcp`);
  await registry.open();

  const skills = (await registry.request("skills/list", {})) as { skills?: { name: string; uri: string }[] } | undefined;
  const skillEntry = skills?.skills?.find((item) => item.name === "agentic-insurance-protocol");
  const skillFile = (await registry.request("resources/read", { uri: skillEntry?.uri ?? "" })) as { contents?: { text?: string }[] } | undefined;
  check(
    "the registry serves the AIP skill over MCP, and its SKILL.md is the one of the repository",
    skillFile?.contents?.[0]?.text === (await Bun.file(join(root, "skills", "agentic-insurance-protocol", "SKILL.md")).text()),
    JSON.stringify(skillEntry),
  );

  const rules = await registry.call("get_country_rules", { country: "GB", line: "pet" });
  check("get_country_rules gives the rules of the United Kingdom", !rules.isError && matches("GetCountryRulesResult", rules.data));

  const domain = `pets.example.localhost`;
  const sellerCheck = await registry.call("verify_licence", { domain, country: "GB", line: "pet" });
  const result = sellerCheck.data as {
    outcome?: { verdict?: string; reason?: string };
    subject?: { listed?: boolean; domain_link?: string };
    licences?: { register: string; status: string; source_url: string }[];
    aip?: { seller: { domain: string }; lines: { line: string; countries: string[] }[]; mcp_url: string };
  };
  check(
    "verify_licence of the seller is licensed, before any answer",
    matches("VerifyLicenceResult", sellerCheck.data) && result.outcome?.verdict === "licensed",
    JSON.stringify(result.outcome),
  );
  const served = await (await fetch(`http://${domain}:${SANDBOX_PORT}/.well-known/aip.json`)).json();
  check(
    "the result gives the aip.json that the seller's website serves, about that domain",
    matches("AipDocument", result.aip) && result.aip?.seller.domain === domain && isDeepStrictEqual(result.aip, served),
  );
  const entry = result.licences?.find((item) => item.register === "FCA Register");
  check("the registry read the entry in the FCA Register, which gives the domain", entry?.status === "active" && result.subject?.domain_link === "register", JSON.stringify(result.subject));
  const entryPage = entry ? await fetch(entry.source_url) : undefined;
  const entryHtml = entryPage?.ok ? await entryPage.text() : "";
  check("the source_url of the entry is a public page of the register, with the website", entryHtml.includes("Example Pets Ltd") && entryHtml.includes(domain), entry?.source_url);
  const document = result.aip ?? { seller: { domain }, lines: [], mcp_url: "" };
  const seller = new Mcp(document.mcp_url, "2026", { elicitation: { form: {} } });
  await seller.open();

  const copyCheck = await registry.call("verify_licence", { domain: "petsclone.example.localhost", country: "GB", line: "pet" });
  const copyResult = copyCheck.data as { outcome?: { verdict?: string; reason?: string }; aip?: unknown };
  check(
    "verify_licence of a site that copies the aip.json of another seller is unknown, aip_json_invalid, with no document",
    matches("VerifyLicenceResult", copyCheck.data) && copyResult.outcome?.verdict === "unknown" && copyResult.outcome.reason === "aip_json_invalid" && copyResult.aip === undefined,
    JSON.stringify(copyResult.outcome),
  );

  const cases: [string, Record<string, string>, string, string][] = [
    ["a site that gives a firm reference number that the FCA Register does not have", { domain: "petcover.example.localhost", country: "GB", line: "pet" }, "not_licensed", "no_entry"],
    ["a site that copies the name and the firm reference number of Example Pets", { domain: "petsdirect.example.localhost", country: "GB", line: "pet" }, "unknown", "domain_not_linked"],
    ["an agency whose Texas licence lapsed, for a customer in Texas", { domain: "agency.example.localhost", country: "US", subdivision: "US-TX", line: "pet" }, "not_licensed", "licence_not_active"],
  ];
  for (const [what, params, verdict, reason] of cases) {
    const caught = await registry.call("verify_licence", params);
    const outcome = (caught.data as { outcome?: { verdict?: string; reason?: string } }).outcome;
    check(`verify_licence of ${what} is ${verdict}, ${reason}`, matches("VerifyLicenceResult", caught.data) && outcome?.verdict === verdict && outcome.reason === reason, JSON.stringify(outcome));
  }
  const oklahoma = await registry.call("verify_licence", { domain: "agency.example.localhost", country: "US", subdivision: "US-OK", line: "pet" });
  check("the same agency is licensed for a customer in Oklahoma", (oklahoma.data as { outcome?: { verdict?: string } }).outcome?.verdict === "licensed");

  check("the aip.json lists pet insurance in the United Kingdom", document.lines.some((item) => item.line === "pet" && item.countries.includes("GB")));

  const elsewhere = await seller.call("get_quote", { answers: { line: "pet", country: "FR" } });
  const refused = (elsewhere.data.missing_fields as { field: string; issue: string }[] | undefined) ?? [];
  check(
    "a country that the aip.json does not list gets needs_input, with country not_accepted",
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
    message.includes("true and complete") && ["ls6 3aa", "miso", "european shorthair", "female", "pet insurance"].every((value) => message.toLowerCase().includes(value)),
    message,
  );

  const accept = { inputResponses: { confirm_answers: { action: "accept", content: { answers_true: true } } }, requestState: asks.requestState };
  const declined = await seller.result("get_quote", complete, { ...accept, inputResponses: { confirm_answers: { action: "decline" } } });
  check("a declined form gives answers_not_confirmed", declined.isError === true && errorCode(declined) === "answers_not_confirmed");

  const changed = await seller.result("get_quote", { ...complete, answers: { ...complete.answers, pet_name: "Pixel" } }, accept);
  check("a confirmation does not hold for other answers: the seller asks again", changed.resultType === "input_required");

  const noForm = await new Mcp(document.mcp_url, "2026", {}).result("get_quote", complete);
  check("a client with no form elicitation gets confirmation_unavailable", noForm.isError === true && errorCode(noForm) === "confirmation_unavailable");

  const priced = await seller.result("get_quote", complete, accept);
  const quote = { data: (priced.structuredContent ?? {}) as Record<string, unknown> };
  const offers = (quote.data.offers as { offer_id: string; tier_name: string; continue_url: string }[] | undefined) ?? [];
  check("after the customer confirms, the quote gives one offer for each tier", matches("GetQuoteResult", quote.data) && offers.length === 2);
  check("the quote gives the seller's statement of demands and needs", String(quote.data.demands_and_needs ?? "").includes("Miso"));
  const offer = offers.find((item) => item.tier_name === "Essential");
  if (!offer) throw new Error("No offer for Essential, so the sale stops here");

  const page = new URL(offer.continue_url);
  check("the continue_url is on the seller's domain", page.hostname === domain, page.hostname);
  check(
    "its token has 128 bits or more, and is not the offer_id",
    /\/[A-Za-z0-9_-]{22,}$/.test(page.pathname) && !page.pathname.includes(offer.offer_id),
    page.pathname,
  );

  const shown = await fetch(offer.continue_url);
  const html = await shown.text();
  check("a GET shows the page of the offer", shown.ok && html.includes("Your offer") && html.includes("Buy this offer"));
  check("the page shows the firm price and the documents", html.includes("11.90 GBP a month") && html.includes("IPID"));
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
