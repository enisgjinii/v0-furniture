import { ShelfPosition } from "@/store/furniture-store"

/**
 * Calculate compartment layout based on furniture dimensions and columns
 */
export function calculateCompartmentLayout(
  width: number,
  height: number,
  depth: number,
  columns: ShelfPosition[],
  panelThickness: number = 0.018 // Default 18mm thickness
): { 
  widths: number[],
  positions: number[],
  count: number
} {
  // Start with an empty layout
  const compartmentPositions: number[] = []
  const compartmentWidths: number[] = []
  
  if (columns.length === 0) {
    // No columns - just one compartment
    compartmentWidths.push(width - 2 * panelThickness)
    compartmentPositions.push(0)
    
    return {
      widths: compartmentWidths,
      positions: compartmentPositions,
      count: 1
    }
  }
  
  // Sort columns by position
  const sortedColumns = [...columns].sort((a, b) => a.position - b.position)
  
  // First compartment (from left edge to first column)
  const firstWidth = sortedColumns[0].position - (-width / 2 + panelThickness)
  compartmentWidths.push(firstWidth)
  compartmentPositions.push(-width / 2 + panelThickness + firstWidth / 2)
  
  // Middle compartments (between columns)
  for (let i = 0; i < sortedColumns.length - 1; i++) {
    const compartmentWidth = sortedColumns[i + 1].position - sortedColumns[i].position - panelThickness
    compartmentWidths.push(compartmentWidth)
    compartmentPositions.push(sortedColumns[i].position + compartmentWidth / 2 + panelThickness / 2)
  }
  
  // Last compartment (from last column to right edge)
  const lastWidth = width / 2 - panelThickness - sortedColumns[sortedColumns.length - 1].position - panelThickness / 2
  compartmentWidths.push(lastWidth)
  compartmentPositions.push(sortedColumns[sortedColumns.length - 1].position + lastWidth / 2 + panelThickness)
  
  return {
    widths: compartmentWidths,
    positions: compartmentPositions,
    count: compartmentWidths.length
  }
}

/**
 * Check if a compartment should be visible (has configuration)
 */
export function isCompartmentVisible(
  compartmentIndex: number,
  options: Array<{ id: string, type: string }>
): boolean {
  return options.some(
    option => option.id === `compartment-${compartmentIndex}` && option.type !== 'empty'
  )
}

/**
 * Initialize default compartment options for a furniture item
 */
export function initializeCompartments(
  count: number,
  initialType: 'empty' | 'shelf' | 'drawer' = 'empty'
): Array<{ id: string, type: string }> {
  return Array.from({ length: count }).map((_, i) => ({
    id: `compartment-${i}`,
    type: initialType
  }))
}
