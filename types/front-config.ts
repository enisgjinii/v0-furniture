export type FrontType = "none" | "single-door" | "double-door" | "sliding-door" | "fold-door" | "flap-up" | "flap-down"

export type MountingStyle = "overlay" | "inset"

export interface FrontConfig {
  id: string
  type: FrontType
  hingeType?: "standard" | "soft-close" | "push-to-open" | "tip-on"
  hingePosition?: "left" | "right" | "both" | "top" | "bottom"
  openingAngle?: number
  mountingStyle?: MountingStyle
  // Gap settings for inset doors
  insetGap?: number // Gap in mm for inset doors
  // Compartment bounds for 3D rendering
  compartmentBounds?: {
    x: number
    y: number
    width: number
    height: number
  }
}

// Helper to convert FrontConfig to compartmentDoors format for backward compatibility
export function frontConfigToCompartmentDoor(config: FrontConfig): { type: string } {
  switch (config.type) {
    case "single-door":
      return { type: config.hingePosition === "right" ? "single-right" : "single-left" }
    case "double-door":
      return { type: "double" }
    case "flap-up":
      return { type: "flap-up" }
    case "flap-down":
      return { type: "flap-down" }
    default:
      return { type: "none" }
  }
}
