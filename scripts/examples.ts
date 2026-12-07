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

const insurer: ProviderRef = {
  name: "Example Mutual",
  legal_name: "Example Mutual Insurance plc",
  role: "insurer",
  domain: "mutual.example.com",
  lei: "EXAMPLEMUTUAL0000042",
  licences: [
    {
      country: "GB",
      regulator: "PRA",
      register: "FCA Register",
      identifier_type: "fca_frn",
      identifier: "100042",
      role: "insurer",
      verification_url: "https://register.fca.org.uk/",
    },
  ],
};

const aipDocument: AipDocument = {
  version: "0.1",
  seller: {
    legal_name: "Example Pets Ltd",
    trading_name: "Example Pets",
    domain: "pets.example.com",
    roles: ["broker"],
    complaints_url: "https://pets.example.com/complaints",
  },
  licences: [
    {
      country: "GB",
      regulator: "FCA",
      register: "FCA Register",
      identifier_type: "fca_frn",
      identifier: "100001",
      role: "broker",
      categories: ["Insurance distribution"],
      verification_url: "https://register.fca.org.uk/",
    },
  ],
  lines: [{ line: "pet", countries: ["GB"] }],
  mcp_url: "https://pets.example.com/mcp",
  connectors: [{ host: "assistant.example.net", url: "https://assistant.example.net/apps/example-pets" }],
};

await write("insurance-00-aip", aipDocument);

const vetFees = (amount: string): CoverLimit => ({ key: "vet_fees_per_year", label: "Vet fees per year", limit: { amount, currency: "GBP" } });
const essentialCover: CoverSummary = {
  included: ["Accident", "Illness", "Surgery"],
  limits: [vetFees("2000.00"), { key: "time_limit", label: "12 months of cover for each condition" }],
  excess: { amount: "99.00", currency: "GBP" },
  excess_basis: "per_condition",
  main_exclusions: ["Pre-existing conditions"],
  waiting_periods: [
    { applies_to: "Accident", days: 0 },
    { applies_to: "Illness", days: 14 },
    { applies_to: "Surgery", days: 14 },
  ],
};
const completeCover: CoverSummary = {
  ...essentialCover,
  limits: [vetFees("5000.00"), { key: "time_limit", label: "Lifetime cover for each condition" }],
};
const ipid: InsuranceDocument = {
  type: "ipid",
  title: "IPID Example Pets Cover",
  url: "https://pets.example.com/docs/ipid-2026-09.pdf",
  required_before_commitment: true,
};
const generalConditions: InsuranceDocument = {
  type: "general_conditions",
  title: "Policy wording",
  url: "https://pets.example.com/docs/policy-wording-2026-09.pdf",
  required_before_commitment: true,
};

