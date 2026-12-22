import "server-only";
import { type AnyColumn, type SQL, and, desc, eq, inArray, or, sql } from "drizzle-orm";
import { db, tables } from "@/db";
import type { CurrentUser } from "../auth";

const { users, traderProfiles, posts, comments, follows, saves } = tables;

// Drizzle leaves column names unqualified in single-table subqueries, so outer references are spelled out.
const likeCount = sql<number>`(select count(*) from likes where likes.post_id = posts.id)`;
const commentCount = sql<number>`(select count(*) from comments where comments.post_id = posts.id and comments.status = 'visible')`;
const followerCount = sql<number>`(select count(*) from follows where follows.trader_id = users.id)`;

/**
 * Contribution score. Built only from teaching and engagement. Trading results are not an input
 * and must never become one. A member's likes and comments on their own posts are not counted.
 */
export const SCORE_WEIGHTS = { educationPost: 5, analysisPost: 3, commentReceived: 2, follower: 2, likeReceived: 1 };
const own = (kind: string) => sql`(select count(*) from posts p where p.author_id = users.id and p.status = 'visible' and p.kind = ${kind})`;
const score = sql<number>`(
  ${SCORE_WEIGHTS.educationPost} * ${own("education")}
  + ${SCORE_WEIGHTS.analysisPost} * ${own("analysis")}
  + ${SCORE_WEIGHTS.commentReceived} * (select count(*) from comments c join posts p on p.id = c.post_id
      where p.author_id = users.id and p.status = 'visible' and c.status = 'visible' and c.author_id <> users.id)
  + ${SCORE_WEIGHTS.follower} * ${followerCount}
  + ${SCORE_WEIGHTS.likeReceived} * (select count(*) from likes l join posts p on p.id = l.post_id
      where p.author_id = users.id and p.status = 'visible' and l.user_id <> users.id)
)`;

const contains = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;
const matches = (column: SQL | typeof posts.title, q: string) => sql`${column} like ${contains(q)} escape '\\'`;
const inJson = (column: AnyColumn, value: string) =>
  sql`exists (select 1 from json_each(${column}) where json_each.value = ${value})`;

const traderColumns = {
  id: users.id, username: users.username, country: users.country, experience: users.experience,
  avatarId: users.avatarId, isSample: users.isSample,
  bio: traderProfiles.bio, methodology: traderProfiles.methodology, yearsTrading: traderProfiles.yearsTrading,
  style: traderProfiles.style, markets: traderProfiles.markets, timeframes: traderProfiles.timeframes,
  verification: traderProfiles.verification, watchlistPublic: users.watchlistPublic,
  followers: followerCount, score,
};

export type TraderFilters = {
  q?: string; country?: string; experience?: string; market?: string; style?: string; timeframe?: string; verified?: string;
};

export function listTraders(f: TraderFilters = {}, limit = 60) {
  return db.select(traderColumns).from(traderProfiles)
    .innerJoin(users, eq(users.id, traderProfiles.userId))
    .where(and(
      eq(users.status, "active"),
      f.q ? or(matches(sql`${users.username}`, f.q), matches(sql`${traderProfiles.bio}`, f.q), matches(sql`${traderProfiles.methodology}`, f.q)) : undefined,
      f.country ? eq(users.country, f.country) : undefined,
      f.experience ? sql`${users.experience} = ${f.experience}` : undefined,
      f.market ? inJson(traderProfiles.markets, f.market) : undefined,
      f.timeframe ? inJson(traderProfiles.timeframes, f.timeframe) : undefined,
      f.style ? eq(traderProfiles.style, f.style) : undefined,
      f.verified === "verified" ? eq(traderProfiles.verification, "verified") : undefined,
      f.verified === "community" ? sql`${traderProfiles.verification} <> 'verified'` : undefined,
    ))
    .orderBy(desc(score), users.username)
    .limit(limit);
}
export type TraderCard = Awaited<ReturnType<typeof listTraders>>[number];

export async function getTrader(username: string) {
  const [trader] = await db.select(traderColumns).from(traderProfiles)
    .innerJoin(users, eq(users.id, traderProfiles.userId))
    .where(and(eq(users.username, username.toLowerCase()), eq(users.status, "active")));
  return trader;
}

