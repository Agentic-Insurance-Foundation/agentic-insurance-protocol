import Link from "next/link";
import { ExplainerVideo } from "@/components/home/explainer-video";
import {
  SaleStepper,
  type Party,
  type Sale,
  type SaleCall,
  type SaleMessage,
  type SaleOffer,
  type SaleOffers,
  type SaleProduct,
  type SaleProducts,
  type SaleStep,
} from "@/components/home/sale-stepper";
import { actions, column, columns, Hero, heroTitle, lede, Section, SectionHead } from "@/components/section";
import { readRepoJson } from "@/lib/repo-files";
import { EVALUATION_HREF, JOIN_HREF, PARTNER_EMAIL, REGISTRY_HREF, REPO_URL, SKILL_HREF, SPEC_HREF, TAGLINE } from "@/lib/site";
import { skillSteps, type SkillStep } from "@/lib/skill-content";
import type { GetDistributorResult } from "@spec/schema";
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
  { step: "Approve and pay", owner: "The customer, on the seller's page. The AI agent never commits.", proof: "Their approval, and the AI agent that took part, kept by the seller" },
];

// The FCA's advice to consumers who use personal AI agents. The site cites it,
// and claims no review or endorsement of AIP by the FCA.
const FCA_AGENTS_HREF = "https://www.fca.org.uk/consumers/using-personal-ai-agents";

