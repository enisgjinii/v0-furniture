"use client"

import { useMemo } from "react"
import { cn } from "@/lib/utils"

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
}: Furniture2DViewProps) {
  // Calculate the aspect ratio to maintain proportions
  const aspectRatio = dimensions.width / dimensions.height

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
    <div
      className={cn(
        "relative border rounded-md overflow-hidden bg-white",
        interactive && "cursor-pointer hover:border-primary",
        className,
      )}
      style={{
        width: `${100 * scale}%`,
        paddingBottom: `${(1 / aspectRatio) * 100 * scale}%`,
      }}
    >
      {/* Container with furniture proportions */}
      <div className="absolute inset-0 border border-gray-300 m-1">
        {/* Furniture body */}
        <div className="absolute inset-0 border border-gray-400" style={{ backgroundColor: materialColor }}>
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

          {/* Base/bottom panel */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-amber-800"></div>
        </div>
      </div>

      {/* Dimensions */}
      {showDimensions && (
        <>
          <div className="absolute bottom-0 left-0 right-0 flex justify-center text-xs text-blue-600">
            <span>{dimensions.width} cm</span>
          </div>
          <div className="absolute top-0 bottom-0 left-0 flex items-center">
            <div className="transform -rotate-90 text-xs text-blue-600">
              <span>{dimensions.height} cm</span>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
