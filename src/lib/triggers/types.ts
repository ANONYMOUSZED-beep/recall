// ─────────────────────────────────────────────────────────────────────────
// Trigger engine — public types and the swap seam.
//
// The engine is pure: it never touches the DB or HTTP. It turns intent text
// into a stored trigger (`parse`) and decides what fires for a given situation
// (`evaluate`). A future embeddings-based engine implements this SAME interface
// and is dropped in at the call site — nothing else in the app changes.
//
// The default keyword/fuzzy implementation lives in ./engine.ts (built in
// step 4). This file is types only so the schema, seed, and API can share them.
// ─────────────────────────────────────────────────────────────────────────

export type TriggerType = "time" | "keyword" | "manual";

export type TriggerData =
  | { kind: "time"; fireAt: string } // ISO date string; fires on/after this
  | { kind: "keyword"; keywords: string[] }; // extracted terms to match
// "manual" saves also store { kind: "keyword"; keywords } — they only differ
// in how they're surfaced (via search, never automatically), not in storage.

/** The runtime situation we evaluate saves against. */
export interface RecallContext {
  now: Date;
  query?: string; // manual recall, e.g. "cooking dinner"
  siteHost?: string; // from the extension, e.g. "amazon.com"
  isShoppingSite?: boolean;
}

export interface ScoredSave<T> {
  save: T;
  score: number; // 0..1; caller sorts desc and filters by a threshold
  reason: string; // human nudge for the UI: "you saved this to revisit when…"
}

/** The minimal shape `evaluate` needs from a persisted save. */
export interface EvaluableSave {
  triggerType: TriggerType;
  triggerData: TriggerData;
  intentText: string;
}

// ── SWAP SEAM ────────────────────────────────────────────────────────────
// Reimplement this interface to change how Recall thinks. Everything above
// the line is stable contract; everything below is pluggable.
export interface TriggerEngine {
  parse(
    intentText: string,
    explicitDate?: Date,
  ): { triggerType: TriggerType; triggerData: TriggerData };

  evaluate<T extends EvaluableSave>(
    saves: T[],
    ctx: RecallContext,
  ): ScoredSave<T>[];
}
