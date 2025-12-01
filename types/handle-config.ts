export type HandleType = "none" | "bar" | "knob" | "edge" | "rail" | "bow" | "shell"
export type HandleMaterial = "stainless-steel" | "black-steel" | "brass" | "chrome" | "wood" | "leather"
export type HandleSize = "small" | "medium" | "large"
export type HandlePosition = "center" | "top" | "bottom" | "left" | "right"
export type HandleOrientation = "horizontal" | "vertical"

export interface HandleConfig {
  type: HandleType
  material: HandleMaterial
  color: string
  size: HandleSize
  position: HandlePosition
  spacing?: number
  orientation?: HandleOrientation
  // Offset from default position in mm
  offsetX?: number
  offsetY?: number
}
