import { toNodeHandler } from "@modelcontextprotocol/node";
import { McpServer, createMcpHandler, inputRequired, inputResponse, type CallToolResult } from "@modelcontextprotocol/server";
import { Router } from "express";
import { z } from "zod";
import { CORS_HEADERS, domain, origin } from "../fictional.js";
import { TOOLS } from "../generated/example.js";
import { MCP_APP_MIME_TYPE, OFFERS_WIDGET_URI, offersWidgetHtml } from "./widget.js";
import { complaintsPage, documentPage, homePage, notFoundPage, offerPage } from "./page.js";
import { AipError, Sale, type ConfirmationResponse } from "./sale.js";

export const LABEL = "pets";

const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#a85c2c"/><text x="32" y="41" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="26" font-weight="700" fill="#fff">EP</text></svg>`;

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
    { name: "example-pets", title: "Example Pets", version: "0.1.0", websiteUrl: sale.origin, icons: [{ src: `${sale.origin}/icon.svg`, mimeType: "image/svg+xml", sizes: ["any"] }] },
    { capabilities: { tools: {}, resources: {}, extensions: { "org.agenticinsuranceprotocol/aip": AIP } } },
  );

  server.registerTool(
    "get_quote",
    {
      ...tool("get_quote"),
      _meta: { ui: { resourceUri: OFFERS_WIDGET_URI } },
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

  server.registerResource(
    "offers",
    OFFERS_WIDGET_URI,
    { title: "Example Pets offers", description: "The offers of a quote, side by side, with a Continue button for each.", mimeType: MCP_APP_MIME_TYPE, _meta: { ui: { prefersBorder: true } } },
    async (uri) => ({ contents: [{ uri: uri.href, mimeType: MCP_APP_MIME_TYPE, text: offersWidgetHtml(sale.origin), _meta: { ui: { prefersBorder: true } } }] }),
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

  router.get(["/icon.svg", "/favicon.ico"], (_req, res) => {
    res.type("image/svg+xml").send(ICON);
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
