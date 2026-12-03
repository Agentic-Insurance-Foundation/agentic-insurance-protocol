export const OFFERS_WIDGET_URI = "ui://example-pets/offers.html";
export const MCP_APP_MIME_TYPE = "text/html;profile=mcp-app";

const STYLE = `
  :root { color-scheme: light; --ink: #0b1b32; --muted: #465468; --subtle: #5f6b7d; --line: #e7e1d8; --surface: #f7f4ef; --accent: #a85c2c; --bg: #fff; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 14px/1.5 -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; }
  main { padding: 16px; display: grid; gap: 12px; }
  header { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .brand { display: flex; align-items: center; gap: 10px; font-weight: 600; font-size: 15px; }
  .logo { width: 28px; height: 28px; border-radius: 50%; background: var(--accent); color: #fff; display: grid; place-items: center; font-size: 13px; font-weight: 700; }
  .tag { font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--subtle); border: 1px solid var(--line); border-radius: 999px; padding: 2px 8px; }
  .offers { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
  .offer { border: 1px solid var(--line); border-radius: 8px; padding: 14px; display: grid; gap: 6px; align-content: start; }
  .product { font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--subtle); }
  .tier { font-size: 16px; font-weight: 600; }
  .price { font-size: 24px; font-weight: 650; }
  .price small { font-size: 13px; font-weight: 400; color: var(--subtle); }
  dl { margin: 6px 0; display: grid; }
  dl div { display: flex; justify-content: space-between; gap: 10px; border-top: 1px solid var(--line); padding: 5px 0; font-size: 13px; }
  dt { color: var(--subtle); } dd { margin: 0; font-weight: 500; text-align: right; }
  .docs { display: grid; gap: 2px; font-size: 13px; }
  a, button.link { color: var(--ink); text-decoration: underline; text-decoration-color: #7c8698; text-underline-offset: 3px; background: none; border: 0; padding: 0; font: inherit; cursor: pointer; text-align: left; }
  button.go { margin-top: 6px; font: inherit; font-weight: 600; padding: 9px 14px; border-radius: 6px; border: 1px solid var(--ink); background: var(--ink); color: #fff; cursor: pointer; }
  .valid { font-size: 12px; color: var(--subtle); }
  .words { border-left: 2px solid var(--line); padding: 2px 0 2px 12px; color: var(--muted); font-size: 13px; }
  .note { font-size: 12px; color: var(--subtle); }
  .status { color: var(--muted); }
`;

