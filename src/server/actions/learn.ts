"use server";
import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getLesson } from "@/content/course";
import { db, tables } from "@/db";
import { currentUser } from "../auth";

export type QuizResult = {
  score: number;
  passed: boolean;
  saved: boolean;
  answers: { correct: number; why: string }[];
};

/** Graded on the server so completion cannot be claimed without passing. */
export async function submitQuiz(slug: string, chosen: number[]): Promise<QuizResult | null> {
  const lesson = getLesson(slug);
  if (!lesson || !Array.isArray(chosen)) return null;
  const right = lesson.quiz.filter((q, i) => chosen[i] === q.answer).length;
  const score = Math.round((100 * right) / lesson.quiz.length);
  const passed = score >= 75;
  const user = await currentUser();
  if (user) {
    const t = tables.lessonProgress;
    const completedAt = passed ? new Date() : null;
    await db.insert(t).values({ userId: user.id, lessonSlug: slug, bestScore: score, completedAt }).onConflictDoUpdate({
      target: [t.userId, t.lessonSlug],
      set: {
        bestScore: sql`max(${t.bestScore}, ${score})`,
        completedAt: sql`coalesce(${t.completedAt}, ${completedAt?.getTime() ?? null})`,
      },
    });
    revalidatePath("/learn", "layout");
    revalidatePath("/dashboard");
  }
  return { score, passed, saved: !!user, answers: lesson.quiz.map((q) => ({ correct: q.answer, why: q.why })) };
}
