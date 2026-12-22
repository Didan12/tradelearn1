"use client";
import type { JournalEntry } from "@/db/schema";
import { EMOTIONS, PAIRS } from "@/lib/options";
import { saveEntry } from "@/server/actions/journal";
import { Form, Input, Select, Textarea } from "./form";

export function JournalForm({ entry, today }: { entry?: JournalEntry; today: string }) {
  const e = entry;
  return (
    <Form action={saveEntry.bind(null, e?.id ?? null)} submit={e ? "Save changes" : "Save entry"} className="gap-8">
      <fieldset className="grid gap-5 sm:grid-cols-3"><legend className="mb-4 text-lg font-semibold">The trade</legend>
        <Select name="pair" label="Pair" placeholder="Choose" options={PAIRS} defaultValue={e?.pair} />
        <Input name="tradedOn" label="Date" type="date" defaultValue={e?.tradedOn ?? today} max="2100-01-01" />
        <Select name="direction" label="Direction" placeholder="Choose" options={[{ value: "long", label: "Long (buy)" }, { value: "short", label: "Short (sell)" }]} defaultValue={e?.direction} />
        <Input name="entry" label="Entry" inputMode="decimal" defaultValue={e?.entry} placeholder="1.0850" />
        <Input name="stopLoss" label="Stop loss" inputMode="decimal" defaultValue={e?.stopLoss} placeholder="1.0830" />
        <Input name="takeProfit" label="Take profit" optional inputMode="decimal" defaultValue={e?.takeProfit ?? ""} placeholder="1.0890" />
        <Input name="riskPct" label="Risk %" type="number" step="0.01" min="0" max="100" inputMode="decimal" defaultValue={e?.riskPct} hint="Share of your account at risk." />
        <Select name="outcome" label="Result" options={[{ value: "open", label: "Still open" }, { value: "win", label: "Win" }, { value: "loss", label: "Loss" }, { value: "breakeven", label: "Breakeven" }]} defaultValue={e?.outcome} />
        <Input name="resultR" label="Result in R" optional type="number" step="0.01" inputMode="decimal" defaultValue={e?.resultR ?? ""} hint="1.5 = you made 1.5 times your risk. −1 = full loss." />
      </fieldset>
      <fieldset className="grid gap-5"><legend className="mb-4 text-lg font-semibold">Your thinking</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Input name="setup" label="Setup" optional maxLength={60} defaultValue={e?.setup ?? ""} hint="A short tag, such as “H4 support retest”. Reuse it to compare results." />
          <Select name="emotion" label="Emotional state" placeholder="Choose" options={EMOTIONS} defaultValue={e?.emotion} />
        </div>
        <Textarea name="reason" label="Reason for trade" maxLength={2000} defaultValue={e?.reason} />
        <Textarea name="lessons" label="Lessons learned" optional maxLength={2000} defaultValue={e?.lessons ?? ""} />
        <Input type="file" name="image" label={e?.imageId ? "Replace screenshot" : "Screenshot"} optional accept="image/png,image/jpeg,image/webp" hint="Private, like the rest of this entry. Up to 3 MB." />
      </fieldset>
    </Form>
  );
}
