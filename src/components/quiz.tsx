"use client";
import { Check, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { type QuizResult, submitQuiz } from "@/server/actions/learn";

export type QuizQuestion = { q: string; options: { text: string; value: number }[] };

export function Quiz({ slug, questions, nextHref }: { slug: string; questions: QuizQuestion[]; nextHref: string | null }) {
  const [chosen, setChosen] = useState<Record<number, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const top = useRef<HTMLDivElement>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const missing = questions.length - Object.keys(chosen).length;
    if (missing) return setMessage(`Answer ${missing === 1 ? "the last question" : `${missing} more questions`} first.`);
    setMessage("");
    start(async () => {
      try {
        const r = await submitQuiz(slug, questions.map((_, i) => chosen[i]!));
        if (!r) return setMessage("We couldn't check this quiz. Please reload the page.");
        setResult(r);
        top.current?.focus();
        if (r.saved) router.refresh();
      } catch { setMessage("We couldn't check your answers. Check your connection and try again."); }
    });
  };

  return (
    <div>
      <div ref={top} tabIndex={-1} role="status" className="outline-none">
        {result && (
          <div className="mb-6 rounded-[10px] border border-accent/50 bg-panel p-5">
            <p className="text-lg font-semibold">{result.passed ? "Lesson passed" : "Not quite yet"}: {result.score}%</p>
            <p className="mt-1 text-soft">
              {!result.passed && "You need 75% to complete the lesson. Read the explanations below, then try again."}
              {result.passed && result.saved && "Your progress is saved."}
              {result.passed && !result.saved && <><Link href={`/register?next=/learn/${slug}`} className="link">Create a free account</Link> to save your progress.</>}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {result.passed && nextHref && <Link href={nextHref} className="btn btn-primary btn-sm">Next lesson</Link>}
              <button type="button" className="btn btn-plain btn-sm" onClick={() => { setResult(null); setChosen({}); }}>Try again</button>
            </div>
          </div>
        )}
      </div>
      <form onSubmit={submit} className="grid gap-6">
        {questions.map((q, i) => (
          <fieldset key={q.q} disabled={!!result} className="panel p-5">
            <legend className="float-left mb-3 w-full font-semibold">{i + 1}. {q.q}</legend>
            <div className="clear-both grid gap-2">
              {q.options.map((o) => {
                const answer = result?.answers[i];
                const right = answer?.correct === o.value;
                const wrong = !!answer && chosen[i] === o.value && !right;
                return (
                  <label key={o.value} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-[15px] has-checked:border-accent ${right ? "border-up! bg-up/10" : wrong ? "border-down! bg-down/10" : ""}`}>
                    <input type="radio" name={`q${i}`} checked={chosen[i] === o.value} onChange={() => setChosen((c) => ({ ...c, [i]: o.value }))} className="accent-accent" />
                    <span className="grow">{o.text}</span>
                    {right && <><Check size={18} aria-hidden /><span className="sr-only">Correct answer</span></>}
                    {wrong && <><X size={18} aria-hidden /><span className="sr-only">Your answer, incorrect</span></>}
                  </label>
                );
              })}
            </div>
            {result && <p className="mt-3 text-[15px] text-soft">{result.answers[i]!.why}</p>}
          </fieldset>
        ))}
        {!result && (
          <div className="flex flex-wrap items-center gap-4">
            <button className="btn btn-primary" disabled={pending}>{pending ? "Checking…" : "Check answers"}</button>
            <p role="alert" className="text-[15px] text-down-text">{message}</p>
          </div>
        )}
      </form>
    </div>
  );
}
