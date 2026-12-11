<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## dayslot — agent notes

### Stack & layout

- Single Next.js 16.5.1 App Router app, **not** the `packages/*` monorepo described in `docs/FRONTEND.md`. React 19, Tailwind v3, shadcn/ui (`new-york`), TanStack Query v5, Supabase SSR, `motion` (not `framer-motion`), next-themes, sonner, Zod v4.
- `app/`: `/` landing, `/planner` protected app, `/auth/*`. Planner UI lives in `components/planner/*`; data layer in `lib/planner/*`; Supabase clients/types in `lib/supabase/*`; DB migrations and Deno Edge Functions in `supabase/`.
- `docs/` mixes current code with target design (Zustand, React Hook Form, `@dnd-kit`, per-list/day cache keys). The code currently uses native HTML5 DnD and a single planner query plus calendar queries. Trust code/config over docs.

### Commands

```bash
npm install
npm run dev      # next dev
npm run lint     # eslint .
npx tsc --noEmit # typecheck (no npm script)
npm run build    # next build, also typechecks
npm run format   # prettier --write .
```

- No JS/unit/E2E test runner or CI is configured; do not assume one. DB guard test is pgTAP: `npx supabase start` then `npx supabase test db`.
- Env: copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (legacy anon key works). Missing vars disable the proxy auth check and render an env warning.

### Next.js specifics

- Installed Next is 16.5.1 with breaking changes. Read `node_modules/next/dist/docs/` before changing routing/caching. `next.config.ts` enables `cacheComponents` and `partialPrefetching`.
- Cookie/session reads must sit behind `<Suspense>` (see `app/planner/page.tsx`). Protected/auth routing lives in root `proxy.ts` (Next 16 replacement for middleware) plus `lib/supabase/proxy.ts` — there is no `middleware.ts`.
- Use `supabase.auth.getClaims()` in server/proxy code, and create Supabase clients per request/function; don't hoist them into globals.

### Planner data & dates

- Flow: `app/planner/page.tsx` → `PlannerShell` (`"use client"`) → `usePlanner` query `["planner", userId]` → `lib/planner/api.ts`. Realtime invalidates that key on tasks/lists/labels changes.
- Components should use `usePlanner` actions or `lib/planner/api.ts`, not call `supabase.from()` directly. Mutations are optimistic with rollback; deletes are soft (`deleted_at`).
- Days are local calendar keys `YYYY-MM-DD`; timebox instants are UTC ISO. Use helpers in `components/planner/planner-data.ts` (`parseDateKey`, `dateAndTimeToIso`, etc.); never `new Date("YYYY-MM-DD")`.

### Supabase schema

- `lib/supabase/database.types.ts` is generated and imported everywhere. Regenerate after migrations: `npx supabase gen types typescript --linked > lib/supabase/database.types.ts`.
- Remote project `sxtussrxhhrcerdcpxxm`; migrations 001–012 are already applied. Don't `db push` blindly — check `npx supabase db diff --linked` first (see `supabase/README.md`).
- Edge Functions are Deno 2 under `supabase/functions/` and excluded from the root tsconfig; don't typecheck them with the Next app.

### UI conventions

- User-facing copy is French, informal and calm (see `PRODUCT.md`). Keep new UI strings French.
- Reuse `components/ui` shadcn components, `cn()` from `lib/utils`, tones/priority helpers from `planner-data.ts`, and lucide icons. Theme is class-based via next-themes; support light and dark.
- Animate with `motion` (`motion/react`) only in client components; respect reduced motion (`MotionProvider` already wraps the app).
