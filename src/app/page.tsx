import { BadgeCheck, NotebookPen, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { PositionSizeCalculator } from "@/components/calculators";
import { PostCard, VideoCard } from "@/components/cards";
import { CandleChart } from "@/components/charts/candle-chart";
import { candlesThrough } from "@/components/charts/candles";
import { MarketStrip } from "@/components/market-strip";
import { Section } from "@/components/ui";
import { LESSONS, STAGES, getLesson, lessonNumber } from "@/content/course";
import { getVideo } from "@/content/videos";
import { marketData } from "@/lib/market";
import { currentUser } from "@/server/auth";
import { listPosts, savedRefs } from "@/server/queries/community";

const HERO = candlesThrough([[0, 8.4], [6, 3.3], [12, 6.6], [18, 3.4], [21, 4.7], [31, 8], [35, 7.2]], 23, 0.75);
const PICKS = ["mEyuQVy3OHc", "VbXlyLW8LAI", "Sg9xEEN6KHQ"];

export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const user = await currentUser();
  const [snapshot, posts, savedVideos, { deleted }] = await Promise.all([
    marketData().snapshot(), listPosts(user, { kinds: ["analysis"] }, 2), savedRefs(user?.id, "video"), searchParams,
  ]);
  return (
    <>
      {deleted && <p role="status" className="bg-raised py-3 text-center">Your account and everything in it has been deleted.</p>}

      <section className="wrap grid items-center gap-x-14 gap-y-10 pb-16 pt-10 lg:grid-cols-[1fr_1.15fr] lg:pb-24 lg:pt-16">
        <div>
          <h1 className="text-[2.6rem] leading-[1.04] sm:text-6xl">Learn Forex. Trade Smarter. Build Discipline.</h1>
          <p className="mt-5 max-w-[48ch] text-lg text-soft">Free forex education, market analysis, trading resources and a global community built to help you become a more informed and disciplined trader.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/learn" className="btn btn-primary px-6">Start Learning — Free</Link>
            <Link href="/traders" className="btn btn-plain px-6">Explore Traders</Link>
          </div>
          <p className="mt-6 max-w-[52ch] text-sm text-dim">Forex trading involves substantial risk and you can lose money. Everything here is education, not financial advice.</p>
        </div>
        <figure className="panel overflow-hidden">
          <CandleChart candles={HERO} height={500} animate pad={0.17}
            label="An example chart marked up by a teacher: support, a planned entry, a stop loss below support and a target"
            levels={[
              { from: 4.7, to: 8.3, label: "Where could price reach?", tone: "up", range: [21, 35.5] },
              { from: 2.9, to: 4.7, label: "", tone: "down", range: [21, 35.5] },
              { from: 3.2, label: "", tone: "accent", range: [2, 21] },
            ]}
            notes={[
              { at: 6, price: 3, text: "Buyers here", place: "below" },
              { at: 18, price: 3, text: "again", place: "below" },
              { at: 34.5, price: 2.9, text: "Where am I wrong?", place: "below", dot: false },
            ]} />
          <figcaption className="border-t px-5 py-3 text-[15px] text-soft">An invented chart, marked up the way our lessons do it. The first question is always what happens if you&apos;re wrong.</figcaption>
        </figure>
      </section>

      <Section title="Market overview" className="wrap"><MarketStrip snapshot={snapshot} /></Section>

      <section className="wrap pt-24">
        <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[1fr_2fr]">
          <div>
            <h2 className="text-3xl">A free course that starts from zero</h2>
            <p className="mt-4 text-soft">{LESSONS.length} lessons, each with a video, a written explanation, a visual example and a short quiz. You can read everything without an account. Create one to keep track of your progress.</p>
            <Link href={`/learn/${LESSONS[0]!.slug}`} className="btn btn-primary mt-6">Open lesson 1</Link>
          </div>
          <div className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
            {STAGES.map((s) => (
              <div key={s.title}>
                <h3 className="text-lg">{s.title}</h3>
                <p className="mt-1 text-[15px] text-dim">{s.blurb}</p>
                <ol className="mt-3 border-t">
                  {s.lessons.map((slug) => (
                    <li key={slug} className="border-b"><Link href={`/learn/${slug}`} className="flex gap-3 py-2 text-[15px] hover:text-accent"><span className="num w-5 text-dim">{lessonNumber(slug)}</span>{getLesson(slug)!.title}</Link></li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-24 border-y bg-panel/50 py-16">
        <div className="wrap">
          <h2 className="max-w-[20ch] text-3xl sm:text-4xl">Education before execution.</h2>
          <p className="mt-4 max-w-[62ch] text-lg text-soft">Most beginners ask what to buy. A better first question is how much you could lose. Try it: this is the sum our course teaches before any strategy.</p>
          <div className="mt-8"><PositionSizeCalculator /></div>
        </div>
      </section>

      <Section title="Latest community analysis" action={{ href: "/analysis", label: "See all analysis" }} className="wrap pt-20">
        <p className="-mt-2 mb-6 max-w-[66ch] text-soft">Members explain their reasoning and say what would prove them wrong. These are personal opinions to learn from, not trades to copy.</p>
        <div className="grid gap-6 lg:grid-cols-2">{posts.map((p) => <PostCard key={p.post.id} item={p} />)}</div>
      </Section>

      <Section title="Learn from experienced traders" action={{ href: "/videos", label: "Browse all videos" }} className="wrap pt-20">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{PICKS.map((id) => <VideoCard key={id} video={getVideo(id)!} saved={savedVideos.includes(id)} />)}</div>
      </Section>

      <section className="wrap grid gap-10 pt-24 md:grid-cols-3">
        {[
          { icon: ShieldAlert, title: "No profit promises", text: "Posts that claim guaranteed returns are blocked before they appear. Members can report anything misleading, and moderators review each report.", href: "/guidelines", link: "Read the guidelines" },
          { icon: BadgeCheck, title: "Honest badges and rankings", text: "Verified means we reviewed who someone is. It never means they make money. Rankings count teaching and engagement, not claimed profit.", href: "/guidelines#verification", link: "How verification works" },
          { icon: NotebookPen, title: "A journal only you can see", text: "Record your trades, your reasons and how you felt. See your average risk and results by setup, on demo trades or real ones.", href: "/journal", link: "Open your journal" },
        ].map(({ icon: Icon, title, text, href, link }) => (
          <div key={title}><Icon size={26} className="text-accent" aria-hidden /><h2 className="mt-3 text-xl">{title}</h2><p className="mt-2 text-soft">{text}</p><Link href={href} className="link mt-3 inline-block">{link}</Link></div>
        ))}
      </section>
    </>
  );
}
