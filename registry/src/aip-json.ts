import { lookup as dnsLookup, type LookupAddress, type LookupOptions } from "node:dns";
import { request } from "node:https";
import { BlockList, isIP, type Socket } from "node:net";
import { AipDocument } from "./schema.js";

const MAX_BYTES = 64 * 1024;
const TIMEOUT_MS = 5000;

const PRIVATE_V4 = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 3],
] as const) {
  PRIVATE_V4.addSubnet(address, prefix, "ipv4");
}

const GLOBAL_V6 = new BlockList();
GLOBAL_V6.addSubnet("2000::", 3, "ipv6");
const SPECIAL_V6 = new BlockList();
for (const [address, prefix] of [
  ["2001::", 23],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["3fff::", 20],
] as const) {
  SPECIAL_V6.addSubnet(address, prefix, "ipv6");
}

function isPublic({ address, family }: LookupAddress): boolean {
  if (family === 4) return !PRIVATE_V4.check(address, "ipv4");
  return GLOBAL_V6.check(address, "ipv6") && !SPECIAL_V6.check(address, "ipv6");
}

function publicLookup(
  hostname: string,
  options: LookupOptions,
  callback: (error: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void,
): void {
  dnsLookup(hostname, { family: options.family ?? 0, all: true }, (error, addresses) => {
    if (error) return callback(error, "");
    if (addresses.length === 0 || !addresses.every(isPublic)) return callback(new Error("private address"), "");
    if (options.all) return callback(null, addresses);
    const [first] = addresses as [LookupAddress];
    callback(null, first.address, first.family);
  });
}

function readBody(domain: string): Promise<string | undefined> {
  if (isIP(domain.replace(/^\[|\]$/g, "")) !== 0) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (body: string | undefined) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(body);
    };
    const req = request(
      `https://${domain}/.well-known/aip.json`,
      { headers: { accept: "application/json", "accept-encoding": "identity", "user-agent": "aip-registry/0.1" }, lookup: publicLookup },
      (res) => {
        if (res.statusCode !== 200) {
          req.destroy();
          return finish(undefined);
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_BYTES) {
            req.destroy();
            return finish(undefined);
          }
          chunks.push(chunk);
        });
        res.on("end", () => finish(Buffer.concat(chunks).toString("utf8")));
        res.on("error", () => finish(undefined));
      },
    );
    const timer = setTimeout(() => {
      finish(undefined);
      req.destroy();
    }, TIMEOUT_MS);
    req.on("socket", (socket: Socket) => {
      socket.once("connect", () => {
        const address = socket.remoteAddress ?? "";
        const family = isIP(address);
        if (family === 0 || !isPublic({ address, family })) {
          finish(undefined);
          req.destroy();
        }
      });
    });
    req.on("error", () => finish(undefined));
    req.end();
  });
}

export async function fetchAipJson(domain: string): Promise<AipDocument | undefined> {
  const body = await readBody(domain);
  if (body === undefined) return undefined;
  try {
    const parsed = AipDocument.safeParse(JSON.parse(body));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}
