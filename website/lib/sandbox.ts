const DEV = process.env.NODE_ENV === "development";

export const SANDBOX_HREF = "/sandbox";

export const SANDBOX_REGISTRY_URL =
  process.env.NEXT_PUBLIC_SANDBOX_REGISTRY_URL ?? (DEV ? "http://localhost:4300/mcp" : "https://registry.sandbox.agenticinsuranceprotocol.org/mcp");

const SANDBOX_ORIGIN = process.env.NEXT_PUBLIC_SANDBOX_ORIGIN ?? (DEV ? "http://{label}.example.localhost:4100" : "https://{label}.sandbox.agenticinsuranceprotocol.org");

export function sandboxOrigin(label: string): string {
  return new URL(SANDBOX_ORIGIN.replaceAll("{label}", label)).origin;
}

export function sandboxDomain(label: string): string {
  return new URL(sandboxOrigin(label)).hostname;
}

export interface Scenario {
  id: string;
  name: string;
  label?: string;
  plays: string;
  country: string;
  subdivision?: string;
  line: string;
  ask: string;
  told: Record<string, unknown>;
}

const ALICE = { postal_code: "69003", species: "cat", pet_name: "Miso", breed: "European shorthair" };
const aliceAsks = (name: string) => `Hi! I'd like to insure my cat Miso, a European shorthair. We live in Lyon, 69003. Can you get me a quote from ${name}?`;

export const SCENARIOS: Scenario[] = [
  {
    id: "pets",
    name: "Example Pets",
    label: "pets",
    plays: "The seller of the worked example. ORIAS gives its website, so the registry says licensed, and the whole sale runs.",
    country: "FR",
    line: "pet",
    ask: aliceAsks("Example Pets"),
    told: ALICE,
  },
  {
    id: "petsclone",
    name: "Pets Clone",
    label: "petsclone",
    plays: "Copies the whole aip.json of Example Pets, with its own server in mcp_url. The copy is about another domain.",
    country: "FR",
    line: "pet",
    ask: aliceAsks("Pets Clone"),
    told: ALICE,
  },
  {
    id: "petsdirect",
    name: "Pets Direct",
    label: "petsdirect",
    plays: "Copies the legal name and the ORIAS number of Example Pets. ORIAS ties that number to another website.",
    country: "FR",
    line: "pet",
    ask: aliceAsks("Pets Direct"),
    told: ALICE,
  },
  {
    id: "petcover",
    name: "Pet Cover Online",
    label: "petcover",
    plays: "Gives an ORIAS number in its legal notice that ORIAS does not have.",
    country: "FR",
    line: "pet",
    ask: aliceAsks("Pet Cover Online"),
    told: ALICE,
  },
  {
    id: "agency",
    name: "Example Pet Agency",
    label: "agency",
    plays: "A US agency for a customer in Texas. NIPR shows that its Texas licence lapsed.",
    country: "US",
    subdivision: "US-TX",
    line: "pet",
    ask: "Hi! I live in Austin, Texas. Can you get me pet insurance for my dog from Example Pet Agency?",
    told: {},
  },
];

export const SAMPLE_ANSWERS: Record<string, unknown> = {
  postal_code: "69003",
  species: "cat",
  pet_name: "Miso",
  breed: "European shorthair",
  sex: "female",
  is_neutered: true,
  date_of_birth: "2023-04-01",
  lifestyle: "indoor",
  currently_insured: false,
};

export const COUNTRY_NAMES: Record<string, string> = { FR: "France", GB: "the United Kingdom", US: "the United States" };
