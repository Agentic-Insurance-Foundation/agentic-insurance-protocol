import type { AipDocument, DomainLink, Licence, LicenceCheck, RegisterSource } from "../schema.js";
import { fictionalDomain, fictionalUrl } from "../config.js";

/** An entry of a public register, as the registry reads it, with the domains tied to it. */
export interface RegisterEntry extends Omit<LicenceCheck, "checked_at"> {
  legal_name: string;
  domains: { domain: string; link: Extract<DomainLink, "register" | "confirmed"> }[];
}

export const COUNTRIES = ["US", "GB", "FR"];

export const ENTRIES: RegisterEntry[] = [
  {
    country: "FR",
    regulator: "ACPR",
    register: "ORIAS",
    identifier_type: "orias_number",
    identifier: "00000000",
    role: "broker",
    status: "active",
    register_status: "Inscrit",
    categories: ["COA"],
    name_in_register: "EXAMPLE PETS SAS",
    legal_name: "Example Pets SAS",
    access: "api",
    source_url: "https://www.orias.fr/",
    domains: [{ domain: fictionalDomain("pets"), link: "register" }],
  },
  {
    country: "FR",
    regulator: "ACPR",
    register: "REGAFI",
    identifier_type: "lei",
    identifier: "EXAMPLEMUTUAL0000042",
    role: "insurer",
    status: "active",
    register_status: "Actif",
    categories: ["Non-vie"],
    name_in_register: "EXAMPLE MUTUAL ASSURANCES SA",
    legal_name: "Example Mutual Assurances SA",
    access: "api",
    source_url: "https://www.regafi.fr/",
    domains: [{ domain: fictionalDomain("mutual"), link: "confirmed" }],
  },
  ...(["US-TX", "US-OK"] as const).map(
    (state): RegisterEntry => ({
      country: "US",
      regulator: state === "US-TX" ? "Texas Department of Insurance" : "Oklahoma Insurance Department",
      register: "NIPR Producer Database",
      identifier_type: "npn",
      identifier: "00000000",
      role: "agent",
      status: state === "US-TX" ? "lapsed" : "active",
      register_status: state === "US-TX" ? "Inactive" : "Active",
      categories: ["Property", "Casualty"],
      lines: ["home", "renters", "motor", "pet"],
      subdivisions: [state],
      name_in_register: "EXAMPLE PET AGENCY LLC",
      legal_name: "Example Pet Agency LLC",
      valid_until: state === "US-TX" ? "2026-08-31" : "2027-05-31",
      access: "api",
      source_url: "https://nipr.com/",
      domains: [{ domain: fictionalDomain("agency"), link: "confirmed" }],
    }),
  ),
];

export const SOURCES: RegisterSource[] = [
  { country: "FR", register: "ORIAS", regulator: "ACPR", covers: ["intermediaries"], identifier_type: "orias_number", access: "api", url: "https://www.orias.fr/" },
  { country: "FR", register: "REGAFI", regulator: "ACPR", covers: ["insurers"], identifier_type: "lei", access: "api", url: "https://www.regafi.fr/" },
  { country: "GB", register: "FCA Register", regulator: "FCA", covers: ["intermediaries", "insurers"], identifier_type: "fca_frn", access: "api", url: "https://register.fca.org.uk/" },
  { country: "US", register: "NIPR Producer Database", regulator: "State insurance departments", covers: ["intermediaries"], identifier_type: "npn", access: "api", url: "https://nipr.com/" },
];

/**
 * A server that the registry listed: it confirmed that the domain belongs to
 * the holder of the licence, and that the server has every AIP tool. The
 * registry keeps the aip.json of a listed domain from its last check, and
 * makes no new read of it.
 */
export interface Listing {
  domain: string;
  listed_since: string;
}

/** The servers that the registry lists. */
export const LISTED: Listing[] = [{ domain: fictionalDomain("pets"), listed_since: "2026-10-24" }];

/** A licence of ORIAS, as an aip.json claims it. */
const oriasLicence = (identifier: string): Licence => ({
  country: "FR",
  regulator: "ACPR",
  register: "ORIAS",
  identifier_type: "orias_number",
  identifier,
  role: "broker",
  categories: ["COA"],
  verification_url: "https://www.orias.fr/",
});

/** The aip.json of a fictional seller of pet insurance. */
function petSeller(label: string, seller: Omit<AipDocument["seller"], "domain">, licence: Licence, country: string, domain = fictionalDomain(label)): AipDocument {
  return {
    version: "0.1",
    seller: { ...seller, domain },
    licences: [licence],
    lines: [{ line: "pet", countries: [country] }],
    mcp_url: fictionalUrl(label, "/mcp"),
  };
}

/**
 * The aip.json of each fictional domain, as the registry read it. With the
 * test data, the registry reads no live file. The licences that a document
 * claims tie the domain to their entries with the link "claimed", which never
 * supports "licensed".
 *
 * Example Pets is the seller of the worked example. Pet Cover Online claims an
 * ORIAS number that the register does not have. Pets Direct copies the name and
 * the ORIAS number of Example Pets, and ORIAS ties that entry to the website of
 * Example Pets. Pets Clone copies the whole aip.json of Example Pets, with its
 * own server, so its document is about another domain.
 */
const examplePets = { legal_name: "Example Pets SAS", trading_name: "Example Pets", roles: ["broker" as const], complaints_url: fictionalUrl("pets", "/complaints") };
const examplePetsConnectors = [{ host: "assistant.example.net", url: "https://assistant.example.net/apps/example-pets" }];
export const AIP_JSON: Record<string, AipDocument> = Object.fromEntries(
  [
    { ...petSeller("pets", examplePets, oriasLicence("00000000"), "FR"), connectors: examplePetsConnectors },
    petSeller("petcover", { legal_name: "Pet Cover Online SARL", roles: ["broker"] }, oriasLicence("99031742"), "FR"),
    petSeller("petsdirect", { legal_name: "Example Pets SAS", roles: ["broker"] }, oriasLicence("00000000"), "FR"),
    petSeller(
      "agency",
      { legal_name: "Example Pet Agency LLC", roles: ["agent"] },
      { country: "US", regulator: "NIPR", register: "NIPR Producer Database", identifier_type: "npn", identifier: "00000000", role: "agent", subdivisions: ["US-TX", "US-OK"] },
      "US",
    ),
  ]
    .map((document): [string, AipDocument] => [document.seller.domain, document])
    .concat([[fictionalDomain("petsclone"), { ...petSeller("pets", examplePets, oriasLicence("00000000"), "FR"), mcp_url: fictionalUrl("petsclone", "/mcp") }]]),
);
