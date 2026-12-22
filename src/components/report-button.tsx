"use client";
import { Flag, X } from "lucide-react";
import Link from "next/link";
import { useId, useRef } from "react";
import { REPORT_REASONS } from "@/lib/options";
import { report } from "@/server/actions/community";
import { Form, Select, Textarea } from "./form";

export function ReportButton({ type, id, signedIn, compact }: { type: "post" | "comment" | "user"; id: string; signedIn: boolean; compact?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const noun = type === "user" ? "profile" : type;
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} aria-label={`Report this ${noun}`}
        className={compact ? "inline-flex min-h-8 items-center gap-1 text-sm text-dim hover:text-chalk" : "btn btn-plain btn-sm"}>
        <Flag size={compact ? 13 : 16} aria-hidden /> Report
      </button>
      <dialog ref={ref} aria-labelledby={titleId} className="panel m-auto w-[min(30rem,calc(100vw-2rem))] p-6 backdrop:bg-black/60">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-xl">Report this {noun}</h2>
          <button type="button" aria-label="Close" onClick={() => ref.current?.close()} className="grid size-9 place-items-center rounded-lg hover:bg-raised"><X size={18} aria-hidden /></button>
        </div>
        {signedIn ? (
          <Form action={report} submit="Send report">
            <input type="hidden" name="targetType" value={type} />
            <input type="hidden" name="targetId" value={id} />
            <Select name="reason" label="What's wrong?" placeholder="Choose a reason" options={REPORT_REASONS} />
            <Textarea name="details" label="Details" optional maxLength={1000} hint="Anything that helps a moderator understand." />
          </Form>
        ) : (
          <p className="text-soft"><Link href="/login" className="link">Log in</Link> to send a report. We ask for an account so that reports can&apos;t be used to flood moderators.</p>
        )}
      </dialog>
    </>
  );
}