const script = (sellerOrigin: string) => `
  const SELLER_ORIGIN = ${JSON.stringify(sellerOrigin)};
  const root = document.getElementById("root");
  let next = 1;
  const pending = new Map();
  const send = (message) => window.parent.postMessage({ jsonrpc: "2.0", ...message }, "*");
  const request = (method, params) => new Promise((resolve, reject) => {
    const id = next++;
    pending.set(id, { resolve, reject });
    send({ id, method, params });
  });
  const allowed = (url) => { try { return new URL(url).origin === SELLER_ORIGIN; } catch { return false; } };
  const open = (url) => { if (allowed(url)) request("ui/open-link", { url }).catch(() => {}); };
  const el = (tag, attrs = {}, children = []) => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (key === "text") node.textContent = value;
      else if (key === "onclick") node.addEventListener("click", value);
      else node.setAttribute(key, value);
    }
    for (const child of children) node.append(child);
    return node;
  };
  const money = (value) => value ? value.amount + " " + value.currency : "";
  const header = (tag) => el("header", {}, [
    el("div", { class: "brand" }, [el("span", { class: "logo", text: "EP" }), el("span", { text: "Example Pets" })]),
    el("span", { class: "tag", text: tag }),
  ]);
  const resize = () => send({ method: "ui/notifications/size-changed", params: { height: Math.ceil(document.documentElement.scrollHeight) } });
  const status = (tag, text) => { root.replaceChildren(header(tag), el("p", { class: "status", text })); resize(); };
  const offerCard = (offer) => {
    const cover = offer.pricing.cover;
    const limit = cover.limits[0];
    const waits = cover.waiting_periods.filter((wait) => wait.days > 0).map((wait) => wait.applies_to + " " + wait.days + " days").join(", ");
    const facts = [
      ["Insurer", offer.provider.legal_name],
      ["Excess", money(cover.excess)],
      limit ? [limit.label, money(limit.limit) + (limit.reimbursement_rate ? ", " + Math.round(limit.reimbursement_rate * 100) + "%" : "")] : null,
      ["Covers", cover.included.join(", ")],
      waits ? ["Waiting periods", waits] : null,
      ["Fees", offer.pricing.fees.length ? String(offer.pricing.fees.length) : "None"],
    ].filter(Boolean);
    const premium = offer.pricing.premium;
    return el("article", { class: "offer" }, [
      el("span", { class: "product", text: offer.product_name }),
      el("span", { class: "tier", text: offer.tier_name }),
      el("span", { class: "price" }, [money(premium.amount) + " ", el("small", { text: "a " + premium.period + (premium.taxes_included ? ", taxes included" : "") })]),
      el("dl", {}, facts.map(([name, value]) => el("div", {}, [el("dt", { text: name }), el("dd", { text: value })]))),
      el("div", { class: "docs" }, offer.documents.filter((doc) => doc.required_before_commitment).map((doc) => el("button", { class: "link", text: doc.title, onclick: () => open(doc.url) }))),
      el("button", { class: "go", text: "Continue on Example Pets", onclick: () => open(offer.continue_url) }),
      el("span", { class: "valid", text: "Holds until " + new Date(offer.valid_until).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) }),
    ]);
  };
  const render = (result) => {
    const data = result && result.structuredContent;
    if (!data) return status("Quote", "Example Pets is waiting for your confirmation.");
    if (data.error) return status("Quote", data.error.message || data.error.code);
    if (data.status === "needs_input") return status("Questions", "Example Pets asks " + (data.missing_fields || []).length + " more questions. Your AI agent asks them in the chat.");
    if (data.status !== "complete") return status("Quote", "");
    if (!data.offers || data.offers.length === 0) return status("No offer", data.no_offer ? data.no_offer.message : "Example Pets has no offer.");
    const parts = [header("Your offers"), el("div", { class: "offers" }, data.offers.map(offerCard))];
    if (data.demands_and_needs) parts.push(el("p", { class: "words", text: data.demands_and_needs }));
    parts.push(el("p", { class: "note", text: "Priced on the answers you confirmed. The firm price is on the Example Pets site, where you sign and pay. Every company and price in the AIP sandbox is fictional." }));
    root.replaceChildren(...parts);
    resize();
  };
  window.addEventListener("message", (event) => {
    if (event.source !== window.parent) return;
    const message = event.data;
    if (!message || message.jsonrpc !== "2.0") return;
    if (message.id !== undefined && pending.has(message.id) && !message.method) {
      const entry = pending.get(message.id);
      pending.delete(message.id);
      message.error ? entry.reject(message.error) : entry.resolve(message.result);
      return;
    }
    if (message.method === "ui/notifications/tool-result") render(message.params);
    if (message.method === "ui/resource-teardown" && message.id !== undefined) send({ id: message.id, result: {} });
  });
  new ResizeObserver(resize).observe(document.body);
  status("Quote", "Example Pets is preparing your quote.");
  request("ui/initialize", { appInfo: { name: "example-pets-offers", version: "0.1.0" }, appCapabilities: { availableDisplayModes: ["inline"] }, protocolVersion: "2026-01-26" })
    .then(() => send({ method: "ui/notifications/initialized", params: {} }))
    .catch(() => {});
`;

export function offersWidgetHtml(sellerOrigin: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Example Pets offers</title><style>${STYLE}</style></head><body><main id="root"></main><script>${script(sellerOrigin)}</script></body></html>`;
}
