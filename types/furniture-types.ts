// Types and interfaces for the furniture builder

export interface Dimensions {
  width: number
  height: number
  depth: number
}

export interface FurnitureType {
  name: string
  width: number
  height: number
  depth: number
  minWidth?: number
  maxWidth?: number
  minHeight?: number
  maxHeight?: number
  minDepth?: number
  maxDepth?: number
  icon: any // Using any for simplicity, but ideally would be a more specific type
}

export interface MaterialOption {
  id: string
  name: string
  color: string
  description: string
  price: number
}

export interface MaterialCategory {
  id: string
  name: string
  description: string
  info: string
  options: MaterialOption[]
}

export interface Finish {
  id: string
  name: string
  factor: number
}

export interface DoorType {
  id: string
  name: string
}

export interface SegmentConfig {
  id: number
  doorDirection: string
}

export interface CompartmentDoor {
  type: string
}

export interface BevelConfig {
  bevel: "without" | "left" | "right" | "back"
  width: number
  height: number
  depth: number
  leftSideHeight?: number
  rightSideHeight?: number
  topHeight?: number
  topWidth?: number // Added topWidth for top panel width in bevel left/right
  backDepthUpper?: number
  backHeight?: number
  frontLeftTopY?: number
  frontRightTopY?: number
  backLeftTopY?: number
  backRightTopY?: number
}

export interface BackPanelConfig {
  mountingType?: "whole-back-covered" | "inset-in-cutout" | "inset-from-back" | "no-back"
  thickness: number
  material?: string
  color?: string
  inset?: boolean
  noOffset?: boolean
}

export interface FurnitureModelProps {
  type: string
  dimensions: Dimensions
  material: string
  finish: string
  hasDoors: boolean
  shelfCount: number
  materialColor: string
  position?: [number, number, number]
  doorsOpen?: boolean
  segments?: number
  segmentConfig?: SegmentConfig[]
  hasMountingStrip?: boolean
  columnCount?: number
  compartmentDoors?: CompartmentDoor[]
  hasWhiteEdges?: boolean
  hasDrawers?: boolean
  bevelConfig?: BevelConfig
  backPanelConfig?: BackPanelConfig
}
