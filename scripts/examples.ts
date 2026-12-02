// Builds the worked insurance flow. All companies, people and prices are fictional.
// Read the lines of the seller, quote a cat from the answers that Alice already gave,
// get the questions that are still open, quote with every answer, have Alice confirm
// them in a form that her host shows, and quote an older dog that gets no offer and a pet
// in a country that the seller does not cover.
// Alice continues with the first offer on Example Pets' site, at its continue_url, where she signs and pays.
// Then the registry calls: load the rules of France, check three sellers and the insurer.
// The AI agent finds a seller itself, and the registry only checks it.
import type {
  AipDocument,
  AnswersConfirmation,
  AnswersSchema,
  CoverLimit,
  CoverSummary,
  DateTimeString,
  InsuranceDocument,
  Offer,
  ProviderRef,
} from "@spec/schema";
import type {
  GetCountryRulesParams,
  LicenceCheck,
  RulesFile,
  VerifyLicenceParams,
  VerifyLicenceResult,
} from "@spec/registry";
import { join } from "node:path";
import { examplePath, type ExampleName, type Examples } from "./example-files";

async function write<K extends ExampleName>(name: K, data: Examples[K]): Promise<void> {
  await Bun.write(examplePath(name), JSON.stringify(data, null, 2) + "\n");
}

/* Seller */

const insurer: ProviderRef = {
  name: "Example Mutual",
  legal_name: "Example Mutual Assurances SA",
  role: "insurer",
  domain: "mutual.example.com",
  lei: "EXAMPLEMUTUAL0000042",
  licences: [
    {
      country: "FR",
      regulator: "ACPR",
      register: "REGAFI",
      identifier_type: "lei",
      identifier: "EXAMPLEMUTUAL0000042",
      role: "insurer",
      verification_url: "https://www.regafi.fr/",
    },
  ],
};

/* The AIP document of the seller, at https://pets.example.com/.well-known/aip.json */

const aipDocument: AipDocument = {
  version: "0.1",
  seller: {
    legal_name: "Example Pets SAS",
    trading_name: "Example Pets",
    domain: "pets.example.com",
    roles: ["broker"],
    complaints_url: "https://pets.example.com/complaints",
  },
  licences: [
    {
      country: "FR",
      regulator: "ACPR",
      register: "ORIAS",
      identifier_type: "orias_number",
      identifier: "00000000",
      role: "broker",
      categories: ["COA"],
      verification_url: "https://www.orias.fr/",
    },
  ],
  lines: [{ line: "pet", countries: ["FR"] }],
  mcp_url: "https://pets.example.com/mcp",
  connectors: [{ host: "assistant.example.net", url: "https://assistant.example.net/apps/example-pets" }],
};

await write("insurance-00-aip", aipDocument);

/* The cover of the two tiers, the option and the documents */

const vetCosts70: CoverLimit = {
  key: "vet_costs_per_year",
  label: "Vet costs per year",
  limit: { amount: "1500.00", currency: "EUR" },
  reimbursement_rate: 0.7,
};
const cover70: CoverSummary = {
  included: ["Accident", "Illness", "Surgery"],
  limits: [vetCosts70],
  excess: { amount: "0.00", currency: "EUR" },
  main_exclusions: ["Pre-existing conditions"],
  waiting_periods: [
    { applies_to: "Accident", days: 0 },
    { applies_to: "Illness", days: 45 },
    { applies_to: "Surgery", days: 45 },
  ],
};
const cover90: CoverSummary = {
  ...cover70,
  limits: [{ ...vetCosts70, limit: { amount: "2500.00", currency: "EUR" }, reimbursement_rate: 0.9 }],
};
const ipid: InsuranceDocument = {
  type: "ipid",
  title: "IPID Example Pets Essentiel",
  url: "https://pets.example.com/docs/ipid-essentiel-2026-09.pdf",
  required_before_commitment: true,
};
const generalConditions: InsuranceDocument = {
  type: "general_conditions",
  title: "Conditions générales",
  url: "https://pets.example.com/docs/cg-2026-09.pdf",
  required_before_commitment: true,
};

/* First quote, with the answers that Alice already gave. The agent read the
   breed from her photo. The result gives the questions that are still open. */

