# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

pocket@shell: a habit and mood tracker web app starring Tuck the Snail. No account, no backend, no streaks. Everything is stored in the browser (localStorage). The repo also holds the brand, design system and launch docs (`docs/`) and the source mockups the pages are ported from (`images/`).

## Commands

```bash
npm run dev            # Next.js dev server
npm run build          # production build into .next/
npm start              # serve the production build (Node server)
npm test               # Vitest, run once
npm run lint           # ESLint
npm run format         # Prettier write (format:check to verify)

npx vitest run src/features/calm/CheckInLog.test.jsx   # one test file
npx vitest run -t "closes down to the 3"               # tests matching a name
```

Before finishing a change, run prettier on the touched files, `npm run lint`, `npm test` and `npm run build`.

## Constraints

- JavaScript only (JSX). No TypeScript. Don't change the stack: Next.js 16 (App Router, run as a Node server), React 19, Zustand, TanStack Query, React Hook Form + Zod v4, Tailwind v4, Vitest + Testing Library + jsdom.
- It deploys to Hostinger (README "Deploy to Hostinger"). Hostinger forces `output: 'standalone'` and runs `.next/standalone/server.js`, and `postbuild` copies `public/` and `.next/static` next to it. Keep `next.config.mjs` exporting a plain object (not a function), keep `experimental.turbopackPluginRuntimeStrategy: 'workerThreads'` and the Node `22.x` engines pin (Hostinger blocks loopback connections, and Next ignores worker threads from Node 24.13.1 on), keep the `build` script build-only, keep `package-lock.json` committed, and list any new env var in `.env.example`, since Hostinger blocks the deploy until each listed key has a value.
- Style only with design-system tokens. Don't hard-code colors, don't use Tailwind's default palette, and don't use shadows. The tokens are in `src/index.css`, and `docs/design-system/USING-IN-CODE.md` maps tokens to classes.
- Never draw or approximate a logo. Use the image files in `public/logo/` and the mascot SVGs in `public/mascot/`.
- Don't commit, push or add a git remote unless asked.
- Copy follows Tuck's voice (README "Voice"): lowercase in the app and terminal, sentence case for headings, short sentences. Never say "missed", "failed" or show a streak count. No emoji. Never use red for notices.

## Architecture

- **Routing:** Next.js App Router in `src/app/`. Each route's `page.jsx` is a thin server file (plus `metadata` for the title) that renders a client screen from `src/screens/<Name>/`. The folder is `screens`, not `pages`, because Next would treat `src/pages` as Pages Router routes. `navItems.js` drives the nav. Entries with `built: false` are served by `src/app/[slug]/page.jsx` (`ComingSoonPage`), and `/emotional-check` redirects to `/calm` in `next.config.mjs`. `/calm` is the "Emotional Tracker" page.
- **Rendering:** `src/app/layout.jsx` wraps every route in `Providers` (query client + `ThemeSync`) and `AppLayout` (`TopNav` + page). `AppLayout` puts the page inside `ClientOnly`, so the server sends only the nav and the browser renders the page. Every screen reads localStorage and today's date in the viewer's time zone, so server-rendering it would cause hydration mismatches. Screens and anything using hooks start with `'use client'`. Persisted stores use `src/stores/deviceStorage.js`, which reads nothing on the server. Use `next/link` (`href`) and `next/navigation` for links and navigation.
- **Screens** (`src/screens/<Name>/`) compose **features** (`src/features/<area>/`: calm, checkin, habits, insights, tuckshell, expressions, shelf). The web games are in `src/games/` (below). Shared presentational pieces are in `src/components/`, and pure helpers are in `src/lib/`.
- **State:** Zustand stores in `src/stores/`, persisted to localStorage with `persist` + `createJSONStorage`:
  - `useCheckinStore` (`tuck-checkin`, version 1, with `migrate`): `log` holds every check-in as the record from `images/html_mockups/pocket-shell-check-in.html` (`{ id, at (local ISO with offset), day, answer, answerIntensity, words[], tags[], note, from }`). `entries` and `details` are a per-day index of that log and are updated alongside it. If the record shape changes, bump `version` and extend `migrateCheckins`.
  - `answer` is one of five plain buckets: good, okay, tired, low, shell. The specific Tuck that was picked (for example "overwhelmed") is stored in `words`. `recordTuck()` maps a record back to its Tuck.
  - Other stores: `useHabitStore` (habits + day log), `useShellStore` (tuckshell lines and history), `useThemeStore` (light/dark/auto), `useViewStore` (remembered view toggles).
