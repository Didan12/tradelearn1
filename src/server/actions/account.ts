"use server";
import { and, eq, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, tables } from "@/db";
import { checkContent } from "@/lib/content-policy";
import { MARKETS, PAIRS, STYLES, TIMEFRAMES, isCountry } from "@/lib/options";
import { currentUser, endSession, requireUser, startSession } from "../auth";
import { type FormState, oneOf, parse, text } from "../forms";
import { DUMMY_HASH, hashPassword, verifyPassword } from "../password";
import { TOO_FAST, allow, clientIp } from "../rate-limit";
import { deleteImage, saveImage } from "../uploads";

const { users, traderProfiles, sessions, watchlistItems } = tables;

/** Only same-site paths, so a crafted link cannot send someone elsewhere after signing in. */
const safeNext = (v: unknown) =>
  typeof v === "string" && /^\/(?![/\\])[^\\\s]*$/.test(v) ? v : "/dashboard";

const password = z.string({ error: "Password is required." })
  .min(10, "Use at least 10 characters.").max(200, "Use at most 200 characters.");
const country = z.string({ error: "Choose your country." }).refine(isCountry, "Choose your country.");
const experience = oneOf(["beginner", "intermediate", "advanced"], "Choose your experience level.");
const RESERVED = ["admin", "administrator", "moderator", "support", "tradelearn", "staff", "official", "help"];

const registerSchema = z.object({
  email: z.string().trim().toLowerCase().max(200).pipe(z.email("Enter a valid email address.")),
  username: z.string({ error: "Username is required." }).trim().toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, "Use 3 to 20 letters, numbers or underscores.")
    .refine((u) => !RESERVED.includes(u), "That username is reserved."),
  password, country, experience,
  risk: z.literal("on", { error: "Please confirm this to continue." }),
});

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const { data, state } = parse(registerSchema, form);
  if (state) return state;
  if (!(await allow(`register:${await clientIp()}`, 10, 3600))) return { error: TOO_FAST };

  const [taken] = await db.select({ email: users.email }).from(users)
    .where(or(eq(users.email, data.email), eq(users.username, data.username)));
  if (taken) {
    return {

      fields: taken.email === data.email
        ? { email: "An account with this email already exists. Try logging in." }
        : { username: "That username is taken." },
    };
  }
  const { password: plain, risk: _risk, ...rest } = data;
  const [user] = await db.insert(users).values({ ...rest, passwordHash: await hashPassword(plain) })
    .onConflictDoNothing().returning({ id: users.id });
  if (!user) return { error: "That email or username was just taken. Please try another." };
  await startSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const plain = String(form.get("password") ?? "").slice(0, 200);
  const byIp = await allow(`login-ip:${await clientIp()}`, 50, 900);
  const byEmail = await allow(`login:${email}`, 10, 900);
  if (!byIp || !byEmail) return { error: "Too many attempts. Please wait 15 minutes and try again." };

  const [user] = await db.select().from(users).where(eq(users.email, email));
  const ok = await verifyPassword(plain, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) return { error: "That email and password don't match an account." };
  if (user.status !== "active") return { error: "This account is suspended for breaking the community guidelines." };
  await startSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  await endSession();
  redirect("/");
}

export async function updateAccount(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/settings");
  const { data, state } = parse(z.object({ country, experience }), form);
  if (state) return state;
  const image = await saveImage(form.get("avatar"), user.id, "public");
  if (image.error !== undefined) return { fields: { avatar: image.error } };
  await db.update(users).set({ ...data, ...(image.id ? { avatarId: image.id } : {}) }).where(eq(users.id, user.id));
  if (image.id) await deleteImage(user.avatarId, user.id);
  revalidatePath("/", "layout");
  return { ok: "Account saved." };
}

