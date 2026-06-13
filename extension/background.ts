// Background service worker: the keyword/site seam.
//
// When the user lands on a shopping site, ask the API what shopping saves would
// surface there and show the count as a toolbar badge. Badge-only by design for
// v1 — no content script, no page DOM access. A richer in-page nudge can plug
// in here later without touching the rest of the extension.
import { API_BASE } from "./config.js";

// Mirror of the API's shopping-host list (src/app/api/saves/relevant/route.ts).
const SHOPPING_HOSTS = [
  "amazon.", "bestbuy.", "walmart.", "target.", "ebay.", "etsy.",
  "newegg.", "bhphotovideo.", "wayfair.", "homedepot.", "ikea.",
];

function hostOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

function isShoppingHost(host: string): boolean {
  const h = host.toLowerCase();
  return SHOPPING_HOSTS.some((s) => h.includes(s));
}

async function refreshBadge(url: string | undefined) {
  const host = hostOf(url);
  if (!host || !isShoppingHost(host)) {
    chrome.action.setBadgeText({ text: "" });
    return;
  }
  try {
    const res = await fetch(
      `${API_BASE}/api/saves/relevant?context=${encodeURIComponent(host)}`,
    );
    const data = (await res.json()) as { results: unknown[] };
    const n = data.results.length;
    chrome.action.setBadgeBackgroundColor({ color: "#b45309" });
    chrome.action.setBadgeText({ text: n > 0 ? String(n) : "" });
  } catch {
    chrome.action.setBadgeText({ text: "" });
  }
}

chrome.tabs.onUpdated.addListener((_id, change, tab) => {
  if (change.status === "complete") refreshBadge(tab.url);
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  const tab = await chrome.tabs.get(tabId);
  refreshBadge(tab.url);
});
