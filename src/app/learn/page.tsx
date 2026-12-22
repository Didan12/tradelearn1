import { Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Progress } from "@/components/ui";
import { LESSONS, STAGES, getLesson, lessonNumber } from "@/content/course";
import { currentUser } from "@/server/auth";
import { progressFor } from "@/server/queries/member";

export const metadata: Metadata = { title: "Free forex course", description: "An 18-lesson beginner forex course with videos, visual examples and quizzes. Free." };

export default async function Learn() {
  const user = await currentUser();
  const progress = await progressFor(user?.id);
  const hours = Math.round(LESSONS.reduce((s, l) => s + l.minutes, 0) / 60);
  return (
    <div className="wrap">
      <PageHeader title="Free forex course" lead={`${LESSONS.length} lessons in four stages. Allow about ${hours} hours of reading and quizzes, plus the videos. Take them in order: each one uses ideas from those before it.`}
        actions={<Link href={`/learn/${(progress.next ?? LESSONS[0]!).slug}`} className="btn btn-primary">{progress.done ? (progress.next ? "Continue the course" : "Review the course") : "Start lesson 1"}</Link>} />
      {user ? (
        <div className="panel mb-10 p-5"><div className="num mb-3 flex justify-between gap-4"><span className="font-semibold">Your progress</span><span className="text-soft">{progress.done} of {progress.total} lessons</span></div><Progress value={progress.percent} label="Course progress" /></div>
      ) : (
        <p className="mb-10 text-soft"><Link href="/register?next=/learn" className="link">Create a free account</Link> to save your progress. You can read every lesson without one.</p>
      )}
      <div className="grid gap-12">
        {STAGES.map((stage) => (
          <section key={stage.title} className="grid gap-x-12 gap-y-4 lg:grid-cols-[17rem_1fr]">
            <div><h2 className="text-xl">{stage.title}</h2><p className="mt-2 text-soft">{stage.blurb}</p></div>
            <ol className="border-t">
              {stage.lessons.map((slug) => {
                const l = getLesson(slug)!;
                const done = progress.completed.has(slug);
                return (
                  <li key={slug} className="border-b">
                    <Link href={`/learn/${slug}`} className="group grid grid-cols-[2.25rem_1fr_auto] items-start gap-3 py-4">
                      <span className={`num grid size-8 place-items-center rounded-full text-sm ${done ? "bg-accent text-accent-ink" : "border border-edge text-soft"}`}>{done ? <><Check size={16} aria-hidden /><span className="sr-only">Completed:</span></> : lessonNumber(slug)}</span>
                      <span><span className="font-semibold group-hover:underline">{l.title}</span><span className="mt-0.5 block text-[15px] text-soft">{l.summary}</span></span>
                      <span className="num pt-0.5 text-sm text-dim">{l.minutes} min</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
      <p className="panel mt-14 p-6 text-soft">Want background on currencies, sessions and economic data? The <Link href="/markets" className="link">market guides</Link> cover each topic on a page of its own.</p>
    </div>
  );
}
