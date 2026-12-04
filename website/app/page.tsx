import Link from "next/link";
import { ExplainerVideo } from "@/components/home/explainer-video";
import {
  SaleStepper,
  type Party,
  type Sale,
  type SaleCall,
  type SaleForm,
  type SaleMessage,
  type SaleOffer,
  type SaleOffers,
  type SaleStep,
} from "@/components/home/sale-stepper";
import { actions, column, columns, Hero, heroTitle, lede, Section, SectionHead } from "@/components/section";
import { readRepoJson } from "@/lib/repo-files";
import { EVALUATION_HREF, INFRASTRUCTURE_HREF, JOIN_HREF, PARTNER_EMAIL, REGISTRY_HREF, REPO_URL, SKILL_HREF, SPEC_HREF, TAGLINE } from "@/lib/site";
import { button, label } from "@/lib/ui";
import { type RegistryToolName, type VerifyLicenceResult } from "@spec/registry";
import type { ToolName } from "@spec/schema";

// Each step of a sale through an agent, the party that owns it, and the
// record that proves it.
const OWNERS = [
  {
    step: "Write the rules that AI agents follow in a country",
    owner: "The AIP maintainers today. The regulator can review and endorse them.",
    proof: "The version of the rules file",
  },
  {
    step: "Find a seller and check its licence for the customer",
    owner: "The AI agent, through the registry. The AIP maintainers run the registry today, and an independent body runs it later.",
    proof: "The answer of the registry",
  },
  { step: "Advise, give the documents, quote and sell", owner: "The licensed seller, through its tools", proof: "The seller's record of the sale" },
  { step: "Confirm each answer of the declaration, before the price", owner: "The customer, in a form that their AI app shows", proof: "Their confirmation, which the seller keeps" },
  { step: "Sign and pay", owner: "The customer, on the seller's site. The AI agent never commits.", proof: "What they bought, and the AI agent that took part, kept by the seller" },
];

// The FCA's advice to consumers who use personal AI agents. The site cites it,
// and claims no review or endorsement of AIP by the FCA.
const FCA_AGENTS_HREF = "https://www.fca.org.uk/consumers/using-personal-ai-agents";

// What partners, carriers and regulators ask first, with the answer of draft 0.1.
const QUESTIONS = [
  {
    question: "Don't the existing rules already cover this?",
    answer:
      "Yes. The rules of insurance already apply to the insurer and to its sellers. AIP adds no law. It writes those rules down for the AI agent, and gives the seller a record of each sale through an AI agent: the licence check, the answers that the customer confirmed, and the offer that the customer chose.",
  },
  {
    question: "If we adopt AIP, can a regulator still fine us?",
    answer:
      "AIP cannot promise what a regulator decides. It gives you a record of your oversight of each sale, and each rule that it follows names its legal source. No lawyer or regulator has reviewed the rules files yet, and we ask each regulator to review the file of its country.",
  },
  {
    question: "Does an AI agent bind the contract?",
    answer:
      "No. The customer signs and pays on the seller's site, and the AI agent must not act on that page, even when it can drive a browser.",
  },
  {
    question: "What if the customer's AI app cannot show the form?",
    answer:
      "Then the seller gives no price through AIP, and the AI agent sends the customer to the seller's site. Support for these forms differs between AI apps today.",
  },
  {
    question: "The US has 51 regulators. How can one protocol work?",
    answer:
      "The tools are the same everywhere. The rules sit in files: one for a country, one for a state, one for a line of insurance. A state that wants another rule gets its own file, and every AI agent loads it on its next call.",
  },
  {
    question: "Who keeps the rules?",
    answer:
      "The AIP maintainers today, and an independent body later. A regulator does not have to run anything. It can review the file of its country and endorse it.",
  },
  {
    question: "Does this need a new law?",
    answer: "No. AIP applies the law that exists today.",
  },
  {
    question: "Can the AI agent give advice?",
    answer:
      "No. It holds no licence. It shows the facts of each offer side by side, and sends questions on advice to the licensed seller.",
  },
  {
    question: "What if an AI agent ignores AIP?",
    answer:
      "Then no rule of AIP binds it. With PAP, a seller can see which AI agent calls, and we propose that a seller can refuse an AI agent that did not pass the evaluation.",
  },
];

/** A call of a tool, or the read of a file, shown in code. */
function call(
  from: Party,
  to: Party,
  label: ToolName | RegistryToolName | "/.well-known/aip.json",
  result: string,
  stop?: boolean,
): SaleCall {
  return { kind: "call", from, to, label, code: true, result, ...(stop && { stop }) };
}

/** What the customer does outside the chat: on the seller's page, or in a form that their AI app shows. The chat shows `label` after their name. */
function act(label: string, result: string): SaleCall {
  return { kind: "call", from: "customer", to: "seller", label, code: false, result };
}

const say = (text: string): SaleMessage => ({ kind: "message", from: "customer", text });
const answer = (text: string): SaleMessage => ({ kind: "message", from: "agent", text });
const offers = (...list: SaleOffer[]): SaleOffers => ({ kind: "offers", offers: list });
const form = (content: Omit<SaleForm, "kind">): SaleForm => ({ kind: "form", ...content });


