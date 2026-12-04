import { McpServer, ResourceNotFoundError, type CallToolResult, type JSONObject } from "@modelcontextprotocol/server";
import { z } from "zod";
import { LISTING_URL, SANDBOX, TEST_DATA, publicUrl } from "./config.js";
import { COUNTRIES, SOURCES } from "./data/index.js";
import {
  REGISTRY_EXTENSION_ID,
  REGISTRY_TOOL_ANNOTATIONS,
  REGISTRY_TOOLS,
  type RegistrySettings,
  type RegistryToolName,
} from "./schema.js";
import { SKILL, SKILLS_EXTENSION_ID, SKILL_RESOURCES } from "./skills.js";
import { RULES_COUNTRIES, getCountryRules } from "./tools/get-country-rules.js";
import { verifyLicence } from "./tools/verify-licence.js";

export const settings = (): RegistrySettings => ({
  version: "0.1",
  countries: COUNTRIES,
  rules_countries: RULES_COUNTRIES,
  sources: SOURCES,
  policy_url: `${publicUrl()}/`,
  listing_url: LISTING_URL,
});

const handlers: { [K in RegistryToolName]: (params: z.infer<(typeof REGISTRY_TOOLS)[K]["params"]>) => CallToolResult | Promise<CallToolResult> } = {
  verify_licence: verifyLicence,
  get_country_rules: getCountryRules,
};

export function createServer(): McpServer {
  const server = new McpServer(
    {
      name: "aip-registry",
      title: TEST_DATA ? "AIP registry (test data)" : SANDBOX ? "AIP registry (sandbox)" : "AIP registry",
      version: "0.1.0",
      websiteUrl: publicUrl(),
      icons: [
        { src: `${publicUrl()}/aip-mark.svg`, mimeType: "image/svg+xml", sizes: ["any"] },
        { src: `${publicUrl()}/apple-touch-icon.png`, mimeType: "image/png", sizes: ["180x180"] },
      ],
    },
    {
      capabilities: {
        tools: { listChanged: false },
        resources: {},
        extensions: { [REGISTRY_EXTENSION_ID]: settings() as unknown as JSONObject, [SKILLS_EXTENSION_ID]: {} },
      },
      instructions: `The AIP registry of the Agentic Insurance Protocol. It checks in the public registers that a seller holds a licence, and that the MCP server named in its aip.json is the one that receives the answers. It serves the rules of each country. It never chooses a seller and never sees a price. ${
        TEST_DATA
          ? "Test data: every register entry is fictional."
          : SANDBOX
            ? "Sandbox: it reads the fictional public registers of the AIP sandbox, and every seller there is fictional."
            : 'It reads no register yet, so each licence check gives "unknown".'
      } Never send customer data here.`,
    },
  );

  for (const [name, { description, params, result }] of Object.entries(REGISTRY_TOOLS)) {
    server.registerTool(
      name,
      { description, inputSchema: params, outputSchema: result, annotations: REGISTRY_TOOL_ANNOTATIONS },
      handlers[name as RegistryToolName] as (params: unknown) => CallToolResult | Promise<CallToolResult>,
    );
  }
  for (const resource of SKILL_RESOURCES) {
    server.registerResource(
      `skill:${resource.path}`,
      resource.uri,
      { title: `AIP skill: ${resource.path}`, mimeType: resource.mediaType },
      async (uri) => ({ contents: [{ uri: uri.href, mimeType: resource.mediaType, text: resource.text }] }),
    );
  }

  server.server.setRequestHandler(
    "skills/list",
    { params: z.object({ cursor: z.string().optional(), pageSize: z.number().optional() }).passthrough().optional() },
    () => ({ skills: [SKILL] }),
  );
  server.server.setRequestHandler("skills/get", { params: z.object({ uri: z.string() }).passthrough() }, (params) => {
    if (params.uri !== SKILL.uri) throw new ResourceNotFoundError(params.uri);
    return SKILL as unknown as Record<string, unknown>;
  });

  return server;
}
