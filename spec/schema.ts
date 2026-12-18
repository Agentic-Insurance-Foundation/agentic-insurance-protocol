/**
 * Agentic Insurance Protocol (AIP): schema, draft 0.1
 *
 * AIP defines how an AI agent finds and prices an insurance product with any
 * seller. The customer then continues with the offer on the seller's site,
 * where they sign and pay. Draft 0.1 covers the sale only. Servicing after the
 * sale comes in a later draft.
 *
 * This file is the source of truth. `schema.json` is generated from it. Do not
 * edit `schema.json` by hand.
 *
 * AIP is an extension of MCP (https://modelcontextprotocol.io/specification/2026-07-28).
 * MCP carries every call. Each tool in this file is an MCP tool. Results go in
 * `structuredContent`, and the same JSON as text in `content`, as MCP asks for
 * clients that read only `content`. A tool MAY add a short plain-text summary
 * in a text block before the JSON.
 *
 * The key words "MUST", "MUST NOT", "REQUIRED", "SHALL", "SHALL NOT", "SHOULD",
 * "SHOULD NOT", "RECOMMENDED", "NOT RECOMMENDED", "MAY", and "OPTIONAL" are to be
 * read as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they
 * appear in all capitals.
 *
 * Status: DRAFT 0.1. A later draft MAY break compatibility with this one until 1.0.
 *
 * Inputs for this draft: the MCP tools of a pet insurer (FR), of a home and
 * motor insurer and of a US commercial insurer, the list of AI agent actions that
 * a US insurer publishes, and MCP 2026-07-28.
 */

/* ========================================================================== */
/* 1. Identity of the extension                                               */
/* ========================================================================== */

/**
 * Identifier of AIP in MCP `capabilities.extensions`. It uses the reverse
 * domain of agenticinsuranceprotocol.org, as MCP asks for third-party
 * extensions.
 */
export const EXTENSION_ID = "org.agenticinsuranceprotocol/aip";

/**
 * Name of AIP as an extension of Poppy, the Personal Agent Protocol, in the
 * `extensions` of a seller's `poppy.json`. Poppy asks a third party to start the
 * name of an extension with a domain that it controls, and MCP asks for the
 * reverse domain, so AIP has one name for each. AIP works without Poppy.
 */
export const PAP_EXTENSION_NAME = "agenticinsuranceprotocol.org/aip";

/** Version of this draft. */
export const PROTOCOL_VERSION = "0.1";

/**
 * Settings object of the extension. A server puts it under
 * `capabilities.extensions["org.agenticinsuranceprotocol/aip"]` in its MCP
 * `server/discover` response.
 */
export interface AipSettings {
  /**
   * Protocol version the server implements, "major.minor", for example "0.1".
   * Until 1.0, a client MUST treat a different minor version as a different
   * protocol.
   */
  version: string;
  /**
   * Domain of the seller's website, whose `aip.json` gives this server as its
   * `mcp_url`. It is a pointer, not a proof: the AI agent fetches that
   * `aip.json` and checks that its `mcp_url` is the address of this server.
   */
  website?: string;
}

/**
 * Who sells: the company that runs the MCP server and sells the insurance.
 */
export interface Seller {
  legal_name: string;
  trading_name?: string;
  /** Domain of the seller's website. It MUST be the domain that serves the `AipDocument`. */
  domain: string;
  /** Legal Entity Identifier, when the seller has one. The registry uses it to match one company across registers. */
  lei?: Lei;
  roles: SellerRole[];
  /** Where a customer can complain. Required by most regulators. */
  complaints_url?: Url;
}

/**
 * The AIP document of a seller, at `https://{domain}/.well-known/aip.json`,
 * where `{domain}` is the domain of the seller's website. It gives who sells,
 * the licences that the seller claims, the lines that it quotes, and the
 * address of its MCP server. The seller MUST serve it from the domain of its
 * website, with no redirect to another host, so that the document proves that
 * the seller controls that domain. The public register ties a licence to the
 * website, and this document ties the website to the MCP server.
 */
