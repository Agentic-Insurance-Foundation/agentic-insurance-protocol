// The sale of Example Pets: the products, the quote loop, and the offers that
// the customer opens on this site at their continue_url. Every company, price
// and document is fictional, and comes from the worked example of the spec.
// The data lives in memory, so a restart forgets the offers.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { AGE_NO_OFFER, ANSWERS_SCHEMA, DISTRIBUTOR, EXAMPLE_ORIGIN, OFFERS, PRODUCTS } from "./generated/example.js";

/** How long an offer holds. */
const OFFER_HOURS = 24;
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

/** The customer's confirmation of the answers of an offer, as section 9.1 asks the seller to keep it. */
export interface Confirmation {
  message: string;
  at: Date;
}

/** The form of section 9.1: the params of a form-mode `elicitation/create`. */
export interface AnswersConfirmation {
  mode: "form";
  message: string;
  requestedSchema: {
    type: "object";
    properties: { answers_true: { type: "boolean"; title: string; default: false } };
    required: ["answers_true"];
  };
}

/** What the client sent back for the form, when it called `quote` again. */
export type ConfirmationResponse =
  | { kind: "none" }
  | { kind: "answered"; action: "accept" | "decline" | "cancel"; answersTrue: boolean; state: string | undefined };

/** A result of `quote` for the client, or the form that the customer must confirm first. */
export type QuoteOutcome = { kind: "result"; data: object } | { kind: "confirm"; form: AnswersConfirmation; state: string };
/** An offer of this seller, with the continue_url where the customer opens it on this site. */
type Offer = (typeof OFFERS)[number];

/** Where the customer is with an offer, on the page of its continue_url. */
export type OfferState = "open" | "bought" | "expired";

/** An offer that this server gave, with what section 9.1 asks the seller to keep. */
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
  return { distributor: swap(DISTRIBUTOR), products: swap(PRODUCTS), offers: swap(OFFERS) };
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

  get distributor() {
    return this.data.distributor;
  }

  listProducts(filters: { country?: string; subdivision?: string; line?: string; insured_family?: string; insured_kind?: string }) {
    const products = this.data.products.filter((product) => {
      const scope = product.underwriting_scope;
      if (filters.line && product.line !== filters.line) return false;
      if (filters.country && !scope.geography.countries.includes(filters.country)) return false;
      if (filters.insured_family && !scope.insured.some((insured) => insured.family === filters.insured_family)) return false;
      if (filters.insured_kind && !scope.insured.some((insured) => insured.kinds.includes(filters.insured_kind ?? ""))) return false;
      return true;
    });
    return { products };
  }

  /**
   * The quote loop of section 8. With every answer valid, it prices only after the customer confirmed
   * these exact answers and options in the form of section 9.1.
   */
  quote(params: { product_id: string; answers: Answers; options?: string[] }, response: ConfirmationResponse): QuoteOutcome {
    const product = this.data.products.find((item) => item.product_id === params.product_id);
    if (!product) throw new AipError("product_not_found", `No product has the id ${params.product_id}.`);

    const issues = checkAnswers(params.answers);
    if (issues.length) return { kind: "result", data: { status: "needs_input", answers_schema: ANSWERS_SCHEMA, missing_fields: issues } };

    const answers = params.answers;
    const state = this.sign(params);
    const message = confirmationMessage(this.distributor.legal_name, product.name, answers);
    const sameAnswers = response.kind === "answered" && response.state !== undefined && equal(response.state, state);
    if (!sameAnswers) return { kind: "confirm", form: confirmationForm(message), state };
    if (response.action !== "accept" || !response.answersTrue) {
      throw new AipError("answers_not_confirmed", "The customer did not confirm the answers. Ask which answer is wrong, correct it, and call quote again.");
    }
    const confirmation: Confirmation = { message, at: new Date() };

    if (!product.underwriting_scope.geography.countries.includes(String(answers.country))) {
      return { kind: "result", data: noOffer("outside_underwriting_scope", `${product.name} covers pets that live in France.`) };
    }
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
    return { kind: "result", data: { status: "complete", offers } };
  }

  /** The HMAC of the product, the answers and the options, so that a confirmation holds only for what the form showed. */
  private sign(params: { product_id: string; answers: Answers; options?: string[] }): string {
    const canonical = JSON.stringify([params.product_id, Object.entries(params.answers).sort(([a], [b]) => a.localeCompare(b)), [...(params.options ?? [])].sort()]);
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

function noOffer(reason_code: string, message: string) {
  return { status: "complete" as const, offers: [], no_offer: { reason_code, message } };
}

/** Two signatures, compared in constant time. */
function equal(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Each answer in plain words, as section 9.1 asks of the message. */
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

/** The questions that are missing or not valid, against the answers schema of the product. */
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
