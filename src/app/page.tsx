"use client";

import { useCallback, useEffect, useState } from "react";
import { getRelevant, type RelevantResult } from "@/lib/api";
import SaveCard from "@/components/SaveCard";
import EmptyState from "@/components/EmptyState";
import RecallSearch from "@/components/RecallSearch";

// "Relevant now" homepage. Default surface = time-due saves only; shopping
// saves come via the recall search or the extension, not the web app.
export default function Home() {
  const [saves, setSaves] = useState<RelevantResult[] | null>(null);

  const load = useCallback(async () => {
    setSaves(await getRelevant());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function drop(id: string) {
    setSaves((s) => (s ? s.filter((x) => x.id !== id) : s));
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
          Here’s what’s worth your attention
        </h1>
        <p className="mt-1 text-stone-500">Saved by past-you, for right now.</p>
      </header>

      <section className="mt-8 space-y-3">
        {saves === null ? (
          <p className="text-sm text-stone-400">Checking what’s relevant…</p>
        ) : saves.length === 0 ? (
          <EmptyState />
        ) : (
          saves.map((s) => (
            <SaveCard key={s.id} save={s} reason={s.reason} onChanged={drop} />
          ))
        )}
      </section>

      <RecallSearch />
    </main>
  );
}
