import type { DomainLink, LicenceCheck } from "../schema.js";

export interface RegisterEntry extends Omit<LicenceCheck, "checked_at"> {
  legal_name: string;
  domains: { domain: string; link: Extract<DomainLink, "register" | "confirmed"> }[];
}

export interface Listing {
  domain: string;
  listed_since: string;
}

export class RegisterUnavailable extends Error {
  constructor(readonly register: string) {
    super(`${register} did not answer`);
  }
}