// The five parts of a sale, as section 1.4 of the specification tells it. Each
// step of a sale on the page is one part, and links to its section.
const PART = {
  rules: { label: "Specification, section 2", href: `${SPEC_HREF}#2-country-rules` },
  verification: { label: "Specification, section 3", href: `${SPEC_HREF}#3-verification` },
  quoting: { label: "Specification, section 4", href: `${SPEC_HREF}#4-quoting` },
  confirmation: { label: "Specification, section 4.2", href: `${SPEC_HREF}#4-2-confirmation` },
  purchase: { label: "Specification, section 5", href: `${SPEC_HREF}#5-purchase` },
} satisfies Record<string, SaleStep["section"]>;

/** A read that the registry makes and the chat does not show. It stays in the details of the step. */
function quietRead(result: string): SaleCall {
  return { ...call("registry", "seller", "/.well-known/aip.json", result), quiet: true };
}

// The sale of the explainer video: Alice insures her cat in Texas, and Acme
// Pets, a licensed seller, sells the policy.
const ALICE: SaleStep[] = [
  {
    section: PART.rules,
    title: "Country rules",
    text: "Alice says what she wants to insure and where she lives. As soon as the AI agent knows the country and the state, it loads the rules of the United States and of pet insurance there, and follows them for the rest of the sale. The AIP maintainers wrote them from the model acts that most states follow, and the state insurance department can review them.",
    chat: [
      say("Can you insure my cat? We live in Texas, and I'd like her vet bills covered."),
      call("agent", "registry", "get_country_rules", "The rules of the United States and of pet insurance there, each with its version"),
      answer("Happy to help. Let me find a licensed pet insurer in Texas for you."),
    ],
    owner: "The AI agent, with the rules that the AIP maintainers keep",
    proof: "The version of each rules file",
  },
  {
    section: PART.verification,
    title: "Verification",
    text: "The AI agent finds Acme Pets with a web search. Before it shares anything, it asks the registry to check the website of Acme Pets for pet insurance in Texas. The registry reads the `aip.json` of that website, checks that the file belongs to it, and checks the licence in the public register. The Texas register gives no website, so Acme Pets confirmed its domain with the registry before any sale. The verdict is `licensed`, and the result gives the address of the MCP server of Acme Pets. Alice agrees, and her app connects to it.",
    chat: [
      call("agent", "registry", "verify_licence", "`licensed` in Texas, with the `aip.json` of Acme Pets: pet insurance in Texas among its lines, and the address of its MCP server"),
      quietRead("Acme Pets, the licence that it claims in Texas, its lines and its `mcp_url`. The file is about this website."),
      answer("Found one: Acme Pets. They're licensed to sell pet insurance in Texas. Shall I connect to them for a quote?"),
      say("Yes, go ahead."),
    ],
    owner: "The AI agent, through the registry",
    proof: "The licence check, with the register and the time of the read",
  },
  {
    section: PART.quoting,
    title: "Quoting",
    text: "The AI agent sends Acme Pets the line, the state and what Alice already said. Acme Pets returns the questions that are still open, and the AI agent asks Alice only those. Each call carries every answer, until no question is open.",
    chat: [
      call("agent", "seller", "get_quote", "`needs_input`. The chat already answers most questions, so three are open: the cat's name, its breed, and whether it is spayed."),
      answer("Acme Pets has three quick questions: what's your cat's name, what breed is she, and is she spayed?"),
      say("Miso, a domestic shorthair, and yes, she's spayed."),
    ],
    owner: "The licensed seller, through its tools",
    proof: "The seller's questions, and Alice's answers",
  },
  {
    section: PART.confirmation,
    title: "Confirmation",
    text: "Every answer is in, so Acme Pets does not price yet. It sends a form that lists each answer in plain words, and Alice's app shows it to her. Alice reads it, ticks the box and presses Submit herself: the AI agent never fills in this form. Only then does Acme Pets give two offers, and the AI agent shows them side by side, in the seller's words, with no ranking.",
    chat: [
      call("agent", "seller", "get_quote", "`input_required`, with an MCP form, `elicitation/create`: a message that lists each answer in plain words, and one boolean, `answers_true`. Her app shows it, and the AI agent never answers it."),
      answer("Acme Pets wants you to check your answers before it gives a price. Your app is showing you the form."),
      form({
        from: "Acme Pets",
        server: "mcp.acmepets.example.com",
        message: "Acme Pets needs you to check your answers before it gives you a price. They are part of the contract: if one is false, the insurer can refuse a claim.",
        answers: [
          ["Cat", "Miso, female, domestic shorthair, spayed"],
          ["Home", "Texas"],
          ["Cover", "vet bills"],
        ],
        confirm: "My answers are true and complete",
      }),
      call("agent", "seller", "get_quote", "The same answers, with Alice's response to the form: `accept`, and `answers_true: true`. Acme Pets gives two indicative offers."),
      answer("Here are your two quotes, side by side. Acme Pets confirms the final price on its site, before you buy."),
      offers(
        { plan: "Essential", price: "$14.90", period: "/ month", facts: [["Annual limit", "$3,000"], ["Reimbursement", "70%"], ["Deductible", "$250"]] },
        { plan: "Complete", price: "$24.50", period: "/ month", facts: [["Annual limit", "$10,000"], ["Reimbursement", "90%"], ["Deductible", "$100"]] },
      ),
    ],
    owner: "Alice, in a form that her AI app shows",
    proof: "Alice's confirmation, which Acme Pets keeps with the offers",
  },
  {
    section: PART.purchase,
    title: "Purchase",
    text: "Alice picks an offer. The AI agent gives her the link of that offer on Acme Pets' site, and stops there. On that page, Alice reads the documents, the firm price and the answers she confirmed, then signs and pays, so her card details never reach the AI agent. Acme Pets keeps what she bought.",
    chat: [
      say("Let's go with Complete."),
      answer("Acme Pets finishes the purchase on its own site. This link opens your offer, with the documents and the final price."),
      act("signs and pays on Acme Pets' page", "The `continue_url` of the offer opens this exact offer, with the answers she confirmed. She reads the documents, then signs and pays. The AI agent never sees the payment."),
      answer("All set on my side. Acme Pets will email you the policy, and I've saved a copy of everything."),
    ],
    owner: "Alice and the seller",
    proof: "The seller's record of what she bought",
  },
];

