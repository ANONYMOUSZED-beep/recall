// Thin browser-side client over the API routes. Reuses SaveDTO (type-only, so
// none of the server/Prisma code is pulled into the client bundle).
import type { SaveDTO } from "@/lib/serialize";

export type RelevantResult = SaveDTO & { score: number; reason: string };

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

/** Saves the engine decides should surface now. No args = time-due only. */
export async function getRelevant(params?: {
  query?: string;
  context?: string;
  shopping?: boolean;
}): Promise<RelevantResult[]> {
  const qs = new URLSearchParams();
  if (params?.query) qs.set("query", params.query);
  if (params?.context) qs.set("context", params.context);
  if (params?.shopping) qs.set("shopping", "1");
  const res = await fetch(`/api/saves/relevant?${qs.toString()}`, { cache: "no-store" });
  return (await json<{ results: RelevantResult[] }>(res)).results;
}

export async function getAllSaves(view: "all" | "active" = "all"): Promise<SaveDTO[]> {
  const res = await fetch(`/api/saves?view=${view}`, { cache: "no-store" });
  return (await json<{ saves: SaveDTO[] }>(res)).saves;
}

export async function updateStatus(
  id: string,
  status: "active" | "archived" | "done",
): Promise<void> {
  await json(
    await fetch(`/api/saves/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }),
  );
}