export interface AipDocument {
  /**
   * Protocol version, "major.minor", for example "0.1". Until 1.0, a client
   * MUST treat a different minor version as a different protocol.
   */
  version: string;
  seller: Seller;
  /** Every licence the seller relies on to sell on the lines of `lines`. A claim, which the AI agent checks with the AIP registry. */
  licences: Licence[];
  /**
   * The lines that the seller quotes through AIP, each with the countries
   * where it sells. The AI agent calls `get_quote` only with a line and a
   * country of this list. At least one.
   * @minItems 1
   */
  lines: SellerLine[];
  /**
   * Address of the seller's MCP server, which receives the customer's
   * answers. It MAY be on another host than the website, for example at a
   * hosting provider.
   */
  mcp_url: Url;
  /**
   * The seller's app or connector in the directory of a host, for a host that
   * cannot connect to `mcp_url` during a conversation. Each one MUST serve the
   * server of `mcp_url`.
   */
  connectors?: Connector[];
}

/** The seller's MCP server, as one host lists it in its directory of apps or connectors. */
export interface Connector {
  /** Domain of the host, for example the domain of an AI app. */
  host: string;
  /** Page of the app or the connector in the directory of that host. */
  url: Url;
}

/* ========================================================================== */
/* 2. Common types                                                            */
/* ========================================================================== */

/**
 * ISO 3166-1 alpha-2 country code, upper case.
 * @pattern ^[A-Z]{2}$
 */
export type CountryCode = string;

/**
 * ISO 3166-2 subdivision code, upper case, for example "US-CA" for California.
 * @pattern ^[A-Z]{2}-[A-Z0-9]{1,3}$
 */
export type SubdivisionCode = string;

/**
 * ISO 4217 currency code.
 * @pattern ^[A-Z]{3}$
 */
export type CurrencyCode = string;

/**
 * Legal Entity Identifier (ISO 17442): 18 letters or digits, then 2 check digits.
 * @pattern ^[A-Z0-9]{18}[0-9]{2}$
 */
export type Lei = string;

/**
 * BCP 47 language tag, for example `fr` or `en-GB`.
 * @pattern ^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$
 */
export type LanguageTag = string;

/**
 * Calendar date, ISO 8601.
 * @format date
 */
export type DateString = string;

/**
 * Date and time with offset, ISO 8601.
 * @format date-time
 */
export type DateTimeString = string;

/** @format uri */
export type Url = string;

/**
 * A decimal number as a string, so that no value is lost to floating point,
 * for example "12.90".
 * @pattern ^-?[0-9]+(\.[0-9]+)?$
 */
export type Decimal = string;

export interface Money {
  amount: Decimal;
  currency: CurrencyCode;
}

/**
 * Product line. Servers SHOULD use a value of `KnownProductLine`. Other values
 * MUST be lower case with underscores.
 * @pattern ^[a-z][a-z0-9_]*$
 */
export type ProductLine = string;

/** Common product lines. */
export type KnownProductLine =
  // Personal
  | "pet"
  | "home"
  | "renters"
  | "motor"
  | "travel"
  | "health"
  | "life"
  | "funeral"
  | "borrower_insurance"
  // Commercial
  | "professional_liability"
  | "general_liability"
  | "business_owners_policy"
  | "workers_compensation";

/* ========================================================================== */
/* 3. Seller                                                                  */
/* ========================================================================== */

/**
 * Role of a party in the distribution chain. The provider roles are in
 * `ProviderRole`.
 */
export type SellerRole =
  | ProviderRole
  // Intermediaries
  | "broker"
  | "agent"
  | "mga"
  | "comparator";

/** Kind of public register identifier. */
export type RegisterIdentifierType =
  /** France, ORIAS (insurance intermediaries). */
  | "orias_number"
  /** France, SIREN company number (9 digits), for example in REGAFI (insurers). */
  | "siren"
  /** United Kingdom, FCA Firm Reference Number. */
  | "fca_frn"
  /** United States, National Producer Number (NIPR, insurance). */
  | "npn"
  /** United States, NAIC company code of an insurer (5 digits). */
  | "naic_cocode"
  /** Legal Entity Identifier (ISO 17442), any country. Use it when the register lists the entry by its LEI. */
  | "lei"
  /** Any other register. Name it in `register`. */
  | "other";