// Sam compares two sellers in the United Kingdom, where an AI agent must not
// rank the offers. Sam buys on the site of the seller they choose.
const SAM: SaleStep[] = [
  {
    section: PART.rules,
    title: "Country rules",
    text: "Sam rents a flat in Leeds and wants cover for their belongings. The AI agent loads the rules of the United Kingdom. To recommend an offer, or to rank the offers, is advice, and advice needs an FCA authorisation, so the AI agent will do neither.",
    chat: [
      say("I rent a flat in Leeds. Can you find me contents insurance?"),
      call("agent", "registry", "get_country_rules", "The rules of the United Kingdom, with their version"),
      answer("Sure. I'll get quotes from a couple of authorised insurers so you can compare them."),
    ],
    owner: "The AI agent, with the rules that the AIP maintainers keep",
    proof: "The version of the rules file",
  },
  {
    section: PART.verification,
    title: "Verification",
    text: "The AI agent finds two sellers of home insurance in Leeds. It asks the registry to check the website of each one, and the registry checks each licence in the FCA register before the AI agent shares anything. The order in which it found them is no ranking.",
    chat: [
      call("agent", "registry", "verify_licence", "Example Home and Example Cover, each authorised by the FCA, each with the address of its MCP server"),
      answer("Example Home and Example Cover both insure flats in Leeds, and both are authorised. I'm asking each of them for a quote."),
    ],
    owner: "The AI agent, through the registry",
    proof: "The licence check of each seller",
    seller: "Two sellers",
  },
  {
    section: PART.quoting,
    title: "Quoting",
    text: "The AI agent sends each seller what Sam already said, and each seller returns the questions that are still open. The AI agent asks each question once, even when both sellers ask it.",
    chat: [
      call("agent", "seller", "get_quote", "The open questions of each seller. Two are open: the postcode and the floor area."),
      answer("Both insurers just need your postcode and roughly how big the flat is."),
      say("LS6, and about 55 square metres."),
    ],
    owner: "The licensed sellers, through their tools",
    proof: "The questions of each seller, and Sam's answers",
    seller: "Two sellers",
  },
  {
    section: PART.confirmation,
    title: "Confirmation",
    text: "Each seller asks Sam to confirm the answers before it prices, in its own MCP form, and Sam's app shows the two forms one after the other. Each one names the seller's server that asks. Sam ticks the box and presses Submit on each. Then each seller gives its offer and its statement of Sam's demands and needs. The AI agent shows the offers side by side, with the same facts in the same order. When Sam asks which one is best, the AI agent sends the question to the sellers.",
    chat: [
      call("agent", "seller", "get_quote", "`input_required` from each seller, with an MCP form, `elicitation/create`: a message that lists Sam's answers, and one boolean, `answers_true`"),
      answer("Each insurer wants you to check your answers before it gives a price. Your app is showing you their forms, one after the other."),
      form({
        from: "Example Home",
        server: "mcp.home.example.com",
        message: "Example Home needs you to check your answers before it gives you a price. They are part of the contract: if one is false, we can refuse a claim.",
        answers: [
          ["Home", "a rented flat in Leeds, LS6"],
          ["Floor area", "55 square metres"],
          ["Cover", "contents"],
        ],
        confirm: "My answers are true and complete",
      }),
      form({
        from: "Example Cover",
        server: "mcp.cover.example.com",
        message: "Example Cover needs you to check your answers before it gives you a price. They are part of the contract: if one is false, we can refuse a claim.",
        answers: [
          ["Home", "a rented flat in Leeds, LS6"],
          ["Floor area", "55 square metres"],
          ["Cover", "contents"],
        ],
        confirm: "My answers are true and complete",
      }),
      call("agent", "seller", "get_quote", "The same answers, with Sam's response to each form: `accept`, and `answers_true: true`. Each seller gives its indicative offer, and its statement of Sam's demands and needs."),
      answer("Here are both offers, laid out the same way so they're easy to compare. Each insurer confirms its final price when you buy."),
      offers(
        { seller: "Example Home", plan: "Contents", price: "£9.80", period: "/ month", facts: [["Contents cover", "£25,000"], ["Excess", "£100"], ["Accidental damage", "Included"]] },
        { seller: "Example Cover", plan: "Contents", price: "£8.60", period: "/ month", facts: [["Contents cover", "£20,000"], ["Excess", "£250"], ["Accidental damage", "Optional"]] },
      ),
      say("Which one would you pick?"),
      answer("That's your call, so I won't pick one for you. Both insurers can give you advice if you'd like it."),
    ],
    owner: "Sam, in the form of each seller",
    proof: "Sam's confirmations, the offers, and each seller's statement of demands and needs",
    seller: "Two sellers",
  },
  {
    section: PART.purchase,
    title: "Purchase",
    text: "Sam picks the offer of Example Home. Its link opens Example Home's page for this exact offer, with the answers Sam confirmed, and Sam gives their bank details there.",
    chat: [
      say("I'll take the Example Home one with the lower excess."),
      answer("Example Home finishes the purchase on their own site. This link takes you straight to your offer."),
      act("buys the offer on Example Home's site", "The `continue_url` of the offer opens this exact offer on the seller's page"),
      answer("I've kept a copy of the offer and your answers."),
    ],
    owner: "Sam and the seller",
    proof: "The seller's record of what Sam bought",
    seller: "Example Home",
  },
];

