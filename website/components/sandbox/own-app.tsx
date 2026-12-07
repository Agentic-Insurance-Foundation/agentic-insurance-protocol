"use client";

import { useState, type ReactNode } from "react";
import { CodeBlock } from "@/components/sandbox/code-block";
import { ALICE_ASK } from "@/lib/alice";
import { SANDBOX_REGISTRY_URL, sandboxDomain, sandboxOrigin } from "@/lib/sandbox";
import { SKILL_HREF } from "@/lib/site";

const SELLER_URL = `${sandboxOrigin("pets")}/mcp`;
const REQUEST = `${ALICE_ASK} Can you get me quotes from Example Pets? Its website is ${sandboxDomain("pets")}.`;
const SKILL_COMMAND = "bunx skills add Agentic-Insurance-Foundation/agentic-insurance-protocol --skill agentic-insurance-protocol -g -y";
const MCP_SERVERS = JSON.stringify(
  { mcpServers: { "aip-registry": { type: "http", url: SANDBOX_REGISTRY_URL }, "example-pets": { type: "http", url: SELLER_URL } } },
  null,
  2,
);
const CLAUDE_CODE_SERVERS = [
  `claude mcp add --transport http aip-registry ${SANDBOX_REGISTRY_URL}`,
  `claude mcp add --transport http example-pets ${SELLER_URL}`,
].join("\n");

const EXPECTED = [
  "The AI agent loads the rules of the United Kingdom from the registry.",
  "It checks Example Pets with the registry, and the verdict is licensed.",
  "Example Pets asks the two questions that your request leaves open: the date of birth of Miso, and whether she is insured today.",
  "Your app shows a form with every answer. Only you can tick it.",
  "Two offers, Essential and Complete, side by side, with no ranking.",
  "The link to the offer you choose, on the site of Example Pets.",
];

function Ui({ children }: { children: ReactNode }) {
  return <strong className="font-semibold text-ink">{children}</strong>;
}

const BOTH_URLS = (
  <>
    <CodeBlock title="Sandbox registry" code={SANDBOX_REGISTRY_URL} />
    <CodeBlock title="Example Pets" code={SELLER_URL} />
  </>
);

const SKILL_FROM_REGISTRY = (
  <p>
    Nothing to install for this sale. The sandbox registry gives the rules of the sale with its tools. To keep the whole AIP skill for every chat, the{" "}
    <a href={SKILL_HREF}>page of the skill</a> tells you how to add it.
  </p>
);

interface App {
  id: string;
  name: string;
  servers: ReactNode;
  skill: ReactNode;
}

const APPS: App[] = [
  {
    id: "claude",
    name: "Claude",
    servers: (
      <>
        <p>
          Open <Ui>Customize</Ui>, then <Ui>Connectors</Ui>, and choose <Ui>Add custom connector</Ui>. Give it a name, paste the first URL, and add it. Neither server
          asks you to sign in. Then add the second one the same way. On a Team or Enterprise plan, an owner adds custom connectors for the organization.
        </p>
        {BOTH_URLS}
      </>
    ),
    skill: SKILL_FROM_REGISTRY,
  },
  {
    id: "claude-code",
    name: "Claude Code",
    servers: (
      <>
        <p>Run these two commands in your terminal.</p>
        <CodeBlock title="Terminal" code={CLAUDE_CODE_SERVERS} />
      </>
    ),
    skill: (
      <>
        <p>Install the AIP skill in your skills folder, then start a new session so that Claude Code reads it.</p>
        <CodeBlock title="Terminal" code={SKILL_COMMAND} />
      </>
    ),
  },
  {
    id: "grok",
    name: "Grok",
    servers: (
      <>
        <p>
          Open <Ui>grok.com/connectors</Ui>, choose <Ui>New connector</Ui>, then <Ui>Custom</Ui>, and paste the first URL. Then add the second one the same way.
          Custom connectors need a paid plan.
        </p>
        {BOTH_URLS}
      </>
    ),
    skill: SKILL_FROM_REGISTRY,
  },
  {
    id: "muse",
    name: "Muse",
    servers: (
      <>
        <p>Ask Muse in the chat to add a custom connector for each URL. Muse tests the tools of each server, then keeps the connector.</p>
        {BOTH_URLS}
      </>
    ),
    skill: SKILL_FROM_REGISTRY,
  },
  {
    id: "other",
    name: "Another AI app",
    servers: (
      <>
        <p>Add each URL as a remote MCP server, with no sign-in. An app that reads its servers from a file takes this list.</p>
        {BOTH_URLS}
        <CodeBlock title="mcpServers" code={MCP_SERVERS} />
      </>
    ),
    skill: (
      <>
        <p>
          An app that loads skills from its MCP servers gets the AIP skill from the sandbox registry. In a terminal app, install it with this command. For other
          apps, the <a href={SKILL_HREF}>page of the skill</a> tells you how to add it.
        </p>
        <CodeBlock title="Terminal" code={SKILL_COMMAND} />
      </>
    ),
  },
];

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <li className="relative grid grid-cols-[28px_minmax(0,1fr)] gap-x-5 pb-10 before:absolute before:top-9 before:bottom-1 before:left-[13.5px] before:w-px before:bg-line last:pb-0 last:before:hidden">
      <span className="grid size-7 place-items-center rounded-full bg-surface text-13 font-semibold text-ink">{number}</span>
      <div className="grid min-w-0 gap-4 pt-0.5 text-ink-muted">
        <h3 className="text-17/6 font-semibold text-ink">{title}</h3>
        {children}
      </div>
    </li>
  );
}

export function OwnApp() {
  const [appId, setAppId] = useState(APPS[0]?.id);
  const app = APPS.find((item) => item.id === appId) ?? APPS[0];
  if (!app) return null;

  return (
    <div className="grid max-w-[46rem] min-w-0 gap-10">
      <div className="grid gap-4">
        <p className="text-ink-muted">
          The same sale runs in any AI app that takes remote MCP servers. Your own AI agent makes the calls, and your app shows the form. Pick your app.
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Your AI app">
          {APPS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === app.id}
              className="cursor-pointer rounded-full border px-3.5 py-1.5 text-14 font-medium text-ink-muted transition-colors duration-150 hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas"
              onClick={() => setAppId(item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>

      <ol className="grid">
        <Step number={1} title="Add the two servers">
          {app.servers}
        </Step>
        <Step number={2} title="Load the AIP skill">
          {app.skill}
        </Step>
        <Step number={3} title="Send Alice's request">
          <p>A web search cannot find the sandbox, so the request names the website of Example Pets. Paste it in a new chat.</p>
          <CodeBlock title="Request" code={REQUEST} wrap />
        </Step>
        <Step number={4} title="Confirm the form">
          <p>
            Before any price, Example Pets asks you to check your answers, and your app shows a form. Tick the box and press Submit within two minutes, because some
            apps stop a call after that. An app that cannot show the form gets no price, and the AI agent sends you to the site of Example Pets.
          </p>
        </Step>
      </ol>

      <div className="grid gap-4 border-t pt-8">
        <h3 className="text-17/6 font-semibold">What you should see</h3>
        <ol className="grid list-decimal gap-2 pl-6 text-ink-muted marker:text-ink-subtle">
          {EXPECTED.map((item) => (
            <li key={item} className="pl-1">
              {item}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
