import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { AGE_NO_OFFER, AIP_DOCUMENT, ANSWERS_SCHEMA, EXAMPLE_ORIGIN, INSTRUCTIONS, OFFERS } from "../generated/example.js";

const OFFER_HOURS = 24;
const PRODUCT_NAME = OFFERS[0]?.product_name ?? "Example Pets Cover";
const DOG_MAX_YEARS = 9;

export interface FieldIssue {
  field: string;
  issue: "missing" | "invalid" | "not_accepted";
  message?: string;
}

export class AipError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly fields?: FieldIssue[],
  ) {
    super(message);
  }
}

type Answers = Record<string, unknown>;

export interface Confirmation {
  message: string;
  at: Date;
}

export interface AnswersConfirmation {
  mode: "form";
  message: string;
  requestedSchema: {
    type: "object";
    properties: { answers_true: { type: "boolean"; title: string; default: false } };
    required: ["answers_true"];
  };
}

export type ConfirmationResponse =
  | { kind: "none" }
  | { kind: "answered"; action: "accept" | "decline" | "cancel"; answersTrue: boolean; state: string | undefined };

export type QuoteOutcome = { kind: "result"; data: object } | { kind: "confirm"; form: AnswersConfirmation; state: string };
type Offer = (typeof OFFERS)[number];

export type OfferState = "open" | "bought" | "expired";

export interface StoredOffer {
  offer: Offer;
  answers: Answers;
  confirmation: Confirmation;
  validUntil: Date;
  bought: boolean;
}

export function catalog(origin: string) {
  const host = new URL(origin).hostname;
  const swap = <T>(value: T): T => JSON.parse(JSON.stringify(value).replaceAll(EXAMPLE_ORIGIN, origin).replaceAll("pets.example.com", host));
  return { aipDocument: swap(AIP_DOCUMENT), offers: swap(OFFERS) };
}

function random(bytes: number): string {
  return randomBytes(bytes).toString("base64url");
}

function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * 3600 * 1000);
}

export class Sale {
  private readonly offers = new Map<string, StoredOffer>();
  private readonly data: ReturnType<typeof catalog>;

  constructor(
    readonly origin: string,
    private readonly secret: string = random(32),
  ) {
    this.data = catalog(origin);
  }

  get aipDocument() {
    return this.data.aipDocument;
  }

  quote(params: { answers: Answers }, response: ConfirmationResponse): QuoteOutcome {
    const refused = linesNotSold(params.answers, this.aipDocument.lines);
    const issues = [...refused, ...checkAnswers(params.answers).filter((issue) => !refused.some((item) => item.field === issue.field))];
    if (issues.length) {
      return { kind: "result", data: { status: "needs_input", answers_schema: ANSWERS_SCHEMA, missing_fields: issues, instructions: INSTRUCTIONS } };
    }

    const answers = params.answers;
    const state = this.sign(params);
    const message = confirmationMessage(this.aipDocument.seller.legal_name, PRODUCT_NAME, answers);
    const sameAnswers = response.kind === "answered" && response.state !== undefined && equal(response.state, state);
    if (!sameAnswers) return { kind: "confirm", form: confirmationForm(message), state };
    if (response.action !== "accept" || !response.answersTrue) {
      throw new AipError("answers_not_confirmed", "The customer did not confirm the answers. Ask which answer is wrong, correct it, and call quote again.");
    }
    const confirmation: Confirmation = { message, at: new Date() };

    if (answers.species === "dog" && ageInYears(String(answers.date_of_birth)) > DOG_MAX_YEARS) {
      return { kind: "result", data: noOffer(AGE_NO_OFFER.reason_code, AGE_NO_OFFER.message) };
    }

    const validUntil = hoursFromNow(OFFER_HOURS);
    const offers = this.data.offers.map((template) => {
      const token = random(16);
      const offer = {
        ...template,
        offer_id: `of-${randomBytes(6).toString("hex")}`,
        valid_until: validUntil.toISOString(),
        continue_url: `${this.origin}/continue/${token}`,
      };
      this.offers.set(token, { offer, answers, confirmation, validUntil, bought: false });
      return offer;
    });
    return { kind: "result", data: { status: "complete", offers, demands_and_needs: demandsAndNeeds(answers) } };
  }

  private sign(params: { answers: Answers }): string {
    const canonical = JSON.stringify(Object.entries(params.answers).sort(([a], [b]) => a.localeCompare(b)));
    return createHmac("sha256", this.secret).update(canonical).digest("base64url");
  }

  byContinueToken(token: string): StoredOffer | undefined {
    return this.offers.get(token);
  }

  state(stored: StoredOffer): OfferState {
    if (stored.bought) return "bought";
    return stored.validUntil.getTime() < Date.now() ? "expired" : "open";
  }

