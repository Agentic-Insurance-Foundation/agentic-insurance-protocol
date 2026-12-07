"use client";

import { useRef, useState } from "react";
import { SaleView, type SaleCall, type SaleEntry, type SaleForm, type SaleOffer, type SaleStep } from "@/components/sale-stepper";
import { ALICE_SALE } from "@/lib/alice";
import { McpClient, type Retry, type ToolResult } from "@/lib/mcp-client";
import { MARKET, SAMPLE_ANSWERS, SANDBOX_REGISTRY_URL, SELLER_LABELS, TOLD, sandboxDomain, sandboxOrigin } from "@/lib/sandbox";

type Answers = Record<string, unknown>;

interface Money {
  amount: string;
  currency: string;
}

interface Offer {
  tier_name: string;
  pricing: {
    premium: { amount: Money; period: string };
    cover: { limits: { label: string; limit?: Money }[]; excess: Money };
  };
  continue_url: string;
}

interface ConfirmationForm {
  message: string;
  requestedSchema: { properties: Record<string, { type: string; title?: string }> };
}

interface Live {
  input?: unknown;
  output: unknown;
}

interface Run {
  registry: McpClient;
  seller?: McpClient;
  sellerHost?: string;
  answers: Answers;
  confirmation?: { key: string; requestState?: string | undefined };
  offers: Offer[];
}

const SANDBOX_HOST = new RegExp(`(https://)?\\b(${SELLER_LABELS.join("|")})\\.example\\.com`, "g");

function sandboxed<T>(value: T): T {
  if (typeof value === "string") {
    return value.replace(SANDBOX_HOST, (_, scheme: string | undefined, label: string) => (scheme ? sandboxOrigin(label) : sandboxDomain(label))) as T;
  }
  if (Array.isArray(value)) return value.map(sandboxed) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, sandboxed(item)])) as T;
  return value;
}

const PLAN = sandboxed(ALICE_SALE.steps);
const CONFIRMATION = 6;
const OFFERS = 7;

function planned(index: number): SaleStep {
  const step = PLAN[index];
  if (!step) throw new Error(`The sale has no step ${index + 1}`);
  return step;
}

function outputOf(result: ToolResult): unknown {
  if (result.structuredContent) return result.structuredContent;
  const { content: _content, ...rest } = result;
  return rest;
}

function withLive(step: SaleStep, lives: Live[], replace: (entry: SaleEntry) => SaleEntry = (entry) => entry): SaleStep {
  let next = 0;
  return {
    ...step,
    chat: step.chat.map((entry) => {
      if (entry.kind !== "call" || !entry.code) return replace(entry);
      const live = lives[next++];
      return live ? { ...entry, input: live.input, output: live.output } : entry;
    }),
  };
}

function failed(step: SaleStep, call: Omit<SaleCall, "kind" | "code" | "stop">, reason: string, said = `Something went wrong, so I stopped here: ${reason}`): SaleStep {
  return {
    ...step,
    chat: [
      { kind: "call", code: true, stop: true, ...call },
      { kind: "message", from: "agent", text: said },
    ],
  };
}

