import { toNodeHandler } from "@modelcontextprotocol/node";
import { McpServer, createMcpHandler, inputRequired, inputResponse, type CallToolResult } from "@modelcontextprotocol/server";
import { Router } from "express";
import { z } from "zod";
import { CORS_HEADERS, domain, origin } from "../fictional.js";
import { TOOLS } from "../generated/example.js";
import { complaintsPage, documentPage, homePage, notFoundPage, offerPage } from "./page.js";
import { AipError, Sale, type ConfirmationResponse } from "./sale.js";

export const LABEL = "pets";

const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#a85c2c"/><text x="32" y="41" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="26" font-weight="700" fill="#fff">EP</text></svg>`;

const ICON_PNG = Buffer.from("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", "base64");

const sale = new Sale(origin(LABEL), process.env.CONFIRMATION_SECRET);
const AIP = { version: sale.aipDocument.version, website: domain(LABEL) };

function ok(data: object): CallToolResult {
  return { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: data as Record<string, unknown> };
}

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

const CONFIRM = "confirm_answers";

function createServer(): McpServer {
  const server = new McpServer(
    { name: "example-pets", title: "Example Pets", version: "0.1.0", websiteUrl: sale.origin, icons: [{ src: `${sale.origin}/icon.png`, mimeType: "image/png", sizes: ["180x180"] }, { src: `${sale.origin}/icon.svg`, mimeType: "image/svg+xml", sizes: ["any"] }] },
    { capabilities: { tools: {}, extensions: { "org.agenticinsuranceprotocol/aip": AIP } } },
  );

  server.registerTool(
    "get_quote",
    {
      ...tool("get_quote"),
      inputSchema: z.object({
        answers: z.record(z.string(), z.unknown()),
        language: z.string().optional(),
      }),
    },
    (params, ctx) => {
      try {
        const view = inputResponse(ctx.mcpReq.inputResponses, CONFIRM);
        const response: ConfirmationResponse =
          view.kind === "elicit"
            ? { kind: "answered", action: view.action, answersTrue: view.content?.answers_true === true, state: ctx.mcpReq.requestState<string>() }
            : { kind: "none" };
        const outcome = sale.quote(params, response);
        if (outcome.kind === "result") return ok(outcome.data);
        const elicitation = server.server.getClientCapabilities()?.elicitation;
        if (!elicitation || (elicitation.form === undefined && elicitation.url !== undefined)) {
          throw new AipError("confirmation_unavailable", "This client cannot show the form where the customer confirms the answers, so Example Pets gives no price. The customer can get a price on the seller's site.");
        }
        const { mode: _mode, ...form } = outcome.form;
        return inputRequired({ inputRequests: { [CONFIRM]: inputRequired.elicit(form) }, requestState: outcome.state });
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}

export function sellerRouter(): Router {
  const router = Router();
  const mcp = toNodeHandler(createMcpHandler(createServer));
  router.use("/mcp", (req, res, next) => {
    res.set(CORS_HEADERS);
    if (req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }
    next();
  });
  router.all("/mcp", (req, res) => void mcp(req, res, req.body));

  router.get("/.well-known/aip.json", (_req, res) => {
    res.set("access-control-allow-origin", "*").json(sale.aipDocument);
  });

  router.get("/continue/:token", (req, res) => {
    const stored = sale.byContinueToken(req.params.token);
    if (!stored) {
      res.status(404).type("html").send(notFoundPage());
      return;
    }
    res.type("html").send(offerPage(stored, sale.state(stored)));
  });

  router.post("/continue/:token", (req, res) => {
    const stored = sale.byContinueToken(req.params.token);
    if (!stored) {
      res.status(404).type("html").send(notFoundPage());
      return;
    }
    if ((req.body as { action?: string }).action !== "buy") {
      res.status(400).type("html").send(offerPage(stored, sale.state(stored)));
      return;
    }
    sale.buy(stored);
    res.type("html").send(offerPage(stored, sale.state(stored)));
  });

  router.get("/docs/:file", (req, res) => {
    res.type("html").send(documentPage(req.params.file));
  });

  router.get("/icon.svg", (_req, res) => {
    res.type("image/svg+xml").send(ICON);
  });

  router.get(["/favicon.ico", "/icon.png", "/apple-touch-icon.png"], (_req, res) => {
    res.type("image/png").send(ICON_PNG);
  });

  router.get("/complaints", (_req, res) => {
    res.type("html").send(complaintsPage());
  });

  router.get("/", (req, res) => {
    if (req.accepts(["json", "html"]) === "json") {
      res.json({ name: "Example Pets (AIP sandbox)", mcp: `${sale.origin}/mcp`, aip: AIP });
      return;
    }
    res.type("html").send(homePage(sale.aipDocument));
  });

  return router;
}
