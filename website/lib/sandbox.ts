const DEV = process.env.NODE_ENV === "development";

export const SANDBOX_HREF = "/sandbox";

export const SANDBOX_REGISTRY_URL =
  process.env.NEXT_PUBLIC_SANDBOX_REGISTRY_URL ?? (DEV ? "http://localhost:4300/mcp" : "https://registry.sandbox.agenticinsuranceprotocol.org/mcp");

const SANDBOX_ORIGIN = process.env.NEXT_PUBLIC_SANDBOX_ORIGIN ?? (DEV ? "http://{label}.example.localhost:4100" : "https://aip-example-{label}.vercel.app");

export function sandboxOrigin(label: string): string {
  return new URL(SANDBOX_ORIGIN.replaceAll("{label}", label)).origin;
}

export function sandboxDomain(label: string): string {
  return new URL(sandboxOrigin(label)).hostname;
}

export const SELLER_LABELS = ["pets", "petsdirect", "petcover"];

export const MARKET = { country: "GB", line: "pet" };


export const TOLD: Record<string, unknown> = {
  postal_code: "LS6 3AA",
  species: "cat",
  pet_name: "Miso",
  breed: "European shorthair",
  sex: "female",
  is_neutered: true,
  lifestyle: "indoor",
};

export const SAMPLE_ANSWERS: Record<string, unknown> = { ...TOLD, date_of_birth: "2023-04-01", currently_insured: false };
