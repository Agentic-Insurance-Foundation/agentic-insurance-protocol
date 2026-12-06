import type { Metadata } from "next";
import { Playground } from "@/components/sandbox/playground";
import { REGISTRY_HREF, SPEC_HREF } from "@/lib/site";
import { SANDBOX_HREF, SANDBOX_REGISTRY_URL, sandboxOrigin } from "@/lib/sandbox";
import { label } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Sandbox",
  description: "Run a whole AIP sale in your browser: the registry checks the seller's licence, the seller asks its questions, you confirm your answers, and you get the offers.",
  alternates: { canonical: SANDBOX_HREF },
  robots: { index: false },
};

const PARTIES = [
  { who: "AIP registry", what: "The code of the registry, run as the sandbox registry. It reads each aip.json and the fictional registers over the network.", where: SANDBOX_REGISTRY_URL },
  { who: "Example Pets", what: "A fictional pet insurance broker in France, with the questions, the confirmation form and the offers of the worked example.", where: `${sandboxOrigin("pets")}/mcp` },
  { who: "Public registers", what: "Fictional copies of ORIAS, REGAFI and NIPR. Each register entry that the registry reads has its own page.", where: sandboxOrigin("orias") },
  { who: "Other websites", what: "Four websites that sell pet cover too, each with a fraud that the registry must catch.", where: sandboxOrigin("petsclone") },
];

export default function Sandbox() {
  return (
    <div className="wrap grid gap-12 pt-16 pb-24 max-lg:pt-12 max-lg:pb-16">
      <div className="grid max-w-measure gap-4">
        <p className={label}>Draft 0.1 · Sandbox</p>
        <h1 className="text-title-1 max-sm:text-title-2">Run a sale in the sandbox</h1>
        <p className="text-17 text-ink-muted">
          Name an insurance website, and a scripted AI agent helps you get a quote for pet cover, the way the <a href={SPEC_HREF}>specification</a> says. It loads the
          rules of your country, checks the seller with the <a href={REGISTRY_HREF}>registry</a>, and asks only the open questions. Then the seller asks
          you to confirm your answers in a form, and gives the offers. Your browser makes every call, and the right column shows each one.
        </p>
        <p className="text-14 text-ink-subtle">Every company, register entry, price and document in the sandbox is fictional. Nothing you type leaves the sandbox, and a restart forgets it.</p>
      </div>

      <Playground />

      <section className="grid gap-4" aria-labelledby="parties">
        <h2 className="text-title-3" id="parties">
          What runs where
        </h2>
        <ul className="grid grid-cols-2 border-t max-sm:grid-cols-1">
          {PARTIES.map((party) => (
            <li key={party.who} className="grid content-start gap-1 border-b py-4 pr-8">
              <p className={label}>{party.who}</p>
              <p className="text-ink-muted">{party.what}</p>
              <p className="font-mono text-13 break-all text-ink-subtle">{party.where}</p>
            </li>
          ))}
        </ul>
        <p className="text-14 text-ink-subtle">
          You can also add the sandbox registry and the server of Example Pets to any AI app that takes remote MCP servers, and load the AIP skill.
        </p>
      </section>
    </div>
  );
}