const profileSchema = z.object({
  bio: text("Biography", 600, 20),
  methodology: text("Trading methodology", 1000, 20),
  yearsTrading: z.coerce.number({ error: "Enter a number of years." }).int("Enter whole years.").min(0, "Enter 0 or more.").max(60, "Enter 60 or less."),
  style: oneOf(STYLES, "Choose a trading style."),
  "markets[]": z.array(oneOf(MARKETS, "Unknown market."), { error: "Choose at least one market." }).min(1),
  "timeframes[]": z.array(oneOf(TIMEFRAMES, "Unknown timeframe."), { error: "Choose at least one timeframe." }).min(1),
  watchlistPublic: z.string().optional(),
});

export async function saveTraderProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/settings");
  const { data, state } = parse(profileSchema, form);
  if (state) return state;
  const blocked = checkContent(data.bio, data.methodology);
  if (blocked) return { error: blocked };
  const values = {
    bio: data.bio, methodology: data.methodology, yearsTrading: data.yearsTrading, style: data.style,
    markets: data["markets[]"], timeframes: data["timeframes[]"],
  };
  await db.insert(traderProfiles).values({ userId: user.id, ...values })
    .onConflictDoUpdate({ target: traderProfiles.userId, set: values });
  await db.update(users).set({ watchlistPublic: data.watchlistPublic === "on" }).where(eq(users.id, user.id));
  revalidatePath("/", "layout");
  return { ok: "Trader profile published." };
}

export async function unpublishTraderProfile() {
  const user = await requireUser("/settings");
  await db.delete(traderProfiles).where(eq(traderProfiles.userId, user.id));
  revalidatePath("/", "layout");
}

export async function requestVerification(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/settings");
  const { data, state } = parse(z.object({ note: text("This note", 1000, 40) }), form);
  if (state) return state;
  const updated = await db.update(traderProfiles).set({ verification: "pending", verificationNote: data.note })
    .where(and(eq(traderProfiles.userId, user.id), eq(traderProfiles.verification, "none")))
    .returning({ id: traderProfiles.userId });
  if (!updated.length) return { error: "Publish your trader profile first. If you already asked, your request is in review." };
  revalidatePath("/settings");
  return { ok: "Request sent. A moderator will review it." };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser("/settings");
  const { data, state } = parse(z.object({ currentPassword: z.string(), password }), form);
  if (state) return state;
  if (!(await allow(`password:${me.id}`, 10, 900))) return { error: TOO_FAST };
  const [user] = await db.select().from(users).where(eq(users.id, me.id));
  if (!user || !(await verifyPassword(data.currentPassword, user.passwordHash)))
    return { fields: { currentPassword: "That isn't your current password." } };
  await db.update(users).set({ passwordHash: await hashPassword(data.password) }).where(eq(users.id, me.id));
  await db.delete(sessions).where(eq(sessions.userId, me.id));
  await startSession(me.id);
  return { ok: "Password changed. Other devices were logged out." };
}

export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser("/settings");
  if (!(await allow(`password:${me.id}`, 10, 900))) return { error: TOO_FAST };
  const [user] = await db.select().from(users).where(eq(users.id, me.id));
  if (!user || !(await verifyPassword(String(form.get("currentPassword") ?? ""), user.passwordHash)))
    return { fields: { currentPassword: "That isn't your current password." } };
  await endSession();
  await db.delete(users).where(eq(users.id, me.id));
  redirect("/?deleted=1");
}

export async function toggleWatch(symbol: string) {
  const user = await currentUser();
  if (!user) return { signIn: true as const };
  if (!(PAIRS as readonly string[]).includes(symbol)) return {};
  const where = and(eq(watchlistItems.userId, user.id), eq(watchlistItems.symbol, symbol));
  const removed = await db.delete(watchlistItems).where(where).returning({ s: watchlistItems.symbol });
  if (!removed.length) await db.insert(watchlistItems).values({ userId: user.id, symbol });
  revalidatePath("/dashboard");
  return {};
}

export async function addToWatchlist(form: FormData) {
  const user = await requireUser("/dashboard");
  const symbol = String(form.get("symbol"));
  if ((PAIRS as readonly string[]).includes(symbol))
    await db.insert(watchlistItems).values({ userId: user.id, symbol }).onConflictDoNothing();
  revalidatePath("/dashboard");
}