/** One entry in a public register that gives the right to sell a product, or to carry its risk. */
export interface Licence {
  country: CountryCode;
  /** Supervising authority, for example "ACPR", "FCA", or a US state insurance department. */
  regulator: string;
  /** Name of the public register, for example "ORIAS", "REGAFI", "FCA Register", "NIPR". */
  register: string;
  identifier_type: RegisterIdentifierType;
  identifier: string;
  role: SellerRole;
  /**
   * Register categories, for example ORIAS "COA" (insurance broker) or "AGA"
   * (tied insurance agent).
   */
  categories?: string[];
  /**
   * Subdivisions where the licence applies, for example US states as ISO
   * 3166-2 codes ("US-CA"). Omit when the licence covers the whole country.
   */
  subdivisions?: SubdivisionCode[];
  /** Public page where anyone can check the entry. */
  verification_url?: Url;
}

/** One line that the seller quotes through AIP, and where. */
export interface SellerLine {
  line: ProductLine;
  /**
   * Countries where the seller sells this line. At least one.
   * @minItems 1
   */
  countries: CountryCode[];
  /**
   * Subdivisions where the seller sells this line, for example US states.
   * Each one MUST belong to a country in `countries`. Omit when the seller
   * sells in the whole of each country.
   */
  subdivisions?: SubdivisionCode[];
}

/* ========================================================================== */
/* 4. Insurers and documents                                                  */
/* ========================================================================== */

/** Role of the party that carries the risk. */
export type ProviderRole = "insurer";

/**
 * The party that carries the risk. The licensed seller answers for the
 * insurers it places cover with, so an AI agent does not check their licences.
 * The customer still has to know who insures them before they commit.
 */
export interface ProviderRef {
  name: string;
  legal_name?: string;
  role: ProviderRole;
  /** Domain the provider controls. */
  domain?: string;
  /** Legal Entity Identifier, when the provider has one. */
  lei?: Lei;
  /** The register entries that allow the provider to carry the risk, for example its authorisation as an insurer. */
  licences?: Licence[];
}

/** Kind of document. */
export type DocumentType =
  | "pre_contract_information"
  | "terms_of_business"
  | "other"
  /** Insurance Product Information Document: IDD art. 20 in France, ICOBS 6 in the United Kingdom. */
  | "ipid"
  | "general_conditions"
  /** Statement of the customer's demands and needs: IDD art. 20 in France, ICOBS 5.2 in the United Kingdom. */
  | "demands_and_needs";

/** A document of an offer, in `Offer.documents`. */
export interface InsuranceDocument {
  type: DocumentType;
  title: string;
  url: Url;
  /**
   * True when the law requires that the customer receives this document
   * before they commit, for example the IPID.
   */
  required_before_commitment: boolean;
}

/* ========================================================================== */
/* 5. Quote                                                                   */
/* ========================================================================== */

/**
 * A JSON Schema (2020-12) object that describes the questions of the seller.
 * Each property is one question. It holds the questions `line` and
 * `country`, and `subdivision` where the seller sells in part of a country
 * only.
 *
 * The schema MUST be flat: each property is one `AnswerQuestion`, with a
 * simple type, and the schema uses no keyword of logic such as `if`, `then`,
 * `else`, `allOf`, `anyOf`, `oneOf`, `not` or `$ref`. MCP form elicitation
 * uses the same subset. `required` lists only the questions that every
 * customer answers. A question that depends on another answer says when to
 * ask it, in plain words at the end of its `description`, for example "Only
 * for tenants". The seller checks it, and gives it in `missing_fields` when
 * it is missing.
 *
 * AIP does not limit what a question asks for. The rules of the customer's
 * country say which personal data an AI agent may collect and pass on.
 */
export interface AnswersSchema {
  type: "object";
  properties: { [key: string]: AnswerQuestion };
  required?: string[];
}

/**
 * One question of `AnswersSchema`: a JSON Schema of a simple type. A string
 * with `enum` is a choice from a list.
 */
export interface AnswerQuestion {
  type: "string" | "number" | "integer" | "boolean";
  /** The choices, for a question of type string. */
  enum?: string[];
  title?: string;
  /**
   * The question in plain words, so that the AI agent can ask it. A question
   * SHOULD have one. A conditional question ends it with when to ask it.
   */
  description?: string;
  /** A JSON Schema format, for example "date" or "email". */
  format?: string;
  pattern?: string;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
}

/**
 * Answers keyed by property name in `answers_schema`. AIP fixes the names of
 * three of them, so that every seller reads them the same way: `line`, a
 * line of the seller's `aip.json`; `country`, where the customer lives or where the
 * insured good is; and `subdivision`, for example a US state.
 */
