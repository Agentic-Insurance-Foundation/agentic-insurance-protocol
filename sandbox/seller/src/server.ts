// Example Pets: a fictional pet insurance seller at level 3 of AIP draft 0.1,
// for the sandbox and the end-to-end test. It serves the five tools over MCP,
// its AIP document, and the approval page where only the customer approves.
// It is not a template: the template of install-aip-seller-mcp stays a shell.
import { toNodeHandler } from "@modelcontextprotocol/node";
import { McpServer, createMcpHandler, type CallToolResult } from "@modelcontextprotocol/server";
import express from "express";
import { z } from "zod";
import { TOOLS } from "./generated/example.js";
import { approvalPage, complaintsPage, documentPage, notFoundPage } from "./page.js";
import { AipError, Sale } from "./sale.js";

const PORT = Number(process.env.PORT ?? 4100);
/** The registry's test data expects Example Pets at pets.example.localhost when FICTIONAL_ORIGIN points to this machine. */
const PUBLIC_URL = process.env.PUBLIC_URL ?? `http://pets.example.localhost:${PORT}`;

const sale = new Sale(new URL(PUBLIC_URL).origin);
const AIP = sale.distributor.aip;

/** The data in `structuredContent`, and the same JSON in `content` for hosts that show only `content`. */
function ok(data: object): CallToolResult {
  return { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: data as Record<string, unknown> };
}

/** An AipError in `structuredContent.error`, as section 11 asks. */
function fail(error: unknown): CallToolResult {
  const known = error instanceof AipError;
  const body = {
    error: {
      code: known ? error.code : "unavailable",
      message: known ? error.message : "The sandbox seller failed. Try again.",
      ...(known && error.fields ? { fields: error.fields } : {}),
      retryable: !known,
    },
  };
  return { content: [{ type: "text", text: JSON.stringify(body) }], structuredContent: body, isError: true };
}

function run(handler: () => object): CallToolResult {
  try {
    return ok(handler());
  } catch (error) {
    return fail(error);
  }
}

function tool(name: keyof typeof TOOLS) {
  return { description: TOOLS[name].description, annotations: { readOnlyHint: TOOLS[name].readOnlyHint } };
}

function createServer(): McpServer {
  const server = new McpServer(
    { name: "example-pets", version: "0.1.0" },
    { capabilities: { tools: {}, extensions: { "org.agenticinsuranceprotocol/aip": AIP } } },
  );

  server.registerTool("get_distributor", { ...tool("get_distributor"), inputSchema: z.object({}) }, () => run(() => sale.distributor));

  server.registerTool(
    "list_products",
    {
      ...tool("list_products"),
      inputSchema: z.object({
        country: z.string().optional(),
        subdivision: z.string().optional(),
        line: z.string().optional(),
        insured_family: z.string().optional(),
        insured_kind: z.string().optional(),
        language: z.string().optional(),
      }),
    },
    (params) => run(() => sale.listProducts(params)),
  );

  server.registerTool(
    "quote",
    {
      ...tool("quote"),
      inputSchema: z.object({
        product_id: z.string(),
        answers: z.record(z.string(), z.unknown()),
        answer_sources: z.record(z.string(), z.unknown()),
        options: z.array(z.string()).optional(),
        language: z.string().optional(),
      }),
    },
    (params) => run(() => sale.quote(params)),
  );

  server.registerTool(
    "submit_application",
    {
      ...tool("submit_application"),
      inputSchema: z.object({
        offer_id: z.string(),
        parties: z.array(z.record(z.string(), z.unknown())),
        language: z.string().optional(),
      }),
    },
    (params) => run(() => sale.submitApplication(params)),
  );

  server.registerTool(
    "get_application",
    { ...tool("get_application"), inputSchema: z.object({ application_id: z.string(), application_key: z.string() }) },
    (params) => run(() => sale.getApplication(params)),
  );

  return server;
}

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

const mcp = toNodeHandler(createMcpHandler(createServer));
app.all("/mcp", (req, res) => void mcp(req, res, req.body));

/** The AIP document of section 3, which leads from the domain to the MCP server. */
app.get("/.well-known/aip.json", (_req, res) => {
  res.json({ domain: new URL(PUBLIC_URL).hostname, mcp_url: `${sale.origin}/mcp`, aip: AIP });
});

/** The approval page. A GET only shows it. */
app.get("/approve/:token", (req, res) => {
  const application = sale.byPageToken(req.params.token);
  if (!application) {
    res.status(404).type("html").send(notFoundPage());
    return;
  }
  res.type("html").send(approvalPage(application, sale.state(application), sale.unchecked(application)));
});

/** Only a form that the person submits approves or refuses. */
app.post("/approve/:token", (req, res) => {
  const application = sale.byPageToken(req.params.token);
  if (!application) {
    res.status(404).type("html").send(notFoundPage());
    return;
  }
  const body = req.body as { action?: string; confirm?: string | string[] };
  const action = body.action === "refuse" ? "refuse" : body.action === "approve" ? "approve" : undefined;
  if (!action) {
    res.status(400).type("html").send(approvalPage(application, sale.state(application), sale.unchecked(application)));
    return;
  }
  const confirmed = body.confirm === undefined ? [] : Array.isArray(body.confirm) ? body.confirm : [body.confirm];
  const decision = sale.decide(application, action, confirmed);
  if (!decision.ok) {
    res.status(422).type("html").send(approvalPage(application, sale.state(application), sale.unchecked(application), decision.missing, confirmed));
    return;
  }
  res.type("html").send(approvalPage(application, sale.state(application), sale.unchecked(application)));
});

app.get("/docs/:file", (req, res) => {
  res.type("html").send(documentPage(req.params.file));
});

app.get("/complaints", (_req, res) => {
  res.type("html").send(complaintsPage());
});

app.get("/", (_req, res) => {
  res.json({ name: "Example Pets (AIP sandbox)", mcp: `${sale.origin}/mcp`, aip: AIP });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => console.log(`Example Pets on ${sale.origin}/mcp`));
}

export default app;
