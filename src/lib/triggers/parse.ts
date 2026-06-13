// Keyword extraction + lightweight intent parsing for the default engine.
// Deliberately dumb: stopword stripping, a small set of relative-time regexes,
// and a shopping-verb check. No NLP, no ML — that's the whole point of the
// swap seam in types.ts.

const STOPWORDS = new Set([
  "a", "an", "the", "to", "for", "of", "in", "on", "at", "and", "or", "but",
  "i", "im", "i'm", "me", "my", "when", "next", "time", "if", "is", "am",
  "do", "doing", "go", "going", "get", "getting", "need", "needs", "want",
  "this", "that", "it", "out", "new", "some", "any", "before", "after",
  "remind", "again", "back", "bring",
]);

const SHOPPING_VERBS = new Set([
  "buy", "buying", "buys", "bought", "shop", "shopping", "shops",
  "purchase", "purchasing", "order", "ordering", "browsing",
]);

/** Lowercase, split on non-letters, drop stopwords and very short tokens. */
export function extractKeywords(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.toLowerCase().split(/[^a-z0-9']+/)) {
    const tok = raw.replace(/^'+|'+$/g, "");
    if (tok.length < 3) continue;
    if (STOPWORDS.has(tok)) continue;
    if (seen.has(tok)) continue;
    seen.add(tok);
    out.push(tok);
  }
  return out;
}

export function hasShoppingIntent(text: string): boolean {
  return text
    .toLowerCase()
    .split(/[^a-z']+/)
    .some((t) => SHOPPING_VERBS.has(t));
}

/**
 * Find a future date implied by relative phrases in the intent text.
 * Supports: "tomorrow", "next week/month/year", "in N day(s)/week(s)/month(s)/year(s)".
 * Returns null when no time phrase is present.
 */
export function parseRelativeDate(text: string, now: Date): Date | null {
  const t = text.toLowerCase();

  if (/\btomorrow\b/.test(t)) return addDays(now, 1);
  if (/\bnext week\b/.test(t)) return addDays(now, 7);
  if (/\bnext month\b/.test(t)) return addDays(now, 30);
  if (/\bnext year\b/.test(t)) return addDays(now, 365);

  const m = t.match(/\bin\s+(\d+)\s+(day|week|month|year)s?\b/);
  if (m) {
    const n = parseInt(m[1], 10);
    const unit = m[2];
    const mult = unit === "day" ? 1 : unit === "week" ? 7 : unit === "month" ? 30 : 365;
    return addDays(now, n * mult);
  }

  return null;
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}
