# Repository Guidelines

## Project Structure & Module Organization
- `app/`: Next.js App Router routes, layouts, server actions, and API routes under `app/api/*`.
- `components/`: Reusable UI components (React + Tailwind + Radix).
- `lib/`, `utils/`: Cross‑cutting helpers (Supabase client, env checks, formatting, services).
- `hooks/`, `contexts/`, `store`/`stores`: Client state (custom hooks, context, Zustand stores).
- `furniture3d/`, `textures/`: 3D utilities and assets used by React Three Fiber/Drei.
- `public/`: Static files served at `/`.
- `supabase/`, `supabase-rls-setup.sql`: DB config and RLS policies.
- `styles/`, `tailwind.config.ts`: Global styles and Tailwind setup.
- `types/`, `constants/`: Shared types and constants.

## Build, Test, and Development Commands
- Install: `pnpm i` (preferred) or `npm i`.
- Develop: `pnpm dev` → runs Next.js at http://localhost:3000.
- Lint: `pnpm lint` → runs `next lint`.
- Build: `pnpm build` → compiles production build.
- Start: `pnpm start` → serves the built app.

## Coding Style & Naming Conventions
- Language: TypeScript; 2‑space indent; strict types where practical.
- Files: Components in `.tsx`; utilities/services in `.ts`.
- Components: PascalCase (e.g., `components/ColorPicker.tsx`).
- Hooks: `useX.ts` naming (e.g., `hooks/useMaterials.ts`).
- Routes: lowercase folders in `app/`; colocate `loading.tsx`/`error.tsx` when needed.
- Styling: TailwindCSS; prefer `clsx`/`tailwind-merge` for conditional classes.
- Linting/Types: `pnpm lint` and `tsc --noEmit` before pushing.

## Testing Guidelines
- No test runner is configured yet. If adding tests, discuss in the PR.
- Suggested setup: Vitest + React Testing Library for units, Playwright for E2E.
- Naming: `*.spec.ts(x)`; colocate near source or under `__tests__/`.
- Aim for critical path coverage (builder interactions, Supabase flows, API routes).

## Commit & Pull Request Guidelines
- Commit messages: follow Conventional Commits (`feat:`, `fix:`, `refactor:`, etc.).
- Branches: short, kebab‑case (`feat/material-picker-ui`).
- PRs: include a clear summary, linked issues, before/after screenshots for UI, reproduction steps, and notes on env/config changes.
- CI hygiene: run `pnpm lint` and build locally before opening the PR.

## Security & Configuration Tips
- Secrets live in `.env.local` (ignored by Git). Common keys: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- Never commit private keys or production URLs; see `ENVIRONMENT_SETUP.md` and `DEPLOYMENT.md` for details.
