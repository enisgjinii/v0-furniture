"use client"

import { useMemo } from "react"
import { cn } from "@/lib/utils"
import { Furniture2DBase } from "./furniture-2d-base"

interface Furniture2DViewProps {
  furnitureType: string
  dimensions: {
    width: number
    height: number
    depth: number
  }
  columnPositions?: { index: number; position: number }[]
  shelfPositions?: { index: number; position: number }[]
  materialColor?: string
  className?: string
  showDimensions?: boolean
  interactive?: boolean
  scale?: number
  baseConfig?: {
    type: "standard" | "legs" | "plinth" | "floating"
    height: number
    legColor?: string
  }
}

export function Furniture2DView({
  furnitureType,
  dimensions,
  columnPositions = [],
  shelfPositions = [],
  materialColor = "#E8D0A9",
  className,
  showDimensions = true,
  interactive = false,
  scale = 1,
  baseConfig,
}: Furniture2DViewProps) {
  // Sort positions
  const sortedColumns = useMemo(() => [...columnPositions].sort((a, b) => a.position - b.position), [columnPositions])
  const sortedShelves = useMemo(() => [...shelfPositions].sort((a, b) => a.position - b.position), [shelfPositions])

  // Calculate compartment boundaries
  const compartmentBoundaries = useMemo(() => {
    if (sortedColumns.length === 0) return []

    // Convert to relative positions (0-100%)
    const width = dimensions.width / 100
    const relativePositions = sortedColumns.map((col) => {
      // Convert from center-based to left-based coordinates
      const centerOffset = col.position - dimensions.width / 2
      return 50 + (centerOffset / dimensions.width) * 100
    })

    return relativePositions
  }, [sortedColumns, dimensions.width])

  // Calculate shelf positions as percentages
  const shelfLines = useMemo(() => {
    if (sortedShelves.length === 0) return []

    // Convert to relative positions (0-100%)
    return sortedShelves.map((shelf) => {
      // Convert from bottom-based to top-based percentage
      return (shelf.position / dimensions.height) * 100
    })
  }, [sortedShelves, dimensions.height])

  return (
    <div className={cn("p-4", className)}>
      <Furniture2DBase
        dimensions={dimensions}
        showDimensions={showDimensions}
        interactive={interactive}
        scale={scale}
        baseConfig={baseConfig}
      >
        <div className="absolute inset-0" style={{ backgroundColor: materialColor }}>
          {/* Column dividers */}
          {compartmentBoundaries.map((position, index) => (
            <div
              key={`column-${index}`}
              className="absolute top-0 bottom-0 w-0.5 bg-gray-600"
              style={{ left: `${position}%` }}
            />
          ))}

          {/* Shelf dividers */}
          {shelfLines.map((position, index) => (
            <div
              key={`shelf-${index}`}
              className="absolute left-0 right-0 h-0.5 bg-gray-600"
              style={{ top: `${position}%` }}
            />
          ))}
        </div>
      </Furniture2DBase>
    </div>
  )
}
