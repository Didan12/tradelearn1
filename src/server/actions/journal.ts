"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, tables } from "@/db";
import { EMOTIONS, PAIRS } from "@/lib/options";
import { requireUser } from "../auth";
import { type FormState, oneOf, optionalText, parse, price, text } from "../forms";
import { deleteImage, saveImage } from "../uploads";

const t = tables.journalEntries;
const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const schema = z.object({
  pair: oneOf(PAIRS, "Choose a pair."),
  tradedOn: z.iso.date("Enter the trade date."),
  direction: oneOf(["long", "short"], "Choose long or short."),
  entry: price("Entry"),
  stopLoss: price("Stop loss"),
  takeProfit: z.preprocess(blank, price("Take profit").optional()).transform((v) => v ?? null),
  outcome: oneOf(["open", "win", "loss", "breakeven"], "Choose a result."),
  resultR: z.preprocess(blank, z.coerce.number("Enter a number, such as 1.5 or -1.").min(-50).max(200).optional()),
  riskPct: z.coerce.number("Enter a percentage.").gt(0, "Risk must be above 0%.").max(100, "Risk can't exceed 100%."),
  setup: optionalText("Setup", 60),
  reason: text("Reason for trade", 2000, 5),
  emotion: oneOf(EMOTIONS, "Choose how you felt."),
  lessons: optionalText("Lessons learned", 2000),
}).superRefine((d, ctx) => {
  const long = d.direction === "long";
  const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (long ? d.stopLoss >= d.entry : d.stopLoss <= d.entry)
    issue("stopLoss", `For a ${d.direction} trade, the stop loss goes ${long ? "below" : "above"} the entry.`);
  if (d.takeProfit !== null && (long ? d.takeProfit <= d.entry : d.takeProfit >= d.entry))
    issue("takeProfit", `For a ${d.direction} trade, the target goes ${long ? "above" : "below"} the entry.`);
  if (d.outcome === "win" && !(d.resultR !== undefined && d.resultR > 0))
    issue("resultR", "Enter how many R you made, for example 1.5.");
  if (d.outcome === "loss" && d.resultR !== undefined && d.resultR >= 0)
    issue("resultR", "A loss should be a negative number, for example -1.");
});

export async function saveEntry(entryId: string | null, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/journal");
  const { data, state } = parse(schema, form);
  if (state) return state;
  const resultR = { open: null, breakeven: 0, win: data.resultR ?? null, loss: data.resultR ?? -1 }[data.outcome];

  const mine = entryId ? and(eq(t.id, entryId), eq(t.userId, user.id)) : undefined;
  const [existing] = mine ? await db.select().from(t).where(mine) : [];
  if (mine && !existing) return { error: "This entry no longer exists." };

  const image = await saveImage(form.get("image"), user.id, "private");
  if (image.error !== undefined) return { fields: { image: image.error } };
  const values = { ...data, resultR, ...(image.id ? { imageId: image.id } : {}) };
  if (mine) {
    await db.update(t).set(values).where(mine);
    if (image.id) await deleteImage(existing!.imageId, user.id);
  } else {
    await db.insert(t).values({ ...values, userId: user.id });
  }
  revalidatePath("/journal");
  redirect("/journal");
}

export async function deleteEntry(entryId: string) {
  const user = await requireUser("/journal");
  const [row] = await db.delete(t).where(and(eq(t.id, entryId), eq(t.userId, user.id))).returning({ imageId: t.imageId });
  if (row) await deleteImage(row.imageId, user.id);
  revalidatePath("/journal");
  redirect("/journal");
}
