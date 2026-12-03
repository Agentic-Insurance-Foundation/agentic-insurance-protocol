"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { McpClient, type Exchange, type Retry, type ToolResult } from "@/lib/mcp-client";
import { COUNTRY_NAMES, SAMPLE_ANSWERS, SANDBOX_REGISTRY_URL, SCENARIOS, sandboxDomain, type Scenario } from "@/lib/sandbox";
import { button, control, field, fieldHint, fieldLabel, fieldNote, label, pill } from "@/lib/ui";

type Answers = Record<string, unknown>;

interface Question {
  type?: string;
  enum?: string[];
  format?: string;
  description?: string;
}

interface AnswersSchema {
  properties?: Record<string, Question>;
  required?: string[];
}

interface FieldIssue {
  field: string;
  issue: string;
  message?: string;
}

interface Money {
  amount: string;
  currency: string;
}

interface Offer {
  offer_id: string;
  product_name: string;
  tier_name: string;
  provider: { name?: string; legal_name: string };
  pricing: {
    premium: { amount: Money; period: string; taxes_included: boolean };
    fees: unknown[];
    cover: {
      included: string[];
      limits: { label: string; limit: Money; reimbursement_rate?: number }[];
      excess: Money;
      waiting_periods: { applies_to: string; days: number }[];
    };
  };
  valid_until: string;
  continue_url: string;
  documents: { title: string; url: string; required_before_commitment: boolean }[];
}

interface AipDocument {
  seller: { legal_name: string; trading_name?: string; domain: string };
  lines: { line: string; countries: string[]; subdivisions?: string[] }[];
  mcp_url: string;
}

interface ConfirmationForm {
  message: string;
  requestedSchema: { properties: Record<string, { type: string; title?: string; default?: unknown }>; required?: string[] };
}

type Tone = "neutral" | "positive" | "critical";

type ChatEntry =
  | { kind: "message"; from: "customer" | "agent"; text: string }
  | { kind: "call"; party: string; tool: string; result: string; tone: Tone }
  | { kind: "action"; text: string }
  | { kind: "words"; seller: string; text: string }
  | { kind: "offers"; seller: string; offers: Offer[] };

type Stage =
  | { kind: "start" }
  | { kind: "busy" }
  | { kind: "consent"; aip: AipDocument }
  | { kind: "questions"; schema: AnswersSchema; missing: FieldIssue[]; instructions?: string | undefined }
  | { kind: "confirm"; key: string; form: ConfirmationForm; requestState?: string | undefined }
  | { kind: "correct"; schema: AnswersSchema }
  | { kind: "done" };

interface SaleContext {
  scenario: Scenario;
  domain: string;
  forms: boolean;
  registry: McpClient;
  seller?: McpClient;
  sellerName: string;
  website?: string;
  answers: Answers;
  schema?: AnswersSchema;
  asked: boolean;
}

const MARKET = ["line", "country", "subdivision"];

function words(key: string): string {
  return key.replaceAll("_", " ");
}

function shown(value: unknown): string {
  if (value === true) return "yes";
  if (value === false) return "no";
  return String(value);
}

function money(value: Money): string {
  return `${value.amount} ${value.currency}`;
}

function withCode(text: string): ReactNode[] {
  return text.split("`").map((part, index) => (index % 2 === 1 ? <code key={index}>{part}</code> : part));
}

function errorOf(result: ToolResult): { code?: string | undefined; message?: string | undefined } | undefined {
  return result.isError ? ((result.structuredContent?.error as { code?: string; message?: string } | undefined) ?? { message: result.content?.[0]?.text }) : undefined;
}

