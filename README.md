# Recall

An intent-based memory layer for saved links. Instead of filing saves by topic
like a bookmark manager, Recall captures **why** and **when** a save should come
back to you — then resurfaces it only when that moment arrives. The homepage is
nearly empty by design; it shows you what's relevant *right now*, not everything
you've ever saved.

## Stack

- **Next.js** (App Router, TypeScript) — frontend + API
- **Prisma + SQLite** — zero-setup local database
- **Tailwind CSS** — styling
- **Vitest** — trigger-engine unit tests
- **Manifest V3 extension** (plain TS) — one-click save *(later step)*

Single local user for the MVP; auth is stubbed behind `src/lib/auth.ts` with a
clear seam to add it later.

## Setup

Requires Node 18+ (developed on Node 24).

```bash
npm install
npm run db:push     # create the SQLite schema (prisma/dev.db)
npm run db:seed     # load ~8 demo saves
npm run dev         # http://localhost:3000
```

Reset the database back to seed data at any time:

```bash
npm run db:reset
```

## Useful scripts

| Script             | What it does                                  |
| ------------------ | --------------------------------------------- |
| `npm run dev`      | Start the Next.js dev server                  |
| `npm run db:push`  | Apply the Prisma schema to SQLite             |
| `npm run db:seed`  | Seed ~8 demo saves                            |
| `npm run db:reset` | Wipe + recreate + reseed                      |
| `npm run db:studio`| Open Prisma Studio to browse the DB           |
| `npm test`         | Run unit tests (trigger engine — later step)  |

## Project layout

```
prisma/
  schema.prisma     Save model
  seed.ts           ~8 demo saves (time / keyword / manual triggers)
src/
  lib/
    db.ts           Prisma client singleton
    auth.ts         single-user stub (auth seam)
    serialize.ts    Prisma row ↔ typed DTO
    api.ts          browser-side API client
    triggers/
      types.ts      TriggerEngine interface — the swap seam
      parse.ts      keyword extraction + relative-date parsing
      engine.ts     default engine (time + fuzzy keyword)
      engine.test.ts  unit tests
  app/
    page.tsx        "Relevant now" homepage
    all/page.tsx    secondary "All saves" view
    api/saves/      create / list / relevant / [id] status routes
  components/
    SaveCard.tsx, RecallSearch.tsx, EmptyState.tsx
extension/          Manifest V3 extension (popup + badge background)
```

## Loading the browser extension

The extension is plain TypeScript compiled to JS (no bundler).

```bash
npm run build:ext     # tsc -p extension → emits background.js, popup.js, config.js
```

The toolbar icons (16/48/128px) live in `extension/icons/` and are committed.
To regenerate them from `extension/icons/icon.svg` (e.g. after a design tweak):

```bash
npm run icons         # rasterizes the SVG → icon-16/48/128.png via sharp
```

Then in Chrome (or any Chromium browser):

1. Go to `chrome://extensions`.
2. Toggle **Developer mode** (top-right).
3. Click **Load unpacked** and select the `extension/` folder.
4. Make sure the Recall app is running (`npm run dev`) — the extension talks to
   `http://localhost:3000` (configurable in `extension/config.ts`).

**Using it**

- Click the Recall toolbar icon on any page → a popup shows the page title and a
  single **"Bring this back when…"** field (plus an optional reminder date).
  Type your intent, hit Save. The API parses it into a trigger automatically.
- When you browse a known shopping site (Amazon, Best Buy, etc.), the toolbar
  badge shows how many saves would resurface there. This is **badge-only** by
  design for v1 — no page injection. The richer in-page nudge is a future swap
  at the seam in `extension/background.ts`.

> Note: the badge counts everything relevant in that context, which includes any
> overdue time-based reminders, not only shopping saves.

