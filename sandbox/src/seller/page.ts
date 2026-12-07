import { display, label, type OfferState, type StoredOffer } from "./sale.js";

function escape(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

const STYLE = `
  :root { color-scheme: light; --ink: #0b1b32; --muted: #465468; --line: #e7e1d8; --surface: #f7f4ef; --accent: #a85c2c; --bg: #fff; }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.55 -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; }
  main { max-width: 680px; margin: 0 auto; padding: 32px max(16px, env(safe-area-inset-left)); display: grid; gap: 24px; }
  h1 { font-size: 28px; line-height: 1.2; margin: 0; }
  h2 { font-size: 17px; margin: 0 0 8px; }
  p, ul { margin: 0; }
  .note { font-size: 14px; color: var(--muted); }
  .band { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 16px; }
  .price { font-size: 24px; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; font-size: 15px; }
  td { padding: 6px 0; border-bottom: 1px solid var(--line); vertical-align: top; }
  td:last-child { color: var(--muted); text-align: right; }
  label { display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; }
  .error { color: #b42318; font-weight: 600; }
  .actions { display: flex; gap: 12px; flex-wrap: wrap; }
  button { font: inherit; padding: 10px 18px; border-radius: 6px; border: 1px solid var(--ink); background: var(--bg); color: var(--ink); cursor: pointer; }
  button.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
`;

function layout(title: string, body: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><link rel="icon" href="/icon.svg" type="image/svg+xml"><title>${escape(title)}</title><style>${STYLE}</style></head><body><main>
<p class="note">Example Pets · AIP sandbox. Every company, price and document on this site is fictional.</p>
${body}
</main></body></html>`;
}

const STATE_TEXT: Record<Exclude<OfferState, "open">, string> = {
  bought: "You chose to buy this offer. In a real sale, you would now sign and pay on this page. The sandbox stops here.",
  expired: "This offer expired. Ask your assistant to quote again.",
};

export function offerPage(stored: StoredOffer, state: OfferState): string {
  if (state !== "open") return layout("Your offer", `<h1>Your offer</h1><p>${escape(STATE_TEXT[state])}</p>`);

  const { offer, answers, confirmation, validUntil } = stored;
  const { premium, cover, fees } = offer.pricing;
  const documents = offer.documents.filter((document) => document.required_before_commitment);
  const limits = cover.limits.map((limit) => `<li>${escape(limit.label)}${limit.limit ? `: ${escape(limit.limit.amount)} ${escape(limit.limit.currency)}` : ""}</li>`);
  const waits = cover.waiting_periods.map((wait) => `<li>${escape(wait.applies_to)}: ${wait.days === 0 ? "covered at once" : `after ${wait.days} days`}</li>`);

  const body = `
<h1>Your offer</h1>
<section class="band">
  <p>${escape(offer.provider.legal_name)} · ${escape(offer.tier_name)}</p>
  <p class="price">${escape(premium.amount.amount)} ${escape(premium.amount.currency)} a ${escape(premium.period)}</p>
  <p class="note">The firm price, ${premium.taxes_included ? "taxes included" : "taxes not included"}. ${fees.length ? "Fees apply." : "No fees."} Excess: ${escape(cover.excess.amount)} ${escape(cover.excess.currency)} for each condition.</p>
</section>
<section><h2>What the cover includes</h2><ul>${cover.included.map((item) => `<li>${escape(item)}</li>`).join("")}${limits.join("")}</ul></section>
<section><h2>Waiting periods</h2><ul>${waits.join("")}</ul></section>
<section><h2>Main exclusions</h2><ul>${cover.main_exclusions.map((item) => `<li>${escape(item)}</li>`).join("")}</ul></section>
<section><h2>Read these documents before you buy</h2><ul>${documents.map((document) => `<li><a href="${escape(document.url)}">${escape(document.title)}</a></li>`).join("")}</ul></section>
<section><h2>Your answers</h2><p class="note">You confirmed these answers before you got the price, at ${escape(confirmation.at.toISOString())}.</p><table>${Object.keys(answers).map((key) => `<tr><td>${escape(label(key))}</td><td>${escape(display(answers[key]))}</td></tr>`).join("")}</table></section>
<form method="post" class="band">
  <p class="note">If an answer is wrong, do not buy. Ask your assistant to correct it and quote again.</p>
  <div class="actions">
    <button class="primary" type="submit" name="action" value="buy">Buy this offer</button>
  </div>
</form>
<p class="note">This page follows section 5 of AIP draft 0.1. The offer holds until ${escape(validUntil.toISOString())}.</p>`;
  return layout("Your offer", body);
}

export function homePage(document: { seller: { legal_name: string }; licences: { register: string; identifier: string }[]; mcp_url: string }): string {
  const licences = document.licences.map((licence) => `${escape(licence.register)} ${escape(licence.identifier)}`).join(", ");
  return layout(
    "Example Pets",
    `<h1>Pet insurance for cats and dogs in the United Kingdom</h1>
<p>Ask your AI assistant for a quote from Example Pets. It checks our licence with the AIP registry, then asks you the questions of our quote. You confirm your answers in a form before you see a price, and you buy here, on this site.</p>
<section class="band"><h2>Legal notice</h2><p>${escape(document.seller.legal_name)}, insurance broker, authorised by the FCA, ${licences}.</p></section>
<section><h2>For AI agents</h2><ul><li><a href="/.well-known/aip.json">Our AIP document</a></li><li>Our MCP server: <code>${escape(document.mcp_url)}</code></li></ul></section>`,
  );
}

export function notFoundPage(): string {
  return layout("Not found", "<h1>Not found</h1><p>This page does not exist, or the offer is gone.</p>");
}

export function documentPage(name: string): string {
  return layout(name, `<h1>${escape(name)}</h1><p>A fictional document of the AIP sandbox. A real seller links its own IPID and general conditions here.</p>`);
}

export function complaintsPage(): string {
  return layout("Complaints", "<h1>Complaints</h1><p>The complaints page of a fictional seller. A real seller explains here how a customer complains, and to which regulator.</p>");
}