function money(value: Money, round = false): string {
  const amount = Number(value.amount);
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: value.currency,
    maximumFractionDigits: round && Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

function saleOffer(offer: Offer): SaleOffer {
  const { premium, cover } = offer.pricing;
  return {
    plan: offer.tier_name,
    price: money(premium.amount),
    period: `/ ${premium.period}`,
    facts: [
      ...cover.limits.map((limit): [string, string] => (limit.limit ? [limit.label, money(limit.limit, true)] : ["Cover", limit.label])),
      ["Excess", money(cover.excess, true)],
    ],
  };
}

function errorOf(result: ToolResult): string | undefined {
  if (!result.isError) return undefined;
  const error = result.structuredContent?.error as { code?: string; message?: string } | undefined;
  return error?.code ?? error?.message ?? result.content?.[0]?.text ?? "error";
}

function freshRun(): Run {
  return { registry: new McpClient(SANDBOX_REGISTRY_URL, "AIP registry", "2025", {}, () => {}), answers: {}, offers: [] };
}

export function Playground() {
  const [steps, setSteps] = useState<SaleStep[]>([planned(0)]);
  const [stepIndex, setStepIndex] = useState(0);
  const [pending, setPending] = useState<string>();
  const [stopped, setStopped] = useState(false);
  const run = useRef<Run>(freshRun());

  function show(step: SaleStep, index: number, stop = false) {
    setSteps((items) => [...items.slice(0, index), step]);
    setStepIndex(index);
    setStopped(stop);
  }

  function restart() {
    run.current = freshRun();
    setSteps([planned(0)]);
    setStepIndex(0);
    setStopped(false);
  }

  async function load(index: number, retry?: Retry) {
    const step = planned(index);
    const context = run.current;
    setPending("Working…");
    try {
      if (index === 1) {
        const input = MARKET;
        const result = await context.registry.call("get_country_rules", input);
        const error = errorOf(result);
        if (error) return show(failed(step, { from: "agent", to: "registry", label: "get_country_rules", result: error, input, output: outputOf(result) }, error), index, true);
        return show(withLive(step, [{ input, output: outputOf(result) }]), index);
      }

      if (index === 4) {
        const input = { domain: sandboxDomain("pets"), ...MARKET };
        const result = await context.registry.call("verify_licence", input);
        const data = result.structuredContent as { outcome?: { verdict: string; message: string }; aip?: { mcp_url: string; seller: { trading_name?: string; legal_name: string } } } | undefined;
        const output = outputOf(result);
        if (errorOf(result) || data?.outcome?.verdict !== "licensed" || !data.aip) {
          const reason = errorOf(result) ?? data?.outcome?.message ?? "the registry gave no verdict";
          return show(failed(step, { from: "agent", to: "registry", label: "verify_licence", result: reason, input, output }, reason), index, true);
        }
        context.seller = new McpClient(data.aip.mcp_url, data.aip.seller.trading_name ?? data.aip.seller.legal_name, "2026", { elicitation: { form: {} } }, () => {});
        context.sellerHost = new URL(data.aip.mcp_url).hostname;
        return show(withLive(step, [{ input, output }, { output: data.aip }]), index);
      }

      if (index === 5 || index === CONFIRMATION || index === OFFERS) {
        if (!context.seller) throw new Error("no seller to quote");
        if (index === 5) context.answers = { line: MARKET.line, country: MARKET.country, ...TOLD };
        const input = { answers: context.answers, language: "en" };
        const result = await context.seller.call("get_quote", input, retry);
        const output = outputOf(result);
        const shown = retry ? { ...input, ...retry } : input;
        const error = errorOf(result);
        const status = result.resultType === "input_required" ? "input_required" : (result.structuredContent?.status as string | undefined);
        const expected = index === 5 ? "needs_input" : index === CONFIRMATION ? "input_required" : "complete";
        if (error || status !== expected) {
          const reason = error ?? `get_quote gave ${status ?? "no status"}`;
          const said = error === "answers_not_confirmed" ? "You didn't confirm your answers, so Example Pets gives no price." : undefined;
          return show(failed(step, { from: "agent", to: "seller", label: "get_quote", result: error ? `\`${error}\`` : reason, input: shown, output }, reason, said), index, true);
        }

        if (index === 5) {
          const missing = (result.structuredContent?.missing_fields as { field: string }[] | undefined) ?? [];
          context.answers = { ...context.answers, ...Object.fromEntries(missing.map((issue) => [issue.field, SAMPLE_ANSWERS[issue.field]])) };
          return show(withLive(step, [{ input: shown, output }]), index);
        }

        if (index === CONFIRMATION) {
          const request = Object.entries(result.inputRequests ?? {}).find(([, item]) => item.method === "elicitation/create");
          if (!request) throw new Error("the seller asked for an input that this app does not know");
          const [key, item] = request;
          const form = item.params as unknown as ConfirmationForm;
          context.confirmation = { key, requestState: result.requestState };
          return show(
            withLive(step, [{ input: shown, output }], (entry) =>
              entry.kind === "form"
                ? { ...entry, server: context.sellerHost ?? entry.server, message: form.message, answers: [], confirm: Object.values(form.requestedSchema.properties)[0]?.title ?? entry.confirm, live: true }
                : entry,
            ),
            index,
          );
        }

        context.offers = (result.structuredContent?.offers as Offer[] | undefined) ?? [];
        return show(withLive(step, [{ input: shown, output }], (entry) => (entry.kind === "offers" ? { ...entry, offers: context.offers.map(saleOffer) } : entry)), index);
      }

      if (index === 8) {
        const offer = context.offers.find((item) => step.chat.some((entry) => entry.kind === "message" && entry.text.includes(item.tier_name))) ?? context.offers.at(-1);
        return show({ ...step, chat: step.chat.map((entry) => (entry.kind === "call" && !entry.code && offer ? { ...entry, href: offer.continue_url } : entry)) }, index);
      }

      return show(step, index);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      show({ ...step, chat: [{ kind: "message", from: "agent", text: `Something went wrong, so I stopped here: ${reason}.` }] }, index, true);
    } finally {
      setPending(undefined);
    }
  }

  function answerForm(accepted: boolean) {
    const confirmation = run.current.confirmation;
    if (!confirmation) return;
    setSteps((items) =>
      items.map((item, index) =>
        index === CONFIRMATION ? { ...item, chat: item.chat.map((entry): SaleEntry => (entry.kind === "form" ? ({ ...entry, answer: accepted ? "accept" : "decline" } satisfies SaleForm) : entry)) } : item,
      ),
    );
    void load(OFFERS, {
      inputResponses: { [confirmation.key]: accepted ? { action: "accept", content: { answers_true: true } } : { action: "decline" } },
      ...(confirmation.requestState ? { requestState: confirmation.requestState } : {}),
    });
  }

  const frontier = stepIndex === steps.length - 1;
  const finished = frontier && (stopped || stepIndex === PLAN.length - 1);
  const waitingForForm = frontier && stepIndex === CONFIRMATION && !stopped;

  function next() {
    if (finished) return restart();
    if (!frontier) return setStepIndex(stepIndex + 1);
    void load(stepIndex + 1);
  }

  return (
    <SaleView
      sale={{ ...ALICE_SALE, steps }}
      plan={PLAN}
      stepIndex={stepIndex}
      onStep={setStepIndex}
      onNext={next}
      nextLabel={finished ? "Start again" : "Next"}
      nextDisabled={pending !== undefined || waitingForForm}
      pending={pending}
      subtitle="A scripted AI agent with live calls. You play Alice, and this page plays her app."
      onFormAnswer={answerForm}
    />
  );
}