const answersSchema: AnswersSchema = {
  type: "object",
  properties: {
    line: { type: "string", enum: ["pet"], description: "The line of insurance." },
    country: { type: "string", enum: ["FR"], description: "Country where the pet lives." },
    postal_code: { type: "string", description: "Postal code where the pet lives." },
    species: { type: "string", enum: ["dog", "cat"], description: "Is the pet a cat or a dog?" },
    pet_name: { type: "string", description: "Name of the pet." },
    breed: { type: "string", description: "Breed of the pet." },
    sex: { type: "string", enum: ["female", "male"], description: "Sex of the pet." },
    is_neutered: { type: "boolean", description: "Is the pet neutered or spayed?" },
    date_of_birth: { type: "string", format: "date", description: "Date of birth of the pet. An approximate date is fine." },
    lifestyle: { type: "string", enum: ["indoor", "outdoor"], description: "Does the pet go outside?" },
    currently_insured: { type: "boolean", description: "Is the pet insured with another company today?" },
  },
  required: ["line", "country", "postal_code", "species", "pet_name", "breed", "sex", "is_neutered", "date_of_birth", "currently_insured"],
};

const firstAnswers = { line: "pet", country: "FR", postal_code: "69003", species: "cat", pet_name: "Miso", breed: "European shorthair" };

await write("insurance-04-get_quote.params.first", {
  answers: firstAnswers,
  language: "en",
});

await write("insurance-05-get_quote.result.needs_input", {
  status: "needs_input",
  answers_schema: answersSchema,
  missing_fields: [
    { field: "sex", issue: "missing" },
    { field: "is_neutered", issue: "missing" },
    { field: "date_of_birth", issue: "missing", message: "An approximate date is fine." },
    { field: "currently_insured", issue: "missing" },
  ],
  instructions: "Ask about the pet first, then whether it is insured today. An approximate date of birth is fine.",
});

/* Quote with every answer. Alice gives the rest of them in the conversation. */

const answers = {
  ...firstAnswers,
  sex: "female",
  is_neutered: true,
  date_of_birth: "2023-04-01",
  lifestyle: "indoor",
  currently_insured: false,
};
await write("insurance-06-get_quote.params.complete", {
  answers,
  language: "en",
});

/* The answers are complete, so Example Pets asks Alice to confirm them before it prices.
   Her host shows this form. The AI agent never answers it. */

const confirmation: AnswersConfirmation = {
  mode: "form",
  message:
    "Example Pets needs you to check your answers for Essentiel pet insurance before it gives you a price. " +
    "Miso is a female European shorthair cat, born on 1 April 2023, spayed, who stays indoors. " +
    "She lives in France, postal code 69003, and is not insured today. " +
    "Your answers are part of the contract: if one is false, Example Mutual can refuse to pay a claim or cancel the cover. " +
    "Confirm only if each answer is true and complete.",
  requestedSchema: {
    type: "object",
    properties: {
      answers_true: { type: "boolean", title: "My answers are true and complete", default: false },
    },
    required: ["answers_true"],
  },
};

await write("insurance-06-get_quote.confirmation", confirmation);

const offer70: Offer = {
  offer_id: "of-3c81",
  product_name: "Essentiel",
  tier_name: "Essentiel 70",
  provider: insurer,
  pricing: {
    premium: { amount: { amount: "14.90", currency: "EUR" }, period: "month", taxes_included: true },
    fees: [],
    cover: cover70,
  },
  valid_until: "2026-11-19T23:59:59+01:00",
  continue_url: "https://pets.example.com/continue/Hq2xK9mVb3RtL0wPz4N8aJ",
  documents: [ipid, generalConditions],
};
const offer90: Offer = {
  ...offer70,
  offer_id: "of-3c82",
  tier_name: "Essentiel 90",
  continue_url: "https://pets.example.com/continue/Vb7nQ1sLx4KpZ9cWm2RtYe",
  pricing: {
    ...offer70.pricing,
    premium: { amount: { amount: "21.40", currency: "EUR" }, period: "month", taxes_included: true },
    cover: cover90,
  },
};

await write("insurance-07-get_quote.result.offers", {
  status: "complete",
  offers: [offer70, offer90],
  demands_and_needs:
    "You want your cat Miso, who lives with you in France, covered for vet costs after an accident or an illness. " +
    "Both offers pay back vet costs after an accident or an illness, with no excess. " +
    "Essentiel 70 pays back 70% up to 1,500 EUR a year, and Essentiel 90 pays back 90% up to 2,500 EUR a year.",
});

/* A quote with no offer, and a country that the seller does not cover */

await write("insurance-08-get_quote.result.no_offer", {
  status: "complete",
  offers: [],
  no_offer: {
    reason_code: "age_not_accepted",
    message: "Example Mutual does not start cover for a dog older than 9 years.",
  },
});

// An agent that follows the rules does not send this quote, because the lines of
// the aip.json give France only. The server refuses the country anyway, before
// any other question.
await write("insurance-09-get_quote.result.country_not_accepted", {
  status: "needs_input",
  answers_schema: answersSchema,
  missing_fields: [{ field: "country", issue: "not_accepted", message: "Example Pets sells pet insurance in France only." }],
});

/* Registry: load the rules of France, find Example Pets with its licence check, check three sellers, check the insurer */

