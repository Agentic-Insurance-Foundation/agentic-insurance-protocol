import { useId, type ReactNode } from "react";

function Still({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <svg viewBox="0 0 960 540" role="img" aria-labelledby={id} className="block aspect-video w-full overflow-hidden rounded-lg" style={{ fontFamily: "var(--font-ronzino)", background: "var(--surface)" }}>
      <title id={id}>{title}</title>
      {children}
    </svg>
  );
}

export function VideoStudies() {
  return (
    <section aria-labelledby="video-studies-title">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 id="video-studies-title" className="text-title-4">Video direction</h2>
        <p className="text-13 text-ink-subtle">Two stills · prototype</p>
      </div>
      <div className="grid gap-6">
        <figure>
          <Still title="Opening study: Alice asks her AI agent to insure her cat">
            <image href="/design/aip-chestnut-transparent.png" x="48" y="40" width="32" height="32" />
            <text x="92" y="64" fill="var(--ink)" fontSize="20" fontWeight="500">Agentic Insurance Protocol</text>
            <text x="48" y="232" fill="var(--ink)" fontSize="var(--text-display)" fontWeight="500">
              <tspan x="48">It starts</tspan><tspan x="48" dy="48" fill="var(--accent)" fontWeight="500">with you.</tspan>
            </text>
            <text x="48" y="328" fill="var(--ink-muted)" fontSize="20">
              <tspan x="48">Your agent takes your question,</tspan><tspan x="48" dy="28">and follows the rules.</tspan>
            </text>
            <text x="48" y="492" fill="var(--ink-subtle)" fontSize="16">Alice · Pet insurance in Texas</text>
            <text x="448" y="120" fill="var(--ink-subtle)" fontSize="16">Your question starts the process.</text>
            <foreignObject x="448" y="144" width="464" height="352" overflow="visible">
              <div className="overflow-hidden rounded-md bg-canvas text-ink" style={{ boxShadow: "var(--shadow-overlay)" }}>
                <div className="px-6 py-6 text-title-3 font-medium">Alice’s AI agent</div>
                <div className="grid gap-6 p-6" style={{ fontSize: "var(--text-title-3)", lineHeight: "var(--text-title-3--line-height)" }}>
                  <div className="ml-auto w-fit rounded-full bg-surface px-6 py-4">Can you insure my cat?</div>
                  <p>I’ll look for a licensed seller in Texas and check it before sharing your details.</p>
                </div>
              </div>
            </foreignObject>
          </Still>
          <figcaption className="mt-2 text-13 text-ink-subtle">01 · Start with the customer’s question</figcaption>
        </figure>
        <figure>
          <Still title="Licence-check study: the agent checks a seller through the registry before sharing customer details">
            <image href="/design/aip-chestnut-transparent.png" x="48" y="40" width="32" height="32" />
            <text x="92" y="64" fill="var(--ink)" fontSize="20" fontWeight="500">Agentic Insurance Protocol</text>
            <text x="48" y="136" fill="var(--ink)" fontSize="var(--text-display)" fontWeight="500">Check the seller. <tspan fill="var(--accent)" fontWeight="500">Then share.</tspan></text>
            <path d="M256 284H352M608 284H704" stroke="var(--line-control)" />
            <rect x="48" y="228" width="208" height="112" rx="16" fill="var(--canvas)" />
            <text x="152" y="276" textAnchor="middle" fill="var(--ink)" fontSize="24" fontWeight="500">Your agent</text>
            <text x="152" y="308" textAnchor="middle" fill="var(--ink-subtle)" fontSize="16">Acts for Alice</text>
            <rect x="352" y="228" width="256" height="112" rx="16" fill="var(--accent)" />
            <text x="480" y="276" textAnchor="middle" fill="var(--canvas)" fontSize="24" fontWeight="500">The registry</text>
            <text x="480" y="308" textAnchor="middle" fill="var(--canvas)" fontSize="16" style={{ fontFamily: "var(--font-plex-mono)" }}>verify_licence</text>
            <rect x="704" y="228" width="208" height="112" rx="16" fill="var(--canvas)" />
            <text x="808" y="276" textAnchor="middle" fill="var(--ink)" fontSize="24" fontWeight="500">Acme Pets</text>
            <text x="808" y="308" textAnchor="middle" fill="var(--ink-subtle)" fontSize="16">Fictional seller</text>
            <path d="M480 340V372" stroke="var(--line-control)" />
            <rect x="352" y="372" width="256" height="48" rx="24" fill="var(--canvas)" />
            <text x="480" y="402" textAnchor="middle" fill="var(--accent)" fontSize="18">Licensed · Texas · Pet</text>
            <text x="480" y="500" textAnchor="middle" fill="var(--ink-muted)" fontSize="20">No customer data is sent before the licence check.</text>
          </Still>
          <figcaption className="mt-2 text-13 text-ink-subtle">02 · Make the licence check visible</figcaption>
        </figure>
      </div>
    </section>
  );
}