const answersSchema: AnswersSchema = {
  type: "object",
  properties: {
    line: { type: "string", enum: ["pet"], description: "The line of insurance." },
    country: { type: "string", enum: ["GB"], description: "Country where the pet lives." },
    postal_code: { type: "string", description: "Postcode where the pet lives." },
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

const firstAnswers = {
  line: "pet",
  country: "GB",
  postal_code: "LS6 3AA",
  species: "cat",
  pet_name: "Miso",
  breed: "European shorthair",
  sex: "female",
  is_neutered: true,
  lifestyle: "indoor",
};

await write("insurance-04-get_quote.params.first", {
  answers: firstAnswers,
  language: "en",
});

await write("insurance-05-get_quote.result.needs_input", {
  status: "needs_input",
  answers_schema: answersSchema,
  missing_fields: [
    { field: "date_of_birth", issue: "missing", message: "An approximate date is fine." },
    { field: "currently_insured", issue: "missing" },
  ],
  instructions: "Ask about the pet first, then whether it is insured today. An approximate date of birth is fine.",
});

const answers = {
  ...firstAnswers,
  date_of_birth: "2023-04-01",
  currently_insured: false,
};
await write("insurance-06-get_quote.params.complete", {
  answers,
  language: "en",
});

const confirmation: AnswersConfirmation = {
  mode: "form",
  message:
    "Example Pets needs you to check your answers for Example Pets Cover, its pet insurance, before it gives you a price. " +
    "Miso is a female European shorthair cat, born on 1 April 2023, spayed, who stays indoors. " +
    "She lives in the United Kingdom, postcode LS6 3AA, and is not insured today. " +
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

const essential: Offer = {
  offer_id: "of-3c81",
  product_name: "Example Pets Cover",
  tier_name: "Essential",
  provider: insurer,
  pricing: {
    premium: { amount: { amount: "11.90", currency: "GBP" }, period: "month", taxes_included: true },
    fees: [],
    cover: essentialCover,
  },
  valid_until: "2026-11-19T23:59:59+00:00",
  continue_url: "https://pets.example.com/continue/Hq2xK9mVb3RtL0wPz4N8aJ",
  documents: [ipid, generalConditions],
};
const complete: Offer = {
  ...essential,
  offer_id: "of-3c82",
  tier_name: "Complete",
  continue_url: "https://pets.example.com/continue/Vb7nQ1sLx4KpZ9cWm2RtYe",
  pricing: {
    ...essential.pricing,
    premium: { amount: { amount: "18.40", currency: "GBP" }, period: "month", taxes_included: true },
    cover: completeCover,
  },
};

await write("insurance-07-get_quote.result.offers", {
  status: "complete",
  offers: [essential, complete],
  demands_and_needs:
    "You want your cat Miso, who lives with you in the United Kingdom, covered for vet fees after an accident or an illness. " +
    "Both offers pay vet fees after an accident or an illness, with an excess of 99 GBP for each condition. " +
    "Essential pays up to 2,000 GBP a year for 12 months for each condition, and Complete pays up to 5,000 GBP a year for life.",
});

await write("insurance-08-get_quote.result.no_offer", {
  status: "complete",
  offers: [],
  no_offer: {
    reason_code: "age_not_accepted",
    message: "Example Mutual does not start cover for a dog older than 9 years.",
  },
});

await write("insurance-09-get_quote.result.country_not_accepted", {
  status: "needs_input",
  answers_schema: answersSchema,
  missing_fields: [{ field: "country", issue: "not_accepted", message: "Example Pets sells pet insurance in the United Kingdom only." }],
});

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

const rulesParams: GetCountryRulesParams = { country: "GB", line: "pet" };
await write("registry-01-get_country_rules.params", rulesParams);
await write("registry-02-get_country_rules.result", { files: [await rulesFile("gb/country.md", { country: "GB" })] });

const fca = aipDocument.licences[0];
if (!fca) throw new Error("the worked example seller has no licence");

const licensedParams: VerifyLicenceParams = { domain: aipDocument.seller.domain, country: "GB", line: "pet" };

function petDocument(label: string, seller: Omit<AipDocument["seller"], "domain">, licence: AipDocument["licences"][number], country: string): AipDocument {
  return {
    version: "0.1",
    seller: { ...seller, domain: `${label}.example.com` },
    licences: [licence],
    lines: [{ line: "pet", countries: [country] }],
    mcp_url: `https://${label}.example.com/mcp`,
  };
}

function examplePetsCheck(checkId: string, readAt: DateTimeString, verdictAt: DateTimeString): VerifyLicenceResult {
  if (!fca) throw new Error("the worked example seller has no licence");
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
        country: fca.country,
        regulator: fca.regulator,
        register: fca.register,
        identifier_type: fca.identifier_type,
        identifier: fca.identifier,
        role: fca.role,
        status: "active",
        register_status: "Authorised",
        categories: fca.categories ?? [],
        name_in_register: "Example Pets Ltd",
        access: "api",
        checked_at: readAt,
        source_url: "https://register.fca.org.uk/",
      },
    ],
    outcome: {
      verdict: "licensed",
      message: "Example Pets Ltd is in the FCA Register (FCA) as an insurance broker (Insurance distribution), and the entry is active.",
    },
    aip: aipDocument,
    checked_at: verdictAt,
  };
}

