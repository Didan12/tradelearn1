"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ARTICLES } from "@/content/articles";
import { BOOKS } from "@/content/books";
import { VIDEOS } from "@/content/videos";
import { db, tables } from "@/db";
import { checkContent } from "@/lib/content-policy";
import { PAIRS, REPORT_REASONS, TIMEFRAMES } from "@/lib/options";
import { currentUser, isModerator, requireUser } from "../auth";
import { type FormState, oneOf, optionalText, parse, text } from "../forms";
import { TOO_FAST, allow } from "../rate-limit";
import { deleteImage, saveImage } from "../uploads";

const { posts, comments, likes, follows, saves, reports, traderProfiles, users } = tables;

const analysisSchema = z.object({
  title: text("Title", 120, 8),
  pair: oneOf(PAIRS, "Choose a currency pair."),
  timeframe: oneOf(TIMEFRAMES, "Choose a timeframe."),
  bias: oneOf(["bullish", "bearish", "neutral"], "Choose a market bias."),
  body: text("Technical reasoning", 5000, 60),
  support: optionalText("Support", 120),
  resistance: optionalText("Resistance", 120),
  entryIdea: optionalText("Entry idea", 500),
  invalidation: text("Invalidation level", 300, 3),
  disclaimer: z.literal("on", { error: "Please confirm this to publish." }),
});

export async function publishAnalysis(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/analysis/new");
  const { data, state } = parse(analysisSchema, form);
  if (state) return state;
  const { disclaimer: _d, ...post } = data;
  const blocked = checkContent(post.title, post.body, post.support, post.resistance, post.entryIdea, post.invalidation);
  if (blocked) return { error: blocked };
  if (!(await allow(`post:${user.id}`, 10, 3600))) return { error: TOO_FAST };
  const image = await saveImage(form.get("image"), user.id, "public");
  if (image.error !== undefined) return { fields: { image: image.error } };
  const [row] = await db.insert(posts).values({ ...post, kind: "analysis", authorId: user.id, imageId: image.id }).returning({ id: posts.id });
  redirect(`/posts/${row!.id}`);
}

const threadSchema = z.object({
  kind: oneOf(["education", "discussion"], "Choose a post type."),
  title: text("Title", 120, 8),
  body: text("Post", 8000, 40),
});

export async function publishThread(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/community/new");
  const { data, state } = parse(threadSchema, form);
  if (state) return state;
  const blocked = checkContent(data.title, data.body);
  if (blocked) return { error: blocked };
  if (!(await allow(`post:${user.id}`, 10, 3600))) return { error: TOO_FAST };
  const image = await saveImage(form.get("image"), user.id, "public");
  if (image.error !== undefined) return { fields: { image: image.error } };
  const [row] = await db.insert(posts).values({ ...data, authorId: user.id, imageId: image.id }).returning({ id: posts.id });
  redirect(`/posts/${row!.id}`);
}

export async function deletePost(postId: string) {
  const user = await requireUser();
  const [post] = await db.delete(posts).where(and(eq(posts.id, postId), eq(posts.authorId, user.id)))
    .returning({ kind: posts.kind, imageId: posts.imageId });
  if (post) await deleteImage(post.imageId, user.id);
  redirect(post?.kind === "analysis" ? "/analysis" : "/community");
}

const visiblePost = async (id: string) =>
  (await db.select({ id: posts.id }).from(posts).where(and(eq(posts.id, id), eq(posts.status, "visible"))))[0];

export async function addComment(postId: string, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(`/posts/${postId}`);
  const { data, state } = parse(z.object({ body: text("Comment", 2000, 2) }), form);
  if (state) return state;
  const blocked = checkContent(data.body);
  if (blocked) return { error: blocked };
  if (!(await visiblePost(postId))) return { error: "This post is no longer available." };
  if (!(await allow(`comment:${user.id}`, 40, 3600))) return { error: TOO_FAST };
  await db.insert(comments).values({ postId, authorId: user.id, body: data.body });
  revalidatePath(`/posts/${postId}`);
  return { ok: "Comment posted." };
}

export async function deleteComment(commentId: string) {
  const user = await requireUser();
  const [row] = await db.delete(comments).where(and(eq(comments.id, commentId), eq(comments.authorId, user.id)))
    .returning({ postId: comments.postId });
  if (row) revalidatePath(`/posts/${row.postId}`);
}

type Toggle = { signIn?: true; error?: string };