// What partners, carriers and regulators ask first, with the answer of draft 0.1.
const QUESTIONS = [
  {
    question: "What do regulators tell consumers today?",
    answer:
      "In the United Kingdom, the FCA tells people who use personal AI agents to check that a firm is authorised, to check each purchase before they approve it, to keep bank details and personal documents away from the AI agent, to question its recommendations, and to stop it when something looks wrong. In AIP, the AI agent checks the seller in the register, the customer approves on the seller's page, sensitive data never passes through the AI agent, the AI agent recommends nothing, and it follows no instruction found in a seller's text.",
  },
  {
    question: "Don't the existing rules already cover this?",
    answer:
      "Yes. The rules of insurance already apply to the insurer and to its sellers. AIP adds no law. It writes those rules down for the AI agent, and gives the seller a record of each sale through an AI agent: the licence check, the answers that the customer confirmed, and what the customer approved.",
  },
  {
    question: "If we adopt AIP, can a regulator still fine us?",
    answer:
      "AIP cannot promise what a regulator decides. It gives you a record of your oversight of each sale, and each rule that it follows names its legal source. No lawyer or regulator has reviewed the rules files yet, and we ask each regulator to review the file of its country.",
  },
  {
    question: "Does an AI agent bind the contract?",
    answer:
      "No. The customer approves on the seller's page, and the AI agent must not open that page, even when it can drive a browser. A seller that closes its sales with its own licensed agents gives prices only, and sends the customer to its own site.",
  },
  {
    question: "What if the customer's AI app cannot show the form?",
    answer:
      "Then the seller gives no price through AIP, and the AI agent sends the customer to the seller's site. Support for these forms differs between AI apps today, and draft 0.1 keeps this as an open point.",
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

/** A read that only the details of the step show, never the chat. */
const quietly = (read: SaleCall): SaleCall => ({ ...read, quiet: true });

/** What the customer does outside the chat: on the seller's page, or in a form that their AI app shows. The chat shows `label` after their name. */
function act(label: string, result: string): SaleCall {
  return { kind: "call", from: "customer", to: "seller", label, code: false, result };
}

const say = (text: string): SaleMessage => ({ kind: "message", from: "customer", text });
const answer = (text: string): SaleMessage => ({ kind: "message", from: "agent", text });
const products = (...list: SaleProduct[]): SaleProducts => ({ kind: "products", products: list });
const offers = (...list: SaleOffer[]): SaleOffers => ({ kind: "offers", offers: list });


// The sale of the explainer video, on the steps of the skill: Alice insures
// her cat in Texas, and Acme Pets, a licensed seller, sells the policy. Each
// key is the title of a step in guidelines.md.
// A seller registers long before a sale, and the registry lists it only
// after a review. Nothing of it happens in the chat.
const LISTING: SaleStep = {
  kicker: "Before the sale",
  title: "Acme Pets registers",
  text: "Weeks before any sale, Acme Pets asks the AIP registry to confirm that its domain belongs to the holder of its licence in Texas. The registry puts it in no list that an AI agent reads: it only checks it, sale after sale.",
  checks: [
    "Acme Pets publishes `/.well-known/aip.json`, which proves that it controls its domain.",
    "The registry calls `get_distributor` on its server, and reads the licence that it claims.",
    "It checks the licence in the public register of Texas, and the holder of the licence confirms the domain.",
    "It checks that the server has every tool of its level.",
    "It lists Acme Pets, so that a check of its domain gives `licensed`, and checks it again at least every 7 days.",
  ],
  chat: [],
  owner: "The registry, run by the AIP maintainers",
  proof: "The licence check of the listing",
};

const SALE: Record<string, Omit<SaleStep, "title">> = {
  "Understand the need": {
    text: "Alice says what she wants to insure, where she lives and what the cover must do. The AI agent records her words, and loads the rules of Texas and of pet insurance there. The AIP maintainers wrote these rules from the model acts that most states follow, and the state insurance department can review them.",
    chat: [
      say("Can you insure my cat? We live in Texas, and I'd like her vet bills covered."),
      call("agent", "registry", "get_country_rules", "The rules of Texas and of pet insurance there, with their version"),
      answer("Happy to help. Let me find a licensed pet insurer in Texas for you."),
    ],
    owner: "Alice and her AI agent",
    proof: "The version of the rules file",
  },
  "Find a seller, and check it": {
    text: "The AI agent finds Acme Pets, a pet insurer that sells in Texas, the way it finds anything else. Before it shares anything, it asks the registry to check that Acme Pets holds a licence for pet insurance in Texas.",
    chat: [
      call("agent", "seller", "get_distributor", "Acme Pets, with its licence in Texas"),
      call("agent", "registry", "verify_licence", "`licensed` in Texas, with the register and the time of the read"),
      answer("Found one. Acme Pets sells pet insurance in Texas, and they're licensed there."),
    ],
    owner: "The AI agent, through the registry",
    proof: "The registry answer",
  },
  "Keep the products that fit": {
    text: "Acme Pets returns only the products whose underwriting scope covers a cat in Texas. Its pet insurance has two tiers, Essential and Complete, each with its cover. The product also gives the conditions of its scope and its documents, but no price yet. The AI agent shows the tiers side by side, and checks the conditions with Alice before it asks any question. The registry has already checked the licence, so the AI agent does not check it again.",
    chat: [
      call("agent", "seller", "list_products", "Pet insurance, whose scope covers a cat in Texas, in two tiers, with its conditions and its documents"),
      answer("Acme Pets has pet insurance in two tiers. Here's what each one covers, and who it's for. Does your cat fit the conditions?"),
      products({
        name: "Pet insurance",
        summary: "Pays back the vet bills of a cat or a dog after an accident or an illness.",
        tiers: [
          { name: "Essential", facts: [["Covers", "Accident, illness"], ["Annual limit", "$3,000"], ["Reimbursement", "70%"]] },
          { name: "Complete", facts: [["Covers", "Accident, illness, check-up"], ["Annual limit", "$10,000"], ["Reimbursement", "90%"]] },
        ],
        conditions: [
          "A cat or a dog that lives with you in Texas",
          "8 weeks to 10 years old when the cover starts",
          "Not for a pet used for breeding or for work",
        ],
        documents: ["Sample policy", "Outline of coverage"],
      }),
      say("She's four and she's just our pet, so both look fine."),
    ],
    owner: "The AI agent, on the seller's scope",
    proof: "The scope of the product",
  },
  "Ask the questions and quote": {
    text: "The AI agent sends Acme Pets what Alice already said. Acme Pets gives its questions, and asks only the ones that are still open. When every answer is in, Acme Pets asks Alice to confirm them, in a form that her AI app shows and the AI agent cannot fill in. Only then does it give two offers. The AI agent shows each offer in the seller's words, with no ranking. Only the seller advises.",
    chat: [
      call("agent", "seller", "quote", "The seller's questions. The chat already answers most of them, so three are open: the cat's name, its breed, and whether it is spayed."),
      answer("Acme Pets has three quick questions: what's your cat's name, what breed is she, and is she spayed?"),
      say("Miso, a domestic shorthair, and yes, she's spayed."),
      call("agent", "seller", "quote", "A form for Alice: each answer in plain words, and one box to confirm them. Her app shows it, and the AI agent never answers it."),
      answer("Acme Pets wants you to check your answers before it gives a price. Your app is showing you the form."),
      act("confirms her answers in the form her app shows", "Alice reads each answer, ticks the box and confirms. Her app sends the confirmation to Acme Pets with `quote`, and Acme Pets gives two indicative offers."),
      answer("Here are your two quotes, side by side. Acme Pets confirms the final price when you apply."),
      offers(
        { plan: "Essential", price: "$14.90", period: "/ month", facts: [["Annual limit", "$3,000"], ["Reimbursement", "70%"], ["Deductible", "$250"]] },
        { plan: "Complete", price: "$24.50", period: "/ month", facts: [["Annual limit", "$10,000"], ["Reimbursement", "90%"], ["Deductible", "$100"]] },
      ),
    ],
    owner: "The licensed seller, through its tools",
    proof: "Alice's confirmation of her answers, and the offers",
  },
  Apply: {
    text: "Alice picks an offer. The AI agent applies for it with the parties. It does not send the answers again, because Acme Pets takes the confirmed answers from the offer. Acme Pets returns a summary and the link to its page, and nothing is committed yet.",
    chat: [
      say("Let's go with Complete."),
      call("agent", "seller", "submit_application", "A summary of the price and of the answers Alice confirmed, and the page where she approves"),
      answer("Last step: on Acme Pets' page, read the documents, check the price and the start date, then approve and pay. Here's the link."),
    ],
    owner: "The AI agent, with the seller's summary",
    proof: "The summary of the application",
  },
  "Get the customer's approval": {
    text: "On Acme Pets' page, Alice reads the documents, the final terms and the answers she confirmed, and approves them once. Then she pays on the same page, so her card details never reach the AI agent. Acme Pets keeps what she approved.",
    chat: [
      act("approves the terms and pays on Acme Pets' page", "She reads the documents and the answers she confirmed, and approves the price, the start date, the insurer and the withdrawal period. Then she pays on the same page. The AI agent never sees the payment."),
      say("Done, I've paid."),
      quietly(call("agent", "seller", "get_application", "Approved by Alice")),
      answer("Great. Acme Pets will email you the policy, and I've saved a copy of everything."),
    ],
    owner: "Alice approves, and the seller sells",
    proof: "The seller's record of what she approved",
  },
};

function saleStep(title: string): SaleStep {
  const step = SALE[title];
  if (!step) throw new Error(`app/page.tsx: no sale text for the skill step "${title}"`);
  return { title, ...step };
}

// Sam compares two sellers in the United Kingdom, where an AI agent must not
// rank the offers. The sellers are at level 2, so Sam buys on the site of the
// seller they choose.
const COMPARISON: SaleStep[] = [
  {
    title: "Understand the need",
    text: "Sam rents a flat in Leeds and wants cover for their belongings. The AI agent loads the rules of the United Kingdom. To recommend an offer, or to rank the offers, is advice, and advice needs an FCA authorisation.",
    chat: [
      say("I rent a flat in Leeds. Can you find me contents insurance?"),
      call("agent", "registry", "get_country_rules", "The rules of the United Kingdom, with their version"),
      answer("Sure. I'll get quotes from a couple of authorised insurers so you can compare them."),
    ],
    owner: "Sam and their AI agent",
    proof: "The version of the rules file",
  },
  {
    title: "Check the sellers",
    text: "The AI agent finds two sellers of home insurance in Leeds, and asks the registry to check each one in the FCA register before it shares anything. It shows no ranking of the two.",
    chat: [
      call("agent", "registry", "verify_licence", "Example Home and Example Cover, each authorised by the FCA"),
      answer("Example Home and Example Cover both insure flats in Leeds. I'm asking each of them for a quote."),
    ],
    owner: "The AI agent, through the registry",
    proof: "The registry answer",
    seller: "Two sellers",
  },
  {
    title: "Quote with each seller",
    text: "The AI agent sends each seller what Sam already said, and each seller lists the questions that are still open. When every answer is in, each seller asks Sam to confirm them in a form that Sam's AI app shows. Then each one gives its offer. The AI agent shows them side by side, with the same fields in the same order, so that Sam compares them alone. When Sam asks which one is best, the AI agent sends the question to the sellers.",
    chat: [
      call("agent", "seller", "quote", "The questions of each seller. Two are open: the postcode and the floor area."),
      answer("Both insurers just need your postcode and roughly how big the flat is."),
      say("LS6, and about 55 square metres."),
      act("confirms the answers in the form of each seller", "Each seller sends a form with Sam's answers in plain words. Sam's app shows both, and Sam confirms each one."),
      call("agent", "seller", "quote", "The indicative offer of each seller, and its statement of Sam's demands and needs"),
      answer("Here are both offers, laid out the same way so they're easy to compare. Each insurer confirms its final price when you buy."),
      offers(
        { seller: "Example Home", plan: "Contents", price: "£9.80", period: "/ month", facts: [["Contents cover", "£25,000"], ["Excess", "£100"], ["Accidental damage", "Included"]] },
        { seller: "Example Cover", plan: "Contents", price: "£8.60", period: "/ month", facts: [["Contents cover", "£20,000"], ["Excess", "£250"], ["Accidental damage", "Optional"]] },
      ),
      say("Which one would you pick?"),
      answer("That's your call, so I won't pick one for you. Both insurers can give you advice if you'd like it."),
    ],
    owner: "The licensed sellers, through their tools",
    proof: "The offers, and each seller's statement of demands and needs",
    seller: "Two sellers",
  },
  {
    title: "Buy on the seller's site",
    text: "Sam picks the offer of Example Home. Example Home is at level 2: it gives offers, and takes no application from an AI agent. The offer carries a link to Example Home's page, where Sam buys this exact offer, with the answers they confirmed, and gives their bank details.",
    chat: [
      say("I'll take the Example Home one with the lower excess."),
      answer("Example Home finishes the purchase on their own site. This link takes you straight to your offer."),
      act("buys the offer on Example Home's site", "The `handoff_url` of the offer opens this exact offer on the seller's page"),
      answer("I've kept a copy of the offer and your answers."),
    ],
    owner: "Sam and the seller",
    proof: "The offer and the answers, kept by the AI agent",
    seller: "Example Home",
  },
];

// Camille asks for a seller found on the web, and the registry finds no
// licence for it in France. The seller and the registry's words come from the
// worked example, so that the page and the spec cannot disagree.
function licenceStop(): SaleStep[] {
  const check = readRepoJson<VerifyLicenceResult>("spec/examples/registry-08-verify_licence.result.no_licence.json");
  const listed = readRepoJson<GetDistributorResult>("spec/examples/insurance-01-get_distributor.result.json");
  const named = readRepoJson<VerifyLicenceResult>("spec/examples/registry-06-verify_licence.result.licensed.json");
  const { params, outcome } = check;
  if (!params.subject.legal_name || !params.subject.identifier || outcome.verdict !== "not_licensed" || named.outcome.verdict !== "licensed") {
    throw new Error("app/page.tsx: the licence check of the example no longer gives not_licensed for a named seller");
  }
  const { domain, legal_name: name, identifier } = params.subject;
  const seller = "Pet Cover Online";
  const found = listed.trading_name ?? listed.legal_name;
  const role = listed.roles[0] ?? "seller";
  return [
    {
      title: "Understand the need",
      text: "Camille found a pet insurer on the web, and asks the AI agent to insure their dog with it. The AI agent loads the rules of France: a seller of insurance must be in ORIAS, the register of intermediaries.",
      chat: [
        say(`I found ${domain}. Can you insure my dog with them?`),
        call("agent", "registry", "get_country_rules", "The rules of France, with their version"),
        answer("Sure. Let me check that they're allowed to sell insurance in France first."),
      ],
      owner: "Camille and their AI agent",
      proof: "The version of the rules file",
      seller,
    },
    {
      title: "Check the seller",
      text: `The seller's server says that it is ${name}, with the ORIAS number ${identifier.identifier}. The registry looks for this number and this name in ORIAS, and finds neither.`,
      chat: [
        call("agent", "seller", "get_distributor", `${name}, with the ORIAS number ${identifier.identifier}`),
        call("agent", "registry", "verify_licence", `\`${outcome.verdict}\`, for the reason \`${outcome.reason}\``, true),
      ],
      owner: "The AI agent, through the registry",
      proof: "The licence check, with the register and the time of the read",
      seller,
    },
    {
      title: "Stop with this seller",
      text: "The AI agent sends this seller no answer of Camille's, and never applies through it. It tells Camille why, in the words of the registry, and keeps the licence check.",
      chat: [
        answer(`I couldn't find ${name} in ORIAS, the official register, so they can't sell insurance in France.`),
        answer("I haven't shared anything about you or your dog with them."),
      ],
      owner: "The AI agent",
      proof: "The licence check, kept for Camille",
      seller,
    },
    {
      title: "Check another seller",
      text: `Camille names another seller, ${found}. The registry finds it in ORIAS as a ${role}, with an active entry. From here, the sale goes on as in Texas.`,
      chat: [
        say(`What about ${found}? A friend uses them.`),
        call("agent", "registry", "verify_licence", `\`${named.outcome.verdict}\`, a ${role} in ORIAS`),
        answer(`${found} is a registered ${role} and sells pet insurance in France. Want me to get you a quote?`),
        say("Yes, please."),
      ],
      owner: "The AI agent, through the registry",
      proof: "The registry answer",
      seller: found,
    },
  ];
}

function sales(steps: SkillStep[]): Sale[] {
  return [
    {
      id: "texas",
      tag: "Texas · Level 3",
      title: "Insure a cat, as in the video",
      summary: `Alice insures her cat with Acme Pets, a licensed seller. The AI agent follows the ${steps.length} steps of the skill, and Alice applies on Acme Pets' page.`,
      customer: "Alice",
      seller: "Acme Pets",
      steps: [LISTING, ...steps.map((step) => saleStep(step.title))],
    },
    {
      id: "united-kingdom",
      tag: "United Kingdom · Level 2",
      title: "Compare two sellers",
      summary:
        "Sam gets quotes from two sellers. The AI agent shows the offers side by side and ranks none, because advice needs an FCA authorisation. The seller works at level 2, so Sam buys on its site.",
      customer: "Sam",
      seller: "Example Home",
      steps: COMPARISON,
    },
    {
      id: "france",
      tag: "France · Licence check",
      title: "Stop at a seller with no licence",
      summary: "Camille asks for a seller found on the web. ORIAS has no entry for it, so the AI agent sends it nothing and finds a licensed seller in the registry.",
      customer: "Camille",
      seller: "Pet Cover Online",
      steps: licenceStop(),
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
      { lead: "Approve and pay on the seller's page,", text: "so no AI agent commits for you, and your card details never reach it." },
    ],
  },
  {
    name: "Insurers and distributors",
    gain: "Sell through AI agents, and know who did each step",
    points: [
      { lead: "Keep the evidence", text: "of each sale: the licence checked, the documents delivered, the answers that the customer confirmed and what they approved." },
      { lead: "Give AI agents your own price,", text: "from your quote engine, with its cover, limits, excess and documents." },
      { lead: "Keep the advice with your licensed staff.", text: "The AI agent shows the facts of each offer, and sends questions on advice to you." },
      { lead: "Know which AI agent took part", text: "in each sale, and whether it passed the evaluation." },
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
    text: "Any MCP server can speak AIP. To be AIP certified, it has the standard tools of one of three levels: the products with their underwriting scope and their documents, the quote with its questions, and the application that the customer approves. The registry checks the tools before it lists the seller.",
    tools: ["get_distributor", "list_products", "quote", "submit_application", "get_application"],
    href: SPEC_HREF,
    link: "Read the spec",
  },
  {
    name: "The skill",
    who: "For every AI agent",
    text: "How an AI agent uses AIP, from the first question to the application. It is open source, and any assistant can load it. The rules of each country sit in their own file, with the legal source of each rule. A regulator can review and endorse the file of its country.",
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
  { template: "2-implementation-report.yml", title: "Implementation report", text: "What you ran into as the maker of an AI agent or as a seller." },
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
  const steps = skillSteps();
  return (
    <div data-flush>
      <Hero aside={<ExplainerVideo />}>
        <p className={label}>Draft 0.1 · US, UK, France</p>
        <h1 className={heroTitle}>{TAGLINE}</h1>
        <p className={lede}>
          People already ask AI agents to buy insurance for them. The AI agents fill in forms made for people, and nothing tells them how to
          follow the rules of insurance. AIP does. The AI agent checks that the seller holds a licence in the customer&apos;s country, takes the
          price from the seller&apos;s own quote, and never commits for the customer. The customer confirms each answer and approves on the
          seller&apos;s page, and each step keeps a proof of who did it. It is a first version, a starting point for the industry and regulators
          to shape together.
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
            who may advise, which documents the customer reads before they commit and what they must confirm. Every broker and every insurer follows
            those rules on each sale. The rules apply to a sale through an AI agent too. Nothing yet tells the AI agent how to follow them, and
            nothing shows the insurer what the AI agent did in the sale.
          </p>
          <p>
            The sale is complex, and AI agents make mistakes. An AI agent can pick a site that holds no licence in the customer&apos;s state. It
            can show a price that it read on a page, for another profile and with no deductible. It can write &ldquo;new&rdquo; for a used car, or
            the wrong age for a cat, and those answers bind the contract. When a claim comes, nobody can show who wrote them. An AI agent that
            drives a browser can also press &ldquo;buy&rdquo; by itself. Regulators have started to warn consumers. In November 2026 the FCA{" "}
            <a href={FCA_AGENTS_HREF}>told people who use personal AI agents</a> to check that a firm is authorised, to check each purchase
            before they approve it, and never to give an AI agent their bank details or personal documents. AIP makes each of these checks a
            step of the sale.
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
            We think shared rules, agreed up front, would protect consumers and give carriers more confidence and a lower compliance risk. So we
            built the <strong>Agentic Insurance Protocol</strong>, or AIP, a first version intended to start that discussion between the industry
            and regulators. AIP needs no new law. It writes down the rules that already exist in each country, with the source of each rule, so
            that an AI agent can follow them and a regulator can check them. A regulator can review and endorse the rules of its country. In AIP,
            every sale goes through a licensed seller, and the AI agent never commits for the customer. The buyer confirms each answer
            themselves, before any price. AIP works alongside <a href="https://personalagentprotocol.org">PAP</a>, which tells the seller which
            AI agent calls, and AIP adds what the law lets that AI agent do. The seller can then show which AI agent took part in each sale.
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
            AIP has four building blocks: a registry that checks licences, an MCP standard for insurers, a skill for AI agents, and an evaluation
            that tests each AI agent on the rules of each country.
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
          In the United Kingdom, the FCA&apos;s <a href={FCA_AGENTS_HREF}>advice to consumers who use personal AI agents</a> asks for the same
          checks: an authorised firm, a check before each approval, and no bank details given to the AI agent. The UK rules file follows the law,
          and this advice sets the same bar.
        </p>
      </Section>

      <Section id="example">
        <SectionHead title="From discovery to the contract">
          <p>
            Three sales, one in each country of draft 0.1. Alice insures her cat in Texas, as in the video, and the AI agent follows the{" "}
            {steps.length} steps of the skill. In the United Kingdom, Sam compares two sellers, and the AI agent must not rank their offers. A
            seller found on the web has no licence in France, so the AI agent stops before it sends any data.{" "}
            <a href={`${SKILL_HREF}#what-the-ai-agent-does`}>Read each step of the skill</a>, or{" "}
            <a href={`${SPEC_HREF}#1-2-one-sale-call-by-call`}>every call of a sale</a>.
          </p>
        </SectionHead>
        <SaleStepper sales={sales(steps)} />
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