export interface Answers {
  line?: ProductLine;
  country?: CountryCode;
  subdivision?: SubdivisionCode;
  [key: string]: unknown;
}

/**
 * Params of `get_quote`.
 *
 * The AI agent sends the answers that it has, with `line` and `country` from the
 * first call. When answers are missing, the server returns `needs_input` with
 * its questions and the missing fields. When `line`, `country` or
 * `subdivision` is not one that the seller's `aip.json` lists, the server returns
 * `needs_input` with that field `not_accepted`. The AI agent asks the customer, and calls `get_quote` again
 * with all the answers. This one loop replaces the tools that give the
 * questions, and the multi-step flow tools (`action`, `stateUpdates`,
 * `sessionId`) that most servers use.
 *
 * When the answers are complete and valid, the server asks the customer to
 * confirm them before it prices (see `AnswersConfirmation`). The server keeps
 * the confirmed answers with each offer, until its `valid_until`. The
 * `continue_url` of the offer opens them on the seller's site, so the customer
 * does not give them again.
 */
export interface GetQuoteParams {
  /** Every answer that the AI agent has, in each call. */
  answers: Answers;
  language?: LanguageTag;
}

/**
 * The confirmation of the answers: the `params` of the MCP form-mode
 * elicitation (`elicitation/create`) that the server sends in the result of
 * `get_quote` when the answers are complete and valid. On MCP 2026-07-28 it is an
 * input request of an `input_required` result, and the client calls `get_quote`
 * again with the customer's response. The host shows the form to the customer
 * and returns the response. The AI agent never answers it.
 *
 * The server MUST NOT return a complete quote, with offers or with `no_offer`,
 * before the customer accepts this form with `answers_true: true` for these
 * exact answers. When the client calls `get_quote` again with the response, the
 * server MUST check that the answers are the ones that the form showed, for example with an HMAC in `requestState`.
 * When the client declares no form-mode elicitation, the server returns
 * `confirmation_unavailable`. When the customer declines or cancels, it
 * returns `answers_not_confirmed`.
 *
 * The server MUST keep the confirmation with each offer: the answers, the
 * message shown, and the time.
 */
export interface AnswersConfirmation {
  mode: "form";
  /**
   * Each answer in plain words, the product and the seller. It MUST ask the
   * customer to confirm only when each answer is true and complete, and MUST
   * say that a false answer can cancel the cover or a claim.
   */
  message: string;
  requestedSchema: {
    type: "object";
    properties: {
      answers_true: { type: "boolean"; title: string; description?: string; default?: false };
    };
    required: ["answers_true"];
  };
}

export interface FieldIssue {
  field: string;
  issue: "missing" | "invalid" | "not_accepted";
  message?: string;
}

/**
 * One priced offer. A seller can return several offers: one per tier, per
 * product, per provider, or per duration. Each offer prices one tier of one
 * product. Its
 * price can change after the insurer's checks. The firm price is the one that
 * the seller's site shows at the `continue_url`, before the customer commits.
 *
 * When a server implements `get_quote`, an AI agent MUST take the price, the cover,
 * the limits and the excess that it shows the customer from the offer, and
 * MUST NOT take them from a page made for people.
 */
export interface Offer {
  offer_id: string;
  /** The name of the product, for example "Essentiel". */
  product_name: string;
  /**
   * The name of the tier that this offer prices, for example "Gold" or
   * "Essentiel 70". The cover of its pricing is the cover of that tier for
   * this customer.
   */
  tier_name: string;
  /** The insurer of this offer. The AI agent shows its name with the offer, because the customer must know it before they commit. */
  provider: ProviderRef;
  /**
   * The price and the cover. A server SHOULD give `cover.excess`,
   * `cover.limits` and `fees`. An empty `limits` means that the cover has no
   * limit.
   */
  pricing: Pricing;
  /** Last moment the customer can continue with the offer at its `continue_url`. */
  valid_until: DateTimeString;
  /**
   * Page where the customer continues with this exact offer on the seller's
   * site: they read the documents, see the firm price, give the values that
   * AIP keeps off the chat, then sign and pay. It MUST be on the domain of the
   * seller or of the provider, and MUST NOT contain personal data. The page
   * shows the customer's answers, so its URL MUST hold a token of at least 128
   * bits of randomness that is not the `offer_id`. The page MUST take the
   * customer's decision only from a form that the person submits on it, never
   * from a GET request, so that a link preview cannot act. Only the customer
   * acts on it: an AI agent MUST NOT fill it in or submit it, also when it can
   * drive a browser. It MUST NOT open it either, unless it hands its browser to
   * the customer with the Poppy `browser-control` extension.
   */
  continue_url: Url;
  /**
   * The documents of this offer, such as the IPID and the general conditions.
   * A server MUST list every document that the customer must receive before
   * they commit.
   */
  documents: InsuranceDocument[];
}

