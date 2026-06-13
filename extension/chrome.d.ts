// Minimal ambient types for the Chrome extension APIs we use, so the extension
// typechecks without pulling in @types/chrome as a dependency.
declare const chrome: {
  tabs: {
    query(q: { active: boolean; currentWindow: boolean }): Promise<
      { id?: number; url?: string; title?: string; favIconUrl?: string }[]
    >;
    onUpdated: {
      addListener(
        cb: (
          tabId: number,
          change: { status?: string },
          tab: { url?: string },
        ) => void,
      ): void;
    };
    onActivated: {
      addListener(cb: (info: { tabId: number }) => void): void;
    };
    get(tabId: number): Promise<{ url?: string }>;
  };
  action: {
    setBadgeText(d: { text: string }): void;
    setBadgeBackgroundColor(d: { color: string }): void;
  };
};
