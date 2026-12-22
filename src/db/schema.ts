import { sql } from "drizzle-orm";
import { blob, index, integer, primaryKey, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`);

export const users = sqliteTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  country: text("country").notNull(),
  experience: text("experience", { enum: ["beginner", "intermediate", "advanced"] }).notNull(),
  role: text("role", { enum: ["member", "moderator", "admin"] }).notNull().default("member"),
  status: text("status", { enum: ["active", "suspended"] }).notNull().default("active"),
  avatarId: text("avatar_id"),
  watchlistPublic: integer("watchlist_public", { mode: "boolean" }).notNull().default(false),
  /** Seeded example account. Always labelled in the UI and cannot be signed in to. */
  isSample: integer("is_sample", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

/** Present only for members who chose to publish a trader profile. */
export const traderProfiles = sqliteTable("trader_profiles", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  bio: text("bio").notNull(),
  methodology: text("methodology").notNull(),
  yearsTrading: integer("years_trading").notNull(),
  style: text("style").notNull(),
  markets: text("markets", { mode: "json" }).$type<string[]>().notNull(),
  timeframes: text("timeframes", { mode: "json" }).$type<string[]>().notNull(),
  verification: text("verification", { enum: ["none", "pending", "verified"] }).notNull().default("none"),
  verificationNote: text("verification_note"),
  createdAt: createdAt(),
});

/** `id` is the SHA-256 of the cookie token, so a leaked table cannot be replayed. */
export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("sessions_user").on(t.userId)],
);

export const rateLimits = sqliteTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: integer("reset_at").notNull(),
});

export const uploads = sqliteTable("uploads", {
  id: id(),
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  visibility: text("visibility", { enum: ["public", "private"] }).notNull(),
  mime: text("mime").notNull(),
  data: blob("data", { mode: "buffer" }).notNull(),
  createdAt: createdAt(),
});

export const lessonProgress = sqliteTable(
  "lesson_progress",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    lessonSlug: text("lesson_slug").notNull(),
    bestScore: integer("best_score").notNull(),
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.lessonSlug] })],
);

export const posts = sqliteTable(
  "posts",
  {
    id: id(),
    authorId: text("author_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["analysis", "education", "discussion"] }).notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    pair: text("pair"),
    timeframe: text("timeframe"),
    bias: text("bias", { enum: ["bullish", "bearish", "neutral"] }),
    support: text("support"),
    resistance: text("resistance"),
    entryIdea: text("entry_idea"),
    invalidation: text("invalidation"),
    imageId: text("image_id"),
    /** Seeded posts draw a labelled, generated chart from this number instead of an image. */
    chartSeed: integer("chart_seed"),
    status: text("status", { enum: ["visible", "removed"] }).notNull().default("visible"),
    createdAt: createdAt(),
  },
  (t) => [
    index("posts_kind_created").on(t.kind, t.createdAt),
    index("posts_author").on(t.authorId, t.createdAt),
  ],
);

export const comments = sqliteTable(
  "comments",
  {
    id: id(),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    authorId: text("author_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    status: text("status", { enum: ["visible", "removed"] }).notNull().default("visible"),
    createdAt: createdAt(),
  },
  (t) => [index("comments_post").on(t.postId, t.createdAt)],
);

export const likes = sqliteTable(
  "likes",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.postId] }), index("likes_post").on(t.postId)],
);

export const follows = sqliteTable(
  "follows",
  {
    followerId: text("follower_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    traderId: text("trader_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.followerId, t.traderId] }), index("follows_trader").on(t.traderId)],
);

/** Bookmarks. `ref` is a post id, a YouTube id, an article slug or a book slug. */
export const saves = sqliteTable(
  "saves",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["post", "video", "article", "book"] }).notNull(),
    ref: text("ref").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.kind, t.ref] })],
);

export const watchlistItems = sqliteTable(
  "watchlist_items",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    symbol: text("symbol").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.symbol] })],
);

export const reports = sqliteTable(
  "reports",
  {
    id: id(),
    reporterId: text("reporter_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    targetType: text("target_type", { enum: ["post", "comment", "user"] }).notNull(),
    targetId: text("target_id").notNull(),
    reason: text("reason", {
      enum: ["scam", "guaranteed_profit", "fake_performance", "spam", "harassment", "manipulative_promotion"],
    }).notNull(),
    details: text("details"),
    status: text("status", { enum: ["open", "actioned", "dismissed"] }).notNull().default("open"),
    resolvedBy: text("resolved_by").references(() => users.id, { onDelete: "set null" }),
    resolvedAt: integer("resolved_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (t) => [
    index("reports_status").on(t.status, t.createdAt),
    uniqueIndex("reports_once").on(t.reporterId, t.targetType, t.targetId),
  ],
);

/** Append-only record of what moderators did, for accountability. */
export const moderationLog = sqliteTable("moderation_log", {
  id: id(),
  actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  createdAt: createdAt(),
});

export const journalEntries = sqliteTable(
  "journal_entries",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    pair: text("pair").notNull(),
    tradedOn: text("traded_on").notNull(),
    direction: text("direction", { enum: ["long", "short"] }).notNull(),
    entry: real("entry").notNull(),
    stopLoss: real("stop_loss").notNull(),
    takeProfit: real("take_profit"),
    outcome: text("outcome", { enum: ["open", "win", "loss", "breakeven"] }).notNull(),
    /** Result in multiples of the amount risked. Null while the trade is open. */
    resultR: real("result_r"),
    riskPct: real("risk_pct").notNull(),
    setup: text("setup"),
    reason: text("reason").notNull(),
    emotion: text("emotion").notNull(),
    lessons: text("lessons"),
    imageId: text("image_id"),
    createdAt: createdAt(),
  },
  (t) => [index("journal_user").on(t.userId, t.tradedOn)],
);

export type User = typeof users.$inferSelect;
export type TraderProfile = typeof traderProfiles.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type JournalEntry = typeof journalEntries.$inferSelect;
export type ReportReason = (typeof reports.$inferSelect)["reason"];
