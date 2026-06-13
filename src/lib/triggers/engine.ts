// Default trigger engine: time comparison + keyword/fuzzy matching.
// Implements the TriggerEngine interface from types.ts. To make Recall smarter
// later (embeddings, an LLM classifier), write a new object satisfying the same
// interface and export it from ./index.ts — nothing else changes.

import {
  EvaluableSave,
  RecallContext,
  ScoredSave,
  TriggerData,
  TriggerEngine,
  TriggerType,
} from "./types";
import { extractKeywords, hasShoppingIntent, parseRelativeDate } from "./parse";

// Saves scoring at/above this surface. Tuned for the simple overlap scorer.
const SURFACE_THRESHOLD = 0.34;

function parse(
  intentText: string,
  explicitDate?: Date,
): { triggerType: TriggerType; triggerData: TriggerData } {
  // 1. An explicit reminder date, or a relative phrase, wins → time trigger.
  const when = explicitDate ?? parseRelativeDate(intentText, new Date());
  if (when) {
    return { triggerType: "time", triggerData: { kind: "time", fireAt: when.toISOString() } };
  }

  // 2. Shopping language → keyword trigger (auto-surfaces on shopping sites).
  // 3. Everything else → manual (only ever surfaced via the recall search).
  const keywords = extractKeywords(intentText);
  const triggerType: TriggerType = hasShoppingIntent(intentText) ? "keyword" : "manual";
  return { triggerType, triggerData: { kind: "keyword", keywords } };
}

/**
 * Overlap score in [0,1] between a query's tokens and a save's keywords.
 * Counts a keyword as matched if any query token is a substring of it or vice
 * versa — cheap fuzziness that catches "cook" vs "cooking" without a stemmer.
 */
function fuzzyScore(queryTokens: string[], keywords: string[]): number {
  if (queryTokens.length === 0 || keywords.length === 0) return 0;
  let matched = 0;
  for (const kw of keywords) {
    if (queryTokens.some((q) => q === kw || q.includes(kw) || kw.includes(q))) {
      matched++;
    }
  }
  return matched / keywords.length;
}

function evaluate<T extends EvaluableSave>(
  saves: T[],
  ctx: RecallContext,
): ScoredSave<T>[] {
  const queryTokens = ctx.query ? extractKeywords(ctx.query) : [];
  const out: ScoredSave<T>[] = [];

  for (const save of saves) {
    const data = save.triggerData;

    if (save.triggerType === "time" && data.kind === "time") {
      // A query is a focused recall ("cooking dinner") — it should return only
      // matches for that situation, not every time reminder that happens to be
      // due. So time triggers auto-fire only when there's no active query.
      if (queryTokens.length > 0) continue;
      if (ctx.now.getTime() >= new Date(data.fireAt).getTime()) {
        out.push({ save, score: 1, reason: "the time you set has arrived" });
      }
      continue;
    }

    if (data.kind !== "keyword") continue;

    // A query always takes precedence — it's an explicit recall request and
    // can surface BOTH keyword and manual saves.
    if (queryTokens.length > 0) {
      const score = fuzzyScore(queryTokens, data.keywords);
      if (score >= SURFACE_THRESHOLD) {
        out.push({ save, score, reason: `matches “${ctx.query}”` });
      }
      continue;
    }

    // No query: only keyword (shopping) saves auto-surface, and only when the
    // extension reports the user is on a shopping site. Manual saves never
    // surface without a query.
    if (save.triggerType === "keyword" && ctx.isShoppingSite) {
      out.push({
        save,
        score: 0.8,
        reason: ctx.siteHost
          ? `you're on ${ctx.siteHost} and saved this to revisit while shopping`
          : "you saved this to revisit while shopping",
      });
    }
  }

  return out.sort((a, b) => b.score - a.score);
}

export const defaultEngine: TriggerEngine = { parse, evaluate };