await write("registry-05-verify_licence.params.licensed", licensedParams);
await write(
  "registry-06-verify_licence.result.licensed",
  examplePetsCheck("chk-4d1e", "2026-10-20T09:58:00+01:00", "2026-10-20T09:58:01+01:00"),
);

const noLicenceParams: VerifyLicenceParams = {
  domain: "petcover.example.com",
  country: "GB",
  line: "pet",
};
await write("registry-07-verify_licence.params.no_licence", noLicenceParams);
await write("registry-08-verify_licence.result.no_licence", {
  check_id: "chk-4d2a",
  params: noLicenceParams,
  subject: { domain: "petcover.example.com", domain_link: "claimed", listed: false },
  licences: [
    {
      country: "GB",
      regulator: "FCA",
      register: "FCA Register",
      identifier_type: "fca_frn",
      identifier: "999317",
      status: "not_found",
      access: "api",
      checked_at: "2026-10-20T09:59:00+01:00",
      source_url: "https://register.fca.org.uk/",
    },
  ],
  outcome: {
    verdict: "not_licensed",
    reason: "no_entry",
    message:
      "FCA Register has no entry with the number that petcover.example.com claims in its aip.json. This seller is not registered to sell insurance in the United Kingdom.",
  },
  aip: petDocument("petcover", { legal_name: "Pet Cover Online Ltd", roles: ["broker"] }, { ...fca, identifier: "999317" }, "GB"),
  checked_at: "2026-10-20T09:59:01+01:00",
});

const copiedParams: VerifyLicenceParams = {
  domain: "petsdirect.example.com",
  country: "GB",
  line: "pet",
};
const copiedCheck = examplePetsCheck("chk-4d3c", "2026-10-20T10:02:00+01:00", "2026-10-20T10:02:01+01:00");
await write("registry-11-verify_licence.params.copied", copiedParams);
await write("registry-12-verify_licence.result.copied", {
  ...copiedCheck,
  params: copiedParams,
  subject: { domain: "petsdirect.example.com", domain_link: "claimed", listed: false },
  outcome: {
    verdict: "unknown",
    reason: "domain_not_linked",
    message: `FCA Register has an active entry ${fca.identifier}, but only petsdirect.example.com says that it is its own. The registry cannot say that this website belongs to the holder of the entry.`,
  },
  aip: petDocument("petsdirect", { legal_name: aipDocument.seller.legal_name, roles: ["broker"] }, fca, "GB"),
});

const copyParams: VerifyLicenceParams = { domain: "petsclone.example.com", country: "GB", line: "pet" };
await write("registry-15-verify_licence.params.whole_copy", copyParams);
await write("registry-16-verify_licence.result.whole_copy", {
  check_id: "chk-4d4f",
  params: copyParams,
  subject: { domain: "petsclone.example.com", listed: false },
  licences: [],
  outcome: {
    verdict: "unknown",
    reason: "aip_json_invalid",
    message: "The aip.json at https://petsclone.example.com/.well-known/aip.json is about another domain, not petsclone.example.com. It is a copy, so send no answers to its server.",
  },
  checked_at: "2026-10-20T10:03:01+01:00",
});

const stateLineRulesParams: GetCountryRulesParams = { country: "US", subdivision: "US-TX", line: "pet" };
await write("registry-13-get_country_rules.params.state_line", stateLineRulesParams);
await write("registry-14-get_country_rules.result.state_line", {
  files: [await rulesFile("us/country.md", { country: "US" }), await rulesFile("us/lines/pet.md", { country: "US", line: "pet" })],
});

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