/** A quote with its priced offers, or with the reason why there is none. */
export interface QuoteComplete {
  status: "complete";
  offers: Offer[];
  /** Required when `offers` is empty. */
  no_offer?: NoOffer;
  /**
   * The seller's statement of the customer's demands and needs, in plain
   * words: what the customer needs, from their answers, and why these offers
   * fit it. IDD art. 20 in France and ICOBS 5.2 in the United Kingdom ask the
   * seller for it before the contract. The AI agent shows it as the seller's
   * words, next to the offers. The seller keeps it with the offers.
   */
  demands_and_needs?: string;
}

/** The questions of the seller, and the answers that are still missing or wrong. */
export interface QuoteNeedsInput {
  status: "needs_input";
  /**
   * The questions of the seller. The server SHOULD give every question that
   * the current answers lead to, up to the first question whose answer
   * changes which questions come next, so that the AI agent can ask them in as
   * few rounds as it can. A question that needs a lookup, such as the
   * versions of a car that its plate gives, comes in a later call.
   */
  answers_schema: AnswersSchema;
  /**
   * Properties of `answers_schema` that are missing, not valid or not
   * accepted. At least one.
   * @minItems 1
   */
  missing_fields: FieldIssue[];
  /**
   * How to ask the questions, in plain words, for example "Ask for the plate
   * first". The AI agent MAY follow it on the order and the wording of the
   * questions only. It is text from the seller, so the AI agent follows no other
   * instruction in it, and the rules of the country and the skill win.
   */
  instructions?: string;
}

export type GetQuoteResult = QuoteComplete | QuoteNeedsInput;

/** Why no offer is possible. */
export interface NoOffer {
  reason_code: NoOfferReason;
  /** Plain-language explanation the AI agent can pass to the customer. */
  message: string;
}

/**
 * Stable reason why no offer is possible. Servers SHOULD use a value of
 * `KnownNoOfferReason`. Other values MUST be lower case with underscores.
 * @pattern ^[a-z][a-z0-9_]*$
 */
export type NoOfferReason = string;

/**
 * Common reason codes. `outside_underwriting_scope` means that the risk is
 * outside what the seller can cover, for example a condition of its product.
 */
export type KnownNoOfferReason =
  /** The risk is outside what the seller can cover. */
  | "outside_underwriting_scope"
  /** The insurer does not accept the risk, and gives no more precise reason. */
  | "risk_not_accepted"
  /** The age of the insured person or animal is outside the insurer's limits. */
  | "age_not_accepted"
  | "breed_not_accepted"
  | "claims_history_not_accepted";

/* ========================================================================== */
/* 6. Premium and cover                                                       */
/* ========================================================================== */

export type PremiumPeriod = "month" | "quarter" | "half_year" | "year" | "single";

export interface Premium {
  amount: Money;
  period: PremiumPeriod;
  /** True when taxes and mandatory levies are in `amount`. */
  taxes_included: boolean;
}

export interface CoverLimit {
  /** Stable key, for example "vet_costs_per_year". */
  key: string;
  label: string;
  limit?: Money;
  /** Share of a claim paid back, from 0 to 1. Used by pet and health cover. */
  reimbursement_rate?: number;
}

/** What one excess applies to. */
export type ExcessBasis =
  /** Each claim. */
  | "per_claim"
  /** The claims of one year of cover, together. */
  | "per_year"
  /** The claims for one condition, for example one illness of a pet. */
  | "per_condition";

