import { AipDocument, type LicenceStatus, type RegisterIdentifier, type RegisterSource } from "../schema.js";
import { fictionalLabel, fictionalUrl } from "../config.js";
import { fetchAipJson } from "../aip-json.js";
import * as test from "./test-data.js";
import { RegisterUnavailable, type Listing, type RegisterEntry } from "./types.js";

const TIMEOUT_MS = 5000;
const MAX_BYTES = 64 * 1024;
const RECHECK_DAYS = 7;

interface SandboxRegister {
  label: string;
  source: Omit<RegisterSource, "url">;
  role: RegisterEntry["role"];
  statuses: Record<string, LicenceStatus>;
}

const REGISTERS: SandboxRegister[] = [
  {
    label: "orias",
    source: { country: "FR", register: "ORIAS", regulator: "ACPR", covers: ["intermediaries"], identifier_type: "orias_number", access: "api" },
    role: "broker",
    statuses: { Inscrit: "active", "Radié": "lapsed" },
  },
  {
    label: "regafi",
    source: { country: "FR", register: "REGAFI", regulator: "ACPR", covers: ["insurers"], identifier_type: "lei", access: "api" },
    role: "insurer",
    statuses: { Actif: "active" },
  },
  {
    label: "nipr",
    source: { country: "US", register: "NIPR Producer Database", regulator: "State insurance departments", covers: ["intermediaries"], identifier_type: "npn", access: "api" },
    role: "agent",
    statuses: { Active: "active", Pending: "pending", Inactive: "lapsed" },
  },
];

export const COUNTRIES = [...new Set(REGISTERS.map((register) => register.source.country))];
export const SOURCES: RegisterSource[] = REGISTERS.map((register) => ({ ...register.source, url: fictionalUrl(register.label, "/") }));
export const LISTED: Listing[] = test.LISTED;

interface RegisterRecord {
  identifier: string;
  name: string;
  status: string;
  role?: RegisterEntry["role"];
  categories?: string[];
  lines?: RegisterEntry["lines"];
  subdivisions?: RegisterEntry["subdivisions"];
  valid_until?: string;
  website?: string;
  url: string;
}

const CONFIRMED = test.ENTRIES.flatMap((entry) =>
  entry.domains.filter((item) => item.link === "confirmed").map((item) => ({ register: entry.register, identifier: entry.identifier, domain: item.domain })),
);

async function read(register: SandboxRegister, query: Record<string, string>): Promise<RegisterRecord[]> {
  const url = fictionalUrl(register.label, `/api/entries?${new URLSearchParams(query)}`);
  try {
    const response = await fetch(url, { headers: { accept: "application/json" }, redirect: "error", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new Error(String(response.status));
    const body = (await response.json()) as { entries?: RegisterRecord[] };
    return body.entries ?? [];
  } catch {
    throw new RegisterUnavailable(register.source.register);
  }
}

function toEntry(register: SandboxRegister, record: RegisterRecord): RegisterEntry {
  const status = register.statuses[record.status];
  if (!status) throw new RegisterUnavailable(register.source.register);
  const { source } = register;
  const domains: RegisterEntry["domains"] = [
    ...(record.website ? [{ domain: record.website, link: "register" as const }] : []),
    ...CONFIRMED.filter((item) => item.register === source.register && item.identifier === record.identifier).map((item) => ({ domain: item.domain, link: "confirmed" as const })),
  ];
  return {
    country: source.country,
    regulator: source.regulator,
    register: source.register,
    identifier_type: source.identifier_type,
    identifier: record.identifier,
    role: record.role ?? register.role,
    status,
    register_status: record.status,
    ...(record.categories ? { categories: record.categories } : {}),
    ...(record.lines ? { lines: record.lines } : {}),
    ...(record.subdivisions ? { subdivisions: record.subdivisions } : {}),
    name_in_register: record.name,
    ...(record.valid_until ? { valid_until: record.valid_until } : {}),
    access: source.access,
    source_url: record.url,
    legal_name: record.name,
    domains,
  };
}

export async function registerEntries(claimed: RegisterIdentifier[], domain: string): Promise<RegisterEntry[]> {
  const reads = REGISTERS.flatMap((register) => [
    read(register, { website: domain }).then((records) => records.map((record) => toEntry(register, record))),
    ...claimed
      .filter((item) => item.country === register.source.country && item.identifier_type === register.source.identifier_type)
      .map((item) => read(register, { identifier: item.identifier }).then((records) => records.map((record) => toEntry(register, record)))),
  ]);
  const entries = (await Promise.all(reads)).flat();
  return entries.filter(
    (entry, index) => entries.findIndex((other) => other.register === entry.register && other.identifier === entry.identifier && other.subdivisions?.join() === entry.subdivisions?.join()) === index,
  );
}

const copies = new Map<string, { document: AipDocument; at: number }>();

export async function aipJsonOf(domain: string): Promise<AipDocument | undefined> {
  const listed = LISTED.some((item) => item.domain === domain);
  const copy = copies.get(domain);
  if (listed && copy && Date.now() - copy.at < RECHECK_DAYS * 24 * 3600 * 1000) return copy.document;
  const label = fictionalLabel(domain);
  const document = label ? await readFictional(fictionalUrl(label, "/.well-known/aip.json")) : await fetchAipJson(domain);
  if (listed && document) copies.set(domain, { document, at: Date.now() });
  return document;
}

async function readFictional(url: string): Promise<AipDocument | undefined> {
  try {
    const response = await fetch(url, { headers: { accept: "application/json" }, redirect: "error", signal: AbortSignal.timeout(TIMEOUT_MS) });
    const body = await response.text();
    if (!response.ok || body.length > MAX_BYTES) return undefined;
    const parsed = AipDocument.safeParse(JSON.parse(body));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}
