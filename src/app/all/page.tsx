"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getAllSaves } from "@/lib/api";
import type { SaveDTO } from "@/lib/serialize";
import SaveCard from "@/components/SaveCard";

const GROUPS: { type: SaveDTO["triggerType"]; label: string; hint: string }[] = [
  { type: "time", label: "Time", hint: "Surface on a date you set" },
  { type: "keyword", label: "Shopping", hint: "Surface while you’re shopping" },
  { type: "manual", label: "On recall", hint: "Surface when you search for them" },
];

export default function AllSaves() {
  const [saves, setSaves] = useState<SaveDTO[] | null>(null);

  const load = useCallback(async () => {
    setSaves(await getAllSaves("all"));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function drop(id: string) {
    setSaves((s) => (s ? s.filter((x) => x.id !== id) : s));
  }

  const grouped = useMemo(() => {
    const by: Record<string, SaveDTO[]> = { time: [], keyword: [], manual: [] };
    for (const s of saves ?? []) by[s.triggerType]?.push(s);
    return by;
  }, [saves]);

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">All saves</h1>
        <p className="mt-1 text-stone-500">Everything you’ve kept, by how it comes back.</p>
      </header>

      {saves === null ? (
        <p className="mt-8 text-sm text-stone-400">Loading…</p>
      ) : saves.length === 0 ? (
        <p className="mt-8 text-sm text-stone-400">No saves yet.</p>
      ) : (
        <div className="mt-8 space-y-10">
          {GROUPS.map(({ type, label, hint }) => {
            const items = grouped[type];
            if (!items?.length) return null;
            return (
              <section key={type}>
                <div className="mb-3 flex items-baseline justify-between">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
                    {label}
                  </h2>
                  <span className="text-xs text-stone-400">{hint}</span>
                </div>
                <div className="space-y-3">
                  {items.map((s) => (
                    <SaveCard key={s.id} save={s} showStatus onChanged={drop} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
