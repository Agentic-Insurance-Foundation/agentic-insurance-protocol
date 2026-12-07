import express, { type Router } from "express";
import { COMPARE_LABEL, compareRouter } from "./compare.js";
import { PORT, domain, labelOf, origin } from "./fictional.js";
import { SITES } from "./generated/world.js";
import { REGISTERS, registerRouter } from "./registers.js";
import { LABEL, sellerRouter } from "./seller/router.js";
import { ROLES, siteRouter } from "./sites.js";

const parties: Record<string, Router> = {
  [LABEL]: sellerRouter(),
  [COMPARE_LABEL]: compareRouter(),
  ...Object.fromEntries(Object.keys(SITES).map((label) => [label, siteRouter(label as keyof typeof SITES)])),
  ...Object.fromEntries(Object.keys(REGISTERS).map((label) => [label, registerRouter(label)])),
};

const app = express();
app.disable("x-powered-by");
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const label = labelOf(req.headers["x-forwarded-host"]?.toString() ?? req.headers.host);
  const party = label ? parties[label] : undefined;
  if (party) {
    party(req, res, next);
    return;
  }
  if (label) {
    res.status(404).json({ error: "not_found", message: `The sandbox has no party at ${domain(label)}.` });
    return;
  }
  next();
});

app.get("/", (_req, res) => {
  res.json({
    name: "AIP sandbox",
    seller: { name: "Example Pets", website: origin(LABEL), mcp: `${origin(LABEL)}/mcp` },
    websites: Object.keys(SITES).map((label) => ({ website: origin(label), plays: ROLES[label] })),
    registers: Object.entries(REGISTERS).map(([label, register]) => ({ name: register.name, url: origin(label) })),
  });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => console.log(`AIP sandbox: Example Pets on ${origin(LABEL)}/mcp, registers at ${origin("fca")} and ${origin("nipr")}`));
}

export default app;
