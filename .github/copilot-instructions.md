# GitHub Copilot Instructions for v0-furniture

## Project Overview
This is a **Next.js 15 (App Router)** application for a 3D furniture configurator ("MojMizar"). It uses **Supabase** for backend services, **Tailwind CSS** for styling, **Zustand** for state management, and **Three.js (@react-three/fiber)** for 3D rendering.

## Architecture & Core Concepts

### 1. Application Structure
- **App Router**: Pages are in `app/`.
  - `/builder`: The main 3D configurator interface. Uses a specialized layout.
  - `app/clientLayout.tsx`: Handles conditional rendering of Navbar/Footer (hidden on `/builder`).
- **Components**:
  - `components/`: Shared UI components (shadcn/ui based) and feature-specific components.
  - `components/furniture-builder.tsx`: The main orchestrator for the 3D builder.
  - `components/furniture-builder-canvas.tsx`: The 3D canvas wrapper.
- **State Management**:
  - **Zustand**: Used for complex global state, specifically the furniture configuration.
  - Key Store: `store/furniture-store.ts` manages dimensions, compartments, hardware, and selection state.
  - **Context**: `contexts/cart-context.tsx` for shopping cart.

### 2. 3D & Graphics
- **Stack**: Three.js, @react-three/fiber, @react-three/drei.
- **Logic**: 3D logic is often coupled with Zustand state.
- **2D/3D Hybrid**: The project likely supports both 2D (Fabric.js?) and 3D views.

### 3. Backend & Data
- **Supabase**:
  - **Client**: `utils/supabase-client.ts` (exports `createClient`).
  - **Server**: `lib/supabase/server.ts` (use for Server Components/Actions).
  - **Types**: `SavedConfiguration` in `utils/supabase-client.ts`.
- **Database**: PostgreSQL via Supabase.
- **Storage**: Supabase Storage for images/textures.

## Developer Conventions

### Styling
- **Tailwind CSS**: Primary styling method.
- **Utilities**: Use `cn()` from `lib/utils.ts` for class merging (clsx + tailwind-merge).
- **Icons**: `lucide-react`.

### TypeScript
- **Strict Mode**: Enabled.
- **Types**:
  - Domain types in `types/furniture-types.ts` (Dimensions, BevelConfig, etc.).
  - Pattern types in `types/pattern-types.ts`.
  - Avoid `any` where possible, especially for furniture configuration objects.

### Component Patterns
- **Client vs Server**:
  - Use `"use client"` directive for interactive components (like the builder).
  - Prefer Server Components for data fetching where possible, but the builder is client-heavy.
- **Shadcn UI**: UI components are built on Radix UI primitives (in `components/ui/`).

## Critical Workflows

### Modifying the Furniture Builder
1.  **State**: Check `store/furniture-store.ts` first. If adding a new furniture feature (e.g., new hardware), update the `FurnitureState` interface and actions there.
2.  **UI**: Update `components/furniture-builder.tsx` to expose the new control.
3.  **3D**: Update the relevant 3D component (e.g., `furniture-model.tsx` or `hardware-component.tsx`) to react to the state change.

### Database Interactions
- Use the helper functions in `utils/` (e.g., `utils/supabase-client.ts`) for client-side data access.
- For server-side logic, ensure you use the server client from `lib/supabase/server.ts`.

### Common Commands
- `npm run dev`: Start development server (port 3005).
- `npm run build`: Build for production.

## Key Files
- `store/furniture-store.ts`: Central brain of the furniture logic.
- `components/furniture-builder.tsx`: Main UI for the builder.
- `utils/supabase-client.ts`: Supabase client configuration.
- `app/layout.tsx` & `app/clientLayout.tsx`: Global layout structure.
