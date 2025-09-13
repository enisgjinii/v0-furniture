/**
 * Dimension Scaling Utilities
 * Handles dynamic size adjustments for furniture with proportional scaling
 * of connected elements like shelves, columns, and corpus dimensions
 */

import type { Dimensions } from "@/types/furniture-types"
import type { ShelfPosition } from "@/store/furniture-store"

export interface ScalingOptions {
  /** Whether to maintain aspect ratio when scaling */
  maintainAspectRatio?: boolean
  /** Which dimension to use as the reference for proportional scaling */
  referenceDimension?: 'width' | 'height' | 'depth'
  /** Whether to scale connected elements proportionally */
  scaleConnectedElements?: boolean
  /** Minimum and maximum scaling factors */
  scalingBounds?: {
    min: number
    max: number
  }
}

export interface ScalingResult {
  newDimensions: Dimensions
  scalingFactors: {
    width: number
    height: number
    depth: number
  }
  adjustedShelfPositions?: ShelfPosition[]
  adjustedColumnPositions?: ShelfPosition[]
}

/**
 * Calculate scaling factors between old and new dimensions
 */
export function calculateScalingFactors(
  oldDimensions: Dimensions,
  newDimensions: Dimensions
): { width: number; height: number; depth: number } {
  return {
    width: newDimensions.width / oldDimensions.width,
    height: newDimensions.height / oldDimensions.height,
    depth: newDimensions.depth / oldDimensions.depth,
  }
}

/**
 * Apply proportional scaling to dimensions based on a reference dimension
 */
export function applyProportionalScaling(
  currentDimensions: Dimensions,
  newValue: number,
  referenceDimension: 'width' | 'height' | 'depth',
  options: ScalingOptions = {}
): Dimensions {
  const { maintainAspectRatio = true } = options
  
  if (!maintainAspectRatio) {
    return {
      ...currentDimensions,
      [referenceDimension]: newValue
    }
  }

  const scalingFactor = newValue / currentDimensions[referenceDimension]
  
  return {
    width: Math.round(currentDimensions.width * scalingFactor),
    height: Math.round(currentDimensions.height * scalingFactor),
    depth: Math.round(currentDimensions.depth * scalingFactor),
  }
}

/**
 * Scale shelf positions proportionally based on height changes
 */
export function scaleShelfPositions(
  shelfPositions: ShelfPosition[],
  oldHeight: number,
  newHeight: number
): ShelfPosition[] {
  if (oldHeight === newHeight || oldHeight === 0) {
    return shelfPositions
  }

  const heightScalingFactor = newHeight / oldHeight
  
  return shelfPositions.map(shelf => ({
    ...shelf,
    position: Math.max(
      0.02, // Minimum height (2cm)
      Math.min(
        newHeight - 0.02, // Maximum height (newHeight - 2cm)
        shelf.position * heightScalingFactor
      )
    )
  }))
}

/**
 * Scale column positions proportionally based on width changes
 */
export function scaleColumnPositions(
  columnPositions: ShelfPosition[],
  oldWidth: number,
  newWidth: number
): ShelfPosition[] {
  if (oldWidth === newWidth || oldWidth === 0) {
    return columnPositions
  }

  const widthScalingFactor = newWidth / oldWidth
  const halfOldWidth = oldWidth / 2
  const halfNewWidth = newWidth / 2
  
  return columnPositions.map(column => ({
    ...column,
    position: Math.max(
      -halfNewWidth + 0.02, // Minimum position (left edge + 2cm)
      Math.min(
        halfNewWidth - 0.02, // Maximum position (right edge - 2cm)
        (column.position / halfOldWidth) * halfNewWidth
      )
    )
  }))
}

/**
 * Validate dimension constraints based on furniture type
 */