- **Emotions:** `src/lib/emotionGroups.js` defines the five categories (Acknowledge, Permit, Direct, Offer, Keep) with their `rt-*` dot colors. `src/features/calm/calmMoods.js` defines every Tuck mood (name, ASCII face, art, bucket). Keep the categories consistent everywhere they appear.
- **Games** (`src/games/`): two canvas platformers on one shared engine. Each game has its own folder with a `game.js` (title, copy, thumbnail, and its map: rooms plus a `build(w)` that places tiles and things), and `src/games/index.js` lists them for the Games page. `GamePage` (`/games/<slug>`) and `GameCard` look a game up by its `slug`.
  - **Slow & Steady** (`src/games/slow-and-steady/`, `/games/slow-and-steady`): the original prototype from `Slow-Steady-Prototype.html`. 3 x 1 rooms, find the golden acorn.
  - **The long way round** (`src/games/the-long-way-round/`, `/games/the-long-way-round`): the 3 x 3 crow map from `tuck-snail-3x3-crow-raven.html` (the root copy; the one in `images/html_mockups/` is an older beetle variant). The roll (spin dash) works from the start. Its tricks are slime grip (climb moss), dew vial (hold on to mossy ceilings), the grappling hook (the acorn in C3's back left corner; c or l throws it up and ahead, or straight up with up held, and it reels Pip to the first wall, ceiling or leaf within 9 tiles) and bottle cap (float up through water). The crow in C1 guards the golden shell (the goal), which appears once the crow is beaten. Pip hops about 3 tiles up and 3 across; keep new ledges within that, and give every pit a way out.
  - **Engine** (`src/games/engine/`): `engine.js` runs the loop, physics and drawing for one map, and reports overlay state through `onChange`. `PlatformerGame` and the other components draw the screens, controls and world map around the canvas. Keys are read on the game frame, not the window. `world.js` builds a map from the game's `build` with room-local tile coordinates (`room`, `carveH`, `carveV`). Every room is 45 x 40 tiles (1440 x 1280 px on screen), the viewport is 900 x 700, and the camera stays inside the current room. A room's `theme` picks its look (`tiles.js`) and `amb` its brightness. The hex colors in `pixels.js`, `sprites.js` and `tiles.js` are pixel art painted onto the canvas, not UI colors.
  - jsdom has no canvas, so tests stub `getContext` to return null and the engine stays off; each game's `game.test.js` checks its layout instead. On the Games page each `GameCard` shows the game's thumbnail (`public/games/<slug>-thumb.png`, a capture of the first room) as a play button. Pressing it mounts the game in place at its title screen, and "put it away" unmounts it.
- **tuckshell:** an interactive terminal (`src/features/tuckshell/`) placed under each page's title. Commands are in `commands.js`, and its output persists in `useShellStore`.
- **Theming:**
  - `src/index.css` defines the tokens as CSS variables, maps them to utilities in `@theme`, and redefines them for dark mode. Dark mode follows `prefers-color-scheme` unless `<html data-theme>` overrides it. `ThemeSync` writes `data-theme` from `useThemeStore`.
  - `index.html` sets `data-palette="low"`, so the low stimulation palette applies site-wide.
  - Tailwind's spacing base is 1px: `p-24` is 24px and `gap-8` is 8px.
- **Responsive tables:** below `sm`, tables turn into cards via `max-sm:` classes and `before:content-[attr(data-label)]`. They keep explicit `role="table"`, `role="row"` and `role="cell"` attributes so they stay accessible as cards.

## Testing

- Tests run in Vitest (`vitest.config.js`), outside Next. `src/test/setup.js` mocks `next/navigation` and `next/link` with the in-memory router in `src/test/testRouter.jsx`.
- `src/test/renderRoute.jsx` renders a screen inside `AppLayout` at a path. Its path-to-screen map mirrors `src/app`, so add new routes to both. It returns `router.state.location.pathname` so a test can check where the app navigated.
- Reset stores in `beforeEach`: call `localStorage.clear()` and also `useXStore.setState(...)`, because clearing storage does not reset in-memory state.
- `src/test/setup.js` swaps in an in-memory localStorage, because Node 22+ ships a global localStorage that shadows jsdom's. The `--localstorage-file` warning during test runs is expected.
- Vitest globals are on (`describe`, `it`, `vi` work without imports). The `@/` alias points to `src/`.
- Env vars must start with `NEXT_PUBLIC_` to reach the browser (see `.env.example`).
- Run prettier on the files you touched, not `prettier --write .`. That would reformat the docs and mockups in `docs/`, `images/` and `.md-linker/`.
