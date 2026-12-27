import Link from "next/link";

export default function NotFound() {
  return (
    <div className="shell pt-20">
      <h1 className="text-5xl font-extrabold tracking-tight">We couldn&apos;t find that page</h1>
      <p className="mt-4 text-lg text-dim">If you were after a film, it may not be in the catalogue.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className="btn btn-primary">Get recommendations</Link>
        <Link href="/browse" className="btn">Browse films</Link>
      </div>
    </div>
  );
}