export function validateDimensionConstraints(
  dimensions: Dimensions,
  furnitureType: string,
  constraints?: {
    width: { min: number; max: number }
    height: { min: number; max: number }
    depth: { min: number; max: number }
  }
): { isValid: boolean; violations: string[] } {
  const violations: string[] = []
  
  if (!constraints) {
    return { isValid: true, violations: [] }
  }

  if (dimensions.width < constraints.width.min) {
    violations.push(`Width (${dimensions.width}cm) is below minimum (${constraints.width.min}cm)`)
  }
  if (dimensions.width > constraints.width.max) {
    violations.push(`Width (${dimensions.width}cm) exceeds maximum (${constraints.width.max}cm)`)
  }
  
  if (dimensions.height < constraints.height.min) {
    violations.push(`Height (${dimensions.height}cm) is below minimum (${constraints.height.min}cm)`)
  }
  if (dimensions.height > constraints.height.max) {
    violations.push(`Height (${dimensions.height}cm) exceeds maximum (${constraints.height.max}cm)`)
  }
  
  if (dimensions.depth < constraints.depth.min) {
    violations.push(`Depth (${dimensions.depth}cm) is below minimum (${constraints.depth.min}cm)`)
  }
  if (dimensions.depth > constraints.depth.max) {
    violations.push(`Depth (${dimensions.depth}cm) exceeds maximum (${constraints.depth.max}cm)`)
  }

  return {
    isValid: violations.length === 0,
    violations
  }
}

/**
 * Apply comprehensive scaling to furniture dimensions and connected elements
 */
export function applyComprehensiveScaling(
  currentDimensions: Dimensions,
  newDimensions: Dimensions,
  shelfPositions: ShelfPosition[],
  columnPositions: ShelfPosition[],
  options: ScalingOptions = {}
): ScalingResult {
  const { scaleConnectedElements = true } = options
  
  const scalingFactors = calculateScalingFactors(currentDimensions, newDimensions)
  
  let adjustedShelfPositions = shelfPositions
  let adjustedColumnPositions = columnPositions
  
  if (scaleConnectedElements) {
    // Scale shelf positions based on height changes
    if (scalingFactors.height !== 1) {
      adjustedShelfPositions = scaleShelfPositions(
        shelfPositions,
        currentDimensions.height,
        newDimensions.height
      )
    }
    
    // Scale column positions based on width changes
    if (scalingFactors.width !== 1) {
      adjustedColumnPositions = scaleColumnPositions(
        columnPositions,
        currentDimensions.width,
        newDimensions.width
      )
    }
  }
  
  return {
    newDimensions,
    scalingFactors,
    adjustedShelfPositions,
    adjustedColumnPositions
  }
}

/**
 * Calculate optimal shelf spacing based on furniture height
 */
export function calculateOptimalShelfSpacing(
  furnitureHeight: number,
  shelfCount: number,
  panelThickness: number = 1.8 // 18mm in cm
): number[] {
  if (shelfCount === 0) return []
  
  const availableHeight = furnitureHeight - (2 * panelThickness) // Top and bottom panels
  const spacing = availableHeight / (shelfCount + 1)
  
  const positions: number[] = []
  for (let i = 1; i <= shelfCount; i++) {
    positions.push(panelThickness + (i * spacing))
  }
  
  return positions
}

/**
 * Calculate optimal column spacing based on furniture width
 */
export function calculateOptimalColumnSpacing(
  furnitureWidth: number,
  columnCount: number,
  panelThickness: number = 1.8 // 18mm in cm
): number[] {
  if (columnCount === 0) return []
  
  const halfWidth = furnitureWidth / 2
  const availableWidth = furnitureWidth - (2 * panelThickness) // Left and right panels
  const spacing = availableWidth / (columnCount + 1)
  
  const positions: number[] = []
  for (let i = 1; i <= columnCount; i++) {
    const position = -halfWidth + panelThickness + (i * spacing)
    positions.push(position)
  }
  
  return positions
}

/**
 * Convert dimensions from cm to meters for 3D rendering
 */
export function dimensionsToMeters(dimensions: Dimensions): Dimensions {
  return {
    width: dimensions.width / 100,
    height: dimensions.height / 100,
    depth: dimensions.depth / 100,
  }
}

/**
 * Convert dimensions from meters to cm for UI display
 */
export function dimensionsToCentimeters(dimensions: Dimensions): Dimensions {
  return {
    width: Math.round(dimensions.width * 100),
    height: Math.round(dimensions.height * 100),
    depth: Math.round(dimensions.depth * 100),
  }
}

/**
 * Check if two dimension sets are approximately equal (within tolerance)
 */
export function dimensionsEqual(
  a: Dimensions,
  b: Dimensions,
  tolerance: number = 0.1
): boolean {
  return (
    Math.abs(a.width - b.width) < tolerance &&
    Math.abs(a.height - b.height) < tolerance &&
    Math.abs(a.depth - b.depth) < tolerance
  )
}