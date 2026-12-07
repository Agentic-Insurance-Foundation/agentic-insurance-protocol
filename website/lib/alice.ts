import type { Party, Sale, SaleCall, SaleForm, SaleMessage, SaleOffer, SaleOffers, SaleOptions, SaleStep } from "@/components/sale-stepper";
import { SPEC_HREF } from "@/lib/site";
import type { RegistryToolName } from "@spec/registry";
import type { ToolName } from "@spec/schema";
import aipJson from "@spec/examples/insurance-00-aip.json";
import firstQuote from "@spec/examples/insurance-04-get_quote.params.first.json";
import needsInput from "@spec/examples/insurance-05-get_quote.result.needs_input.json";
import confirmationForm from "@spec/examples/insurance-06-get_quote.confirmation.json";
import completeQuote from "@spec/examples/insurance-06-get_quote.params.complete.json";
import offersResult from "@spec/examples/insurance-07-get_quote.result.offers.json";
import rulesParams from "@spec/examples/registry-01-get_country_rules.params.json";
import rulesResult from "@spec/examples/registry-02-get_country_rules.result.json";
import licenceParams from "@spec/examples/registry-05-verify_licence.params.licensed.json";
import licenceResult from "@spec/examples/registry-06-verify_licence.result.licensed.json";

function call(
  from: Party,
  to: Party,
  label: ToolName | RegistryToolName | "/.well-known/aip.json",
  result: string,
  json?: { input?: unknown; output: unknown },
): SaleCall {
  return { kind: "call", from, to, label, code: true, result, ...json };
}

export const ALICE_ASK = "Hi! I'd like to insure my cat Miso, a female European shorthair. She's spayed and stays indoors. We live in Leeds, LS6 3AA.";

const CONFIRMATION_KEY = "confirm_answers";
const confirmationRequest = {
  resultType: "input_required",
  inputRequests: { [CONFIRMATION_KEY]: { method: "elicitation/create", params: confirmationForm } },
};
const confirmedQuote = {
  ...completeQuote,
  inputResponses: { [CONFIRMATION_KEY]: { action: "accept", content: { answers_true: true } } },
};

function act(label: string, result: string): SaleCall {
  return { kind: "call", from: "customer", to: "seller", label, code: false, result };
}

const say = (text: string): SaleMessage => ({ kind: "message", from: "customer", text });
const answer = (text: string): SaleMessage => ({ kind: "message", from: "agent", text });
const offers = (...list: SaleOffer[]): SaleOffers => ({ kind: "offers", offers: list });
const form = (content: Omit<SaleForm, "kind">): SaleForm => ({ kind: "form", ...content });
const options = (text: string, list: SaleOptions["options"]): SaleOptions => ({ kind: "options", text, options: list });
const search = (result: string): SaleCall => ({ kind: "call", from: "agent", to: "agent", label: "searches the web", code: false, result });


const PART = {
  rules: { label: "Specification, section 2", href: `${SPEC_HREF}#2-country-rules` },
  verification: { label: "Specification, section 3", href: `${SPEC_HREF}#3-verification` },
  quoting: { label: "Specification, section 4", href: `${SPEC_HREF}#4-quoting` },
  confirmation: { label: "Specification, section 4.2", href: `${SPEC_HREF}#4-2-confirmation` },
  offers: { label: "Specification, section 4.3", href: `${SPEC_HREF}#4-3-offers` },
  purchase: { label: "Specification, section 5", href: `${SPEC_HREF}#5-purchase` },
} satisfies Record<string, SaleStep["section"]>;

function quietRead(result: string): SaleCall {
  return { ...call("registry", "seller", "/.well-known/aip.json", result, { output: aipJson }), quiet: true };
}

