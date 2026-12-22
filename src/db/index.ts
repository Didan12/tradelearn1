import { mkdirSync } from "node:fs";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

function connect() {
  const url = process.env.DATABASE_URL || "file:./data/tradelearn.db";
  if (url === "file:./data/tradelearn.db") mkdirSync("./data", { recursive: true });
  return drizzle(createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined }), { schema });
}

// Reuse one connection across hot reloads in development.
const globalForDb = globalThis as unknown as { __tradelearnDb?: ReturnType<typeof connect> };
export const db = (globalForDb.__tradelearnDb ??= connect());
export * as tables from "./schema";
