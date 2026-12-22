import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VideoCard } from "@/components/cards";
import { SaveButton } from "@/components/toggles";
import { Section } from "@/components/ui";
import { VideoPlayer } from "@/components/video-player";
import { LESSONS } from "@/content/course";
import { VIDEOS, getVideo } from "@/content/videos";
import { currentUser } from "@/server/auth";
import { savedRefs } from "@/server/queries/community";

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const v = getVideo((await params).id); return v ? { title: v.title } : {}; }
export default async function VideoPage({ params }: Props) {
  const v = getVideo((await params).id);
  if (!v) notFound();
  const saved = await savedRefs((await currentUser())?.id, "video");
  const lesson = LESSONS.find((l) => l.videoId === v.id);
  const more = VIDEOS.filter((x) => x.category === v.category && x.id !== v.id).slice(0, 3);
  return (
    <div className="wrap max-w-4xl pt-10 sm:pt-14">
      <p className="text-[15px] text-dim"><Link href="/videos" className="hover:text-chalk hover:underline">Videos</Link></p>
      <h1 className="mb-6 mt-2 text-2xl sm:text-3xl">{v.title}</h1>
      <VideoPlayer id={v.id} title={v.title} channel={v.channel} broker={v.broker} />
      <div className="mt-5 flex flex-wrap items-center gap-3"><SaveButton kind="video" id={v.id} saved={saved.includes(v.id)} /><Link href={`/videos?category=${encodeURIComponent(v.category)}`} className="tag hover:border-edge">{v.category}</Link>{v.dated && <span className="tag">{v.dated}</span>}</div>
      {v.dated && <p className="mt-4 text-soft">This is a past recording. Watch it to see how the presenter works through a chart. The prices and levels are out of date.</p>}
      {lesson && <p className="panel mt-6 p-5 text-soft">This video goes with the lesson <Link href={`/learn/${lesson.slug}`} className="link">{lesson.title}</Link>, which adds a written explanation and a quiz.</p>}
      {more.length > 0 && <Section title={`More on ${v.category.toLowerCase()}`} className="mt-14"><div className="grid gap-6 sm:grid-cols-3">{more.map((x) => <VideoCard key={x.id} video={x} saved={saved.includes(x.id)} />)}</div></Section>}
    </div>
  );
}
