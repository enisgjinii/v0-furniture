export interface FurnitureConfig {
  id: string
  name: string
  width: number
  height: number
  depth: number
  material: string
  finish: string
  hasDoors: boolean
  hasBackPanel: boolean
  shelfCount: number
  doorStyle?: "flat" | "shaker" | "raised"
  hingeType?: "standard" | "blum" | "soft-close"
  userId: string
}

export type Material = "oak" | "pine" | "walnut" | "maple"
export type Finish = "natural" | "dark" | "light" | "medium"
