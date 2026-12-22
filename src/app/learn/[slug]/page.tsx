import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonVisual } from "@/components/lesson-visual";
import { Quiz } from "@/components/quiz";
import { VideoPlayer } from "@/components/video-player";
import { LESSONS, STAGES, getLesson, lessonNumber } from "@/content/course";
import { getVideo } from "@/content/videos";
import { seededRandom } from "@/lib/market";
import { currentUser } from "@/server/auth";
import { progressFor } from "@/server/queries/member";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = getLesson((await params).slug);
  return l ? { title: l.title, description: l.summary } : {};
}

export default async function LessonPage({ params }: Props) {
  const { slug } = await params;
  const lesson = getLesson(slug);
  if (!lesson) notFound();
  const user = await currentUser();
  const progress = await progressFor(user?.id);
  const n = lessonNumber(slug);
  const prev = LESSONS[n - 2], next = LESSONS[n];
  const video = getVideo(lesson.videoId)!;

  // Options are shown in a stable shuffled order; answers stay on the server.
  const questions = lesson.quiz.map((q, i) => {
    const random = seededRandom(n * 100 + i);
    return { q: q.q, options: q.options.map((text, value) => ({ text, value, order: random() })).sort((a, b) => a.order - b.order).map(({ text, value }) => ({ text, value })) };
  });

  return (
    <div className="wrap grid gap-x-14 pt-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <nav aria-label="Lessons" className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pb-6 pr-2 text-[14.5px]">
          {STAGES.map((s) => (
            <div key={s.title} className="mb-5">
              <p className="mb-1 font-semibold">{s.title}</p>
              <ol>{s.lessons.map((x) => (
                <li key={x}><Link href={`/learn/${x}`} aria-current={x === slug ? "page" : undefined} className="flex gap-2 rounded py-1 text-soft hover:text-chalk aria-[current]:text-accent">
                  <span className="num w-5 shrink-0 text-dim">{progress.completed.has(x) ? <><span aria-hidden>✓</span><span className="sr-only">Completed</span></> : lessonNumber(x)}</span>{getLesson(x)!.title}
                </Link></li>
              ))}</ol>
            </div>
          ))}
        </nav>
      </aside>
      <article className="min-w-0 max-w-3xl">
        <p className="num text-[15px] text-dim"><Link href="/learn" className="hover:text-chalk hover:underline">Free course</Link>, lesson {n} of {LESSONS.length}{progress.completed.has(slug) && <span className="text-accent"> ✓ Completed</span>}</p>
        <h1 className="mt-2 text-3xl sm:text-[2.6rem]">{lesson.title}</h1>
        <p className="mb-8 mt-4 text-lg text-soft">{lesson.summary}</p>
        <VideoPlayer id={video.id} title={video.title} channel={video.channel} broker={video.broker} />
        {lesson.sections.map((s, i) => (
          <div key={s.heading}>
            <section className="prose-tl mt-10"><h2 className="text-2xl">{s.heading}</h2>{s.body.map((p) => <p key={p}>{p}</p>)}</section>
            {i === 0 && <div className="mt-8"><LessonVisual slug={slug} caption={lesson.visualCaption} /></div>}
          </div>
        ))}
        <section className="mt-12"><h2 className="text-2xl">Key concepts</h2>
          <dl className="mt-4 border-t">{lesson.concepts.map((c) => <div key={c.term} className="grid gap-x-6 border-b py-3 sm:grid-cols-[13rem_1fr]"><dt className="font-semibold">{c.term}</dt><dd className="text-soft">{c.meaning}</dd></div>)}</dl>
        </section>
        <section className="mt-12" id="quiz"><h2 className="mb-1 text-2xl">Check your understanding</h2><p className="mb-6 text-soft">Four questions. Get three right to complete the lesson.</p>
          <Quiz key={slug} slug={slug} questions={questions} nextHref={next ? `/learn/${next.slug}` : null} />
        </section>
        <nav aria-label="Lesson navigation" className="mt-12 flex flex-wrap justify-between gap-4 border-t pt-6">
          {prev ? <Link href={`/learn/${prev.slug}`} className="link">Previous: {prev.title}</Link> : <span />}
          {next && <Link href={`/learn/${next.slug}`} className="link">Next: {next.title}</Link>}
        </nav>
      </article>
    </div>
  );
}