export function Playground() {
  const id = useId();
  const [chat, setChat] = useState<ChatEntry[]>([]);
  const [calls, setCalls] = useState<Exchange[]>([]);
  const [stage, setStage] = useState<Stage>({ kind: "start" });
  const sale = useRef<SaleContext | null>(null);
  const log = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const element = log.current;
    if (element) element.scrollTo({ top: element.scrollHeight, behavior: "smooth" });
  }, [chat, stage]);

  const say = (entry: ChatEntry) => setChat((entries) => [...entries, entry]);
  const record = (exchange: Exchange) => setCalls((items) => [...items, exchange]);

  function fail(error: unknown) {
    say({ kind: "message", from: "agent", text: `Something went wrong, so I stopped here: ${error instanceof Error ? error.message : String(error)}.` });
    setStage({ kind: "done" });
  }

  async function start(scenario: Scenario, domain: string, forms: boolean) {
    const registry = new McpClient(SANDBOX_REGISTRY_URL, "AIP registry", "2025", {}, record);
    sale.current = { scenario, domain, forms, registry, sellerName: scenario.name, answers: {}, asked: false };
    setChat([{ kind: "message", from: "customer", text: scenario.ask }]);
    setCalls([]);
    setStage({ kind: "busy" });
    const where = COUNTRY_NAMES[scenario.country] ?? scenario.country;
    try {
      say({ kind: "message", from: "agent", text: `Happy to help. I'll load the rules for ${where} first, then check ${scenario.name} before I send it anything about you.` });
      const market = { country: scenario.country, ...(scenario.subdivision ? { subdivision: scenario.subdivision } : {}), line: scenario.line };
      const rules = await registry.call("get_country_rules", market);
      const rulesError = errorOf(rules);
      if (rulesError) {
        say({ kind: "call", party: "AIP registry", tool: "get_country_rules", result: rulesError.code ?? "error", tone: "critical" });
        say({ kind: "message", from: "agent", text: `AIP does not support ${where} yet, so I can't get you a quote this way.` });
        setStage({ kind: "done" });
        return;
      }
      const files = (rules.structuredContent?.files as { country: string; subdivision?: string; line?: string; status: string; version: string }[] | undefined) ?? [];
      say({
        kind: "call",
        party: "AIP registry",
        tool: "get_country_rules",
        result: files.map((file) => `${file.subdivision ?? file.country}${file.line ? ` ${file.line}` : ""}: ${file.status}, version ${file.version}`).join(" · "),
        tone: "neutral",
      });

      const check = await registry.call("verify_licence", { domain, ...market });
      const result = check.structuredContent as
        | { outcome: { verdict: string; reason?: string; message: string }; subject: { legal_name?: string }; aip?: AipDocument }
        | undefined;
      const checkError = errorOf(check);
      if (checkError || !result) {
        say({ kind: "call", party: "AIP registry", tool: "verify_licence", result: checkError?.message ?? "no result", tone: "critical" });
        setStage({ kind: "done" });
        return;
      }
      const { outcome, aip } = result;
      const licensed = outcome.verdict === "licensed";
      say({
        kind: "call",
        party: "AIP registry",
        tool: "verify_licence",
        result: `${domain}: ${outcome.verdict}${outcome.reason ? `, ${outcome.reason}` : ""}`,
        tone: licensed ? "positive" : "critical",
      });
      if (!licensed || !aip) {
        say({ kind: "message", from: "agent", text: `I won't send your answers to ${domain}. ${outcome.message}` });
        setStage({ kind: "done" });
        return;
      }
      const name = aip.seller.trading_name ?? aip.seller.legal_name;
      sale.current.sellerName = name;
      sale.current.website = aip.seller.domain;
      const sells = aip.lines.some((item) => item.line === scenario.line && item.countries.includes(scenario.country));
      if (!sells) {
        say({ kind: "message", from: "agent", text: `${name} holds a licence, but it doesn't quote ${scenario.line} insurance in ${where} through AIP, so I can't ask it for a quote.` });
        setStage({ kind: "done" });
        return;
      }
      say({ kind: "message", from: "agent", text: `Good news: ${outcome.message} Its AIP document names the server that gets your answers, and no other server will.` });
      setStage({ kind: "consent", aip });
    } catch (error) {
      fail(error);
    }
  }

  async function connect(aip: AipDocument) {
    const context = sale.current;
    if (!context) return;
    say({ kind: "action", text: `You let your app connect to ${aip.mcp_url}` });
    const capabilities = context.forms ? { elicitation: { form: {} } } : {};
    context.seller = new McpClient(aip.mcp_url, context.sellerName, "2026", capabilities, record);
    context.answers = { line: context.scenario.line, country: context.scenario.country, ...(context.scenario.subdivision ? { subdivision: context.scenario.subdivision } : {}), ...context.scenario.told };
    await quote();
  }

  async function quote(retry?: Retry) {
    const context = sale.current;
    if (!context?.seller) return;
    setStage({ kind: "busy" });
    const seller = context.sellerName;
    try {
      const result = await context.seller.call("get_quote", { answers: context.answers, language: "en" }, retry);
      const error = errorOf(result);
      if (error) {
        say({ kind: "call", party: seller, tool: "get_quote", result: error.code ?? "error", tone: "critical" });
        if (error.code === "answers_not_confirmed" && context.schema) {
          say({ kind: "message", from: "agent", text: "No problem. Which answer is wrong? Fix it below, and I'll ask for a price again." });
          setStage({ kind: "correct", schema: context.schema });
          return;
        }
        if (error.code === "confirmation_unavailable") {
          say({ kind: "message", from: "agent", text: `${seller} needs you to confirm your answers in a form, and this app can't show one, so there's no price here. You can get a price on its site, ${context.website ?? context.domain}.` });
          setStage({ kind: "done" });
          return;
        }
        say({ kind: "message", from: "agent", text: `${seller} answered with an error: ${error.message ?? error.code}.` });
        setStage({ kind: "done" });
        return;
      }

      if (result.resultType === "input_required") {
        const entry = Object.entries(result.inputRequests ?? {}).find(([, request]) => request.method === "elicitation/create");
        if (!entry) throw new Error("the seller asked for an input that this app does not know");
        const [key, request] = entry;
        say({ kind: "call", party: seller, tool: "get_quote", result: "input_required: elicitation/create", tone: "neutral" });
        say({ kind: "message", from: "agent", text: `${seller} asks you to confirm your answers before it gives a price. Your app shows its form below, and only you can fill it in.` });
        setStage({ kind: "confirm", key, form: request.params as unknown as ConfirmationForm, requestState: result.requestState });
        return;
      }

      const data = result.structuredContent ?? {};
      if (data.status === "needs_input") {
        const schema = data.answers_schema as AnswersSchema;
        const missing = (data.missing_fields as FieldIssue[] | undefined) ?? [];
        context.schema = schema;
        say({ kind: "call", party: seller, tool: "get_quote", result: `needs_input: ${missing.map((issue) => issue.field).join(", ")}`, tone: "neutral" });
        const refused = missing.find((issue) => issue.issue === "not_accepted" && MARKET.includes(issue.field));
        if (refused) {
          say({ kind: "message", from: "agent", text: `${seller} can't quote this: ${refused.message ?? `it does not accept this ${refused.field}`}` });
          setStage({ kind: "done" });
          return;
        }
        say({ kind: "message", from: "agent", text: context.asked ? "Thanks. A few more questions:" : `${seller} needs a few more answers. I'll only ask what's still open.` });
        context.asked = true;
        setStage({ kind: "questions", schema, missing, instructions: data.instructions as string | undefined });
        return;
      }

      if (data.status === "complete") {
        const offers = (data.offers as Offer[] | undefined) ?? [];
        say({ kind: "call", party: seller, tool: "get_quote", result: offers.length ? `complete: ${offers.length} offers` : "complete: no offer", tone: offers.length ? "positive" : "neutral" });
        if (offers.length === 0) {
          const noOffer = data.no_offer as { reason_code: string; message: string } | undefined;
          say({ kind: "message", from: "agent", text: `${seller} has no offer for you. ${noOffer?.message ?? ""}` });
          setStage({ kind: "done" });
          return;
        }
        say({ kind: "message", from: "agent", text: `Here are the offers of ${seller}, priced on the answers you confirmed. Each one opens on its site, where you read the documents, see the firm price, and sign and pay.` });
        if (typeof data.demands_and_needs === "string") say({ kind: "words", seller, text: data.demands_and_needs });
        say({ kind: "offers", seller, offers });
        setStage({ kind: "done" });
        return;
      }
      throw new Error("the seller gave a result that this app does not know");
    } catch (error) {
      fail(error);
    }
  }

  async function answer(values: Answers) {
    const context = sale.current;
    if (!context) return;
    context.answers = { ...context.answers, ...values };
    say({ kind: "message", from: "customer", text: Object.entries(values).map(([key, value]) => `${words(key)}: ${shown(value)}`).join(", ") });
    await quote();
  }

  async function confirm(stageNow: Extract<Stage, { kind: "confirm" }>, accepted: boolean, content: Answers) {
    say({ kind: "action", text: accepted ? "You confirmed your answers in the form" : "You declined the form" });
    await quote({
      inputResponses: { [stageNow.key]: accepted ? { action: "accept", content } : { action: "decline" } },
      ...(stageNow.requestState ? { requestState: stageNow.requestState } : {}),
    });
  }

  const running = stage.kind !== "start";

  return (
    <div className="grid gap-8">
      <Setup disabled={running && stage.kind !== "done"} onStart={start} onReset={running ? () => { setStage({ kind: "start" }); setChat([]); setCalls([]); } : undefined} />

      <div className="grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] items-start gap-8 max-lg:grid-cols-1">
        <section className="flex h-[680px] flex-col overflow-hidden rounded-md border max-lg:h-[600px]" aria-labelledby={`${id}-chat`}>
          <div className="flex items-center gap-3 border-b bg-surface px-4 py-3">
            <span className="grid size-8 flex-none place-items-center rounded-full bg-ink text-12/6.5 font-semibold text-canvas" aria-hidden="true">
              AI
            </span>
            <div>
              <h2 className="text-14 font-semibold" id={`${id}-chat`}>
                Your AI agent
              </h2>
              <p className="text-12 text-ink-subtle">A scripted AI agent that follows the AIP skill. This page plays your app.</p>
            </div>
          </div>
          <ol className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4" ref={log} role="log" aria-live="polite">
            {chat.length === 0 && <li className="m-auto max-w-80 text-center text-14 text-ink-subtle">Choose a website above, and start the sale.</li>}
            {chat.map((entry, index) => (
              <ChatItem key={index} entry={entry} />
            ))}
            {stage.kind === "busy" && <li className="self-start text-13 text-ink-subtle">Working…</li>}
            {stage.kind === "consent" && (
              <li className="grid gap-3 rounded-md border bg-surface p-4">
                <p className={label}>Your app asks</p>
                <p className="text-15/5.5">
                  Connect to the MCP server of {stage.aip.seller.trading_name ?? stage.aip.seller.legal_name}? Your answers go to <code>{stage.aip.mcp_url}</code> only.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button type="button" className={button({ primary: true, small: true })} onClick={() => void connect(stage.aip)}>
                    Connect
                  </button>
                  <button type="button" className={button({ small: true })} onClick={() => { say({ kind: "action", text: "You did not connect" }); setStage({ kind: "done" }); }}>
                    Not now
                  </button>
                </div>
              </li>
            )}
            {stage.kind === "questions" && (
              <li>
                <QuestionForm
                  schema={stage.schema}
                  fields={stage.missing.map((issue) => issue.field)}
                  issues={stage.missing}
                  answers={sale.current?.answers ?? {}}
                  instructions={stage.instructions}
                  seller={sale.current?.sellerName ?? "The seller"}
                  submit="Send my answers"
                  onSubmit={(values) => void answer(values)}
                />
              </li>
            )}
            {stage.kind === "correct" && (
              <li>
                <QuestionForm
                  schema={stage.schema}
                  fields={Object.keys(sale.current?.answers ?? {}).filter((key) => !MARKET.includes(key) && stage.schema.properties?.[key])}
                  issues={[]}
                  answers={sale.current?.answers ?? {}}
                  seller={sale.current?.sellerName ?? "The seller"}
                  submit="Ask for a price again"
                  onSubmit={(values) => void answer(values)}
                />
              </li>
            )}
            {stage.kind === "confirm" && (
              <li>
                <HostForm seller={sale.current?.sellerName ?? "The seller"} form={stage.form} onAnswer={(accepted, content) => void confirm(stage, accepted, content)} />
              </li>
            )}
          </ol>
        </section>

        <Calls calls={calls} />
      </div>
    </div>
  );
}