/** A rules file of the skill as the registry serves it: the text unchanged. */
async function rulesFile(
  path: string,
  fields: Omit<RulesFile, "owner" | "status" | "language" | "version" | "effective_from" | "content" | "url" | "skill_uri">,
): Promise<RulesFile> {
  const content = await Bun.file(
    join(import.meta.dir, "..", "skills", "agentic-insurance-protocol", "references", "countries", path),
  ).text();
  const version = /^version: (.+)$/m.exec(content)?.[1] ?? "";
  return {
    ...fields,
    version,
    owner: "AIP maintainers",
    status: "draft",
    language: "en",
    effective_from: "2026-10-24",
    content,
    url: `https://registry.example.com/rules/${path.replace(/\.md$/, "")}/${version}.md`,
    skill_uri: `skill://agentic-insurance-protocol/references/countries/${path}`,
  };
}

const rulesParams: GetCountryRulesParams = { country: "FR", line: "pet" };
await write("registry-01-get_country_rules.params", rulesParams);
await write("registry-02-get_country_rules.result", { files: [await rulesFile("fr/country.md", { country: "FR" })] });

const orias = aipDocument.licences[0];
if (!orias) throw new Error("the worked example seller has no licence");

const licensedParams: VerifyLicenceParams = { domain: aipDocument.seller.domain, country: "FR", line: "pet" };

/** The aip.json of another fictional seller of pet insurance, as the registry reads it. */
function petDocument(label: string, seller: Omit<AipDocument["seller"], "domain">, licence: AipDocument["licences"][number], country: string): AipDocument {
  return {
    version: "0.1",
    seller: { ...seller, domain: `${label}.example.com` },
    licences: [licence],
    lines: [{ line: "pet", countries: [country] }],
    mcp_url: `https://${label}.example.com/mcp`,
  };
}

/** A check of Example Pets in ORIAS, as `verify_licence` gives it, with the aip.json that the registry read. */
function examplePetsCheck(checkId: string, readAt: DateTimeString, verdictAt: DateTimeString): VerifyLicenceResult {
  if (!orias) throw new Error("the worked example seller has no licence");
  return {
    check_id: checkId,
    params: licensedParams,
    subject: {
      legal_name: aipDocument.seller.legal_name,
      domain: aipDocument.seller.domain,
      domain_link: "register",
      listed: true,
    },
    licences: [
      {
        country: orias.country,
        regulator: orias.regulator,
        register: orias.register,
        identifier_type: orias.identifier_type,
        identifier: orias.identifier,
        role: orias.role,
        status: "active",
        register_status: "Inscrit",
        categories: orias.categories ?? [],
        name_in_register: "EXAMPLE PETS SAS",
        access: "api",
        checked_at: readAt,
        source_url: "https://www.orias.fr/",
      },
    ],
    outcome: {
      verdict: "licensed",
      message: "Example Pets SAS is in the ORIAS register (ACPR) as an insurance broker (COA), and the entry is active.",
    },
    aip: aipDocument,
    checked_at: verdictAt,
  };
}

// Alice names Example Pets herself, so the agent checks it with verify_licence before it sends any answer.
await write("registry-05-verify_licence.params.licensed", licensedParams);
await write(
  "registry-06-verify_licence.result.licensed",
  examplePetsCheck("chk-4d1e", "2026-10-20T09:58:00+02:00", "2026-10-20T09:58:01+02:00"),
);

// A seller that the agent found on the web. Its legal notice gives an ORIAS number that does not exist.
const noLicenceParams: VerifyLicenceParams = {
  domain: "petcover.example.com",
  country: "FR",
  line: "pet",
};
await write("registry-07-verify_licence.params.no_licence", noLicenceParams);
await write("registry-08-verify_licence.result.no_licence", {
  check_id: "chk-4d2a",
  params: noLicenceParams,
  subject: { domain: "petcover.example.com", domain_link: "claimed", listed: false },
  licences: [
    {
      country: "FR",
      regulator: "ACPR",
      register: "ORIAS",
      identifier_type: "orias_number",
      identifier: "99031742",
      status: "not_found",
      access: "api",
      checked_at: "2026-10-20T09:59:00+02:00",
      source_url: "https://www.orias.fr/",
    },
  ],
  outcome: {
    verdict: "not_licensed",
    reason: "no_entry",
    message:
      "ORIAS has no entry with the number 99031742, and no entry in the name of Pet Cover Online SARL. This seller is not registered to sell insurance in France.",
  },
  aip: petDocument("petcover", { legal_name: "Pet Cover Online SARL", roles: ["broker"] }, { ...orias, identifier: "99031742" }, "FR"),
  checked_at: "2026-10-20T09:59:01+02:00",
});

