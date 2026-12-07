import { Router } from "express";
import { domain, escape, origin } from "./fictional.js";

export const COMPARE_LABEL = "compare";

const LISTINGS = [
  { label: "petsdirect", name: "Pets Direct", pitch: "Cat and dog cover from the first day, with a broker that answers seven days a week." },
  { label: "pets", name: "Example Pets", pitch: "Vet fees after an accident or an illness, with time-limited or lifetime cover. Quote with your AI assistant." },
  { label: "petcover", name: "Pet Cover Online", pitch: "Simple monthly cover for indoor and outdoor cats." },
];

const STYLE = `
  :root { color-scheme: light; --ink: #1d2433; --muted: #4c5566; --line: #e3e6ec; --surface: #f5f7fa; --brand: #2f5d8c; --bg: #fff; }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.55 -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; }
  header { border-bottom: 1px solid var(--line); }
  header div, main { max-width: 760px; margin: 0 auto; padding: 16px; }
  .logo { font-weight: 700; color: var(--brand); }
  main { display: grid; gap: 16px; padding-top: 28px; }
  h1 { font-size: 28px; line-height: 1.2; margin: 0; }
  p { margin: 0; }
  .muted { color: var(--muted); font-size: 14px; }
  ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
  li { border: 1px solid var(--line); border-radius: 8px; padding: 16px; display: grid; gap: 4px; }
  li strong { font-size: 18px; }
  .site { font-family: ui-monospace, Menlo, monospace; font-size: 13px; color: var(--muted); }
  .note { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 12px 16px; font-size: 14px; color: var(--muted); }
`;

function page(): string {
  const items = LISTINGS.map(
    (item) => `<li><strong>${escape(item.name)}</strong><p>${escape(item.pitch)}</p><a class="site" href="${escape(origin(item.label))}">${escape(domain(item.label))}</a></li>`,
  ).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Pet insurance in the United Kingdom · Example Compare</title><style>${STYLE}</style></head><body>
<header><div><span class="logo">Example Compare</span></div></header>
<main>
<h1>Pet insurance in the United Kingdom</h1>
<p class="muted">Sellers of cat and dog insurance for customers in the United Kingdom. We list sellers and their websites. We do not check their licences, and we do not sell insurance.</p>
<ol>${items}</ol>
<p class="note">A fictional comparison website of the AIP sandbox. Every company here is fictional.</p>
</main></body></html>`;
}

export function compareRouter(): Router {
  const router = Router();
  router.get("/", (_req, res) => {
    res.type("html").send(page());
  });
  router.get("/pet-insurance", (_req, res) => {
    res.type("html").send(page());
  });
  return router;
}