export async function toggleLike(postId: string): Promise<Toggle> {
  const user = await currentUser();
  if (!user) return { signIn: true };
  if (!(await allow(`react:${user.id}`, 300, 3600))) return { error: TOO_FAST };
  const removed = await db.delete(likes).where(and(eq(likes.userId, user.id), eq(likes.postId, postId))).returning();
  if (!removed.length && (await visiblePost(postId)))
    await db.insert(likes).values({ userId: user.id, postId }).onConflictDoNothing();
  return {};
}

export async function toggleFollow(traderId: string): Promise<Toggle> {
  const user = await currentUser();
  if (!user) return { signIn: true };
  if (user.id === traderId) return { error: "You can't follow yourself." };
  if (!(await allow(`react:${user.id}`, 300, 3600))) return { error: TOO_FAST };
  const removed = await db.delete(follows).where(and(eq(follows.followerId, user.id), eq(follows.traderId, traderId))).returning();
  if (!removed.length) {
    const [trader] = await db.select().from(traderProfiles).where(eq(traderProfiles.userId, traderId));
    if (trader) await db.insert(follows).values({ followerId: user.id, traderId }).onConflictDoNothing();
  }
  return {};
}

export async function toggleSave(kind: "post" | "video" | "article" | "book", ref: string): Promise<Toggle> {
  const user = await currentUser();
  if (!user) return { signIn: true };
  if (!(await allow(`react:${user.id}`, 300, 3600))) return { error: TOO_FAST };
  const removed = await db.delete(saves)
    .where(and(eq(saves.userId, user.id), eq(saves.kind, kind), eq(saves.ref, ref))).returning();
  if (removed.length) return {};
  const exists =
    kind === "post" ? !!(await visiblePost(ref))
    : kind === "video" ? VIDEOS.some((v) => v.id === ref)
    : kind === "article" ? ARTICLES.some((a) => a.slug === ref)
    : kind === "book" && BOOKS.some((b) => b.slug === ref);
  if (exists) await db.insert(saves).values({ userId: user.id, kind, ref }).onConflictDoNothing();
  return {};
}

const reportSchema = z.object({
  targetType: z.enum(["post", "comment", "user"]),
  targetId: z.string().min(1).max(64),
  reason: oneOf(REPORT_REASONS.map((r) => r.value), "Choose a reason."),
  details: optionalText("Details", 1000),
});

export async function report(_: FormState, form: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) return { error: "Log in to report content." };
  const { data, state } = parse(reportSchema, form);
  if (state) return state;
  if (!(await allow(`report:${user.id}`, 30, 3600))) return { error: TOO_FAST };
  const table = { post: posts, comment: comments, user: users }[data.targetType];
  const [target] = await db.select({ id: table.id }).from(table).where(eq(table.id, data.targetId));
  if (!target) return { error: "This content is no longer available." };
  await db.insert(reports).values({ ...data, reporterId: user.id }).onConflictDoNothing();
  return { ok: "Thank you. A moderator will review this. The person you reported won't be told who reported them." };
}

export async function moderate(form: FormData) {
  const user = await currentUser();
  if (!user || !isModerator(user)) redirect("/");
  const action = String(form.get("action"));
  const type = String(form.get("targetType"));
  const id = String(form.get("targetId"));

  if (action === "verify" || action === "decline") {
    await db.update(traderProfiles).set({ verification: action === "verify" ? "verified" : "none" })
      .where(and(eq(traderProfiles.userId, id), eq(traderProfiles.verification, "pending")));
  } else {
    if (action === "remove" || action === "restore") {
      const status = action === "remove" ? "removed" : "visible";
      if (type === "post") await db.update(posts).set({ status }).where(eq(posts.id, id));
      if (type === "comment") await db.update(comments).set({ status }).where(eq(comments.id, id));
    } else if (action === "suspend") {
      // Staff can only be suspended by changing their role first, and nobody can suspend themselves.
      const done = await db.update(users).set({ status: "suspended" })
        .where(and(eq(users.id, id), eq(users.role, "member"))).returning({ id: users.id });
      if (!done.length) return;
      await db.delete(tables.sessions).where(eq(tables.sessions.userId, id));
    } else if (action === "reinstate") {
      await db.update(users).set({ status: "active" }).where(eq(users.id, id));
    } else if (action !== "dismiss") return;

    const outcome = action === "dismiss" ? "dismissed" : action === "remove" || action === "suspend" ? "actioned" : null;
    if (outcome && (type === "post" || type === "comment" || type === "user"))
      await db.update(reports).set({ status: outcome, resolvedBy: user.id, resolvedAt: new Date() })
        .where(and(eq(reports.targetType, type), eq(reports.targetId, id), eq(reports.status, "open")));
  }
  await db.insert(tables.moderationLog).values({ actorId: user.id, action, targetType: type, targetId: id });
  revalidatePath("/", "layout");
}
