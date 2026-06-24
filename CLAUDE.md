# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager is **yarn 4** (`packageManager` is pinned in `package.json`).

- `yarn dev` — Vite dev server on **port 8080** (`vite dev`)
- `yarn build` — production build; `yarn build:dev` builds with `--mode development`
- `yarn preview` — serve the production build
- `yarn lint` — ESLint (flat config in `eslint.config.js`)

There is **no test runner and no typecheck script** configured. Type errors surface only through the editor / `tsc` (the project is `noEmit`). `@typescript-eslint/no-unused-vars` is disabled.

## Stack

React 19 + TypeScript + Vite 7, Tailwind CSS v4 (via `@tailwindcss/vite`, no `tailwind.config` — config lives in `src/app/styles/styles.css`), shadcn/ui ("new-york" style). Import alias `@/*` → `src/*` (configured in both `tsconfig.json` and `vite.config.ts` via `vite-tsconfig-paths`). The app is a client-only SPA mounted from `index.html` → `src/main.tsx`.

## Architecture: Feature-Sliced Design (FSD)

Code is organized into FSD layers under `src/`. **Imports flow downward only** — a layer may import from layers below it, never above, and slices within the same layer should not import each other directly:

```
app       → application setup: providers, router, global styles, root App
pages     → route-level components (one file per route)
widgets   → composite UI blocks (layout, navigation, generation-queue)
features  → user-facing capabilities (auth, billing, generation, model-picker, …)
entities  → domain models + their API (ai-model, generation, history, tool, gallery, …)
shared    → framework-agnostic primitives: ui (shadcn), api, lib, hooks, routing
components→ a few app-level shared components (e.g. ErrorBoundary)
config    → static data tables (searchableModels, useCases, promo)
```

Every slice exposes a **public API via `index.ts`**. Import from the slice root (e.g. `@/features/auth`, `@/entities/ai-model`), not from internal files. Slice internals are typically split into `api/`, `model/`, and `ui/` subfolders.

### Routing (custom, not react-router)

Routing is hand-rolled in `src/shared/routing/index.tsx` using the History API and a `RouterProvider` context. It dispatches a custom `era2:navigation` event on navigation. Use `Link`, `Navigate`, `useNavigate`, `useLocation`, `useParams` from `@/shared/routing` — they mimic react-router's surface but are local.

The route table is a plain `Record<string, Component>` in `src/app/router/index.tsx`. **Register new routes there.** Any unmatched path under `/tools/*` falls through to `ToolPage` (dynamic slug via `useParams().slug`); everything else renders `NotFound`.

### Data layer (API slices)

Each feature/entity that talks to a backend follows a strict three-file convention inside its `api/` folder:

- `*.dto.ts` — raw backend shapes, **snake_case** (`display_name`, `is_new`, `min_credits`)
- `*.mapper.ts` — pure functions mapping DTO → domain model (**camelCase**)
- `*.api.ts` — endpoint constants + async functions that call `httpClient`, then `.then(mapper)`

All requests go through the custom `httpClient` from `@/shared/api` (`src/shared/api/http/http-client.ts`): typed `get/post/put/patch/delete`, automatic JSON handling, `FormData` passthrough, `ApiError` on non-2xx, and **GET request de-duplication** via an in-flight cache. Base URL comes from `NEXT_PUBLIC_API_URL` / `VITE_API_URL` (empty = same-origin relative paths).

**Important — the backend is not wired up yet.** API functions `.catch(...)` failures and return mock/temporary fallback data, each marked with a `// TODO(backend): ...` comment (see `src/features/auth/api/auth.api.ts`, `src/features/generation/api/generate.api.ts`). When connecting a real backend, remove these fallbacks. Mock/seed data also lives in entity `model/` files (e.g. `entities/generation/model/mock-generations.ts`).

### Providers & app shell

Provider nesting is in `src/app/providers/AppProviders.tsx`: `ThemeProvider → AuthProvider → TooltipProvider → RouterProvider`. The root `App` (`src/app/App.tsx`) wraps routes in `Layout` + `ErrorBoundary` and mounts global overlays (`OnboardingTour`, `CopyToastProvider`, `DailyCheckIn`, `CornerPromo`).

## Conventions

- shadcn components live in `@/shared/ui`; the `cn` util is `@/shared/lib/utils`. shadcn aliases are in `components.json` (note: non-standard mapping — `ui` → `@/shared/ui`, `utils` → `@/shared/lib/utils`).
- Keep DTOs snake_case and domain models camelCase; do the translation in mappers, never leak DTO shapes past the `api/` boundary.
- Icons: `lucide-react`. Forms: `react-hook-form` + `zod` + `@hookform/resolvers`. Toasts: `sonner`. Animation: `framer-motion`.
