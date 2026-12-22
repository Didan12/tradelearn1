"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="wrap py-24 text-center">
      <h1 className="text-3xl">This page didn&apos;t load</h1>
      <p className="mt-3 text-soft">Something went wrong on our side. Your saved work isn&apos;t affected.</p>
      <button type="button" onClick={reset} className="btn btn-primary mt-6">Try again</button>
    </div>
  );
}
