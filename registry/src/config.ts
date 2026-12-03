export const TEST_DATA = process.env.TEST_DATA === "1";

export const SANDBOX = process.env.SANDBOX === "1";
if (TEST_DATA && SANDBOX) throw new Error("Set TEST_DATA=1 or SANDBOX=1, not both.");

export function publicUrl(): string {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return `http://localhost:${process.env.PORT ?? 3000}`;
}

function fictionalOrigin(label: string): URL {
  const template = process.env.FICTIONAL_ORIGIN ?? "https://{label}.example.com";
  if (!template.includes("{label}")) throw new Error(`FICTIONAL_ORIGIN must hold {label}, for example http://{label}.example.localhost:4100. It is ${template}.`);
  return new URL(template.replaceAll("{label}", label));
}

export function fictionalDomain(label: string): string {
  return fictionalOrigin(label).hostname;
}

export function fictionalLabel(domain: string): string | undefined {
  const template = new URL((process.env.FICTIONAL_ORIGIN ?? "https://{label}.example.com").replaceAll("{label}", "label-placeholder")).hostname;
  const [prefix = "", suffix = ""] = template.split("label-placeholder");
  if (!domain.startsWith(prefix) || !domain.endsWith(suffix) || domain.length <= prefix.length + suffix.length) return undefined;
  const label = domain.slice(prefix.length, domain.length - suffix.length);
  return /^[a-z0-9-]+$/.test(label) ? label : undefined;
}

export function fictionalUrl(label: string, path: string): string {
  return `${fictionalOrigin(label).origin}${path}`;
}

export const LISTING_URL = "https://agenticinsuranceprotocol.org/submit";

export const SPEC_URL = "https://docs.agenticinsuranceprotocol.org/0.1/registry";
