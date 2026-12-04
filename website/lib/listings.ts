export const LISTING_COUNTRIES = [
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "FR", name: "France" },
];

export const LISTING_LIMITS = {
  domain: 500,
  firstName: 100,
  lastName: 100,
  email: 254,
  message: 2000,
};

export type ListingTextField = keyof typeof LISTING_LIMITS;

export type ListingValues = Record<ListingTextField, string>;

export type ListingState =
  | { status: "idle" }
  | { status: "sent" }
  | { status: "error"; message: string; values: ListingValues };

export type CheckId = "aip_json" | "mcp_server" | "tools";

export type CheckStep = {
  id: CheckId;
  title: string;
  status: "passed" | "failed" | "not_run";
  detail: string;
};

export type ClaimedLicence = {
  country: string;
  regulator: string;
  register: string;
  identifier: string;
  role: string;
};

export type SellerInfo = {
  legalName: string;
  roles: string[];
  countries: string[];
  licences: ClaimedLicence[];
};

export type ServerCheck =
  | { status: "invalid"; message: string }
  | { status: "checked"; domain: string; passed: boolean; steps: CheckStep[]; sellerInfo: SellerInfo | null };

export function checkableLicences(sellerInfo: SellerInfo): ClaimedLicence[] {
  return sellerInfo.licences.filter((licence) => LISTING_COUNTRIES.some((country) => country.code === licence.country));
}
