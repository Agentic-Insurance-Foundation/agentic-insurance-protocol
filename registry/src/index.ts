import { join } from "node:path";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { createMcpHandler } from "@modelcontextprotocol/server";
import express from "express";
import { SANDBOX, TEST_DATA, fictionalUrl, publicUrl } from "./config.js";
import { RULES_FILES } from "./generated/rules-files.js";
import { homePage } from "./home.js";
import { createServer, settings } from "./mcp.js";

const app = express();
app.use(express.json());

const mcp = toNodeHandler(createMcpHandler(() => createServer()));
app.use("/mcp", (req, res, next) => {
  res.set({
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
    "access-control-allow-headers": "content-type, accept, mcp-session-id, mcp-protocol-version, mcp-method, mcp-name, last-event-id",
    "access-control-expose-headers": "mcp-session-id, mcp-protocol-version",
  });
  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }
  next();
});
app.all("/mcp", (req, res) => void mcp(req, res, req.body));

app.get("/rules/*path", (req, res) => {
  const path = (req.params as { path: string[] }).path.join("/");
  const content = RULES_FILES[path];
  if (content === undefined) {
    res.status(404).json({ error: "not_found" });
    return;
  }
  res.type("text/markdown; charset=utf-8").send(content);
});

app.get("/", (req, res) => {
  if (req.accepts(["json", "html"]) === "html") {
    res.type("html").send(homePage());
    return;
  }
  res.json({
    name: "AIP registry",
    status: TEST_DATA
      ? "test data: every register entry is fictional"
      : SANDBOX
        ? "sandbox: it reads the fictional registers and sellers of the AIP sandbox"
        : "no register read and no server listed yet",
    mcp: `${publicUrl()}/mcp`,
    rules: Object.keys(RULES_FILES).map((path) => `${publicUrl()}/rules/${path}`),
    settings: settings(),
  });
});

if (!process.env.VERCEL) {
  app.use(express.static(join(import.meta.dirname, "..", "public")));
  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, () => {
    console.log(`AIP registry on ${publicUrl()}/mcp, ${TEST_DATA ? "with the test data" : SANDBOX ? "as the sandbox registry" : "with no test data"}`);
    if (process.env.FICTIONAL_ORIGIN) console.log(`Example Pets at ${fictionalUrl("pets", "/mcp")}`);
  });
}

export default app;
