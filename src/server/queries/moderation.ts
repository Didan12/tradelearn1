import "server-only";
import { desc, eq, inArray } from "drizzle-orm";
import { db, tables } from "@/db";

const { reports, posts, comments, users, traderProfiles, moderationLog } = tables;

/** Open reports grouped by the thing reported, with a preview of its content. */
export async function openReports() {
  const rows = await db.select().from(reports).where(eq(reports.status, "open")).orderBy(desc(reports.createdAt)).limit(300);
  const ids = (type: string) => rows.filter((r) => r.targetType === type).map((r) => r.targetId);
  const [p, c, u] = await Promise.all([
    db.select({ id: posts.id, title: posts.title, body: posts.body, author: users.username, authorId: users.id })
      .from(posts).innerJoin(users, eq(users.id, posts.authorId)).where(inArray(posts.id, ids("post"))),
    db.select({ id: comments.id, body: comments.body, postId: comments.postId, author: users.username, authorId: users.id })
      .from(comments).innerJoin(users, eq(users.id, comments.authorId)).where(inArray(comments.id, ids("comment"))),
    db.select({ id: users.id, author: users.username, body: traderProfiles.bio })
      .from(users).leftJoin(traderProfiles, eq(traderProfiles.userId, users.id)).where(inArray(users.id, ids("user"))),
  ]);
  const find = (type: string, id: string) => {
    if (type === "post") { const x = p.find((r) => r.id === id); return x && { title: x.title, body: x.body, author: x.author, authorId: x.authorId, href: `/posts/${x.id}` }; }
    if (type === "comment") { const x = c.find((r) => r.id === id); return x && { title: "Comment", body: x.body, author: x.author, authorId: x.authorId, href: `/posts/${x.postId}` }; }
    const x = u.find((r) => r.id === id); return x && { title: "Profile", body: x.body ?? "", author: x.author, authorId: x.id, href: `/traders/${x.author}` };
  };
  const groups = new Map<string, { type: string; id: string; target: ReturnType<typeof find>; reports: typeof rows }>();
  for (const r of rows) {
    const key = `${r.targetType}:${r.targetId}`;
    const g = groups.get(key) ?? { type: r.targetType, id: r.targetId, target: find(r.targetType, r.targetId), reports: [] };
    g.reports.push(r);
    groups.set(key, g);
  }
  return [...groups.values()].sort((a, b) => b.reports.length - a.reports.length);
}

export const pendingVerifications = () =>
  db.select({ id: users.id, username: users.username, country: users.country, years: traderProfiles.yearsTrading, bio: traderProfiles.bio, note: traderProfiles.verificationNote })
    .from(traderProfiles).innerJoin(users, eq(users.id, traderProfiles.userId)).where(eq(traderProfiles.verification, "pending"));

export const suspendedUsers = () =>
  db.select({ id: users.id, username: users.username }).from(users).where(eq(users.status, "suspended"));

export const recentActions = () =>
  db.select({ id: moderationLog.id, action: moderationLog.action, targetType: moderationLog.targetType, createdAt: moderationLog.createdAt, actor: users.username })
    .from(moderationLog).leftJoin(users, eq(users.id, moderationLog.actorId)).orderBy(desc(moderationLog.createdAt)).limit(20);