  buy(stored: StoredOffer): void {
    if (this.state(stored) === "open") stored.bought = true;
  }
}

function demandsAndNeeds(answers: Answers): string {
  return (
    `You want your ${display(answers.species)} ${display(answers.pet_name)}, who lives with you in the United Kingdom, covered for vet fees after an accident or an illness. ` +
    "Both offers pay vet fees after an accident or an illness, with an excess of 99 GBP for each condition. Essential pays up to 2,000 GBP a year for 12 months for each condition, and Complete pays up to 5,000 GBP a year for life."
  );
}

function noOffer(reason_code: string, message: string) {
  return { status: "complete" as const, offers: [], no_offer: { reason_code, message } };
}

function equal(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

const ANSWER_LABELS: [key: string, label: string][] = [
  ["pet_name", "Name"],
  ["species", "Species"],
  ["breed", "Breed"],
  ["sex", "Sex"],
  ["date_of_birth", "Date of birth"],
  ["is_neutered", "Neutered or spayed"],
  ["lifestyle", "Indoor or outdoor"],
  ["postal_code", "Postcode"],
  ["country", "Country"],
  ["currently_insured", "Insured with another company today"],
];

const COUNTRY_NAMES: Record<string, string> = { FR: "France", GB: "United Kingdom", US: "United States" };

function answerValue(key: string, value: unknown): string {
  if (key === "country") return COUNTRY_NAMES[String(value)] ?? String(value);
  if (key === "date_of_birth" && typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  }
  const text = display(value);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function answerLines(answers: Answers): string {
  const known = ANSWER_LABELS.filter(([key]) => answers[key] !== undefined).map(([key, name]) => `${name}: ${answerValue(key, answers[key])}`);
  const others = Object.keys(answers)
    .filter((key) => key !== "line" && !ANSWER_LABELS.some(([known]) => known === key))
    .map((key) => `${label(key).charAt(0).toUpperCase()}${label(key).slice(1)}: ${answerValue(key, answers[key])}`);
  return [...known, ...others].join("\n");
}

function confirmationMessage(seller: string, product: string, answers: Answers): string {
  const line = typeof answers.line === "string" ? `${answers.line} insurance` : "insurance";
  return [
    `${seller} asks you to check your answers for ${product}, its ${line}, before it gives you a price.`,
    answerLines(answers),
    "Your answers are part of the contract: if one is false, the insurer can refuse to pay a claim or cancel the cover. Confirm only if each answer is true and complete.",
  ].join("\n\n");
}

function confirmationForm(message: string): AnswersConfirmation {
  return {
    mode: "form",
    message,
    requestedSchema: {
      type: "object",
      properties: { answers_true: { type: "boolean", title: "My answers are true and complete", default: false } },
      required: ["answers_true"],
    },
  };
}

function linesNotSold(answers: Answers, lines: { line: string; countries: string[] }[]): FieldIssue[] {
  const line = lines.find((item) => item.line === answers.line);
  if (answers.line !== undefined && !line) {
    return [{ field: "line", issue: "not_accepted", message: `Example Pets sells ${lines.map((item) => item.line).join(", ")} insurance only.` }];
  }
  if (line && answers.country !== undefined && !line.countries.includes(String(answers.country))) {
    return [{ field: "country", issue: "not_accepted", message: "Example Pets sells pet insurance in the United Kingdom only." }];
  }
  return [];
}

function checkAnswers(answers: Answers): FieldIssue[] {
  const issues: FieldIssue[] = [];
  const properties = ANSWERS_SCHEMA.properties as Record<string, { type: string; enum?: string[]; pattern?: string; format?: string; description: string }>;
  for (const field of ANSWERS_SCHEMA.required) {
    if (answers[field] === undefined || answers[field] === "") issues.push({ field, issue: "missing" });
  }
  for (const [field, value] of Object.entries(answers)) {
    const property = properties[field];
    if (!property || value === undefined) continue;
    const valid =
      (property.type === "boolean" && typeof value === "boolean") ||
      (property.type === "string" &&
        typeof value === "string" &&
        (!property.enum || property.enum.includes(value)) &&
        (!property.pattern || new RegExp(property.pattern).test(value)) &&
        (property.format !== "date" || isPastDate(value)));
    if (!valid) issues.push({ field, issue: "invalid", message: property.description });
  }
  return issues;
}

function isPastDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && time <= Date.now();
}

function ageInYears(date: string): number {
  return (Date.now() - Date.parse(`${date}T00:00:00Z`)) / (365.25 * 24 * 3600 * 1000);
}

export function label(key: string): string {
  return key.replaceAll("_", " ");
}

export function display(value: unknown): string {
  if (value === true) return "yes";
  if (value === false) return "no";
  return String(value);
}
