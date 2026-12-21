"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { DEMO_PLATES } from "@/lib/constants";

export function LookupForm({
  actionLabel = "Look up boot",
  nextPath = "release",
}: {
  actionLabel?: string;
  nextPath?: "release" | "appeals" | "track";
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/lookup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = (await response.json()) as { record?: { reference: string }; error?: string };
      if (!response.ok || !data.record) {
        throw new Error(data.error ?? "Lookup failed");
      }
      if (nextPath === "release") router.push(`/release/${data.record.reference}`);
      else if (nextPath === "track") router.push(`/track?ref=${data.record.reference}`);
      else router.push(`/appeals?ref=${data.record.reference}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card p-5">
      <label className="label" htmlFor="lookup-query">
        License plate or boot reference
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id="lookup-query"
          className="field plate uppercase"
          placeholder="BOOT78 or BB-BOOT78"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          autoComplete="off"
        />
        <button className="btn btn-yellow sm:min-w-40" disabled={busy} type="submit">
          {busy ? "Searching…" : actionLabel}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
        Demo plates:
        {DEMO_PLATES.map((plate) => (
          <button
            key={plate}
            type="button"
            className="plate rounded-full border border-line px-2 py-1 text-[#1f2937]"
            onClick={() => setQuery(plate)}
          >
            {plate}
          </button>
        ))}
      </div>
      {error ? <p className="mt-3 text-sm text-[#ff5a4f]">{error}</p> : null}
    </form>
  );
}