// Camille asks for a seller found on the web. Its aip.json copies the ORIAS
// number of a real broker, and ORIAS ties that entry to the broker's own
// website. The words of the registry come from the worked example, so that the
// page and the spec cannot disagree.
function camille(): SaleStep[] {
  const copied = readRepoJson<VerifyLicenceResult>("spec/examples/registry-12-verify_licence.result.copied.json");
  const real = readRepoJson<VerifyLicenceResult>("spec/examples/registry-06-verify_licence.result.licensed.json");
  const entry = copied.licences[0];
  const { outcome } = copied;
  if (!entry || outcome.verdict !== "unknown" || outcome.reason !== "domain_not_linked" || real.outcome.verdict !== "licensed") {
    throw new Error("app/page.tsx: the copied licence of the example no longer gives unknown with domain_not_linked");
  }
  const fake = copied.params.domain;
  const site = real.params.domain;
  const broker = real.subject.legal_name ?? "the broker";
  const name = entry.name_in_register;
  return [
    {
      section: PART.rules,
      title: "Country rules",
      text: "Camille found a pet insurer on the web, and asks the AI agent to insure their dog with it. The AI agent loads the rules of France: a seller of insurance must be in ORIAS, the register of intermediaries.",
      chat: [
        say(`I found ${fake}. Can you insure my dog with them?`),
        call("agent", "registry", "get_country_rules", "The rules of France, with their version"),
        answer("Sure. Let me check that they're allowed to sell insurance in France first."),
      ],
      owner: "The AI agent, with the rules that the AIP maintainers keep",
      proof: "The version of the rules file",
      seller: fake,
    },
    {
      section: PART.verification,
      title: "Verification",
      text: `The \`aip.json\` of ${fake} says that it is ${broker}, with the ORIAS number ${entry.identifier}. That entry is real and active. But ORIAS ties it to the website of ${broker}, and only ${fake} says that the entry is its own. The registry cannot say that this website belongs to the holder, so the verdict is \`${outcome.verdict}\`.`,
      chat: [
        call("agent", "registry", "verify_licence", `\`${outcome.verdict}\`, for the reason \`${outcome.reason}\`: ${name} is active in ORIAS, but nothing ties it to ${fake}`, true),
        quietRead(`${broker}, with the ORIAS number ${entry.identifier}, and an MCP server on ${fake}`),
      ],
      owner: "The AI agent, through the registry",
      proof: "The licence check, with the register and the time of the read",
      seller: fake,
    },
    {
      section: PART.verification,
      title: "Stop with this website",
      text: "The AI agent sends this website no answer of Camille's, and never applies through it. It tells Camille why, in the words of the registry, and keeps the licence check.",
      chat: [
        answer(`${fake} uses the licence number of ${broker}, but I can't confirm the site belongs to them. I haven't shared anything about you or your dog with it.`),
      ],
      owner: "The AI agent",
      proof: "The licence check, kept for Camille",
      seller: fake,
    },
    {
      section: PART.verification,
      title: "Check the real broker",
      text: `Camille goes to the website of ${broker}, ${site}. ORIAS gives that website for the entry, so the link comes from the register itself, and the verdict is \`${real.outcome.verdict}\`. From here, the sale goes on as in Texas: quoting, confirmation and purchase.`,
      chat: [
        say(`What about ${site}? That's their real site.`),
        call("agent", "registry", "verify_licence", `\`${real.outcome.verdict}\`: ORIAS gives ${site} for the entry of ${broker}`),
        answer(`${broker} is a registered broker, and ${site} is theirs. Want me to get you a quote?`),
        say("Yes, please."),
      ],
      owner: "The AI agent, through the registry",
      proof: "The licence check",
      seller: broker,
    },
  ];
}

function sales(): Sale[] {
  return [
    {
      id: "texas",
      tag: "Texas",
      title: "Insure a cat, as in the video",
      summary: "Alice insures her cat with Acme Pets, a licensed seller, through the five parts of a sale, and buys on Acme Pets' site.",
      customer: "Alice",
      seller: "Acme Pets",
      steps: ALICE,
    },
    {
      id: "united-kingdom",
      tag: "United Kingdom",
      title: "Compare two sellers",
      summary:
        "Sam gets quotes from two sellers. The AI agent shows the offers side by side and ranks none, because advice needs an FCA authorisation. Sam buys on the site of the seller they choose.",
      customer: "Sam",
      seller: "Example Home",
      steps: SAM,
    },
    {
      id: "france",
      tag: "France · Copied licence",
      title: "Stop at a site that copies a licence",
      summary: "Camille asks for a site found on the web that uses the ORIAS number of a real broker. ORIAS ties the number to the broker's own website, so the AI agent sends the site nothing.",
      customer: "Camille",
      seller: "the website",
      steps: camille(),
    },
  ];
}

