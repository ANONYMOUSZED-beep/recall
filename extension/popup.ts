// Popup: read the active tab, capture the "bring this back when…" intent,
// POST it to the Recall API. No page injection — just the tab metadata Chrome
// already gives us.
import { API_BASE } from "./config.js";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const titleEl = $<HTMLDivElement>("title");
const hostEl = $<HTMLDivElement>("host");
const intentEl = $<HTMLTextAreaElement>("intent");
const dateEl = $<HTMLInputElement>("date");
const saveEl = $<HTMLButtonElement>("save");
const msgEl = $<HTMLDivElement>("msg");

let tab: { url?: string; title?: string; favIconUrl?: string } = {};

async function init() {
  const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
  tab = active ?? {};
  titleEl.textContent = tab.title ?? "Untitled page";
  try {
    hostEl.textContent = tab.url ? new URL(tab.url).hostname.replace(/^www\./, "") : "";
  } catch {
    hostEl.textContent = "";
  }
  intentEl.focus();
}

function setMsg(text: string, kind: "ok" | "err" | "") {
  msgEl.textContent = text;
  msgEl.className = "msg" + (kind ? " " + kind : "");
}

async function save() {
  const intentText = intentEl.value.trim();
  if (!tab.url) return setMsg("No active tab to save.", "err");
  if (!intentText) return setMsg("Tell Recall when to bring this back.", "err");

  saveEl.disabled = true;
  setMsg("Saving…", "");
  try {
    const res = await fetch(`${API_BASE}/api/saves`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: tab.url,
        title: tab.title ?? tab.url,
        faviconUrl: tab.favIconUrl ?? null,
        intentText,
        reminderDate: dateEl.value || undefined,
      }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error ?? `Failed (${res.status})`);
    }
    setMsg("Saved. Past-you says thanks.", "ok");
    intentEl.value = "";
    dateEl.value = "";
  } catch (e) {
    const m = e instanceof Error ? e.message : "Something went wrong";
    setMsg(`${m}. Is the Recall app running?`, "err");
  } finally {
    saveEl.disabled = false;
  }
}

saveEl.addEventListener("click", save);
intentEl.addEventListener("keydown", (e) => {
  // Cmd/Ctrl+Enter to save quickly.
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") save();
});

init();