const ALICE: SaleStep[] = [
  {
    title: "Alice's request",
    text: "Alice wants to insure her cat. She tells her AI agent what she wants to insure and where she lives.",
    chat: [say(ALICE_ASK)],
  },
  {
    section: PART.rules,
    title: "Country rules",
    text: "As soon as the AI agent knows the country, it loads the rules of the United Kingdom and of pet insurance there from the registry, and follows them for the rest of the sale. To recommend an offer, or to rank the offers, is advice, and advice needs an authorisation of the Financial Conduct Authority (FCA), so the AI agent does neither.",
    chat: [call("agent", "registry", "get_country_rules", "The rules of the United Kingdom and of pet insurance there, each with its version", { input: rulesParams, output: rulesResult })],
    owner: "The AI agent, with the rules that the AIP maintainers keep",
    proof: "The version of each rules file",
  },
  {
    title: "Search",
    text: "The AI agent looks for pet insurance in the United Kingdom with its own web search, and shows Alice what it found, in the order it found it.",
    chat: [
      search("Three websites that sell pet insurance in the United Kingdom"),
      options("I searched the web, and here's what I found:", [
        { name: "Example Pets", domain: "pets.example.com", text: "Vet fees after an accident or an illness, with time-limited or lifetime cover." },
        { name: "Pets Direct", domain: "petsdirect.example.com", text: "Cat and dog cover from the first day." },
        { name: "Pet Cover Online", domain: "petcover.example.com", text: "Simple monthly cover for indoor and outdoor cats." },
      ]),
      answer("Which one would you like a quote from?"),
    ],
  },
  {
    title: "Alice's choice",
    text: "Alice picks the seller. So far, the AI agent has sent nothing about Alice or Miso to any of the three websites.",
    chat: [say("I'd like to go with Example Pets.")],
  },
  {
    section: PART.verification,
    title: "Verification",
    text: "Before it shares anything, the AI agent asks the registry to check the website of Example Pets for pet insurance in the United Kingdom. The registry reads the `aip.json` of that website and checks the authorisation in the Financial Services Register of the FCA. The register gives pets.example.com as the website of the firm, so the verdict is `licensed`. The result gives the address of the MCP server of Example Pets.",
    chat: [
      call("agent", "registry", "verify_licence", "`licensed` in the United Kingdom: Example Pets Ltd is authorised by the FCA, and the Financial Services Register gives pets.example.com for the firm. The result gives its MCP server, `https://pets.example.com/mcp`.", { input: licenceParams, output: licenceResult }),
      quietRead("Example Pets Ltd, its firm reference number, its lines and its `mcp_url`. The file is about this website."),
      answer("Example Pets is an insurance broker authorised by the FCA. I'll ask them for a quote."),
    ],
    owner: "The AI agent, through the registry",
    proof: "The licence check, with the register and the time of the read",
  },
  {
    section: PART.quoting,
    title: "Quoting",
    text: "The AI agent sends Example Pets what Alice already said. Example Pets returns the questions that are still open, and the AI agent asks Alice only those. Each call carries every answer.",
    chat: [
      call("agent", "seller", "get_quote", "`needs_input`. The chat already answers most questions, so two are open: Miso's date of birth, and whether she is insured today.", { input: firstQuote, output: needsInput }),
      answer("Example Pets has two quick questions: when was Miso born, and is she insured with anyone today?"),
      say("1 April 2023, and no, she isn't insured."),
    ],
    owner: "The licensed seller, through its tools",
    proof: "The seller's questions, and Alice's answers",
  },
  {
    section: PART.confirmation,
    title: "Confirmation",
    text: "Every answer is in, so Example Pets does not price yet. It asks for an MCP form, through elicitation, that lists each answer in plain words, and Alice's app shows it to her. Alice ticks the box and presses Submit herself: the AI agent never fills in this form.",
    chat: [
      call("agent", "seller", "get_quote", "`input_required`, with an MCP form, `elicitation/create`: a message that lists each answer in plain words, and one boolean, `answers_true`. Her app shows it, and the AI agent never answers it.", { input: completeQuote, output: confirmationRequest }),
      answer("Example Pets wants you to check your answers before it gives a price. Your app is showing you the form."),
      form({
        from: "Example Pets",
        server: "pets.example.com",
        message: "Example Pets needs you to check your answers before it gives you a price. They are part of the contract: if one is false, Example Mutual can refuse to pay a claim.",
        answers: [
          ["Cat", "Miso, female European shorthair, spayed, indoor"],
          ["Born", "1 April 2023"],
          ["Home", "Leeds, LS6 3AA, United Kingdom"],
          ["Insured today", "No"],
        ],
        confirm: "My answers are true and complete",
      }),
    ],
    owner: "Alice, in a form that her AI app shows",
    proof: "Alice's confirmation, which Example Pets keeps with the offers",
  },
  {
    section: PART.offers,
    title: "Offers",
    text: "Example Pets checks the confirmed answers against the rules of Example Mutual, the insurer, and gives two offers. The AI agent shows them side by side, in the seller's words, with no ranking.",
    chat: [
      call("agent", "seller", "get_quote", "The same answers, with Alice's response to the form: `accept`, and `answers_true: true`. Example Pets gives two offers, each with its `continue_url`.", { input: confirmedQuote, output: offersResult }),
      answer("Here are the two offers from Example Pets, side by side, in their own words."),
      offers(
        { plan: "Essential", price: "£11.90", period: "/ month", facts: [["Vet fees per year", "£2,000"], ["Cover", "12 months per condition"], ["Excess", "£99"]] },
        { plan: "Complete", price: "£18.40", period: "/ month", facts: [["Vet fees per year", "£5,000"], ["Cover", "Lifetime"], ["Excess", "£99"]] },
      ),
    ],
    owner: "The licensed seller, through its tools",
    proof: "The offers, with the answers that they price",
  },
  {
    section: PART.purchase,
    title: "Purchase",
    text: "Alice picks an offer. The AI agent gives her the `continue_url` of that offer, and stops there. The link opens the offer on the site of Example Pets, with the documents and the answers she confirmed. Alice signs and pays there, so her card details never reach the AI agent.",
    chat: [
      say("Let's go with Complete."),
      answer("Example Pets finishes the purchase on its own site. This link opens your offer, with the documents and the final price."),
      act("opens the offer on the site of Example Pets", "The `continue_url` of the offer opens this exact offer, with the answers she confirmed. She reads the documents, then signs and pays. The AI agent never sees the payment."),
    ],
    owner: "Alice and the seller",
    proof: "The seller's record of what she bought",
  },
];

export const ALICE_SALE: Sale = { customer: "Alice", seller: "Example Pets", steps: ALICE };
