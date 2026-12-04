export const PORT = Number(process.env.PORT ?? 4100);
const TEMPLATE = process.env.FICTIONAL_ORIGIN ?? `http://{label}.example.localhost:${PORT}`;
if (!TEMPLATE.includes("{label}")) throw new Error(`FICTIONAL_ORIGIN must hold {label}, for example http://{label}.example.localhost:4100. It is ${TEMPLATE}.`);

export function origin(label: string): string {
  return new URL(TEMPLATE.replaceAll("{label}", label)).origin;
}

export function domain(label: string): string {
  return new URL(origin(label)).hostname;
}

export function labelOf(hostHeader: string | undefined): string | undefined {
  if (!hostHeader) return undefined;
  const host = hostHeader.replace(/:\d+$/, "").toLowerCase();
  const [prefix = "", suffix = ""] = domain("label-placeholder").split("label-placeholder");
  if (!host.startsWith(prefix) || !host.endsWith(suffix) || host.length <= prefix.length + suffix.length) return undefined;
  const label = host.slice(prefix.length, host.length - suffix.length);
  return /^[a-z0-9-]+$/.test(label) ? label : undefined;
}

export function swap<T>(value: T): T {
  const text = JSON.stringify(value)
    .replace(/https:\/\/([a-z0-9-]+)\.example\.com/g, (_match, label: string) => origin(label))
    .replace(/\b([a-z0-9-]+)\.example\.com\b/g, (_match, label: string) => domain(label));
  return JSON.parse(text) as T;
}

export const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
  "access-control-allow-headers": "content-type, accept, mcp-session-id, mcp-protocol-version, mcp-method, mcp-name, last-event-id",
  "access-control-expose-headers": "mcp-session-id, mcp-protocol-version",
};

export function escape(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
