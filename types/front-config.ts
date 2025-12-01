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
}