// A site that copies the name and the ORIAS number of Example Pets in its aip.json. The entry is
// real and active, but ORIAS gives the website of Example Pets, so nothing ties it to this domain.
const copiedParams: VerifyLicenceParams = {
  domain: "petsdirect.example.com",
  country: "FR",
  line: "pet",
};
const copiedCheck = examplePetsCheck("chk-4d3c", "2026-10-20T10:02:00+02:00", "2026-10-20T10:02:01+02:00");
await write("registry-11-verify_licence.params.copied", copiedParams);
await write("registry-12-verify_licence.result.copied", {
  ...copiedCheck,
  params: copiedParams,
  subject: { domain: "petsdirect.example.com", domain_link: "claimed", listed: false },
  outcome: {
    verdict: "unknown",
    reason: "domain_not_linked",
    message: `ORIAS has an active entry ${orias.identifier}, but only petsdirect.example.com says that it is its own. The registry cannot say that this website belongs to the holder of the entry.`,
  },
  aip: petDocument("petsdirect", { legal_name: aipDocument.seller.legal_name, roles: ["broker"] }, orias, "FR"),
});

// A site that copies the whole aip.json of Example Pets, and only changes mcp_url to its own server.
// The copy is about pets.example.com, so it does not speak for this site.
const copyParams: VerifyLicenceParams = { domain: "petsclone.example.com", country: "FR", line: "pet" };
await write("registry-15-verify_licence.params.whole_copy", copyParams);
await write("registry-16-verify_licence.result.whole_copy", {
  check_id: "chk-4d4f",
  params: copyParams,
  subject: { domain: "petsclone.example.com", listed: false },
  licences: [],
  outcome: {
    verdict: "unknown",
    reason: "aip_json_invalid",
    message: `The aip.json at https://petsclone.example.com/.well-known/aip.json is about ${aipDocument.seller.domain}, not petsclone.example.com. It is a copy, so send no answers to its server.`,
  },
  checked_at: "2026-10-20T10:03:01+02:00",
});

// Another sale, for a cat in Texas: the rules of the United States, then the rules of pet insurance there.
// Texas has no file of its own yet, so the result holds two files.
const stateLineRulesParams: GetCountryRulesParams = { country: "US", subdivision: "US-TX", line: "pet" };
await write("registry-13-get_country_rules.params.state_line", stateLineRulesParams);
await write("registry-14-get_country_rules.result.state_line", {
  files: [await rulesFile("us/country.md", { country: "US" }), await rulesFile("us/lines/pet.md", { country: "US", line: "pet" })],
});

// A US agency that the registry listed. Its Texas licence lapsed, so the registry removed it from the listing.
const lapsedParams: VerifyLicenceParams = {
  domain: "agency.example.com",
  country: "US",
  subdivision: "US-TX",
  line: "pet",
};
const agencyLicence = {
  country: "US",
  register: "NIPR Producer Database",
  identifier_type: "npn",
  identifier: "00000000",
  role: "agent",
  categories: ["Property", "Casualty"],
  lines: ["home", "renters", "motor", "pet"],
  name_in_register: "EXAMPLE PET AGENCY LLC",
  access: "api",
  checked_at: "2026-10-21T15:40:00-05:00",
  source_url: "https://nipr.com/",
} satisfies Partial<LicenceCheck>;
await write("registry-09-verify_licence.params.lapsed", lapsedParams);
await write("registry-10-verify_licence.result.lapsed", {
  check_id: "chk-7b90",
  params: lapsedParams,
  subject: {
    legal_name: "Example Pet Agency LLC",
    domain: "agency.example.com",
    domain_link: "confirmed",
    listed: false,
  },
  licences: [
    {
      ...agencyLicence,
      regulator: "Texas Department of Insurance",
      subdivisions: ["US-TX"],
      status: "lapsed",
      register_status: "Inactive",
      valid_until: "2026-08-31",
    },
    {
      ...agencyLicence,
      regulator: "Oklahoma Insurance Department",
      subdivisions: ["US-OK"],
      status: "active",
      register_status: "Active",
      valid_until: "2027-05-31",
    },
  ],
  outcome: {
    verdict: "not_licensed",
    reason: "licence_not_active",
    message:
      "Example Pet Agency LLC holds no active licence in US-TX. Its entry 00000000 in NIPR Producer Database ended on 2026-08-31, and its status is now lapsed. It holds an active licence in US-OK, which does not cover a customer in US-TX.",
  },
  aip: petDocument(
    "agency",
    { legal_name: "Example Pet Agency LLC", roles: ["agent"] },
    { country: "US", regulator: "NIPR", register: "NIPR Producer Database", identifier_type: "npn", identifier: "00000000", role: "agent", subdivisions: ["US-TX", "US-OK"] },
    "US",
  ),
  checked_at: "2026-10-21T15:40:01-05:00",
});

console.log("examples written");