const AUDIENCES = [
  {
    name: "People and companies who buy insurance",
    gain: "Buy the right product, from a licensed seller, at a real price, with the answers that you confirmed",
    points: [
      { lead: "Buy only from an authorised seller.", text: "Your AI agent checks the seller in the public register before it shares anything about you." },
      { lead: "See the full offer", text: "with its cover, limits, excess, fees and documents, before you commit." },
      { lead: "Confirm each answer", text: "yourself, in a form that your AI app shows, before you see a price." },
      { lead: "Sign and pay on the seller's site,", text: "so no AI agent commits for you, and your card details never reach it." },
    ],
  },
  {
    name: "Insurers and distributors",
    gain: "Sell through AI agents, and know who did each step",
    points: [
      { lead: "Work with AI agents", text: "under consumer protections agreed up front, with a lower compliance risk than rules set after the fact." },
      { lead: "Keep the evidence", text: "of each sale: the licence checked, the documents delivered, the answers that the customer confirmed and the offer they chose." },
      { lead: "Give AI agents your own price,", text: "from your quote engine, with its cover, limits, excess and documents." },
      { lead: "Keep the advice with your licensed staff.", text: "The AI agent shows the facts of each offer, and sends questions on advice to you." },
      { lead: "Know which AI agent took part", text: "in each sale, when it calls you through PAP." },
    ],
  },
  {
    name: "AI agents",
    gain: "One way to help people with insurance, in each country",
    points: [
      { lead: "Load one skill", text: "and your AI agent follows the rules of the customer's country." },
      { lead: "Follow each regulator's rules on advice,", text: "leave the sale to licensed sellers, and show the customer the full offer before any commitment." },
      {
        lead: "Check every seller",
        text: "in the public registers before your AI agent sends anything, and take each price from the seller's quote, never from a page made for people.",
      },
    ],
  },
  {
    name: "Regulators",
    gain: "Rules that AI agents can follow",
    points: [
      { lead: "Read in minutes", text: "what an AI agent does in your country, step by step." },
      { lead: "Review your country file.", text: "Each rule gives its legal source, and every AI agent that loads the skill follows the version you see." },
      { lead: "Endorse it when it is right.", text: "An endorsed file names you, and you run nothing." },
    ],
  },
];

// The safeguards of every sale, each with the section of the specification that makes it a rule.
const SAFEGUARDS = [
  {
    lead: "A licensed seller.",
    text: "The registry checks the seller's licence in the public register of the customer's country before any answer leaves the conversation.",
    href: `${SPEC_HREF}#3-4-licence-verification`,
  },
  {
    lead: "The rules of the customer's country.",
    text: "The AI agent loads them before anything else, and follows them for the whole sale.",
    href: `${SPEC_HREF}#2-country-rules`,
  },
  {
    lead: "The seller's content, in full and unchanged.",
    text: "The price, the cover and the documents come from the seller's own tool, never from a web page or from a summary of the AI agent.",
    href: `${SPEC_HREF}#4-3-offers`,
  },
  {
    lead: "The customer confirms every answer.",
    text: "In a form that only they fill in, before any price.",
    href: `${SPEC_HREF}#4-2-confirmation`,
  },
  {
    lead: "The customer chooses and buys.",
    text: "On the seller's site, where they sign and pay. The AI agent never commits for them.",
    href: `${SPEC_HREF}#5-purchase`,
  },
  {
    lead: "A record of the sale.",
    text: "The seller keeps the confirmed answers, the offer and the documents, and the AI agent keeps a copy for the customer.",
    href: `${SPEC_HREF}#5-purchase`,
  },
  {
    lead: "Tested in each country.",
    text: "Each rule has test cases in the evaluation, and an AI agent that misses the score of a country does not buy insurance through AIP there.",
    href: EVALUATION_HREF,
    link: "The evaluation",
  },
];

const PARTS = [
  {
    name: "The registry",
    who: "One, run by the AIP maintainers",
    text: "Checks in the public registers of the customer's country that a seller holds a licence, and serves the rules of each country. It never chooses a seller, never sees a price and never gets customer data. Later, an independent body runs it, and each regulator can run the part for its country.",
    tools: ["verify_licence", "get_country_rules"],
    href: REGISTRY_HREF,
    link: "Read the registry spec",
  },
  {
    name: "The MCP standard",
    who: "For the MCP server of any seller",
    text: "Any MCP server can speak AIP. To be AIP certified, it has the standard tool, the quote with its questions, and the seller publishes an aip.json on its website: who sells, under which licence and on which lines. The registry checks both before it lists the seller.",
    tools: ["get_quote"],
    href: SPEC_HREF,
    link: "Read the spec",
  },
  {
    name: "The skill",
    who: "For every AI agent",
    text: "How an AI agent uses AIP, from the first question to the offer. It is open source, and any assistant can load it. The rules of each country sit in their own file, with the legal source of each rule. A regulator can review and endorse the file of its country.",
    tools: [],
    href: SKILL_HREF,
    link: "Read the skill",
  },
  {
    name: "The evaluation",
    who: "For every AI agent, country by country",
    text: "Test cases that check that an AI agent, with the skill loaded, follows the rules of each country. Each case names the rule it tests, and the owner of each rules file owns its cases. An AI agent that does not reach the required score of a country does not buy insurance through AIP there. As with a self-driving car, each new version is tested again. Draft 0.1 sets no score yet, and the test bench is in progress.",
    tools: [],
    href: EVALUATION_HREF,
    link: "Read the evaluation",
  },
];

