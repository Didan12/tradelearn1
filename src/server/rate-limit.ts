import "server-only";
import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db, tables } from "@/db";

/** Counts one attempt against `key`; returns false once `max` is passed inside the window. */
export async function allow(key: string, max: number, windowSeconds: number) {
  const now = Date.now();
  const resetAt = now + windowSeconds * 1000;
  const { rateLimits: t } = tables;
  const [row] = await db
    .insert(t)
    .values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: t.key,
      set: {
        count: sql`case when ${t.resetAt} < ${now} then 1 else ${t.count} + 1 end`,
        resetAt: sql`case when ${t.resetAt} < ${now} then ${resetAt} else ${t.resetAt} end`,
      },
    })
    .returning({ count: t.count });
  return row!.count <= max;
}

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

export const TOO_FAST = "You're doing that too quickly. Please wait a little and try again.";
