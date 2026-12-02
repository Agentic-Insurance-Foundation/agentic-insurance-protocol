// A bare MCP server for an insurance seller, with the three tools of the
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

// TODO: your lines and your countries.
const AIP = { version: "0.1", lines: ["pet"], countries: ["FR"] };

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
    "get_distributor",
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
        countries: ["FR"],
        aip: AIP,
      }),
  );

  server.registerTool(
    "list_products",
    {
      description:
        "The products, each with its underwriting scope, its tiers and its documents, and no price. Filter by country, subdivision, line, insured family and kind. Read the conditions of the scope before you ask the customer any question.",
      inputSchema: z.object({
        country: z.string().optional(),
        subdivision: z.string().optional(),
        line: z.string().optional(),
        insured_family: z.string().optional(),
        insured_kind: z.string().optional(),
        language: z.string().optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    () =>
      // TODO: your products that match the filters.
      ok({ products: [] }),
  );

  server.registerTool(
    "quote",
    {
      description:
        "Price a product. Send all the answers you have, even none. When answers are missing, the result gives the questions as a JSON Schema and the missing answers. When all answers are in, the customer confirms them in a form that the host shows, and only then the result gives the offers, or the reason for no offer. Each offer has a continue_url, where the customer continues on the seller's site to sign and pay. The price of an offer can change after the insurer's checks.",
      inputSchema: z.object({
        product_id: z.string(),
        answers: z.record(z.string(), z.unknown()),
        options: z.array(z.string()).optional(),
        language: z.string().optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    () =>
      // TODO: the questions that are missing. When the answers are complete, ask the customer to
      // confirm them with a form-mode elicitation (AnswersConfirmation in the AIP schema), and only
      // then give one offer for each tier, from your rating. Keep the confirmed answers with each offer,
      // and give each offer a continue_url: your page for that offer, with a random token of 128 bits.
      fail("product_not_found", "This server has no product yet."),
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
