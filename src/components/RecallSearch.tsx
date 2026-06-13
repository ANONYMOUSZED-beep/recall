"use client";

import { useEffect, useState } from "react";
import { getRelevant, type RelevantResult } from "@/lib/api";
import SaveCard from "./SaveCard";

// Manual recall: type a situation, fuzzy-match against stored intents.
export default function RecallSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<RelevantResult[] | null>(null);
  const [loading, setLoading] = useState(false);

  // Debounce so we're not firing a request per keystroke.
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults(null);
      return;
    }
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        setResults(await getRelevant({ query: q }));
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  function drop(id: string) {
    setResults((r) => (r ? r.filter((x) => x.id !== id) : r));
  }

  return (
    <section className="mt-12">
      <label className="block text-sm font-medium text-stone-500">
        Looking for something? Describe the situation.
      </label>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="cooking dinner, buying a laptop, planning a trip…"
        className="mt-2 w-full rounded-lg border border-stone-200 bg-white px-4 py-2.5 text-stone-900 outline-none placeholder:text-stone-400 focus:border-stone-400"
      />

      {query.trim() && (
        <div className="mt-4 space-y-3">
          {loading && results === null && (
            <p className="text-sm text-stone-400">Searching your saves…</p>
          )}
          {results && results.length === 0 && (
            <p className="text-sm text-stone-400">Nothing saved for that — yet.</p>
          )}
          {results?.map((r) => (
            <SaveCard key={r.id} save={r} reason={r.reason} onChanged={drop} />
          ))}
        </div>
      )}
    </section>
  );
}
