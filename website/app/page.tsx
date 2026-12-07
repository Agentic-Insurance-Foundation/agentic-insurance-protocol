import Link from "next/link";
import { CountryGlobe } from "@/components/design/country-globe";
import { IllustrationSurface } from "@/components/design/illustration-surface";
import { ExplainerVideo } from "@/components/home/explainer-video";
import { Safeguards, type Safeguard } from "@/components/home/safeguards";
import {
  SaleStepper,
  type Party,
  type Sale,
  type SaleCall,
  type SaleForm,
  type SaleMessage,
  type SaleOffer,
  type SaleOffers,
  type SaleOptions,
  type SaleStep,
} from "@/components/home/sale-stepper";
import { actions, column, columns, Hero, heroTitle, lede, Section, SectionHead } from "@/components/section";
import { EVALUATION_HREF, BUILDING_BLOCKS_HREF, JOIN_HREF, CONTACT_EMAIL, REGISTRY_HREF, REPO_URL, SKILL_HREF, SPEC_HREF, TAGLINE } from "@/lib/site";
import { button, label } from "@/lib/ui";
import { type RegistryToolName } from "@spec/registry";
import type { ToolName } from "@spec/schema";

const FCA_AGENTS_HREF = "https://www.fca.org.uk/consumers/using-personal-ai-agents";
const PAP_HREF = "https://personalagentprotocol.org/docs/1.0/spec";
const MUSE_UK_HREF = "https://www.finextra.com/newsarticle/48807/as-metas-muse-arrives-in-the-uk-fca-issues-agentic-ai-warning-to-tech-firms";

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
      "The AIP maintainers today. A regulator does not have to run anything: it can review the file of its country and endorse it, and over time it could own the rules and the registry for its market.",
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
    question: "How does AIP relate to the FCA guidance on AI agents?",
    answer: (
      <>
        AIP follows the same advice. <a href={FCA_AGENTS_HREF}>The FCA advises consumers</a> to check that the firm is authorised and to check each
        purchase. In AIP, the seller is checked on the Financial Services Register before any quote, and the customer confirms each answer before any
        price. The FCA has not endorsed AIP, and we will ask it to review the UK rules file.
      </>
    ),
  },
  {
    question: "How does AIP work with other agent protocols?",
    answer: (
      <>
        AIP adds the rules of insurance on top of them. It uses the Model Context Protocol (MCP) for the seller&apos;s tools and for the form that only
        the customer can confirm, and the <a href={PAP_HREF}>Personal Agent Protocol (PAP)</a> tells a seller which AI agent calls. General protocols
        for agentic commerce cover every product, and AIP is specific to insurance.
      </>
    ),
  },
  {
    question: "What if an AI agent ignores AIP?",
    answer:
      "Then no rule of AIP binds it. With PAP, a seller can see which AI agent calls, and we propose that a seller can refuse an AI agent that did not pass the evaluation.",
  },
];

function call(
  from: Party,
  to: Party,
  label: ToolName | RegistryToolName | "/.well-known/aip.json",
  result: string,
  stop?: boolean,
): SaleCall {
  return { kind: "call", from, to, label, code: true, result, ...(stop && { stop }) };
}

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
  return { ...call("registry", "seller", "/.well-known/aip.json", result), quiet: true };
}