export interface CoverSummary {
  /** Covers included, as short labels. */
  included: string[];
  limits?: CoverLimit[];
  excess?: Money;
  /** What the excess applies to. Required when `excess` is above zero. */
  excess_basis?: ExcessBasis;
  /** Main exclusions. The full list is in the documents. */
  main_exclusions?: string[];
  /**
   * The waiting period of each cover. Each `applies_to` MUST be a label of
   * `included`. Give 0 days for a cover that starts at once, so that the wait
   * of an illness does not read as the wait of an accident.
   */
  waiting_periods?: WaitingPeriod[];
}

/** The days after the start date before a claim for one cover is paid. */
export interface WaitingPeriod {
  /** The cover it applies to: a label of `included`, for example "Illness". */
  applies_to: string;
  /** Days after the start date. 0 when the cover starts at once. */
  days: number;
}

/** A fee that the customer pays on top of the premium, for example a policy fee or a broker fee. */
export interface Fee {
  /** Stable key, for example "policy_fee". */
  key: string;
  label: string;
  amount: Money;
  /** How often the customer pays it. `single` for a fee paid once. */
  period: PremiumPeriod;
}

/** An option the customer can add (optional cover, extra service). */
export interface ProductOption {
  key: string;
  label: string;
  /** Cost of the option, in the same form as the main price. */
  price?: Premium | Money;
}

/** The price of an offer, and the cover it buys. */
export interface Pricing {
  premium: Premium;
  /** Fees on top of the premium. An empty list means that the customer pays no fee. */
  fees?: Fee[];
  cover: CoverSummary;
  /** The options in this price, as the answers asked for them. */
  options?: ProductOption[];
}

/* ========================================================================== */
/* 7. Errors                                                                  */
/* ========================================================================== */

export type AipErrorCode =
  /** A param is missing, is not valid, or conflicts with another one. `fields` lists each one. */
  | "invalid_params"
  /** The AI agent sent too many calls. It can retry after `retry_after_seconds`. */
  | "rate_limited"
  /** The server, or a system behind it such as the insurer's, does not answer. A later call can succeed. */
  | "unavailable"
  /** The seller holds no licence for this country, subdivision or line. */
  | "not_licensed"
  /** The client declares no MCP form-mode elicitation, so the customer cannot confirm the answers, and the server gives no price. */
  | "confirmation_unavailable"
  /** The customer declined or cancelled the confirmation of the answers. */
  | "answers_not_confirmed";

/**
 * Error returned in an MCP tool result with `isError: true`, in
 * `structuredContent.error`, with the same JSON as text in `content`.
 */
export interface AipError {
  code: AipErrorCode;
  message: string;
  fields?: FieldIssue[];
  /** True when the same call can succeed later with no change, as for `rate_limited` and `unavailable`. */
  retryable: boolean;
  /** When the AI agent SHOULD retry, when `retryable` is true. */
  retry_after_seconds?: number;
}

/* ========================================================================== */
/* 8. Tool index                                                              */
/* ========================================================================== */

export const TOOL_NAMES = {
  get_quote: "get_quote",
} as const;

export type ToolName = keyof typeof TOOL_NAMES;

/**
 * MCP annotation and description of each tool. A server MUST implement every
 * tool. The description is the text that a server SHOULD give the tool in MCP
 * `tools/list`, so that every AI agent reads the same words.
 */
export const TOOLS: {
  [K in ToolName]: {
    readOnlyHint: boolean;
    description: string;
  };
} = {
  get_quote: {
    readOnlyHint: true,
    description:
      "Price a risk. Send every answer you have in each call, with a line and a country from the seller's aip.json. When answers are missing, the result gives the questions as a JSON Schema and the missing answers. When all answers are in, the customer confirms them in a form that the host shows, and only then the result gives the offers, or the reason for no offer. Each offer has a continue_url, where the customer continues on the seller's site to sign and pay. The price of an offer can change after the insurer's checks.",
  },
};

/** Errors that any tool can return. */
export const COMMON_ERRORS: AipErrorCode[] = ["invalid_params", "rate_limited", "unavailable"];

/** The errors of each tool, besides `COMMON_ERRORS`. A server MUST NOT return another code. */
export const TOOL_ERRORS: { [K in ToolName]: AipErrorCode[] } = {
  get_quote: ["not_licensed", "confirmation_unavailable", "answers_not_confirmed"],
};

/** Params and result type of each tool. */
export interface ToolSignatures {
  get_quote: { params: GetQuoteParams; result: GetQuoteResult };
}
