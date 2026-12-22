import type { Metadata } from "next";
import Link from "next/link";
import { PostCard } from "@/components/cards";
import { Filters } from "@/components/filters";
import { Empty, PageHeader } from "@/components/ui";
import { type Search, pick } from "@/lib/params";
import { currentUser } from "@/server/auth";
import { listPosts } from "@/server/queries/community";

export const metadata: Metadata = { title: "Community", description: "Educational posts and discussions from traders around the world." };
const SIZE = 15;

export default async function Community({ searchParams }: { searchParams: Search }) {
  const { before, ...values } = await pick(searchParams, "q", "type", "before");
  const user = await currentUser();
  const kinds = values.type === "education" || values.type === "discussion" ? [values.type as "education" | "discussion"] : (["education", "discussion"] as const).slice();
  const rows = await listPosts(user, { q: values.q, kinds, before: Number(before) || undefined }, SIZE + 1);
  const posts = rows.slice(0, SIZE);
  const older = rows.length > SIZE ? new URLSearchParams({ ...values, before: String(posts.at(-1)!.post.createdAt.getTime()) }) : null;
  return (
    <div className="wrap">
      <PageHeader title="Community" lead="Teach something you've learned, or ask about something you haven't. Beginners are welcome, and so are basic questions." actions={<Link href="/community/new" className="btn btn-primary">Write a post</Link>} />
      <Filters path="/community" values={values} search="Search posts" filters={[{ name: "type", label: "Type", options: [{ value: "education", label: "Educational posts" }, { value: "discussion", label: "Discussions" }] }]} />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div>{posts.length ? <div className="grid gap-5">{posts.map((p) => <PostCard key={p.post.id} item={p} />)}</div> : <Empty action={<Link href="/community" className="btn btn-plain">Clear search</Link>}>Nothing matches that search.</Empty>}
          {older && <div className="mt-8 text-center"><Link href={`/community?${older}`} className="btn btn-plain">Show older posts</Link></div>}</div>
        <aside className="text-[15px]"><h2 className="text-lg">House rules</h2><ul className="mt-3 grid gap-2.5 text-soft"><li>Explain your reasoning.</li><li>Never promise a profit.</li><li>Don&apos;t sell signals or ask for money.</li><li>Challenge ideas, not people.</li></ul><Link href="/guidelines" className="link mt-4 inline-block">Full guidelines</Link></aside>
      </div>
    </div>
  );
}
