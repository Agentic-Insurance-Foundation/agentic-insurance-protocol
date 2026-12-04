export interface Exchange {
  id: number;
  server: string;
  url: string;
  method: string;
  params: unknown;
  response?: unknown;
  error?: string;
  ms: number;
}

export interface InputRequest {
  method: string;
  params: Record<string, unknown>;
}

export interface ToolResult {
  resultType?: string;
  content?: { type: string; text?: string }[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
  inputRequests?: Record<string, InputRequest>;
  requestState?: string;
}

export interface Retry {
  inputResponses: Record<string, unknown>;
  requestState?: string;
}

const CLIENT_INFO = { name: "aip-sandbox-playground", version: "0.1.0" };
let nextExchange = 1;

export class McpClient {
  private id = 1;
  private session: string | undefined;
  private opened = false;

  constructor(
    readonly url: string,
    readonly server: string,
    readonly era: "2025" | "2026",
    readonly capabilities: Record<string, unknown>,
    private readonly log: (exchange: Exchange) => void,
  ) {}

  private async send(method: string, params?: Record<string, unknown>, notification = false): Promise<{ result?: ToolResult; error?: { message?: string } } | undefined> {
    const modern = this.era === "2026";
    const body = {
      jsonrpc: "2.0",
      ...(notification ? {} : { id: this.id++ }),
      method,
      params: modern
        ? {
            ...params,
            _meta: {
              "io.modelcontextprotocol/protocolVersion": "2026-07-28",
              "io.modelcontextprotocol/clientInfo": CLIENT_INFO,
              "io.modelcontextprotocol/clientCapabilities": this.capabilities,
            },
          }
        : params,
    };
    const name = typeof params?.name === "string" ? params.name : undefined;
    const started = performance.now();
    const exchange: Exchange = { id: nextExchange++, server: this.server, url: this.url, method, params: params ?? {}, ms: 0 };
    try {
      const response = await fetch(this.url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          "mcp-protocol-version": modern ? "2026-07-28" : "2025-11-25",
          ...(modern ? { "mcp-method": method, ...(name ? { "mcp-name": name } : {}) } : {}),
          ...(this.session ? { "mcp-session-id": this.session } : {}),
        },
        body: JSON.stringify(body),
      });
      this.session ??= response.headers.get("mcp-session-id") ?? undefined;
      const text = await response.text();
      const json = response.headers.get("content-type")?.includes("text/event-stream")
        ? text
            .split(/\r?\n/)
            .filter((line) => line.startsWith("data:"))
            .map((line) => line.slice(5).trim())
            .at(-1)
        : text;
      const message = json ? JSON.parse(json) : undefined;
      if (!notification) this.log({ ...exchange, response: message?.result ?? message?.error ?? null, ms: Math.round(performance.now() - started) });
      if (!response.ok && !message) throw new Error(`${this.url} answered ${response.status}`);
      return message;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      if (!notification) this.log({ ...exchange, error: reason, ms: Math.round(performance.now() - started) });
      throw new Error(`Could not reach ${this.url}`);
    }
  }

  private async open(): Promise<void> {
    if (this.opened || this.era === "2026") return;
    await this.send("initialize", { protocolVersion: "2025-11-25", capabilities: this.capabilities, clientInfo: CLIENT_INFO });
    await this.send("notifications/initialized", undefined, true);
    this.opened = true;
  }

  async call(name: string, args: Record<string, unknown>, retry?: Retry): Promise<ToolResult> {
    await this.open();
    const message = await this.send("tools/call", { name, arguments: args, ...retry });
    if (!message?.result) throw new Error(message?.error?.message ?? `${name} gave no result`);
    return message.result;
  }
}
