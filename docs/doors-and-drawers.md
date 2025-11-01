# Doors and Drawers Rendering

This project now renders realistic doors and drawers in the 3D builder with attached handle models. Key behaviors:

- Doors
  - Single and double doors are supported.
  - Doors hinge on the side panels and rotate open/closed based on `doorsOpen`.
  - Door handles are GLB models anchored to the door panel.
- Drawers
  - Renders `drawerConfig.count` fronts stacked vertically.
  - Drawer handles are GLB models anchored at the center of each front.

## Configuration keys

- `configuration.doorConfig`
  - `hasDoors: boolean`
  - `type: "single" | "double"`
  - `material?: string`, `color?: string`
  - `handleType?: string` ("knob" | "bar" | "bow" | "shell" | "rail" | "edge")
  - `handleColor?: string`
- `configuration.doorsOpen: boolean`
- `configuration.drawerConfig`
  - `hasDrawers: boolean`
  - `count: number`
  - `material?: string`, `color?: string`
  - `handleType?: string`, `handleColor?: string`

## Handle models

Handles are loaded from `/public/models`:
- knob → `round_handle.glb`
- bar → `Arch_handle_1.glb`
- bow → `Arch_handle_2.glb`
- shell → `elipse_handle.glb`
- rail/edge → fallback to `Arch_handle_1.glb`

## Where to look

- Renderer: `components/furniture-builder-canvas.tsx` (`DetailedFurnitureModel`)
- Handle component: `components/furniture-parts/Hardware3DComponent.tsx`
- Store: `store/furniture-store.ts`
- Hybrid UI: `components/hybrid-furniture-builder.tsx`

## Notes

- `doorsOpen` now persists to the selected furniture configuration when toggled in the hybrid builder.
- Front materials use `frontMaterialId` and the material loader; interior parts use `bodyMaterialId`.
- Drawer slide/open animation is not yet implemented (fronts are static).
