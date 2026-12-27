"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="shell pt-20">
      <h1 className="text-5xl font-extrabold tracking-tight">This page didn&apos;t load</h1>
      <p className="mt-4 text-lg text-dim">Your list and bucket are safe. Try loading it again.</p>
      <button type="button" onClick={retry} className="btn btn-primary mt-8">Try again</button>
    </div>
  );
}
