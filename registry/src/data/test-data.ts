import type { AipDocument, Licence, RegisterSource } from "../schema.js";
import { fictionalDomain, fictionalUrl } from "../config.js";
import type { Listing, RegisterEntry } from "./types.js";

export const COUNTRIES = ["US", "GB", "FR"];

export const ENTRIES: RegisterEntry[] = [
  {
    country: "GB",
    regulator: "FCA",
    register: "FCA Register",
    identifier_type: "fca_frn",
    identifier: "100001",
    role: "broker",
    status: "active",
    register_status: "Authorised",
    categories: ["Insurance distribution"],
    name_in_register: "Example Pets Ltd",
    legal_name: "Example Pets Ltd",
    access: "api",
    source_url: "https://register.fca.org.uk/",
    domains: [{ domain: fictionalDomain("pets"), link: "register" }],
  },
  {
    country: "GB",
    regulator: "PRA",
    register: "FCA Register",
    identifier_type: "fca_frn",
    identifier: "100042",
    role: "insurer",
    status: "active",
    register_status: "Authorised",
    categories: ["Non-life insurance"],
    name_in_register: "Example Mutual Insurance plc",
    legal_name: "Example Mutual Insurance plc",
    access: "api",
    source_url: "https://register.fca.org.uk/",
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

export const LISTED: Listing[] = [{ domain: fictionalDomain("pets"), listed_since: "2026-10-24" }];

const fcaLicence = (identifier: string): Licence => ({
  country: "GB",
  regulator: "FCA",
  register: "FCA Register",
  identifier_type: "fca_frn",
  identifier,
  role: "broker",
  categories: ["Insurance distribution"],
  verification_url: "https://register.fca.org.uk/",
});

function petSeller(label: string, seller: Omit<AipDocument["seller"], "domain">, licence: Licence, country: string, domain = fictionalDomain(label)): AipDocument {
  return {
    version: "0.1",
    seller: { ...seller, domain },
    licences: [licence],
    lines: [{ line: "pet", countries: [country] }],
    mcp_url: fictionalUrl(label, "/mcp"),
  };
}

const examplePets = { legal_name: "Example Pets Ltd", trading_name: "Example Pets", roles: ["broker" as const], complaints_url: fictionalUrl("pets", "/complaints") };
const examplePetsConnectors = [{ host: "assistant.example.net", url: "https://assistant.example.net/apps/example-pets" }];
export const AIP_JSON: Record<string, AipDocument> = Object.fromEntries(
  [
    { ...petSeller("pets", examplePets, fcaLicence("100001"), "GB"), connectors: examplePetsConnectors },
    petSeller("petcover", { legal_name: "Pet Cover Online Ltd", roles: ["broker"] }, fcaLicence("999317"), "GB"),
    petSeller("petsdirect", { legal_name: "Example Pets Ltd", roles: ["broker"] }, fcaLicence("100001"), "GB"),
    petSeller(
      "agency",
      { legal_name: "Example Pet Agency LLC", roles: ["agent"] },
      { country: "US", regulator: "NIPR", register: "NIPR Producer Database", identifier_type: "npn", identifier: "00000000", role: "agent", subdivisions: ["US-TX", "US-OK"] },
      "US",
    ),
  ]
    .map((document): [string, AipDocument] => [document.seller.domain, document])
    .concat([[fictionalDomain("petsclone"), { ...petSeller("pets", examplePets, fcaLicence("100001"), "GB"), mcp_url: fictionalUrl("petsclone", "/mcp") }]]),
);
