"use client";

import { useState } from "react";
import type { SaveDTO } from "@/lib/serialize";
import { updateStatus } from "@/lib/api";

type Props = {
  save: SaveDTO;
  // The engine's nudge ("the time you set has arrived"). Absent on the All view.
  reason?: string;
  // Status badge shown on the All view; omitted on the homepage.
  showStatus?: boolean;
  onChanged?: (id: string) => void;
};

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export default function SaveCard({ save, reason, showStatus, onChanged }: Props) {
  const [busy, setBusy] = useState(false);

  async function set(status: "done" | "archived") {
    setBusy(true);
    try {
      await updateStatus(save.id, status);
      onChanged?.(save.id);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="group rounded-xl border border-stone-200 bg-white p-4 transition-shadow hover:shadow-sm">
      {reason && (
        // The emotional payoff: why past-you wanted this back.
        <p className="mb-2 text-sm font-medium text-amber-700">{reason}</p>
      )}

      <div className="flex gap-3">
        {save.faviconUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={save.faviconUrl}
            alt=""
            width={16}
            height={16}
            className="mt-1 h-4 w-4 shrink-0 rounded"
          />
        ) : (
          <span className="mt-1 h-4 w-4 shrink-0 rounded bg-stone-200" />
        )}

        <div className="min-w-0 flex-1">
          <a
            href={save.url}
            target="_blank"
            rel="noreferrer"
            className="block truncate font-medium text-stone-900 hover:underline"
          >
            {save.title}
          </a>
          <p className="truncate text-xs text-stone-400">{hostOf(save.url)}</p>
          {save.description && (
            <p className="mt-1 line-clamp-2 text-sm text-stone-600">{save.description}</p>
          )}
          <p className="mt-2 text-sm italic text-stone-500">“{save.intentText}”</p>

          <div className="mt-3 flex items-center gap-3">
            {showStatus && (
              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-500">
                {save.status}
              </span>
            )}
            <button
              onClick={() => set("done")}
              disabled={busy}
              className="text-xs font-medium text-stone-500 hover:text-emerald-700 disabled:opacity-40"
            >
              Done
            </button>
            <button
              onClick={() => set("archived")}
              disabled={busy}
              className="text-xs font-medium text-stone-400 hover:text-stone-700 disabled:opacity-40"
            >
              Archive
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
