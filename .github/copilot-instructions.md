# Copilot instructions for v0-furniture

These notes help AI agents work productively in this repo. Keep suggestions specific to this codebase and follow the patterns below.

## Big picture
- Stack: Next.js App Router (TypeScript), Tailwind, Radix/shadcn UI, Zustand, React Three Fiber/Drei, Supabase (Auth + DB + Storage).
- Key dirs: `app/*` routes and API, `components/*` UI, `components/ui/*` shadcn primitives, `furniture3d/*` 3D logic/assets, `utils/*` service layer, `lib/*` env and clients, `types/*` shared types.
- Data source is Supabase. README mentions Prisma, but no `prisma/` exists—treat Prisma as historical. Use Supabase clients and RLS.

## Supabase usage (critical)
- Browser/client reads and user-scoped writes use `utils/supabase-client.ts`:
  - `getSupabaseClient()` returns the singleton anon client created with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
  - Common helpers live here: `saveConfiguration`, `getUserConfigurations`, `getConfigurationById`, `deleteConfiguration`, `testSupabaseConnection`.
- Server/admin writes use a service-role client inside API routes only:
  - Example: `app/api/designs/route.ts` builds an admin client from `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`, verifies the Bearer token, then upserts into `furniture_configurations`.
  - `app/api/admin/designs/route.ts` uses service role for GET/PATCH management.
- Types: `types/supabase.ts` defines `Database` and `Profile`. Prefer typed queries when using `lib/supabase.ts` which shows a typed client pattern.
- Environment checks: `lib/env-check.ts` exposes `isSupabaseConfigured()`; components like `supabase-status-indicator.tsx` and `materials-status-check.tsx` use it to gate features.

## Auth and middleware
- Auth is Supabase Auth (OTP/OAuth). See `components/auth-button.tsx`, `components/sign-in-dialog.tsx`, `components/magic-link-auth.tsx`.
- Temporary dev bypass: `middleware.ts` sets `BYPASS_AUTH = true`. Do not rely on this for production logic; remove or set false when securing routes.

## Data and services pattern
- Put DB access in service files under `utils/*` or `furniture3d/utils/*` (e.g., `edge-options-service.ts`, `orders-service.ts`, `pattern-service.ts`). Each obtains a client via `getSupabaseClient()` and performs typed selects/inserts.
- Tables frequently used: `patterns`, `edge_options`, `furniture_configurations`, `profiles`.
- Example read pattern: `components/materials-status-check.tsx` selects a count from `patterns` to confirm connectivity.
- Example save pattern: `utils/supabase-client.ts::saveConfiguration` infers `furniture_type`, sets timestamps, and inserts/updates `furniture_configurations`.

### Service file skeleton example
Here's a minimal service file pattern to follow when adding new data access methods:

```ts
// furniture3d/utils/example-service.ts
import { getSupabaseClient } from "@/utils/supabase-client"
import type { Database } from "@/types/supabase"

type ExampleRow = Database['public']['Tables']['examples']['Row']

export async function getExamples(): Promise<ExampleRow[]> {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from("examples")
      .select("*")
      .order("name")

    if (error) throw error
    return data || []
  } catch (error) {
    console.error("Error fetching examples:", error)
    return []
  }
}
```

### API route admin client boilerplate
Use this pattern for secure admin-only API routes:

```ts
// app/api/examples/route.ts
import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

function getAdminClient() {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error("Supabase server credentials are not configured")
  }
  return createClient(url, key, { auth: { persistSession: false } })
}

async function getUserIdFromAuthHeader(req: Request): Promise<string | null> {
  const admin = getAdminClient()
  const authz = req.headers.get("authorization") || req.headers.get("Authorization")
  if (!authz?.startsWith("Bearer ")) return null
  const accessToken = authz.slice("Bearer ".length).trim()
  if (!accessToken) return null

  const { data, error } = await admin.auth.getUser(accessToken)
  if (error || !data?.user?.id) return null
  return data.user.id
}

export async function POST(req: Request) {
  try {
    const userId = await getUserIdFromAuthHeader(req)
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    const supabase = getAdminClient()
    // ... implement admin-only logic here

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Unknown error" }, { status: 500 })
  }
}
```

## UI and 3D conventions
- UI primitives live in `components/ui/*` (shadcn). Compose higher-level components in `components/*`.
- 3D builder logic, services, and types live in `furniture3d/*`. Keep rendering concerns here and data fetching in services.
- Global providers are wired in `app/layout.tsx` (`ThemeProvider`, `I18nProvider`, `CartProvider`, `Toaster`).

## Build, run, lint
- Use pnpm if available (repo includes `pnpm-lock.yaml`): `pnpm dev`, `pnpm build`, `pnpm start`, `pnpm lint`.
- Required env (local `.env.local`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and server-side `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` for API routes.

## Gotchas and guardrails
- Never expose `SUPABASE_SERVICE_ROLE_KEY` in client code—keep it in API routes only.
- Prefer `utils/*-service.ts` modules for new data flows; avoid inline DB code in components.
- Respect RLS: user-facing reads should work with anon key and the current session; admin tasks go through API routes.
- README mentions Prisma, but no schema/migrations exist—don’t generate Prisma artifacts.

If anything above is ambiguous (e.g., additional tables or 3D module boundaries), ask to confirm and then update this file.
