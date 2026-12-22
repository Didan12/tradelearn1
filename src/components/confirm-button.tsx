"use client";
import { useRef } from "react";

export function ConfirmButton({ action, question, label }: { action: () => Promise<void>; question: string; label: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="btn btn-plain btn-sm" onClick={() => ref.current?.showModal()}>{label}</button>
      <dialog ref={ref} aria-label={label} className="panel m-auto w-[min(26rem,calc(100vw-2rem))] p-6 backdrop:bg-black/60">
        <p className="text-lg font-semibold">{question}</p><p className="mt-1 text-soft">This can&apos;t be undone.</p>
        <div className="mt-6 flex gap-3"><form action={action}><button className="btn btn-primary">{label}</button></form><button type="button" className="btn btn-plain" onClick={() => ref.current?.close()}>Cancel</button></div>
      </dialog>
    </>
  );
}
