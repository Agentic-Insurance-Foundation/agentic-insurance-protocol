import { join } from "node:path";

const root = join(import.meta.dir, "..");
const REGISTRY_PORT = 4300;
const SANDBOX_PORT = 4100;
const { TEST_DATA: _testData, ...inherited } = process.env;
const env = { ...inherited, FICTIONAL_ORIGIN: `http://{label}.example.localhost:${SANDBOX_PORT}` };

const servers = [
  Bun.spawn(["bun", "--watch", "registry/src/index.ts"], {
    cwd: root,
    env: { ...env, SANDBOX: "1", PORT: String(REGISTRY_PORT), PUBLIC_URL: `http://localhost:${REGISTRY_PORT}` },
    stdout: "inherit",
    stderr: "inherit",
  }),
  Bun.spawn(["bun", "--watch", "sandbox/src/server.ts"], { cwd: root, env: { ...env, PORT: String(SANDBOX_PORT) }, stdout: "inherit", stderr: "inherit" }),
];
const stop = () => servers.forEach((server) => server.kill());
process.on("SIGINT", () => {
  stop();
  process.exit(0);
});

console.log(`
Sandbox registry   http://localhost:${REGISTRY_PORT}/mcp
Example Pets       http://pets.example.localhost:${SANDBOX_PORT}/mcp
FCA Register (fictional)  http://fca.example.localhost:${SANDBOX_PORT}/
Playground         run \`bun run dev\`, then open http://localhost:3000/sandbox
`);
await Promise.all(servers.map((server) => server.exited));
