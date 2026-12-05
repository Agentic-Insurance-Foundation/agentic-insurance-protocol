import { PROTOCOL_VERSION } from "@spec/schema";

export const SITE_URL = "https://agenticinsuranceprotocol.org";
export const SITE_NAME = "Agentic Insurance Protocol";
export const REPO_URL = "https://github.com/Agentic-Insurance-Foundation/agentic-insurance-protocol";

export const VERSION = PROTOCOL_VERSION;
export const DOCS_URL = "https://docs.agenticinsuranceprotocol.org";
export const SPEC_HREF = `${DOCS_URL}/${VERSION}/spec`;
export const REGISTRY_HREF = `${DOCS_URL}/${VERSION}/registry`;
export const EVALUATION_HREF = `${DOCS_URL}/${VERSION}/evaluation`;
export const SKILL_HREF = `${DOCS_URL}/${VERSION}/skill`;
export const BUILDING_BLOCKS_HREF = `${DOCS_URL}/${VERSION}/building-blocks`;
export const SCHEMA_HREF = `/schemas/${VERSION}/schema.json`;
export const TOOLS_HREF = `/schemas/${VERSION}/tools.json`;
export const CONTEXT_HREF = "/context";
export const CONTACT_EMAIL = "contact@agenticinsuranceprotocol.org";
export const JOIN_HREF = "/join";
export const SUBMIT_HREF = "/submit";

export const INSTALL_HREF = `${DOCS_URL}/install`;

export const TAGLINE = "An open protocol to give insurers and regulators control of how AI agents help consumers shop for insurance.";

export const OG_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: `The AIP chestnut on green, the name ${SITE_NAME} and the line "An open protocol for AI agents and insurance."`,
};

export const DESCRIPTION =
  "People already ask AI agents to buy insurance. AIP gives the AI agent the rules of the customer's country: it checks the seller's licence, takes the price from the seller's quote, has the customer confirm each answer before the price, and leaves the purchase to the seller's site. Draft 0.1 covers the US, UK and France.";

export function repoFileUrl(path: string): string {
  return `${REPO_URL}/blob/main/${path}`;
}
