// The pages that a person sees on Example Pets: the approval page of section
// 10.1, a fictional document and the complaints page. Every text and price is
// fictional.
import { display, label, sourceText, type Application, type ApplicationState } from "./sale.js";

function escape(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

const STYLE = `
  :root { color-scheme: light dark; --ink: #0b1b32; --muted: #465468; --line: #e7e1d8; --surface: #f7f4ef; --accent: #a85c2c; --bg: #fff; }
  @media (prefers-color-scheme: dark) { :root { --ink: #eef2f7; --muted: #b4bfce; --line: #223049; --surface: #111c2e; --accent: #d08850; --bg: #0a1322; } }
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
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${escape(title)}</title><style>${STYLE}</style></head><body><main>
<p class="note">Example Pets · AIP sandbox. Every company, price and document on this site is fictional.</p>
${body}
</main></body></html>`;
}

const STATE_TEXT: Record<Exclude<ApplicationState, "waiting">, string> = {
  approved: "You approved this application. In a real sale, you would now sign and pay on this page. The sandbox stops here.",
  refused: "You refused this application. Tell your assistant what to correct, and it can quote again.",
  expired: "This application expired. Ask your assistant to quote again.",
};

/** The approval page of section 10.1. Only a form that the person submits approves, never a GET. */
export function approvalPage(application: Application, state: ApplicationState, unchecked: string[], missing: string[] = [], confirmed: string[] = []): string {
  if (state !== "waiting") return layout("Your application", `<h1>Your application</h1><p>${escape(STATE_TEXT[state])}</p>`);

  const { offer, answers, sources } = application;
  const { premium, cover, fees } = offer.pricing;
  const checked = Object.keys(answers).filter((key) => !unchecked.includes(key));
  const documents = offer.documents.filter((document) => document.required_before_commitment);
  const limits = cover.limits.map((limit) => `<li>${escape(limit.label)}: ${escape(limit.limit.amount)} ${escape(limit.limit.currency)}, paid back at ${Math.round(limit.reimbursement_rate * 100)}%</li>`);
  const waits = cover.waiting_periods.map((wait) => `<li>${escape(wait.applies_to)}: ${wait.days === 0 ? "covered at once" : `after ${wait.days} days`}</li>`);

  const body = `
<h1>Approve your application</h1>
<section class="band">
  <p>${escape(offer.provider.legal_name)} · tier ${escape(offer.tier)}</p>
  <p class="price">${escape(premium.amount.amount)} ${escape(premium.amount.currency)} a ${escape(premium.period)}</p>
  <p class="note">The firm price, ${premium.taxes_included ? "taxes included" : "taxes not included"}. ${fees.length ? "Fees apply." : "No fees."} Excess: ${escape(cover.excess.amount)} ${escape(cover.excess.currency)}.</p>
</section>
<section><h2>What the cover includes</h2><ul>${cover.included.map((item) => `<li>${escape(item)}</li>`).join("")}${limits.join("")}</ul></section>
<section><h2>Waiting periods</h2><ul>${waits.join("")}</ul></section>
<section><h2>Main exclusions</h2><ul>${cover.main_exclusions.map((item) => `<li>${escape(item)}</li>`).join("")}</ul></section>
<section><h2>Read these documents before you approve</h2><ul>${documents.map((document) => `<li><a href="${escape(document.url)}">${escape(document.title)}</a></li>`).join("")}</ul></section>
<section><h2>Your answers</h2><table>${checked.map((key) => `<tr><td>${escape(label(key))}: ${escape(display(answers[key]))}</td><td>${escape(sourceText(sources[key]))}</td></tr>`).join("")}</table></section>
<form method="post" class="band">
  ${
    unchecked.length
      ? `<h2>Check these answers</h2><p class="note">You did not give these answers yourself. Confirm each one, or refuse and ask your assistant to correct it.</p>
  ${unchecked
    .map(
      (key) =>
        `<label><input type="checkbox" name="confirm" value="${escape(key)}"${confirmed.includes(key) ? " checked" : ""}><span>${escape(label(key))}: <strong>${escape(display(answers[key]))}</strong><br><span class="note">${escape(sourceText(sources[key]))}</span></span></label>`,
    )
    .join("")}`
      : ""
  }
  ${missing.length ? `<p class="error">Confirm each answer above before you approve, or refuse.</p>` : ""}
  <p class="note">Your answers bind the contract. Approve only if each answer is true and complete.</p>
  <div class="actions">
    <button class="primary" type="submit" name="action" value="approve">Approve</button>
    <button type="submit" name="action" value="refuse">Refuse</button>
  </div>
</form>
<p class="note">This page follows section 10.1 of AIP draft 0.1. It asks you to confirm each answer that you did not give, as open point 17 proposes. Expires at ${escape(application.expiresAt.toISOString())}.</p>`;
  return layout("Approve your application", body);
}

export function notFoundPage(): string {
  return layout("Not found", "<h1>Not found</h1><p>This page does not exist, or the application is gone.</p>");
}

export function documentPage(name: string): string {
  return layout(name, `<h1>${escape(name)}</h1><p>A fictional document of the AIP sandbox. A real seller links its own IPID and general conditions here.</p>`);
}

export function complaintsPage(): string {
  return layout("Complaints", "<h1>Complaints</h1><p>The complaints page of a fictional seller. A real seller explains here how a customer complains, and to which regulator.</p>");
}
