import Link from "next/link";
export default function NotFound() {
  return (
    <div className="wrap py-24 text-center">
      <h1 className="text-3xl">We can&apos;t find that page</h1>
      <p className="mt-3 text-soft">It may have been removed, or the link may be wrong.</p>
      <div className="mt-6 flex justify-center gap-3"><Link href="/learn" className="btn btn-primary">Go to the course</Link><Link href="/search" className="btn btn-plain">Search</Link></div>
    </div>
  );
}
