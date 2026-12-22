import type { Metadata } from "next";
import { Checkbox, Form, Input, Select, Textarea } from "@/components/form";
import { PageHeader } from "@/components/ui";
import { BIAS_LABEL, PAIRS, TIMEFRAMES } from "@/lib/options";
import { publishAnalysis } from "@/server/actions/community";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Share your analysis" };
export default async function NewAnalysis() {
  await requireUser("/analysis/new");
  return (
    <div className="wrap max-w-3xl">
      <PageHeader title="Share your analysis" lead="Explain how you read the chart, and say what would change your mind. The reasoning is what helps other people learn." />
      <Form action={publishAnalysis} submit="Publish analysis">
        <Input name="title" label="Title" maxLength={120} placeholder="EUR/USD: higher lows on H4, but resistance is close" />
        <div className="grid gap-5 sm:grid-cols-3">
          <Select name="pair" label="Currency pair" placeholder="Choose" options={PAIRS} />
          <Select name="timeframe" label="Timeframe" placeholder="Choose" options={TIMEFRAMES} />
          <Select name="bias" label="Market bias" placeholder="Choose" options={Object.entries(BIAS_LABEL).map(([value, label]) => ({ value, label }))} />
        </div>
        <Input type="file" name="image" label="Chart image" optional accept="image/png,image/jpeg,image/webp" hint="PNG, JPEG or WebP, up to 3 MB. Hide your account balance first." />
        <Textarea name="body" label="Technical reasoning" rows={8} maxLength={5000} hint="At least 60 characters. What do you see, and why does it matter?" />
        <div className="grid gap-5 sm:grid-cols-2"><Input name="support" label="Support" optional maxLength={120} placeholder="1.0790–1.0805" /><Input name="resistance" label="Resistance" optional maxLength={120} placeholder="1.0880–1.0900" /></div>
        <Textarea name="invalidation" label="Invalidation level" rows={2} maxLength={300} hint="The price or event that would prove this idea wrong." />
        <Textarea name="entryIdea" label="Entry idea" optional rows={2} maxLength={500} hint="Only if you want to share one. Describe the condition, not an instruction to others." />
        <Checkbox name="disclaimer">This is my own opinion, shared for education. I&apos;m not giving financial advice or promising a result.</Checkbox>
      </Form>
    </div>
  );
}
