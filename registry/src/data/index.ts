import type { AipDocument, RegisterIdentifier, RegisterIdentifierType, RegisterSource } from "../schema.js";
import { fetchAipJson } from "../aip-json.js";
import { SANDBOX, TEST_DATA } from "../config.js";
import * as sandbox from "./sandbox.js";
import * as test from "./test-data.js";
import type { Listing, RegisterEntry } from "./types.js";

export const COUNTRIES: string[] = TEST_DATA ? test.COUNTRIES : SANDBOX ? sandbox.COUNTRIES : [];
export const SOURCES: RegisterSource[] = TEST_DATA ? test.SOURCES : SANDBOX ? sandbox.SOURCES : [];
export const LISTED: Listing[] = TEST_DATA ? test.LISTED : SANDBOX ? sandbox.LISTED : [];

export async function registerEntries(claimed: RegisterIdentifier[], domain: string): Promise<RegisterEntry[]> {
  if (SANDBOX) return sandbox.registerEntries(claimed, domain);
  if (!TEST_DATA) return [];
  return test.ENTRIES.filter(
    (entry) =>
      claimed.some((item) => item.country === entry.country && item.identifier_type === entry.identifier_type && item.identifier === entry.identifier) ||
      entry.domains.some((item) => item.domain === domain),
  );
}

export async function aipJsonOf(domain: string): Promise<AipDocument | undefined> {
  if (TEST_DATA) return test.AIP_JSON[domain];
  if (SANDBOX) return sandbox.aipJsonOf(domain);
  return fetchAipJson(domain);
}

export const COUNTRY_NAMES: Record<string, string> = { US: "the United States", GB: "the United Kingdom", FR: "France" };

export const REGISTERS: { country: string; type: RegisterIdentifierType; regulator: string; register: string; url: string }[] = [
  { country: "FR", type: "orias_number", regulator: "ACPR", register: "ORIAS", url: "https://www.orias.fr/" },
  { country: "FR", type: "lei", regulator: "ACPR", register: "REGAFI", url: "https://www.regafi.fr/" },
  { country: "FR", type: "siren", regulator: "ACPR", register: "REGAFI", url: "https://www.regafi.fr/" },
  { country: "GB", type: "fca_frn", regulator: "FCA", register: "FCA Register", url: "https://register.fca.org.uk/" },
  { country: "US", type: "npn", regulator: "State insurance departments", register: "NIPR Producer Database", url: "https://nipr.com/" },
  { country: "US", type: "naic_cocode", regulator: "NAIC", register: "NAIC Company Search", url: "https://content.naic.org/cis_consumer_information.htm" },
];
