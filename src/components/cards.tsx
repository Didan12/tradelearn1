import { MessageCircle, Play } from "lucide-react";
import Link from "next/link";
import type { Video } from "@/content/videos";
import { countryName } from "@/lib/options";
import type { FeedItem, TraderCard as Trader } from "@/server/queries/community";
import { SamplePostChart } from "./charts/post-chart";
import { LikeButton, SaveButton } from "./toggles";
import { Avatar, BiasTag, SampleTag, Time, TraderBadge } from "./ui";

export const KIND_LABEL = { analysis: "Analysis", education: "Educational post", discussion: "Discussion" } as const;

export function AuthorLine({ author, date }: { author: FeedItem["author"]; date: Date }) {
  const name = <span className="font-semibold">{author.username}</span>;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar user={author} />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {author.verification ? <Link href={`/traders/${author.username}`} className="hover:underline">{name}</Link> : name}
          <TraderBadge verification={author.verification} />
          {author.isSample && <SampleTag />}
        </div>
        <p className="text-sm text-dim"><Time date={date} /></p>
      </div>
    </div>
  );
}

export function PostCard({ item, chart = true }: { item: FeedItem; chart?: boolean }) {
  const { post, author } = item;
  const href = `/posts/${post.id}`;
  const pictured = chart && (post.imageId !== null || post.chartSeed !== null);
  return (
    <article className="panel flex flex-col overflow-hidden">
      <div className="p-5"><AuthorLine author={author} date={post.createdAt} /></div>
      {chart && post.imageId && (
        // eslint-disable-next-line @next/next/no-img-element
        <Link href={href} tabIndex={-1} aria-hidden><img src={`/media/${post.imageId}`} alt="" loading="lazy" className="max-h-96 w-full border-y object-cover" /></Link>
      )}
      {chart && !post.imageId && post.chartSeed !== null && <div className="border-y bg-board"><SamplePostChart seed={post.chartSeed} bias={post.bias} title={post.title} /></div>}
      <div className={`flex grow flex-col p-5 ${pictured ? "pt-4" : "pt-0"}`}>
        <div className="mb-2 flex flex-wrap gap-2">
          {post.kind === "analysis" ? (
            <><span className="tag num font-semibold text-chalk">{post.pair}</span><span className="tag">{post.timeframe}</span>{post.bias && <BiasTag bias={post.bias} />}</>
          ) : <span className="tag">{KIND_LABEL[post.kind]}</span>}
        </div>
        <h3 className="text-lg"><Link href={href} className="hover:underline">{post.title}</Link></h3>
        <p className="mt-2 line-clamp-3 text-[15px] text-soft">{post.body}</p>
        {post.invalidation && <p className="mt-3 text-[15px]"><span className="text-dim">Wrong if: </span>{post.invalidation}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
          <LikeButton postId={post.id} liked={!!item.liked} count={item.likes} />
          <Link href={`${href}#comments`} className="btn btn-plain btn-sm" aria-label={`${item.comments} comments`}><MessageCircle size={16} aria-hidden /><span className="num">{item.comments}</span></Link>
          <SaveButton kind="post" id={post.id} saved={!!item.saved} label={post.title} />
        </div>
      </div>
    </article>
  );
}

export function TraderCard({ trader: t }: { trader: Trader }) {
  return (
    <article className="panel relative flex flex-col p-5 hover:border-edge">
      <div className="flex items-start gap-3">
        <Avatar user={t} size={48} />
        <div className="min-w-0">
          <h3 className="text-lg"><Link href={`/traders/${t.username}`} className="after:absolute after:inset-0">{t.username}</Link></h3>
          <p className="text-sm text-dim">{countryName(t.country)}, {t.yearsTrading} {t.yearsTrading === 1 ? "year" : "years"} trading</p>
        </div>
      </div>
      <div className="relative mt-3 flex flex-wrap gap-2"><TraderBadge verification={t.verification} />{t.isSample && <SampleTag />}</div>
      <p className="mt-3 line-clamp-3 text-[15px] text-soft">{t.bio}</p>
      <p className="mt-auto pt-4 text-sm text-dim">{t.style}, {t.timeframes.join(", ")}</p>
      <p className="num mt-1 text-sm text-dim">{t.followers} {t.followers === 1 ? "follower" : "followers"}</p>
    </article>
  );
}

export function VideoCard({ video: v, saved }: { video: Video; saved: boolean }) {
  return (
    <article className="flex flex-col">
      <Link href={`/videos/${v.id}`} className="group relative block aspect-video overflow-hidden rounded-[10px] border bg-raised" tabIndex={-1} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" className="size-full object-cover text-transparent" />
        <span className="absolute inset-0 m-auto grid size-12 place-items-center rounded-full bg-board/85 group-hover:bg-accent group-hover:text-accent-ink"><Play size={20} className="ml-0.5" /></span>
      </Link>
      <h3 className="mt-3 text-base leading-snug"><Link href={`/videos/${v.id}`} className="hover:underline">{v.title}</Link></h3>
      <p className="mt-1 text-sm text-soft">{v.channel}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="tag">{v.category}</span>
        {v.broker && <span className="tag">Broker channel</span>}
        {v.dated && <span className="tag">{v.dated}</span>}
      </div>
      <div className="mt-3"><SaveButton kind="video" id={v.id} saved={saved} label={v.title} /></div>
    </article>
  );
}
