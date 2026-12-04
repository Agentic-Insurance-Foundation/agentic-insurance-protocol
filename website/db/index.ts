import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

export function database() {
  const url = process.env.DATABASE_URL;
  return url ? drizzle({ client: neon(url), casing: "snake_case" }) : null;
}

export function queryFailure(error: unknown) {
  const cause = error instanceof Error && error.cause instanceof Error ? error.cause : error;
  const code = cause && typeof cause === "object" && "code" in cause ? cause.code : undefined;
  return { error: cause instanceof Error ? cause.name : typeof cause, code };
}
