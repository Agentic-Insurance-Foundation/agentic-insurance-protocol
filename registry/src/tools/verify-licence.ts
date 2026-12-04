import type { CallToolResult } from "@modelcontextprotocol/server";
import {
  PER_SUBDIVISION_COUNTRIES,
  type DomainLink,
  type LicenceCheck,
  type LicenceVerdict,
  type NotLicensedReason,
  type RegisterIdentifier,
  type UnknownReason,
  type VerifyLicenceParams,
  type VerifyLicenceResult,
} from "../schema.js";
import { COUNTRIES, COUNTRY_NAMES, LISTED, REGISTERS, SOURCES, aipJsonOf, registerEntries } from "../data/index.js";
import { RegisterUnavailable, type RegisterEntry } from "../data/types.js";
import { ok } from "./result.js";

export async function verifyLicence(params: VerifyLicenceParams): Promise<CallToolResult> {
  const result = await checkLicence(params);
  return ok(result, `${result.outcome.verdict}: ${result.outcome.message}`);
}

function sameEntry(a: RegisterIdentifier, b: Pick<LicenceCheck, "country" | "identifier_type" | "identifier">): boolean {
  return a.country === b.country && a.identifier_type === b.identifier_type && a.identifier === b.identifier;
}

function normalise(name: string): string {
  return name.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function sameName(shown: string | undefined, inRegister: string | undefined): boolean {
  if (!shown || !inRegister) return true;
  const a = normalise(shown);
  const b = normalise(inRegister);
  return a.includes(b) || b.includes(a);
}

function tests(params: VerifyLicenceParams): [NotLicensedReason, (entry: LicenceCheck) => boolean][] {
  return [
    ["no_entry", (entry) => entry.status !== "not_found" && (entry.country === params.country || (entry.passports ?? []).includes(params.country))],
    ["subdivision_not_covered", (entry) => !entry.subdivisions || !params.subdivision || entry.subdivisions.includes(params.subdivision)],
    ["line_not_covered", (entry) => !entry.lines || !params.line || entry.lines.includes(params.line)],
    ["licence_not_active", (entry) => entry.status === "active"],
  ];
}

export async function checkLicence(params: VerifyLicenceParams): Promise<VerifyLicenceResult> {
  const checkedAt = new Date().toISOString();
  const checkId = `chk-${crypto.randomUUID().slice(0, 8)}`;
  const { domain } = params;
  const where = COUNTRY_NAMES[params.country] ?? params.country;
  const listed = LISTED.some((item) => item.domain === domain);
  const fail = (message: string): VerifyLicenceResult => ({
    check_id: checkId,
    params,
    subject: { domain, listed },
    licences: [],
    outcome: { verdict: "unknown", reason: "aip_json_invalid", message },
    checked_at: checkedAt,
  });

  const file = `https://${domain}/.well-known/aip.json`;
  const claim = await aipJsonOf(domain);
  if (!claim) {
    return fail(`The registry could not read a valid aip.json at ${file}. Send no answers to this seller.`);
  }
  if (claim.seller.domain !== domain) {
    return fail(`The aip.json at ${file} is about another domain, not ${domain}. It is a copy, so send no answers to its server.`);
  }

  const done = (fields: Pick<VerifyLicenceResult, "subject" | "licences" | "outcome">): VerifyLicenceResult => ({
    check_id: checkId,
    params,
    ...fields,
    aip: claim,
    checked_at: checkedAt,
  });
  const unknown = (reason: UnknownReason, message: string) =>
    done({ subject: { domain, listed }, licences: [], outcome: { verdict: "unknown", reason, message } });

  if (!COUNTRIES.includes(params.country)) {
    return unknown("country_not_covered", `The registry reads no register for ${where}. It cannot say if this party holds a licence there.`);
  }
  if (PER_SUBDIVISION_COUNTRIES.includes(params.country) && !params.subdivision) {
    return unknown("subdivision_required", `Licences in ${where} apply per state. Call again with the subdivision, for example US-TX.`);
  }

  const asked: RegisterIdentifier[] = [];
  for (const item of claim.licences) {
    if (!asked.some((other) => sameEntry(other, item))) asked.push(item);
  }
  const legalName = claim.seller.legal_name;

  type Row = { entry?: RegisterEntry; check: LicenceCheck };
  let found: RegisterEntry[];
  try {
    found = await registerEntries(asked, domain);
  } catch (error) {
    if (!(error instanceof RegisterUnavailable)) throw error;
    return unknown("register_unavailable", `The registry could not read ${error.register} just now, so it cannot say if this party holds a licence in ${where}. Try again later.`);
  }
  const rows: Row[] = found.map((entry) => {
    const { legal_name: _name, domains: _domains, ...check } = entry;
    return {
      entry,
      check: { ...check, status: sameName(legalName, check.name_in_register) ? check.status : "name_mismatch", checked_at: checkedAt },
    };
  });
  for (const identifier of asked) {
    if (rows.some(({ check }) => sameEntry(identifier, check))) continue;
    const register = REGISTERS.find((item) => item.country === identifier.country && item.type === identifier.identifier_type);
    rows.push({
      check: {
        country: identifier.country,
        regulator: register?.regulator ?? "unknown",
        register: register?.register ?? "unknown",
        identifier_type: identifier.identifier_type,
        identifier: identifier.identifier,
        status: "not_found",
        access: "api",
        checked_at: checkedAt,
        source_url:
          SOURCES.find((source) => source.country === identifier.country && source.identifier_type === identifier.identifier_type)?.url ??
          register?.url ??
          "https://agenticinsuranceprotocol.org/",
      },
    });
  }
  const licences = rows.map(({ check }) => check);

  if (rows.length === 0) {
    return unknown(
      "subject_not_identified",
      `The aip.json of ${domain} claims no licence, and no register of ${where} gives ${domain}. The registry cannot say who may sell here.`,
    );
  }

  const linkOf = (row: Row | undefined): DomainLink =>
    row?.entry?.domains.find((item) => item.domain === domain)?.link ??
    (row && claim.licences.some((item) => sameEntry(item, row.check)) ? "claimed" : "not_linked");
  const linked = (row: Row | undefined) => ["register", "confirmed"].includes(linkOf(row));

  const covering = rows.filter(({ check }) => tests(params).every(([, test]) => test(check)));
  const licensed = covering.find(linked);
  let best: { passed: number; reason: NotLicensedReason; row: Row } | undefined;
  for (const row of rows) {
    const failed = tests(params).findIndex(([, test]) => !test(row.check));
    if (failed === -1) continue;
    const reason = row.check.status === "name_mismatch" && failed === 3 ? "name_mismatch" : (tests(params)[failed]?.[0] ?? "no_entry");
    if (!best || failed > best.passed) best = { passed: failed, reason, row };
  }

  const basis = licensed ?? covering[0] ?? best?.row;
  const checked = {
    ...(basis?.entry && linked(basis) ? { legal_name: basis.entry.legal_name } : {}),
    domain,
    domain_link: linkOf(basis),
    listed,
  };

  const holder = basis?.entry && linked(basis) ? basis.entry.legal_name : domain;
  const place = params.subdivision ?? where;
  let outcome: LicenceVerdict;
  if (licensed) {
    const entry = licensed.check;
    const what = `an insurance ${entry.role}`;
    const categories = entry.categories?.length ? ` (${entry.categories.join(", ")})` : "";
    outcome = {
      verdict: "licensed",
      message: `${holder} is in the ${entry.register} register (${entry.regulator}) as ${what}${categories}, and the entry is active.`,
    };
  } else if (covering[0]) {
    const entry = covering[0].check;
    const tie = linkOf(covering[0]) === "claimed" ? `only ${domain} says that it is its own` : `nothing ties it to ${domain}`;
    outcome = {
      verdict: "unknown",
      reason: "domain_not_linked",
      message: `${entry.register} has an active entry ${entry.identifier}, but ${tie}. The registry cannot say that this website belongs to the holder of the entry.`,
    };
  } else {
    const entry = best?.row.check;
    const reason = best?.reason ?? "no_entry";
    const elsewhere = rows
      .filter(({ check }) => check.status === "active" && tests(params).findIndex(([, test]) => !test(check)) === 1)
      .flatMap(({ check }) => check.subdivisions ?? []);
    const ended = entry?.valid_until
      ? `Its entry ${entry.identifier} in ${entry.register} ended on ${entry.valid_until}, and its status is now ${entry.status}.`
      : `Its entry ${entry?.identifier} in ${entry?.register} is ${entry?.status}.`;
    const messages: Record<NotLicensedReason, string> = {
      no_entry: `${entry?.register} has no entry with the number that ${domain} claims in its aip.json. This seller is not registered to sell insurance in ${where}.`,
      licence_not_active: `${holder} holds no active licence in ${place}. ${ended}${elsewhere.length ? ` It holds an active licence in ${elsewhere.join(", ")}, which does not cover a customer in ${place}.` : ""}`,
      name_mismatch: `The entry ${entry?.identifier} in ${entry?.register} is in the name of ${entry?.name_in_register}, not the legal name that ${domain} gives in its aip.json.`,
      subdivision_not_covered: `${holder} holds an active licence in ${entry?.subdivisions?.join(", ")}, but not in ${params.subdivision}.`,
      line_not_covered: `${holder} holds an active licence, but its categories do not cover ${params.line}.`,
    };
    outcome = { verdict: "not_licensed", reason, message: messages[reason] };
  }
  return done({ subject: checked, licences, outcome });
}
