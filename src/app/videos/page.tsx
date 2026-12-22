import type { Metadata } from "next";
import Link from "next/link";
import { VideoCard } from "@/components/cards";
import { Filters } from "@/components/filters";
import { Empty, PageHeader } from "@/components/ui";
import { VIDEOS, VIDEO_CATEGORIES } from "@/content/videos";
import { type Search, pick } from "@/lib/params";
import { currentUser } from "@/server/auth";
import { savedRefs } from "@/server/queries/community";

export const metadata: Metadata = { title: "Learn from experienced traders", description: "Educational forex videos from independent YouTube creators, sorted by topic." };

export default async function Videos({ searchParams }: { searchParams: Search }) {
  const values = await pick(searchParams, "q", "category", "source");
  const saved = await savedRefs((await currentUser())?.id, "video");
  const q = values.q?.toLowerCase();
  const list = VIDEOS.filter((v) => (!q || `${v.title} ${v.channel} ${v.category}`.toLowerCase().includes(q)) && (!values.category || v.category === values.category) && (!values.source || (values.source === "broker") === !!v.broker));
  return (
    <div className="wrap">
      <PageHeader title="Learn From Experienced Traders" lead="Public YouTube videos chosen by topic. The creators are independent. They don't endorse TradeLearn, and we don't endorse every view, product or strategy they mention." />
      <Filters path="/videos" values={values} search="Search videos or channels" filters={[{ name: "category", label: "Category", options: VIDEO_CATEGORIES }, { name: "source", label: "Source", options: [{ value: "independent", label: "Not a broker" }, { value: "broker", label: "Broker channel" }] }]} />
      <p className="mb-5 text-[15px] text-soft" role="status">{list.length} {list.length === 1 ? "video" : "videos"}{values.category === "Live Market Analysis" && ". These are past recordings: watch them to learn the method, because the prices are out of date."}</p>
      {list.length ? <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{list.map((v) => <VideoCard key={v.id} video={v} saved={saved.includes(v.id)} />)}</div> : <Empty action={<Link href="/videos" className="btn btn-plain">Show all videos</Link>}>No videos match. Try a broader word or another category.</Empty>}
    </div>
  );
}
