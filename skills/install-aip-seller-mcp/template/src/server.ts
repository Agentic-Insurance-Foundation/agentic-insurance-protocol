// A bare MCP server for an insurance seller, with the two tools of the
// Agentic Insurance Protocol (AIP), draft 0.1. Each tool is a shell: replace
// each TODO with your own data and systems. The specification gives the rules
// and the types of each tool: https://docs.agenticinsuranceprotocol.org/0.1/spec
import { toNodeHandler } from "@modelcontextprotocol/node";
import { McpServer, createMcpHandler, type CallToolResult } from "@modelcontextprotocol/server";
import express from "express";
import { z } from "zod";

const PORT = Number(process.env.PORT ?? 3000);
const PUBLIC_URL = process.env.PUBLIC_URL ?? `http://localhost:${PORT}`;
const DOMAIN = new URL(PUBLIC_URL).hostname;

const AIP = { version: "0.1" };

/** The data in `structuredContent`, and the same JSON in `content` for hosts that show only `content`. */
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
    "get_seller_info",
    {
      description:
        "Who sells: the legal name, the domain, the licences and the AIP settings of this seller. The licences are a claim. Check them with the AIP registry.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true },
    },
    () =>
      // TODO: your company and your licences.
      ok({
        legal_name: "Example Broker SAS",
        domain: DOMAIN,
        roles: ["broker"],
        licences: [{ country: "FR", regulator: "ACPR", register: "ORIAS", identifier_type: "orias_number", identifier: "00000000", role: "broker" }],
        // TODO: each line that you quote, and the countries where you sell it.
        lines: [{ line: "pet", countries: ["FR"] }],
        aip: AIP,
      }),
  );

  server.registerTool(
    "get_quote",
    {
      description:
        "Price a risk. Send every answer you have in each call, with line and country from get_seller_info. When answers are missing, the result gives the questions as a JSON Schema and the missing answers. When all answers are in, the customer confirms them in a form that the host shows, and only then the result gives the offers, or the reason for no offer. Each offer has a continue_url, where the customer continues on the seller's site to sign and pay. The price of an offer can change after the insurer's checks.",
      inputSchema: z.object({
        answers: z.record(z.string(), z.unknown()),
        language: z.string().optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    () =>
      // TODO: answers.line and answers.country come first: refuse a line or a country that you do not
      // sell with needs_input and the field not_accepted. Then the questions that are missing. When the answers are complete, ask the customer to
      // confirm them with a form-mode elicitation (AnswersConfirmation in the AIP schema), and only
      // then give one offer for each tier, from your rating. Keep the confirmed answers with each offer,
      // and give each offer a continue_url: your page for that offer, with a random token of 128 bits.
      fail("unavailable", "This server gives no price yet."),
  );

  return server;
}

const app = express();
app.use(express.json());

const mcp = toNodeHandler(createMcpHandler(createServer));
app.all("/mcp", (req, res) => void mcp(req, res, req.body));

// The registry reads this document to find your MCP server from your domain.
app.get("/.well-known/aip.json", (_req, res) => {
  res.json({ domain: DOMAIN, mcp_url: `${PUBLIC_URL}/mcp`, aip: AIP });
});

app.listen(PORT, () => console.log(`MCP server on ${PUBLIC_URL}/mcp`));
