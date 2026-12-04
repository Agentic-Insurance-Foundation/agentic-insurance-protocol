import { toNodeHandler } from "@modelcontextprotocol/node";
import { McpServer, createMcpHandler, type CallToolResult } from "@modelcontextprotocol/server";
import express from "express";
import { z } from "zod";

const PORT = Number(process.env.PORT ?? 3000);
const PUBLIC_URL = process.env.PUBLIC_URL ?? `http://localhost:${PORT}`;
const WEBSITE = process.env.WEBSITE ?? new URL(PUBLIC_URL).hostname;

const AIP = { version: "0.1", website: WEBSITE };

function ok(data: object): CallToolResult {
  return { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: data as Record<string, unknown> };
}

function fail(code: string, message: string): CallToolResult {
  const error = { code, message, retryable: false };
  return { content: [{ type: "text", text: JSON.stringify({ error }) }], structuredContent: { error }, isError: true };
}

function createServer(): McpServer {
  const server = new McpServer(
    { name: "aip-seller", version: "0.1.0" },
    { capabilities: { tools: {}, extensions: { "org.agenticinsuranceprotocol/aip": AIP } } },
  );

  server.registerTool(
    "get_quote",
    {
      description:
        "Price a risk. Send every answer you have in each call, with a line and a country from the seller's aip.json. When answers are missing, the result gives the questions as a JSON Schema and the missing answers. When all answers are in, the customer confirms them in a form that the host shows, and only then the result gives the offers, or the reason for no offer. Each offer has a continue_url, where the customer continues on the seller's site to sign and pay. The price of an offer can change after the insurer's checks.",
      inputSchema: z.object({
        answers: z.record(z.string(), z.unknown()),
        language: z.string().optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    () =>
      fail("unavailable", "This server gives no price yet."),
  );

  return server;
}

const app = express();
app.use(express.json());

const mcp = toNodeHandler(createMcpHandler(createServer));
app.all("/mcp", (req, res) => void mcp(req, res, req.body));

app.get("/.well-known/aip.json", (_req, res) => {
  res.json({
    version: AIP.version,
    seller: { legal_name: "Example Broker SAS", domain: WEBSITE, roles: ["broker"] },
    licences: [{ country: "FR", regulator: "ACPR", register: "ORIAS", identifier_type: "orias_number", identifier: "00000000", role: "broker" }],
    lines: [{ line: "pet", countries: ["FR"] }],
    mcp_url: `${PUBLIC_URL}/mcp`,
  });
});

app.listen(PORT, () => console.log(`MCP server on ${PUBLIC_URL}/mcp`));