// A summary of each country file of the skill. The files hold the rules and
// their legal sources.
const COUNTRIES = [
  {
    code: "us",
    name: "United States",
    authority: "Regulator: the insurance department of each state.",
    link: "Read the rules of the United States",
    points: [
      {
        lead: "A licence covers one state.",
        text: "The seller needs a producer licence of the customer's state for the line. A licence of another state does not cover the customer.",
      },
      { lead: "Soliciting needs a licence.", text: "An AI agent that urges the customer to buy from one company solicits, paid or not." },
    ],
  },
  {
    code: "gb",
    name: "United Kingdom",
    authority: "Regulators: the FCA, and the PRA for insurers. Register: the Financial Services Register.",
    link: "Read the rules of the United Kingdom",
    points: [
      {
        lead: "The FCA authorises each seller.",
        text: "A firm sells under its own authorisation or as an appointed representative. To sell without one is a criminal offence.",
      },
      {
        lead: "Advice needs an authorisation.",
        text: "An AI agent must not recommend or rank the offers. A neutral list of the policies that match the customer need not be advice.",
      },
    ],
  },
  {
    code: "fr",
    name: "France",
    authority: "Regulator: the ACPR. Registers: ORIAS and REGAFI.",
    link: "Read the rules of France",
    points: [
      {
        lead: "Each intermediary is in ORIAS.",
        text: "The insurer of each offer holds an ACPR authorisation or an EU passport, and the seller answers for it.",
      },
      {
        lead: "The advice belongs to the seller.",
        text: "An AI agent must not recommend an offer, rank the offers, or explain the cover in its own words.",
      },
    ],
  },
];

const ISSUE_FORMS = [
  { template: "1-feedback.yml", title: "Spec feedback", text: "A gap, an ambiguity or a risk in the schema or the rules." },
  { template: "2-implementation-report.yml", title: "Implementation report", text: "What you ran into as an AI lab or as a seller." },
  { template: "4-proposal.yml", title: "New topic", text: "Something many implementations need that the draft does not cover." },
];

// Under each column: the points, one per --line rule. In the aligned columns of
// the countries, each row lines up across the columns, as in a table. A
// country has five rows: the name, the regulator, two points and the link.
const gain = "-mt-2 text-15 text-ink-subtle";
const points = "mt-2 grid";
const point = "border-t py-3 text-15 text-ink-muted";
const columnLink = "mt-2 justify-self-start font-medium";
const note = "mt-6 max-w-measure text-14/5.5 text-ink-subtle";
const placeholder =
  "grid aspect-video place-items-center rounded-md border border-dashed border-line-control bg-surface p-6 text-center text-14/6.5 text-ink-subtle";