const ALICE: SaleStep[] = [
  {
    title: "Alice's request",
    text: "Alice wants to insure her cat. She tells her AI agent what she wants to insure and where she lives.",
    chat: [say("Hi! I'd like to insure my cat Miso, a female European shorthair. She's spayed and stays indoors. We live in Leeds, LS6.")],
  },
  {
    section: PART.rules,
    title: "Country rules",
    text: "As soon as the AI agent knows the country, it loads the rules of the United Kingdom and of pet insurance there from the registry, and follows them for the rest of the sale. To recommend an offer, or to rank the offers, is advice, and advice needs an authorisation of the Financial Conduct Authority (FCA), so the AI agent does neither.",
    chat: [call("agent", "registry", "get_country_rules", "The rules of the United Kingdom and of pet insurance there, each with its version")],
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
      call("agent", "registry", "verify_licence", "`licensed` in the United Kingdom: Example Pets Ltd is authorised by the FCA, and the Financial Services Register gives pets.example.com for the firm. The result gives its MCP server, `https://pets.example.com/mcp`."),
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
      call("agent", "seller", "get_quote", "`needs_input`. The chat already answers most questions, so two are open: Miso's date of birth, and whether she is insured today."),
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
      call("agent", "seller", "get_quote", "`input_required`, with an MCP form, `elicitation/create`: a message that lists each answer in plain words, and one boolean, `answers_true`. Her app shows it, and the AI agent never answers it."),
      answer("Example Pets wants you to check your answers before it gives a price. Your app is showing you the form."),
      form({
        from: "Example Pets",
        server: "pets.example.com",
        message: "Example Pets needs you to check your answers before it gives you a price. They are part of the contract: if one is false, Example Mutual can refuse to pay a claim.",
        answers: [
          ["Cat", "Miso, female European shorthair, spayed, indoor"],
          ["Born", "1 April 2023"],
          ["Home", "Leeds, LS6, United Kingdom"],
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
      call("agent", "seller", "get_quote", "The same answers, with Alice's response to the form: `accept`, and `answers_true: true`. Example Pets gives two offers, each with its `continue_url`."),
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

function sales(): Sale[] {
  return [
    {
      id: "united-kingdom",
      tag: "United Kingdom",
      title: "Insure a cat",
      summary: "Alice insures her cat Miso with Example Pets, a broker authorised by the FCA, and buys on the site of Example Pets.",
      customer: "Alice",
      seller: "Example Pets",
      steps: ALICE,
    },
  ];
}

const AUDIENCES = [
  {
    name: "Consumers and businesses",
    text: "They buy from a licensed seller, at the seller's own price, with answers they confirmed, whichever AI agent they use.",
    href: "/sandbox",
    link: "Try a sale in the sandbox",
  },
  {
    name: "Insurers and distributors",
    text: "They sell through any AI agent under rules agreed up front, quote with their own prices, and keep the evidence of each sale.",
    href: JOIN_HREF,
    link: "Join AIP",
  },
  {
    name: "AI labs",
    text: "Their AI agents load one skill and follow the rules of the customer's country in every sale.",
    href: SKILL_HREF,
    link: "Read the skill",
  },
  {
    name: "Regulators",
    text: "They review and endorse the rules file of their country. They run nothing today, and over time they could own the rules and the registry of their market.",
    href: `${SKILL_HREF}#your-country-your-rules`,
    link: "Read the country rules",
  },
];

const SAFEGUARDS: Safeguard[] = [
  {
    name: "The country's rules",
    lead: "The country's rules.",
    text: "The AI agent follows the rules of the country where the customer lives. In France and the UK it shows the offers side by side and ranks none, because only a licensed seller may advise.",
    href: `${SPEC_HREF}#2-country-rules`,
  },
  {
    name: "A licensed seller",
    lead: "A licensed seller.",
    text: "Before any of the customer's details leave the chat, the registry checks the seller in the public register of the customer's country.",
    href: `${SPEC_HREF}#3-4-licence-verification`,
  },
  {
    name: "Confirmed answers",
    lead: "Confirmed answers.",
    text: "Before any price, the customer checks every answer in a form that only they can fill in. The AI agent can't tick it for them.",
    href: `${SPEC_HREF}#4-2-confirmation`,
  },
  {
    name: "Cover that applies",
    lead: "Cover that applies.",
    text: "The insurer checks the confirmed answers against its own rules, and says no before any price when it can't cover the customer.",
    href: `${SPEC_HREF}#4-3-offers`,
  },
  {
    name: "The real price and terms",
    lead: "The real price and terms.",
    text: "The price, the cover, the exclusions and the documents come from the seller's own tool, and the AI agent shows them in full, as written.",
    href: `${SPEC_HREF}#4-3-offers`,
  },
  {
    name: "Customer approval",
    lead: "Customer approval.",
    text: "Nothing is bought until the customer approves it, in a step that the AI agent cannot take for them. In draft 0.1, that step is on the seller's site, where they sign and pay.",
    href: `${SPEC_HREF}#5-purchase`,
  },
  {
    name: "Proof for a claim",
    lead: "Proof for a claim.",
    text: "The seller keeps the exact questions, the answers the customer confirmed, the offer and the documents, and sends the customer a copy.",
    href: `${SPEC_HREF}#5-purchase`,
  },
];

const BLOCKS = [
  {
    name: "The standard tools",
    text: "The tool that a seller adds to its own MCP server, and an aip.json on its website that names the seller and its licences.",
    href: SPEC_HREF,
    link: "Read the spec",
  },
  {
    name: "The Registry",
    text: "Checks that a seller holds a licence in the customer's country, and serves the rules of that country. It never sees a price or any customer data.",
    href: REGISTRY_HREF,
    link: "Read the registry spec",
  },
  {
    name: "The AIP skill",
    text: "A file that any AI agent loads to run a sale, with the rules of each country and the legal source of each rule.",
    href: SKILL_HREF,
    link: "Read the skill",
  },
  {
    name: "The evaluation",
    text: "Test cases on the rules of each country. An AI agent that misses the score of a country is not used through AIP in that country.",
    status: "In progress: draft 0.1 sets no score yet.",
    href: EVALUATION_HREF,
    link: "Read the evaluation",
  },
];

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

const gain = "-mt-2 text-15 text-ink-subtle";
const points = "mt-2 grid";
const point = "border-t py-3 text-15 text-ink-muted";
const columnLink = "mt-2 justify-self-start font-medium";
const note = "mt-6 max-w-measure text-14/5.5 text-ink-subtle";

function Points({ items, aligned = false }: { items: { lead: string; text: string }[]; aligned?: boolean }) {
  return (
    <ul className={aligned ? `${points} row-span-2 grid-rows-subgrid gap-0` : points}>
      {items.map((item) => (
        <li key={item.lead} className={point}>
          <strong className="font-medium text-ink">{item.lead}</strong> {item.text}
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
          An initial proposal for how AI agents can help consumers and businesses shop safely, while insurers and regulators keep control. The AI
          agent checks the seller&apos;s licence, the
          customer confirms each answer before any price, and the seller keeps a record of each step. Then the customer buys on the seller&apos;s site.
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
            Insurance distribution is regulated to protect both consumers and sellers: the rules set who may sell, who may advise and what the buyer
            must confirm, so that consumers get cover that fits their needs and sellers know what they are responsible for. No shared rules yet set
            out how these protections apply when an AI agent assists a sale. An AI agent could
            direct a buyer to a seller that is not licensed in their market, recommend a product that does not fit their needs, or answer
            underwriting questions inaccurately, without the buyer&apos;s confirmation.
          </p>
          <p>
            Without shared rules, each insurer has to decide alone how to handle AI agents, and the practical rules risk being set after the fact,
            through consumer complaints and enforcement actions. Many sellers hold back from AI agents in the meantime. AIP exists to agree on these
            consumer protections up front, with insurers, distributors and regulators, so that consumers are protected in every sale that an AI agent
            assists through AIP, and sellers can work with AI agents with more confidence and a lower compliance risk.
          </p>
        </SectionHead>
      </Section>

      <Section id="safeguards">
        <SectionHead title="Seven safeguards in every sale">
          <p>
            Buying insurance is complex, and AI agents make mistakes. On the day Meta <a href={MUSE_UK_HREF}>launched Muse in the UK</a>, 24 November 2026, the Financial Conduct
            Authority (FCA) <a href={FCA_AGENTS_HREF}>published guidance</a> that advises consumers to verify the firm and check each purchase
            themselves. AIP builds these safeguards into every sale.
            Each seller and each AI agent remains responsible for its own obligations.
          </p>
        </SectionHead>
        <Safeguards items={SAFEGUARDS} />
      </Section>

      <Section id="how">
        <SectionHead title="The sale flow">
          <p>
            One sale through AIP, from the customer&apos;s first message to the seller&apos;s page. Alice lives in Leeds and insures her cat with
            Example Pets, a fictional broker. Each step names the part of the specification that it follows, the party that owns it, and the
            proof that it leaves. <a href={`${SKILL_HREF}#what-the-ai-agent-does`}>Read each step of the skill</a>, or{" "}
            <a href={`${SPEC_HREF}#1-4-sale-flow`}>every call of a sale</a>.
          </p>
        </SectionHead>
        <SaleStepper sales={sales()} />
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <p className="text-14/5.5 text-ink-subtle">Each proof names who did the step, and the version of the rules that applied.</p>
          <Link className={button()} href="/sandbox">
            Run a sale in the sandbox
          </Link>
        </div>
      </Section>

      <Section id="blocks">
        <SectionHead title="The building blocks">
          <p>
            AIP has <a href={BUILDING_BLOCKS_HREF}>four building blocks</a>. Each seller builds one, and AIP runs the other three for everyone.
          </p>
        </SectionHead>
        <ul className="grid grid-cols-4 gap-8 max-lg:grid-cols-2 max-lg:gap-6 max-sm:grid-cols-1">
          {BLOCKS.map((block) => (
            <li key={block.name} className="flex flex-col gap-3 border-t border-ink pt-6">
              <h3 className="text-title-3">{block.name}</h3>
              <p className="text-15 text-ink-muted">{block.text}</p>
              {block.status && <p className="text-14/5.5 text-ink-subtle">{block.status}</p>}
              <a className="mt-auto self-start pt-2 font-medium" href={block.href}>
                {block.link}
              </a>
            </li>
          ))}
        </ul>
        <IllustrationSurface className="mt-16 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-8 rounded-lg p-8 max-lg:grid-cols-1 max-sm:p-6">
          <div className="grid gap-3">
            <h3 className="text-title-2">The rules of each country</h3>
            <p className="text-ink-muted">
              Each country has its own rules, in a file of the skill. In the United States, a state can add a file of its own, and a line such as
              pet insurance adds its own rules. The AI agent loads each file that applies, and follows the law of the customer&apos;s country, where
              the customer lives and where the insured good is, whatever the seller&apos;s country. Outside the three countries of draft 0.1, the AI
              agent tells the customer that AIP does not support their country yet.
            </p>
          </div>
          <CountryGlobe />
        </IllustrationSurface>
        <ul className={`${columns(3)} mt-12`}>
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
      </Section>

      <Section id="who">
        <SectionHead title="What each party gets">
          <p>AIP is open source, and open to every party of an insurance sale and to the regulators that oversee it.</p>
        </SectionHead>
        <ul className="grid grid-cols-4 gap-8 max-lg:grid-cols-2 max-lg:gap-6 max-sm:grid-cols-1">
          {AUDIENCES.map((audience) => (
            <li key={audience.name} className="flex flex-col gap-3 border-t border-ink pt-6">
              <h3 className="text-title-3">{audience.name}</h3>
              <p className="text-15 text-ink-muted">{audience.text}</p>
              <a className="mt-auto self-start pt-2 font-medium" href={audience.href}>
                {audience.link}
              </a>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="questions">
        <SectionHead title="Questions we hear">
          <p>What insurers, brokers and their compliance teams ask first, with the answer of draft 0.1.</p>
        </SectionHead>
        <dl className="grid grid-cols-2 gap-x-8 border-t max-sm:grid-cols-1">
          {QUESTIONS.map((item) => (
            <div key={item.question} className="grid content-start gap-1 border-b py-5">
              <dt className="font-medium">{item.question}</dt>
              <dd className="m-0 text-ink-muted">{item.answer}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="join">
        <SectionHead title="Get involved">
          <p>
            AIP is open source, and a draft built in the open. Every participant can shape it, and the goal is that regulators take ownership of it.
          </p>
        </SectionHead>
        <ul className={columns(3)}>
          <li className={column}>
            <h3 className="text-title-3">Launch partners</h3>
            <p className="text-ink-muted">
              The launch partners meet on an agreed cadence to discuss how the protocol changes, and anyone can propose a change on GitHub.
            </p>
            <Link className={`${button({ primary: true })} mt-2 justify-self-start`} href={JOIN_HREF}>
              Become a launch partner
            </Link>
          </li>
          <li className={column}>
            <h3 className="text-title-3">Regulators</h3>
            <p className="text-ink-muted">
              The first rules files come from the AIP maintainers, and no lawyer or regulator has reviewed them yet. We ask each regulator to review
              the file of its country, propose changes and endorse it. Only a regulator can say what an AI agent that follows its rules may do.
            </p>
            <p className="text-ink-muted">
              Write to us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
            </p>
            <a className={columnLink} href={`${SKILL_HREF}#your-country-your-rules`}>
              See the country files
            </a>
          </li>
          <li className={column}>
            <h3 className="text-title-3">Shape the draft</h3>
            <p className="text-ink-muted">The draft changes with what implementers learn. Each link opens a GitHub issue form.</p>
            <ul className="grid">
              {ISSUE_FORMS.map((issue) => (
                <li key={issue.template} className="grid gap-0.5 border-t py-3">
                  <a className="font-medium" href={`${REPO_URL}/issues/new?template=${issue.template}`}>
                    {issue.title}
                  </a>
                  <span className="text-14/5.5 text-ink-subtle">{issue.text}</span>
                </li>
              ))}
            </ul>
            <p className="text-14/5.5 text-ink-subtle">
              To report a weakness that could harm a live implementation, use{" "}
              <a href={`${REPO_URL}/security/advisories/new`}>private vulnerability reporting</a>.
            </p>
          </li>
        </ul>
      </Section>
    </div>
  );
}
