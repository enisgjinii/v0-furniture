export type FrontType = "none" | "single-door" | "double-door" | "sliding-door" | "fold-door"

export type MountingStyle = "overlay" | "inset"

export interface FrontConfig {
  id: string
  type: FrontType
  hingeType?: "standard" | "soft-close" | "push-to-open" | "tip-on"
  hingePosition?: "left" | "right" | "both"
  openingAngle?: number
  mountingStyle?: MountingStyle
}
