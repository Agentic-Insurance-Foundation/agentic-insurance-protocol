// The sale of Example Pets: its lines, the quote loop, and the offers that
// the customer opens on this site at their continue_url. Every company, price
// and document is fictional, and comes from the worked example of the spec.
// The data lives in memory, so a restart forgets the offers.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { AGE_NO_OFFER, AIP_DOCUMENT, ANSWERS_SCHEMA, EXAMPLE_ORIGIN, INSTRUCTIONS, OFFERS } from "./generated/example.js";

/** How long an offer holds. */
const OFFER_HOURS = 24;
/** The name of the product of the worked example, which every offer gives. */
const PRODUCT_NAME = OFFERS[0]?.product_name ?? "Essentiel";
/** The oldest dog that Example Mutual starts to cover, as in the worked example. */
const DOG_MAX_YEARS = 9;

export interface FieldIssue {
  field: string;
  issue: "missing" | "invalid" | "not_accepted";
  message?: string;
}

/** An error of a tool, with a code of the spec. */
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

/** The customer's confirmation of the answers of an offer, as section 4.2 asks the seller to keep it. */
export interface Confirmation {
  message: string;
  at: Date;
}

/** The form of section 4.2: the params of a form-mode `elicitation/create`. */
export interface AnswersConfirmation {
  mode: "form";
  message: string;
  requestedSchema: {
    type: "object";
    properties: { answers_true: { type: "boolean"; title: string; default: false } };
    required: ["answers_true"];
  };
}

/** What the client sent back for the form, when it called `get_quote` again. */
export type ConfirmationResponse =
  | { kind: "none" }
  | { kind: "answered"; action: "accept" | "decline" | "cancel"; answersTrue: boolean; state: string | undefined };

/** A result of `get_quote` for the client, or the form that the customer must confirm first. */
export type QuoteOutcome = { kind: "result"; data: object } | { kind: "confirm"; form: AnswersConfirmation; state: string };
/** An offer of this seller, with the continue_url where the customer opens it on this site. */
type Offer = (typeof OFFERS)[number];

/** Where the customer is with an offer, on the page of its continue_url. */
export type OfferState = "open" | "bought" | "expired";

/** An offer that this server gave, with what section 4.2 asks the seller to keep. */
export interface StoredOffer {
  offer: Offer;
  answers: Answers;
  confirmation: Confirmation;
  validUntil: Date;
  bought: boolean;
}

/** The data of the worked example, with this server's origin in place of pets.example.com. */
export function catalog(origin: string) {
  const host = new URL(origin).hostname;
  const swap = <T>(value: T): T => JSON.parse(JSON.stringify(value).replaceAll(EXAMPLE_ORIGIN, origin).replaceAll("pets.example.com", host));
  return { aipDocument: swap(AIP_DOCUMENT), offers: swap(OFFERS) };
}

/** A random value of `bytes` bytes, in base64url. */
function random(bytes: number): string {
  return randomBytes(bytes).toString("base64url");
}

function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * 3600 * 1000);
}

export class Sale {
  /** The offers, by the token in their continue_url. */
  private readonly offers = new Map<string, StoredOffer>();
  private readonly data: ReturnType<typeof catalog>;

  /**
   * @param secret The key of the HMAC that ties a confirmation to its answers. Set it the same on every
   * instance that serves the same customers, or a confirmation made on one instance fails on another.
   */
  constructor(
    readonly origin: string,
    private readonly secret: string = random(32),
  ) {
    this.data = catalog(origin);
  }

  /** The AIP document of section 3.1, served at /.well-known/aip.json. */
  get aipDocument() {
    return this.data.aipDocument;
  }

  /**
   * The quote loop of section 4. With every answer valid, it prices only after the customer confirmed
   * these exact answers and options in the form of section 4.2.
   */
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
      // The token of the page: 128 bits of randomness, apart from the offer_id, and no personal data.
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

  /** The HMAC of the answers, so that a confirmation holds only for what the form showed. */
  private sign(params: { answers: Answers }): string {
    const canonical = JSON.stringify(Object.entries(params.answers).sort(([a], [b]) => a.localeCompare(b)));
    return createHmac("sha256", this.secret).update(canonical).digest("base64url");
  }

  /** The offer of a continue_url, by the token in that URL. */
  byContinueToken(token: string): StoredOffer | undefined {
    return this.offers.get(token);
  }

  state(stored: StoredOffer): OfferState {
    if (stored.bought) return "bought";
    return stored.validUntil.getTime() < Date.now() ? "expired" : "open";
  }

  /** The customer buys on the page. In the sandbox, nothing more happens. */
  buy(stored: StoredOffer): void {
    if (this.state(stored) === "open") stored.bought = true;
  }
}

/** The statement of the customer's demands and needs, from the answers, as `QuoteComplete.demands_and_needs` asks. */
function demandsAndNeeds(answers: Answers): string {
  return (
    `You want your ${display(answers.species)} ${display(answers.pet_name)}, who lives with you in France, covered for vet costs after an accident or an illness. ` +
    "Both offers pay back vet costs after an accident or an illness, with no excess. Essentiel 70 pays back 70% up to 1,500 EUR a year, and Essentiel 90 pays back 90% up to 2,500 EUR a year."
  );
}

function noOffer(reason_code: string, message: string) {
  return { status: "complete" as const, offers: [], no_offer: { reason_code, message } };
}

/** Two signatures, compared in constant time. */
function equal(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Each answer in plain words, as section 4.2 asks of the message. */
function answersText(answers: Answers): string {
  return Object.entries(answers)
    .map(([key, value]) => `${label(key)}: ${display(value)}`)
    .join(", ");
}

function confirmationMessage(seller: string, product: string, answers: Answers): string {
  return (
    `${seller} asks you to check your answers for ${product} before it gives you a price. ` +
    `${answersText(answers)}. ` +
    "Your answers are part of the contract: if one is false, the insurer can refuse to pay a claim or cancel the cover. " +
    "Confirm only if each answer is true and complete."
  );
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

/**
 * The line and the country of the answers, when the seller does not sell them. Section 8 asks for
 * `needs_input` with the field `not_accepted`, before any other question.
 */
function linesNotSold(answers: Answers, lines: { line: string; countries: string[] }[]): FieldIssue[] {
  const line = lines.find((item) => item.line === answers.line);
  if (answers.line !== undefined && !line) {
    return [{ field: "line", issue: "not_accepted", message: `Example Pets sells ${lines.map((item) => item.line).join(", ")} insurance only.` }];
  }
  if (line && answers.country !== undefined && !line.countries.includes(String(answers.country))) {
    return [{ field: "country", issue: "not_accepted", message: "Example Pets sells pet insurance in France only." }];
  }
  return [];
}

/** The questions that are missing or not valid, against the answers schema of the seller. */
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

/** A label for an answer, from its key: "postal_code" gives "postal code". */
export function label(key: string): string {
  return key.replaceAll("_", " ");
}

export function display(value: unknown): string {
  if (value === true) return "yes";
  if (value === false) return "no";
  return String(value);
}
