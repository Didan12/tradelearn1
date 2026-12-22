import "server-only";
import { desc, eq } from "drizzle-orm";
import { LESSONS } from "@/content/course";
import { db, tables } from "@/db";

export async function progressFor(userId: string | undefined) {
  const rows = userId
    ? await db.select().from(tables.lessonProgress).where(eq(tables.lessonProgress.userId, userId))
    : [];
  const completed = new Set(rows.filter((r) => r.completedAt).map((r) => r.lessonSlug));
  const done = LESSONS.filter((l) => completed.has(l.slug)).length;
  return {
    completed,
    scores: new Map(rows.map((r) => [r.lessonSlug, r.bestScore])),
    done,
    total: LESSONS.length,
    percent: Math.round((100 * done) / LESSONS.length),
    next: LESSONS.find((l) => !completed.has(l.slug)),
  };
}

export const journalFor = (userId: string) =>
  db.select().from(tables.journalEntries).where(eq(tables.journalEntries.userId, userId))
    .orderBy(desc(tables.journalEntries.tradedOn), desc(tables.journalEntries.createdAt));