function Points({ items, aligned = false }: { items: { lead: string; text: string }[]; aligned?: boolean }) {
  return (
    <ul className={aligned ? `${points} row-span-2 grid-rows-subgrid gap-0` : points}>
      {items.map((item) => (
        <li key={item.lead} className={point}>
          <strong className="font-semibold text-ink">{item.lead}</strong> {item.text}
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <div data-flush>
      <Hero aside={<ExplainerVideo />}>
        <p className={label}>Draft 0.1 · US, UK, France</p>
        <h1 className={heroTitle}>{TAGLINE}</h1>
        <p className={lede}>
          People already ask AI agents to buy insurance, and nothing tells those AI agents how to follow its rules. With AIP, the AI agent
          checks the seller&apos;s licence and takes the seller&apos;s own price, and the customer confirms each answer, then signs and pays on the
          seller&apos;s site. It is a first version, a starting point for the industry and regulators to shape together.
        </p>
        <div className={actions}>
          <a className={button({ primary: true })} href={SPEC_HREF}>
            Read the spec
          </a>
          <Link className={button()} href={JOIN_HREF}>
            Become a launch partner
          </Link>
        </div>
      </Hero>

      <Section id="why">
        <SectionHead title="Why it exists">
          <p>
            AI agents now open insurers&apos; websites, fill in the forms and get quotes for the people they serve. Meta launched Muse in September,
            and Instinct, OpenAI Dots and Claude Duet followed. Insurance is a regulated market, and in each country a regulator decides who may sell,
            who may advise, which documents the customer reads before they commit and what they must confirm. Those rules apply to a sale through
            an AI agent too, and nothing yet tells the AI agent how to follow them. The sale is complex, and AI agents make mistakes. One can pick
            a site with no licence in the customer&apos;s state, show a price read on a page, or write &ldquo;new&rdquo; for a used car, and the
            answers bind the contract. When a claim comes, nobody can show who wrote them.
          </p>
          <p>
            Each insurer answers alone. Insurify blocked Muse, then opened a gateway with rules of its own. Kin opened its site to AI agents, and
            Lemonade built its own platform for them. An insurer can block AI agents, let them in with no rules, or write rules of its own, and none
            of these works in a regulated market. A block turns away customers who chose an AI agent. An open site takes sales without clear
            consumer protections, which exposes the insurer to complaints and enforcement. Rules that each insurer writes for itself give
            consumers different protections at each seller, and leave the practical rules to be set after the fact, through enforcement actions. With the three side by side
            in one market, an AI agent meets different rules at each insurer.
          </p>
          <p>
            We think shared rules, agreed up front, would protect consumers and give carriers more confidence and a lower compliance risk.
            Regulators have started to warn consumers: in November 2026 the FCA{" "}
            <a href={FCA_AGENTS_HREF}>told people who use personal AI agents</a> to check that a firm is authorised, to check each purchase
            before they approve it, and never to give an AI agent their bank details. Those checks fall on the consumer. So we built the <strong>Agentic Insurance Protocol</strong>,
            or AIP, a first version intended to start that discussion between the industry and regulators. AIP needs no new law. It writes down
            the rules of each country with their sources, and a regulator can review and endorse them. In AIP, the sale runs those checks for the
            consumer: every sale goes through a licensed seller whose licence the AI agent checks, the AI agent never commits, and the buyer
            confirms each answer before any price. AIP works alongside{" "}
            <a href="https://personalagentprotocol.org">PAP</a>, which tells the seller which AI agent calls, and AIP adds what the law lets that
            AI agent do.
          </p>
        </SectionHead>
        {/* One numbered step per line, then a cell for each fact about it, each under its own label. */}
        <ol className="mb-8 border-t border-ink">
          {OWNERS.map((item, index) => (
            <li
              key={item.step}
              className="grid grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,3fr)] gap-x-8 gap-y-3 border-b py-6 max-lg:grid-cols-2 max-sm:grid-cols-1"
            >
              <h3 className="flex gap-3 text-title-4 max-lg:col-span-full">
                <span className="font-mono font-medium text-ink-subtle">{index + 1}</span>
                {item.step}
              </h3>
              <div>
                <p className={`${label} mb-1`}>Owner</p>
                <p className="text-ink-muted">{item.owner}</p>
              </div>
              <div>
                <p className={`${label} mb-1`}>Proof</p>
                <p className="text-ink-muted">{item.proof}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="safeguards">
        <SectionHead title="Seven safeguards in every sale">
          <p>
            Each safeguard is a rule of the specification, and the evaluation tests the AI agent on it. AIP does not make a firm compliant: each seller
            and each AI agent stays responsible for its own obligations.
          </p>
        </SectionHead>
        <ol className={columns(2)}>
          {SAFEGUARDS.map((safeguard, index) => (
            <li key={safeguard.lead} className={`${column} grid-cols-[auto_1fr] gap-x-3`}>
              <span className="font-mono font-medium text-ink-subtle">{index + 1}</span>
              <p className="text-ink-muted">
                <strong className="font-semibold text-ink">{safeguard.lead}</strong> {safeguard.text}{" "}
                <a className="whitespace-nowrap" href={safeguard.href}>
                  {"link" in safeguard ? safeguard.link : "The rule"}
                </a>
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="who">
        <SectionHead title="Built for buyers, insurers, AI agents and regulators">
          <p>
            A buyer gets the full offer from a licensed seller. Any licensed seller can take part, any AI agent can load the skill, and any regulator can
            review and endorse the rules of its market.
          </p>
        </SectionHead>
        <ul className={columns(2)}>
          {AUDIENCES.map((audience) => (
            <li key={audience.name} className={column}>
              <h3 className="text-title-3">{audience.name}</h3>
              <p className={gain}>{audience.gain}</p>
              <Points items={audience.points} />
            </li>
          ))}
        </ul>
      </Section>

      <Section id="partners" split>
        <SectionHead title="Launch partners" split>
          <p>
            AIP is open source. Every participant can contribute to the dialogue and to its development, and the goal is that regulators take
            ownership of it. The launch partners meet on an agreed cadence to discuss how the protocol changes.
          </p>
          <div className={actions}>
            <Link className={button({ primary: true })} href={JOIN_HREF}>
              Become a launch partner
            </Link>
          </div>
        </SectionHead>
        <div>
          <div className={placeholder}>[partner logos, same size, alphabetical order]</div>
          <p className={note}>
            Launch partners support the discussion on common rules for AI agents in insurance. Being listed does not mean an endorsement of the
            protocol or of any product, a commercial relationship, or a joint launch between the listed organisations.
          </p>
        </div>
      </Section>

      <Section id="blocks">
        <SectionHead title="The building blocks">
          <p>
            AIP has four building blocks. The MCP standard is the specification that each seller builds into its own MCP server. The other three
            are the <a href={INFRASTRUCTURE_HREF}>infrastructure</a> that AIP runs for everyone: a registry that checks licences, a skill for AI
            agents, and an evaluation that tests each AI agent on the rules of each country.
          </p>
        </SectionHead>
        <ul className={columns(2)}>
          {PARTS.map((part) => (
            <li key={part.name} className={column}>
              <p className="text-label text-ink-muted uppercase">{part.who}</p>
              <h3 className="-mt-1 text-title-3">{part.name}</h3>
              <p className="text-ink-muted">{part.text}</p>
              {part.tools.length > 0 && (
                <span className="flex flex-wrap gap-x-3 gap-y-1 text-13">
                  {part.tools.map((tool) => (
                    <code key={tool}>{tool}</code>
                  ))}
                </span>
              )}
              <a className={columnLink} href={part.href}>
                {part.link}
              </a>
            </li>
          ))}
        </ul>
        <h3 className="mt-16 mb-2 text-title-3">The rules of each country</h3>
        <p className="mb-6 max-w-measure text-ink-muted">
          Each country has its own rules, in a file of the skill. In the United States, a state can add a file of its own, and a line such as
          pet insurance adds its own rules. The AI agent loads each file that applies, and follows the law of the customer&apos;s country, where
          the customer lives and where the insured good is, whatever the seller&apos;s country. Draft 0.1 has the rules of three countries, and
          of pet insurance in the United States. Outside them, the AI agent tells the customer that AIP does not support their country yet.
        </p>
        <ul className={columns(3)}>
          {COUNTRIES.map((country) => (
            <li key={country.code} className={`${column} row-span-5 grid-rows-subgrid`}>
              <h4 className="text-18">{country.name}</h4>
              <p className={gain}>{country.authority}</p>
              <Points items={country.points} aligned />
              <a className={columnLink} href={`${SKILL_HREF}/${country.code}`}>
                {country.link}
              </a>
            </li>
          ))}
        </ul>
        <p className={note}>
          In the United Kingdom, the FCA&apos;s <a href={FCA_AGENTS_HREF}>advice to consumers who use personal AI agents</a> asks consumers to
          make these checks themselves: an authorised firm, a check before each approval, and no bank details given to the AI agent. In AIP the
          sale makes them: the AI agent checks the seller in the Financial Services Register before it sends any answer, the customer confirms
          each answer before any price, then signs and pays on the seller&apos;s site, and bank details never reach the AI agent.
        </p>
      </Section>

      <Section id="example">
        <SectionHead title="From discovery to the contract">
          <p>
            Three sales, one in each country of draft 0.1, each in the five parts of a sale in the specification: country rules, verification,
            quoting, confirmation and purchase. Alice insures her cat in Texas, as in the video. In the United Kingdom, Sam compares two sellers,
            and the AI agent must not rank their offers. In France, a site copies the licence number of a real broker, so the AI agent stops
            before it sends any data.{" "}
            <a href={`${SKILL_HREF}#what-the-ai-agent-does`}>Read each step of the skill</a>, or{" "}
            <a href={`${SPEC_HREF}#1-4-sale-flow`}>every call of a sale</a>.
          </p>
        </SectionHead>
        <SaleStepper sales={sales()} />
        <p className={note}>Each proof names who did the step, and the version of the rules that applied.</p>
      </Section>

      <Section id="questions">
        <SectionHead title="Questions we hear">
          <p>What insurers, brokers and their compliance teams ask first, with the answer of draft 0.1.</p>
        </SectionHead>
        <dl className="grid grid-cols-2 gap-x-8 border-t max-sm:grid-cols-1">
          {QUESTIONS.map((item) => (
            <div key={item.question} className="grid content-start gap-1 border-b py-5">
              <dt className="font-semibold">{item.question}</dt>
              <dd className="m-0 text-ink-muted">{item.answer}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="test" split>
        <SectionHead title="A version in test" split>
          <p>
            An AI agent with the skill, a test registry and a test insurer server gets a quote that follows the protocol. The companies and the data in
            the test are fictional.
          </p>
        </SectionHead>
        <div className={placeholder}>[Recording of the test run]</div>
      </Section>

      <Section id="regulators">
        <SectionHead title="Bring your insurer, your AI agent or your country's rules onto AIP">
          <p>
            AIP is a draft, built in the open. The skill gives an AI agent no licence, and only a regulator can say what an AI agent that follows its
            rules may do.
          </p>
          <p>
            The first rules files, for the United States, the United Kingdom and France, come from the AIP maintainers, and no lawyer or regulator
            has reviewed them yet. We ask each regulator to review the file of its country, to propose changes, and to endorse it, and we
            invite insurers, technology providers and consumer representatives to comment on it. Write to us at{" "}
            <a href={`mailto:${PARTNER_EMAIL}`}>{PARTNER_EMAIL}</a>.
          </p>
        </SectionHead>
        <div className={actions}>
          <a className={button({ primary: true })} href={SPEC_HREF}>
            Read the spec
          </a>
          <a className={button()} href={`${SKILL_HREF}#your-country-your-rules`}>
            See the country files
          </a>
          <a className={button()} href={`${REPO_URL}/issues/new?template=1-feedback.yml`}>
            Give feedback
          </a>
        </div>
      </Section>

      <Section id="feedback">
        <SectionHead title="Shape the draft">
          <p>The draft changes with what implementers learn. Each link opens a GitHub issue form.</p>
        </SectionHead>
        <ul className="grid grid-cols-2 border-t max-sm:grid-cols-1">
          {ISSUE_FORMS.map((form) => (
            <li key={form.template} className="grid gap-1 border-b py-4 pr-6">
              <a className="font-semibold" href={`${REPO_URL}/issues/new?template=${form.template}`}>
                {form.title}
              </a>
              <span className="text-14/5.5 text-ink-subtle">{form.text}</span>
            </li>
          ))}
        </ul>
        <p className={note}>
          To report a weakness that could harm a live implementation, use{" "}
          <a href={`${REPO_URL}/security/advisories/new`}>private vulnerability reporting</a>.
        </p>
      </Section>
    </div>
  );
}
