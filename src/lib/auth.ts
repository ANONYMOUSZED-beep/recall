// Auth seam for the MVP.
//
// Recall is single-user for now. Every DB query is scoped by this id, so
// swapping in real auth later means making this read from a session instead
// of returning a constant — no schema change, no query rewrites.

export const LOCAL_USER_ID = "local-user";

export function getCurrentUserId(): string {
  return LOCAL_USER_ID;
}
