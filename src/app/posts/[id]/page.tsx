import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthorLine, KIND_LABEL } from "@/components/cards";
import { SamplePostChart } from "@/components/charts/post-chart";
import { ConfirmButton } from "@/components/confirm-button";
import { Form, Textarea } from "@/components/form";
import { ReportButton } from "@/components/report-button";
import { FollowButton, LikeButton, SaveButton } from "@/components/toggles";
import { BiasTag, Paragraphs } from "@/components/ui";
import { DISCLAIMER } from "@/lib/options";
import { addComment, deleteComment, deletePost } from "@/server/actions/community";
import { currentUser } from "@/server/auth";
import { listComments, listPosts } from "@/server/queries/community";

type Props = { params: Promise<{ id: string }> };
const load = async (id: string) => (await listPosts(await currentUser(), { ids: [id] }, 1))[0];
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await load((await params).id);
  return item ? { title: item.post.title, description: item.post.body.slice(0, 160) } : {};
}

export default async function PostPage({ params }: Props) {
  const { id } = await params;
  const [user, item] = await Promise.all([currentUser(), load(id)]);
  if (!item) notFound();
  const { post, author } = item;
  const comments = await listComments(id);
  const mine = user?.id === author.id;
  const levels = ([["Support", post.support], ["Resistance", post.resistance], ["Entry idea", post.entryIdea], ["Wrong if", post.invalidation]] as const).filter(([, v]) => v);
  return (
    <article className="wrap max-w-3xl pt-10 sm:pt-14">
      <p className="text-[15px] text-dim"><Link href={post.kind === "analysis" ? "/analysis" : "/community"} className="hover:text-chalk hover:underline">{post.kind === "analysis" ? "Market analysis" : "Community"}</Link></p>
      <h1 className="mb-5 mt-2 text-3xl [overflow-wrap:anywhere] sm:text-4xl">{post.title}</h1>
      <div className="flex flex-wrap items-center justify-between gap-4"><AuthorLine author={author} date={post.createdAt} />{author.verification && !mine && <FollowButton traderId={author.id} username={author.username} following={!!item.following} />}</div>
      <div className="mt-5 flex flex-wrap gap-2">{post.kind === "analysis" ? <><span className="tag num font-semibold text-chalk">{post.pair}</span><span className="tag">{post.timeframe}</span>{post.bias && <BiasTag bias={post.bias} />}</> : <span className="tag">{KIND_LABEL[post.kind]}</span>}</div>
      {post.imageId && (
        // eslint-disable-next-line @next/next/no-img-element
        <a href={`/media/${post.imageId}`} target="_blank" rel="noreferrer"><img src={`/media/${post.imageId}`} alt={`Chart shared by ${author.username}`} className="mt-6 w-full rounded-[10px] border" /></a>
      )}
      {!post.imageId && post.chartSeed !== null && <div className="mt-6 overflow-hidden rounded-[10px] border"><SamplePostChart seed={post.chartSeed} bias={post.bias} title={post.title} /></div>}
      <div className="mt-6"><Paragraphs text={post.body} /></div>
      {levels.length > 0 && <dl className="panel num mt-8 px-5 py-1">{levels.map(([k, v]) => <div key={k} className="grid gap-x-6 border-b py-3 last:border-0 sm:grid-cols-[8rem_1fr]"><dt className="text-dim">{k}</dt><dd className="[overflow-wrap:anywhere]">{v}</dd></div>)}</dl>}
      <p className="mt-6 text-sm text-dim">This is the author&apos;s personal opinion. {DISCLAIMER}</p>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <LikeButton postId={post.id} liked={!!item.liked} count={item.likes} />
        <SaveButton kind="post" id={post.id} saved={!!item.saved} />
        {mine ? <ConfirmButton action={deletePost.bind(null, post.id)} question="Delete this post and its comments?" label="Delete post" /> : <ReportButton type="post" id={post.id} signedIn={!!user} />}
      </div>
      <section id="comments" className="mt-12 border-t pt-8">
        <h2 className="text-xl">{comments.length ? `${comments.length} ${comments.length === 1 ? "comment" : "comments"}` : "No comments yet"}</h2>
        <ul className="mt-2">{comments.map((c) => (
          <li key={c.id} className="border-b py-5"><AuthorLine author={{ ...c.author, country: "" }} date={c.createdAt} /><p className="mt-3 whitespace-pre-line text-soft [overflow-wrap:anywhere]">{c.body}</p>
            <div className="mt-1">{user?.id === c.author.id ? <form action={deleteComment.bind(null, c.id)}><button className="min-h-8 text-sm text-dim hover:text-chalk">Delete</button></form> : <ReportButton type="comment" id={c.id} signedIn={!!user} compact />}</div></li>
        ))}</ul>
        <div className="mt-8">{user ? <Form action={addComment.bind(null, post.id)} submit="Post comment" resetOnOk><Textarea name="body" label="Add a comment" maxLength={2000} hint="Ask a question, or challenge the reasoning politely." /></Form>
          : <p className="text-soft"><Link href={`/login?next=/posts/${post.id}`} className="link">Log in</Link> or <Link href={`/register?next=/posts/${post.id}`} className="link">create an account</Link> to comment.</p>}</div>
      </section>
    </article>
  );
}
