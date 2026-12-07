import type { Metadata } from "next";
import { OwnApp } from "@/components/sandbox/own-app";
import { Playground } from "@/components/sandbox/playground";
import { SandboxTabs } from "@/components/sandbox/sandbox-tabs";
import { REGISTRY_HREF, SPEC_HREF } from "@/lib/site";
import { SANDBOX_HREF, SANDBOX_REGISTRY_URL, sandboxOrigin } from "@/lib/sandbox";
import { label } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Sandbox",
  description: "Run the AIP sale of the home page in your browser or in your own AI app, with live calls: the registry checks the seller's licence, the seller asks its questions, you confirm the answers, and you get the offers.",
  alternates: { canonical: SANDBOX_HREF },
  robots: { index: false },
};

const PARTIES = [
  { who: "AIP registry", what: "The code of the registry, run as the sandbox registry. It reads each aip.json and the fictional registers over the network.", where: SANDBOX_REGISTRY_URL },
  { who: "Example Pets", what: "A fictional pet insurance broker in the United Kingdom, with the questions, the confirmation form and the offers of the worked example.", where: `${sandboxOrigin("pets")}/mcp` },
  { who: "Public registers", what: "Fictional copies of the FCA Register and of NIPR. Each register entry that the registry reads has its own page.", where: sandboxOrigin("fca") },
  { who: "Other websites", what: "Pets Direct, Pet Cover Online and two more websites that sell pet cover, each with a fraud that the registry must catch.", where: sandboxOrigin("petsdirect") },
];

export default function Sandbox() {
  const browser = (
    <div className="grid gap-6">
      <p className="max-w-measure text-ink-muted">
        A scripted AI agent makes the calls, and this page plays Alice&apos;s app. You play Alice, so you confirm the answers in the form yourself. Show the
        calls gives the JSON of each one.
      </p>
      <Playground />
    </div>
  );

  const ownApp = <OwnApp />;

  const parties = (
    <div className="grid gap-6">
      <p className="max-w-measure text-ink-muted">Both ways use the same servers. Each one runs the code of this repository, with fictional data.</p>
      <ul className="grid grid-cols-2 border-t max-sm:grid-cols-1">
        {PARTIES.map((party) => (
          <li key={party.who} className="grid content-start gap-1 border-b py-4 pr-8">
            <p className={label}>{party.who}</p>
            <p className="text-ink-muted">{party.what}</p>
            <p className="font-mono text-13 break-all text-ink-subtle">{party.where}</p>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="wrap grid gap-10 pt-16 pb-24 max-lg:pt-12 max-lg:pb-16">
      <div className="grid max-w-measure gap-4">
        <p className={label}>Draft 0.1 · Sandbox</p>
        <h1 className="text-title-1 max-sm:text-title-2">Run a sale in the sandbox</h1>
        <p className="text-17 text-ink-muted">
          This is the sale of the home page, with live calls. Alice insures her cat Miso in Leeds, and the AI agent follows the{" "}
          <a href={SPEC_HREF}>specification</a>: it loads the rules of the United Kingdom, checks Example Pets with the <a href={REGISTRY_HREF}>registry</a>, and
          asks only the open questions. Run it here in your browser, or in your own AI app.
        </p>
        <p className="text-14 text-ink-subtle">Every company, register entry, price and document in the sandbox is fictional. Nothing you type leaves the sandbox, and a restart forgets it.</p>
      </div>

      <SandboxTabs
        tabs={[
          { id: "browser", label: "In your browser", panel: browser },
          { id: "own-app", label: "In your AI app", panel: ownApp },
          { id: "servers", label: "What runs where", panel: parties },
        ]}
      />
    </div>
  );
}
