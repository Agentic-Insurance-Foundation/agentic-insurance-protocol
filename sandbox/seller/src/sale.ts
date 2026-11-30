// The sale of Example Pets: the products, the quote loop, the applications and
// their state. Every company, price and document is fictional, and comes from
// the worked example of the spec. The data lives in memory, so a restart
// forgets the offers and the applications.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { AGE_NO_OFFER, ANSWERS_SCHEMA, DISTRIBUTOR, EXAMPLE_ORIGIN, OFFERS, PRODUCTS } from "./generated/example.js";

/** How long an offer holds, and how long an application waits for the customer. */
const OFFER_HOURS = 24;
const APPLICATION_HOURS = 2;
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
/** An offer of this seller. A level 3 server takes applications, so its offers need no handoff_url. */
type Offer = Omit<(typeof OFFERS)[number], "handoff_url">;

export type ApplicationState = "waiting" | "approved" | "refused" | "expired";

export interface Application {
  id: string;
  key: string;
  /** The token in the URL of the approval page. */
  token: string;
  offer: Offer;
  answers: Answers;
  confirmation: Confirmation;
  parties: Party[];
  summary: string;
  expiresAt: Date;
  state: ApplicationState;
}

export interface Party {
  party_ref?: string;
  kind?: string;
  roles?: string[];
  display_name?: string;
  [key: string]: unknown;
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
  private readonly offers = new Map<string, { offer: Offer; answers: Answers; confirmation: Confirmation; validUntil: Date }>();
  private readonly applications = new Map<string, Application>();
  private readonly byToken = new Map<string, string>();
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
      const { handoff_url: _handoff, ...rest } = template;
      const offer = { ...rest, offer_id: `of-${randomBytes(6).toString("hex")}`, valid_until: validUntil.toISOString() };
      this.offers.set(offer.offer_id, { offer, answers, confirmation, validUntil });
      return offer;
    });
    return { kind: "result", data: { status: "complete", offers } };
  }

  /** The HMAC of the product, the answers and the options, so that a confirmation holds only for what the form showed. */
  private sign(params: { product_id: string; answers: Answers; options?: string[] }): string {
    const canonical = JSON.stringify([params.product_id, Object.entries(params.answers).sort(([a], [b]) => a.localeCompare(b)), [...(params.options ?? [])].sort()]);
    return createHmac("sha256", this.secret).update(canonical).digest("base64url");
  }

  submitApplication(params: { offer_id: string; parties: Party[] }) {
    const stored = this.offers.get(params.offer_id);
    if (!stored) throw new AipError("offer_not_found", `No offer has the id ${params.offer_id}.`);
    if (stored.validUntil.getTime() < Date.now()) throw new AipError("offer_expired", "This offer is past its valid_until. Quote again.");
    if (!params.parties.some((party) => party.roles?.includes("subscriber"))) {
      throw new AipError("invalid_params", "One party needs the role subscriber.", [{ field: "parties", issue: "invalid", message: "No party has the role subscriber." }]);
    }

    const application: Application = {
      id: `app-${randomBytes(6).toString("hex")}`,
      key: random(18),
      token: random(16),
      offer: stored.offer,
      answers: stored.answers,
      confirmation: stored.confirmation,
      parties: params.parties,
      summary: summary(stored.offer, stored.answers, this.data.products),
      expiresAt: hoursFromNow(APPLICATION_HOURS),
      state: "waiting",
    };
    this.applications.set(application.id, application);
    this.byToken.set(application.token, application.id);
    return {
      application_id: application.id,
      application_key: application.key,
      summary: application.summary,
      url: `${this.origin}/approve/${application.token}`,
      expires_at: application.expiresAt.toISOString(),
    };
  }

  getApplication(params: { application_id: string; application_key: string }) {
    const application = this.applications.get(params.application_id);
    if (!application || application.key !== params.application_key) {
      throw new AipError("application_not_found", "No application has this application_id with this application_key.");
    }
    return { application_id: application.id, state: this.state(application) };
  }

  /** The application of an approval page, by the token in its URL. */
  byPageToken(token: string): Application | undefined {
    const id = this.byToken.get(token);
    return id ? this.applications.get(id) : undefined;
  }

  state(application: Application): ApplicationState {
    if (application.state === "waiting" && application.expiresAt.getTime() < Date.now()) application.state = "expired";
    return application.state;
  }

  /** The customer's decision on the page. The answers are already confirmed, so the approval needs nothing more. */
  decide(application: Application, action: "approve" | "refuse"): void {
    if (this.state(application) !== "waiting") return;
    application.state = action === "approve" ? "approved" : "refused";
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

/** The summary of an application, as `SubmitApplicationResult.summary` asks: the price, and each answer that the customer confirmed. */
function summary(offer: Offer, answers: Answers, products: ReturnType<typeof catalog>["products"]): string {
  const product = products.find((item) => item.product_id === offer.product_id);
  const tier = product?.tiers.find((item) => item.key === offer.tier);
  const premium = offer.pricing.premium;
  const limit = offer.pricing.cover.limits[0];
  const rate = limit?.reimbursement_rate ? `${Math.round(limit.reimbursement_rate * 100)}% of vet costs` : "vet costs";
  const cap = limit?.limit ? ` up to ${limit.limit.amount} ${limit.limit.currency} a year` : "";
  return [
    `Apply for ${tier?.name ?? offer.tier} with ${offer.provider.name}: ${premium.amount.amount} ${premium.amount.currency} a ${premium.period}, ${rate}${cap}, excess ${offer.pricing.cover.excess.amount} ${offer.pricing.cover.excess.currency}, no fees.`,
    `The answers you confirmed: ${answersText(answers)}.`,
    "Read the documents, then approve. Then you sign and pay on the same page.",
  ].join(" ");
}