function Setup({ disabled, onStart, onReset }: { disabled: boolean; onStart: (scenario: Scenario, domain: string, forms: boolean) => void; onReset?: (() => void) | undefined }) {
  const id = useId();
  const [choice, setChoice] = useState(SCENARIOS[0]?.id ?? "pets");
  const [forms, setForms] = useState(true);
  const [other, setOther] = useState({ domain: "", country: "FR", subdivision: "", line: "pet" });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (choice === "other") {
      const domain = other.domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
      if (!domain) return;
      const scenario: Scenario = {
        id: "other",
        name: domain,
        plays: "",
        country: other.country,
        ...(other.country === "US" && other.subdivision ? { subdivision: `US-${other.subdivision.trim().toUpperCase()}` } : {}),
        line: other.line,
        ask: `Hi! Can you get me a quote for ${other.line} insurance from ${domain}?`,
        told: {},
      };
      onStart(scenario, domain, forms);
      return;
    }
    const scenario = SCENARIOS.find((item) => item.id === choice);
    if (scenario?.label) onStart(scenario, sandboxDomain(scenario.label), forms);
  }

  return (
    <form className="grid gap-4 rounded-md border p-6 max-sm:p-4" onSubmit={submit}>
      <fieldset className="grid gap-3" disabled={disabled}>
        <legend className={`${label} mb-3`}>The website that the customer names</legend>
        <div className="grid grid-cols-3 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {SCENARIOS.map((scenario) => (
            <label
              key={scenario.id}
              className="grid cursor-pointer content-start gap-1 rounded-md border p-3 has-checked:border-ink has-disabled:cursor-default"
            >
              <span className="flex items-center gap-2 font-medium">
                <input type="radio" name={`${id}-site`} value={scenario.id} checked={choice === scenario.id} onChange={() => setChoice(scenario.id)} />
                {scenario.name}
              </span>
              <span className="font-mono text-12 break-all text-ink-subtle">{scenario.label ? sandboxDomain(scenario.label) : ""}</span>
              <span className="text-13 text-ink-muted">{scenario.plays}</span>
            </label>
          ))}
          <label className="grid cursor-pointer content-start gap-1 rounded-md border p-3 has-checked:border-ink has-disabled:cursor-default">
            <span className="flex items-center gap-2 font-medium">
              <input type="radio" name={`${id}-site`} value="other" checked={choice === "other"} onChange={() => setChoice("other")} />
              Another website
            </span>
            <span className="text-13 text-ink-muted">Any domain. The registry reads its aip.json live, and checks its licences in the sandbox registers.</span>
          </label>
        </div>
        {choice === "other" && (
          <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-3 max-sm:grid-cols-1">
            <div className={field}>
              <label className={fieldLabel} htmlFor={`${id}-domain`}>
                Domain
              </label>
              <input className={control} id={`${id}-domain`} placeholder="insurer.example" value={other.domain} onChange={(event) => setOther({ ...other, domain: event.target.value })} required />
            </div>
            <div className={field}>
              <label className={fieldLabel} htmlFor={`${id}-country`}>
                Country
              </label>
              <select className={control} id={`${id}-country`} value={other.country} onChange={(event) => setOther({ ...other, country: event.target.value })}>
                <option value="FR">France</option>
                <option value="GB">United Kingdom</option>
                <option value="US">United States</option>
              </select>
            </div>
            <div className={field}>
              <label className={fieldLabel} htmlFor={`${id}-state`}>
                State <span className={fieldHint}>US only</span>
              </label>
              <input className={control} id={`${id}-state`} placeholder="TX" maxLength={2} disabled={other.country !== "US"} value={other.subdivision} onChange={(event) => setOther({ ...other, subdivision: event.target.value })} required={other.country === "US"} />
            </div>
            <div className={field}>
              <label className={fieldLabel} htmlFor={`${id}-line`}>
                Line
              </label>
              <select className={control} id={`${id}-line`} value={other.line} onChange={(event) => setOther({ ...other, line: event.target.value })}>
                {["pet", "home", "renters", "motor", "travel", "health", "life"].map((line) => (
                  <option key={line} value={line}>
                    {line}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
        <label className="flex items-start gap-2 text-14 text-ink-muted">
          <input className="mt-1" type="checkbox" checked={forms} onChange={(event) => setForms(event.target.checked)} />
          My app can show forms (MCP form elicitation). Untick it to see what a seller does for an app that cannot show the confirmation.
        </label>
      </fieldset>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className={button({ primary: true })} disabled={disabled}>
          Start the sale
        </button>
        {onReset && (
          <button type="button" className={button()} onClick={onReset}>
            Start again
          </button>
        )}
      </div>
    </form>
  );
}

function ChatItem({ entry }: { entry: ChatEntry }) {
  if (entry.kind === "message") {
    return (
      <li className={`max-w-[85%] rounded-md border px-3 py-2 text-15/5.5 ${entry.from === "customer" ? "self-end bg-surface" : "self-start"}`}>
        <span className="sr-only">{entry.from === "customer" ? "You" : "AI agent"}: </span>
        {entry.text}
      </li>
    );
  }
  if (entry.kind === "call") {
    const tone = { neutral: "text-ink-subtle", positive: "text-positive", critical: "text-critical" }[entry.tone];
    return (
      <li className={`flex flex-wrap items-baseline gap-x-2 text-13 ${tone}`}>
        <code>{entry.tool}</code>
        <span className="text-ink-subtle">→ {entry.party}</span>
        <span>{entry.result}</span>
      </li>
    );
  }
  if (entry.kind === "action") {
    return <li className="self-end text-13 text-ink-subtle">{entry.text}</li>;
  }
  if (entry.kind === "words") {
    return (
      <li className="grid max-w-[85%] gap-1 self-start rounded-md border-l-2 border-line-control py-1 pl-3">
        <p className={label}>{entry.seller} says</p>
        <p className="text-14 text-ink-muted">{entry.text}</p>
      </li>
    );
  }
  return (
    <li className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
      {entry.offers.map((offer) => (
        <OfferCard key={offer.offer_id} offer={offer} seller={entry.seller} />
      ))}
    </li>
  );
}

function OfferCard({ offer, seller }: { offer: Offer; seller: string }) {
  const { premium, cover, fees } = offer.pricing;
  const limit = cover.limits[0];
  const illness = cover.waiting_periods.find((wait) => wait.days > 0);
  const facts: [string, string][] = [
    ["Insurer", offer.provider.legal_name],
    ["Excess", money(cover.excess)],
    ...(limit ? ([[limit.label, `${money(limit.limit)}${limit.reimbursement_rate ? `, ${Math.round(limit.reimbursement_rate * 100)}%` : ""}`]] as [string, string][]) : []),
    ...(illness ? ([[`Wait for ${illness.applies_to.toLowerCase()}`, `${illness.days} days`]] as [string, string][]) : []),
    ["Fees", fees.length ? `${fees.length}` : "None"],
  ];
  return (
    <div className="grid content-start gap-1 rounded-md border px-4 py-3">
      <p className={label}>{offer.product_name}</p>
      <p className="text-15/5.5 font-semibold">{offer.tier_name}</p>
      <p className="text-13 text-ink-subtle">
        <strong className="text-[20px]/7 font-semibold text-ink">{money(premium.amount)}</strong> a {premium.period}
        {premium.taxes_included ? ", taxes included" : ""}
      </p>
      <dl className="my-2 grid text-13">
        {facts.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-3 border-t py-1">
            <dt className="text-ink-subtle">{name}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <ul className="mb-2 grid gap-1 text-13">
        {offer.documents
          .filter((document) => document.required_before_commitment)
          .map((document) => (
            <li key={document.url}>
              <a href={document.url} target="_blank" rel="noopener noreferrer">
                {document.title}
              </a>
            </li>
          ))}
      </ul>
      <a className={`${button({ small: true })} justify-self-start`} href={offer.continue_url} target="_blank" rel="noopener noreferrer">
        Continue on {seller}
      </a>
      <p className="mt-1 text-12 text-ink-subtle">Holds until {new Date(offer.valid_until).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
    </div>
  );
}

function QuestionForm({
  schema,
  fields,
  issues,
  answers,
  instructions,
  seller,
  submit,
  onSubmit,
}: {
  schema: AnswersSchema;
  fields: string[];
  issues: FieldIssue[];
  answers: Answers;
  instructions?: string | undefined;
  seller: string;
  submit: string;
  onSubmit: (values: Answers) => void;
}) {
  const id = useId();
  const questions = fields.filter((key) => schema.properties?.[key]);
  const [values, setValues] = useState<Answers>(() =>
    Object.fromEntries(questions.map((key) => [key, answers[key] ?? SAMPLE_ANSWERS[key] ?? (schema.properties?.[key]?.type === "boolean" ? false : "")])),
  );

  function send(event: FormEvent) {
    event.preventDefault();
    const typed = Object.fromEntries(
      Object.entries(values)
        .filter(([, value]) => value !== "")
        .map(([key, value]) => {
          const type = schema.properties?.[key]?.type;
          return [key, (type === "number" || type === "integer") && typeof value === "string" ? Number(value) : value];
        }),
    );
    onSubmit(typed);
  }

  return (
    <form className="grid gap-4 rounded-md border p-4" onSubmit={send}>
      <div className="grid gap-1">
        <p className={label}>Questions of {seller}</p>
        <p className={fieldNote}>
          The AI agent asks them from <code>answers_schema</code>. The answers of the worked example are filled in, so change any of them.
        </p>
        {instructions && <p className={fieldNote}>How {seller} asks to ask them: {instructions}</p>}
      </div>
      {questions.map((key) => {
        const question = schema.properties?.[key] ?? {};
        const issue = issues.find((item) => item.field === key);
        const inputId = `${id}-${key}`;
        const value = values[key];
        const set = (next: unknown) => setValues((current) => ({ ...current, [key]: next }));
        return (
          <div key={key} className={field}>
            <label className={fieldLabel} htmlFor={inputId}>
              {question.description ?? words(key)} <span className="font-mono text-12 font-normal text-ink-subtle">{key}</span>
            </label>
            {question.type === "boolean" ? (
              <select className={control} id={inputId} value={String(value)} onChange={(event) => set(event.target.value === "true")}>
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            ) : question.enum ? (
              <select className={control} id={inputId} value={String(value)} onChange={(event) => set(event.target.value)} required>
                <option value="" disabled>
                  Choose
                </option>
                {question.enum.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ) : (
              <input
                className={control}
                id={inputId}
                type={question.format === "date" ? "date" : question.type === "number" || question.type === "integer" ? "number" : "text"}
                value={String(value ?? "")}
                onChange={(event) => set(event.target.value)}
                aria-invalid={issue && issue.issue !== "missing" ? true : undefined}
                required={schema.required?.includes(key)}
              />
            )}
            {issue?.message && <p className={fieldNote}>{issue.message}</p>}
          </div>
        );
      })}
      <button type="submit" className={`${button({ primary: true, small: true })} justify-self-start`}>
        {submit}
      </button>
    </form>
  );
}

function HostForm({ seller, form, onAnswer }: { seller: string; form: ConfirmationForm; onAnswer: (accepted: boolean, content: Answers) => void }) {
  const id = useId();
  const properties = Object.entries(form.requestedSchema.properties);
  const [content, setContent] = useState<Answers>(() => Object.fromEntries(properties.map(([key, property]) => [key, property.default ?? false])));
  const ticked = properties.every(([key, property]) => property.type !== "boolean" || !form.requestedSchema.required?.includes(key) || content[key] === true);
  return (
    <form
      className="grid gap-4 rounded-md border-2 border-ink bg-canvas p-4"
      onSubmit={(event) => {
        event.preventDefault();
        onAnswer(true, content);
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={label}>Form from {seller}</p>
        <span className={pill()}>Shown by your app</span>
      </div>
      <p className="text-15/6">{form.message}</p>
      {properties
        .filter(([, property]) => property.type === "boolean")
        .map(([key, property]) => (
          <label key={key} className="flex items-start gap-2 font-medium" htmlFor={`${id}-${key}`}>
            <input className="mt-1.5" id={`${id}-${key}`} type="checkbox" checked={content[key] === true} onChange={(event) => setContent({ ...content, [key]: event.target.checked })} />
            {property.title ?? words(key)}
          </label>
        ))}
      <div className="flex flex-wrap gap-3">
        <button type="submit" className={button({ primary: true, small: true })} disabled={!ticked}>
          Confirm
        </button>
        <button type="button" className={button({ small: true })} onClick={() => onAnswer(false, {})}>
          An answer is wrong
        </button>
      </div>
      <p className={fieldNote}>The AI agent cannot see or fill in this form. Your app sends your choice to {seller} in the next call of <code>get_quote</code>.</p>
    </form>
  );
}

function Calls({ calls }: { calls: Exchange[] }) {
  const id = useId();
  return (
    <section className="grid content-start gap-3" aria-labelledby={`${id}-calls`}>
      <div className="grid gap-1">
        <h2 className="text-title-4" id={`${id}-calls`}>
          The calls
        </h2>
        <p className="text-14 text-ink-muted">{withCode("Each MCP request that your browser sent, and the response, as JSON. Open one to read it.")}</p>
      </div>
      {calls.length === 0 ? (
        <p className="border-t pt-3 text-14 text-ink-subtle">No call yet.</p>
      ) : (
        <ol className="border-t">
          {calls.map((call) => (
            <li key={call.id} className="border-b">
              <details className="group py-2">
                <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-2 text-14">
                  <svg className="size-3 flex-none translate-y-0.5 fill-none stroke-current stroke-2 transition-transform group-open:rotate-90 motion-reduce:transition-none" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m9 6 6 6-6 6" />
                  </svg>
                  <span className="font-medium">{call.server}</span>
                  <code className="text-13">{call.method === "tools/call" ? String((call.params as { name?: string }).name) : call.method}</code>
                  <span className={`ml-auto text-12 ${call.error ? "text-critical" : "text-ink-subtle"}`}>{call.error ? "failed" : `${call.ms} ms`}</span>
                </summary>
                <div className="mt-2 grid gap-2">
                  <p className="font-mono text-12 break-all text-ink-subtle">POST {call.url}</p>
                  <Json title="Request" value={{ method: call.method, params: call.params }} />
                  <Json title="Response" value={call.error ? { error: call.error } : call.response} />
                </div>
              </details>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Json({ title, value }: { title: string; value: unknown }) {
  return (
    <div className="grid gap-1">
      <p className={label}>{title}</p>
      <pre className="max-h-80 overflow-auto rounded-sm border bg-surface p-3 font-mono text-12/4.5 whitespace-pre-wrap break-words">{JSON.stringify(value, null, 2)}</pre>
    </div>
  );
}