export const watchlistOf = async (userId: string) =>
  (await db.select({ symbol: tables.watchlistItems.symbol }).from(tables.watchlistItems)
    .where(eq(tables.watchlistItems.userId, userId)).orderBy(tables.watchlistItems.createdAt)).map((r) => r.symbol);

export type PostFilters = {
  kinds?: ("analysis" | "education" | "discussion")[]; q?: string; pair?: string; timeframe?: string; bias?: string;
  authorId?: string; ids?: string[]; followedBy?: string; before?: number;
};

export async function listPosts(viewer: CurrentUser | null, f: PostFilters = {}, limit = 20) {
  const mine = viewer?.id ?? "";
  return db.select({
    post: posts,
    author: {
      id: users.id, username: users.username, avatarId: users.avatarId, country: users.country,
      isSample: users.isSample, verification: traderProfiles.verification,
    },
    likes: likeCount,
    comments: commentCount,
    liked: sql<number>`exists (select 1 from likes where likes.post_id = posts.id and likes.user_id = ${mine})`,
    saved: sql<number>`exists (select 1 from saves where saves.kind = 'post' and saves.ref = posts.id and saves.user_id = ${mine})`,
    following: sql<number>`exists (select 1 from follows where follows.trader_id = users.id and follows.follower_id = ${mine})`,
  }).from(posts)
    .innerJoin(users, eq(users.id, posts.authorId))
    .leftJoin(traderProfiles, eq(traderProfiles.userId, users.id))
    .where(and(
      eq(posts.status, "visible"),
      eq(users.status, "active"),
      f.kinds ? inArray(posts.kind, f.kinds) : undefined,
      f.ids ? inArray(posts.id, f.ids) : undefined,
      f.authorId ? eq(posts.authorId, f.authorId) : undefined,
      f.pair ? eq(posts.pair, f.pair) : undefined,
      f.timeframe ? eq(posts.timeframe, f.timeframe) : undefined,
      f.bias ? sql`${posts.bias} = ${f.bias}` : undefined,
      f.before ? sql`${posts.createdAt} < ${f.before}` : undefined,
      f.q ? or(matches(posts.title, f.q), matches(sql`${posts.body}`, f.q), matches(sql`${posts.pair}`, f.q)) : undefined,
      f.followedBy ? sql`${posts.authorId} in (select trader_id from follows where follower_id = ${f.followedBy})` : undefined,
    ))
    .orderBy(desc(posts.createdAt))
    .limit(limit);
}
export type FeedItem = Awaited<ReturnType<typeof listPosts>>[number];

export const listComments = (postId: string) =>
  db.select({
    id: comments.id, body: comments.body, createdAt: comments.createdAt,
    author: { id: users.id, username: users.username, avatarId: users.avatarId, isSample: users.isSample, verification: traderProfiles.verification },
  }).from(comments)
    .innerJoin(users, eq(users.id, comments.authorId))
    .leftJoin(traderProfiles, eq(traderProfiles.userId, users.id))
    .where(and(eq(comments.postId, postId), eq(comments.status, "visible"), eq(users.status, "active")))
    .orderBy(comments.createdAt);

export async function savedRefs(userId: string | undefined, kind: "post" | "video" | "article" | "book") {
  if (!userId) return [];
  return (await db.select({ ref: saves.ref }).from(saves).where(and(eq(saves.userId, userId), eq(saves.kind, kind)))
    .orderBy(desc(saves.createdAt))).map((r) => r.ref);
}

export async function followedTraders(userId: string) {
  return db.select({ id: users.id, username: users.username, avatarId: users.avatarId, country: users.country, isSample: users.isSample, verification: traderProfiles.verification })
    .from(follows).innerJoin(users, eq(users.id, follows.traderId))
    .innerJoin(traderProfiles, eq(traderProfiles.userId, users.id))
    .where(and(eq(follows.followerId, userId), eq(users.status, "active"))).orderBy(desc(follows.createdAt));
}

export const isFollowing = async (viewerId: string | undefined, traderId: string) =>
  !!viewerId && (await db.select().from(follows).where(and(eq(follows.followerId, viewerId), eq(follows.traderId, traderId)))).length > 0;
