"use client"

import type React from "react"

import { useState } from "react"
import { useFurnitureStore } from "@/store/furniture-store"
import { cn } from "@/lib/utils"
import { Plus, Minus, ArrowUpDown, ArrowLeftRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

interface Furniture2DStructureVisualizerProps {
  furnitureType: string
  dimensions: {
    width: number
    height: number
    depth: number
  }
  onAddShelf: () => void
  onRemoveShelf: (index: number) => void
  onAddColumn: () => void
  onRemoveColumn: (index: number) => void
  maxShelves: number
  maxColumns: number
}

export function Furniture2DStructureVisualizer({
  furnitureType,
  dimensions,
  onAddShelf,
  onRemoveShelf,
  onAddColumn,
  onRemoveColumn,
  maxShelves,
  maxColumns,
}: Furniture2DStructureVisualizerProps) {
  const shelfPositions = useFurnitureStore((state) => state.shelfPositions)
  const columnPositions = useFurnitureStore((state) => state.columnPositions)
  const updateShelfPosition = useFurnitureStore((state) => state.updateShelfPosition)
  const updateColumnPosition = useFurnitureStore((state) => state.updateColumnPosition)

  // State for tracking dragging in the visual representation
  const [draggingShelf, setDraggingShelf] = useState<number | null>(null)
  const [draggingColumn, setDraggingColumn] = useState<number | null>(null)
  const [hoveredElement, setHoveredElement] = useState<{ type: "shelf" | "column"; index: number } | null>(null)

  // Calculate the aspect ratio to maintain proportions
  const aspectRatio = dimensions.width / dimensions.height

  // Sort shelf and column positions for display
  const sortedShelfPositions = [...shelfPositions].sort((a, b) => a.position - b.position)
  const sortedColumnPositions = [...columnPositions].sort((a, b) => a.position - b.position)

  // Handle shelf dragging in visual representation (sidebar only)
  const handleShelfDragStart = (e: React.MouseEvent, index: number) => {
    e.preventDefault()
    setDraggingShelf(index)

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (draggingShelf === null) return

      const container = document.querySelector(".shelf-container")
      if (!container) return

      const containerRect = container.getBoundingClientRect()

      // Calculate relative position in the container (0 to 1)
      const relativePosition = (moveEvent.clientY - containerRect.top) / containerRect.height

      // Convert to shelf position in cm, constrained between min and max
      const minPos = 10 // Minimum 10cm from bottom
      const maxPos = dimensions.height - 10 // Maximum 10cm from top
      const newPosition = Math.min(maxPos, Math.max(minPos, relativePosition * dimensions.height))

      // Update the shelf position
      updateShelfPosition(index, newPosition)
    }

    const handleMouseUp = () => {
      setDraggingShelf(null)
      document.removeEventListener("mousemove", handleMouseMove)
      document.removeEventListener("mouseup", handleMouseUp)
    }

    document.addEventListener("mousemove", handleMouseMove)
    document.addEventListener("mouseup", handleMouseUp)
  }

  // Handle column dragging in visual representation (sidebar only)
  const handleColumnDragStart = (e: React.MouseEvent, index: number) => {
    e.preventDefault()
    setDraggingColumn(index)

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (draggingColumn === null) return

      const container = document.querySelector(".column-container")
      if (!container) return

      const containerRect = container.getBoundingClientRect()

      // Calculate relative position in the container (0 to 1)
      const relativePosition = (moveEvent.clientX - containerRect.left) / containerRect.width

      // Convert to column position in cm, constrained between min and max
      const minPos = -dimensions.width / 2 + 10 // Minimum 10cm from left
      const maxPos = dimensions.width / 2 - 10 // Maximum 10cm from right
      const newPosition = Math.min(maxPos, Math.max(minPos, relativePosition * dimensions.width - dimensions.width / 2))

      // Update the column position
      updateColumnPosition(index, newPosition)
    }

    const handleMouseUp = () => {
      setDraggingColumn(null)
      document.removeEventListener("mousemove", handleMouseMove)
      document.removeEventListener("mouseup", handleMouseUp)
    }

    document.addEventListener("mousemove", handleMouseMove)
    document.addEventListener("mouseup", handleMouseUp)
  }

  // Increase/decrease shelf position by a step
  const adjustShelfPosition = (index: number, direction: "up" | "down") => {
    const shelf = shelfPositions.find((s) => s.index === index)
    if (!shelf) return

    const step = 5 // 5cm step
    const newPosition =
      direction === "up" ? Math.min(dimensions.height - 10, shelf.position + step) : Math.max(10, shelf.position - step)

    updateShelfPosition(index, newPosition)
  }

  // Increase/decrease column position by a step
  const adjustColumnPosition = (index: number, direction: "left" | "right") => {
    const column = columnPositions.find((c) => c.index === index)
    if (!column) return

    const step = 5 // 5cm step
    const newPosition =
      direction === "right"
        ? Math.min(dimensions.width / 2 - 10, column.position + step)
        : Math.max(-dimensions.width / 2 + 10, column.position - step)

    updateColumnPosition(index, newPosition)
  }

  return (
    <div className="w-full border rounded-lg overflow-hidden bg-white">
      <div className="p-2 bg-gray-100 border-b flex justify-between items-center">
        <h3 className="text-sm font-medium">Structure Editor</h3>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onAddShelf}
            disabled={shelfPositions.length >= maxShelves}
            className="h-7 px-2 text-xs"
          >
            <Plus className="h-3 w-3 mr-1" /> Shelf
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onAddColumn}
            disabled={columnPositions.length >= maxColumns}
            className="h-7 px-2 text-xs"
          >
            <Plus className="h-3 w-3 mr-1" /> Column
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2 text-xs"
            disabled={!hoveredElement}
            onClick={() => {
              if (hoveredElement?.type === "shelf") {
                // Divide shelf compartment horizontally
                console.log("Dividing shelf compartment horizontally")
              } else if (hoveredElement?.type === "column") {
                // Divide column compartment vertically
                console.log("Dividing column compartment vertically")
              }
            }}
          >
            <Plus className="h-3 w-3 mr-1" /> Divide
          </Button>
        </div>
      </div>

      <div
        className="relative w-full"
        style={{
          paddingBottom: `${(1 / aspectRatio) * 100}%`,
          maxHeight: "400px",
        }}
      >
        {/* Container with furniture proportions */}
        <div className="absolute inset-0 border-2 border-gray-300 m-4 shelf-container column-container">
          {/* Top panel */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gray-300"></div>

          {/* Bottom panel */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-300"></div>

          {/* Side panels */}
          <div className="absolute top-0 bottom-0 left-0 w-1 bg-gray-300"></div>
          <div className="absolute top-0 bottom-0 right-0 w-1 bg-gray-300"></div>

          {/* Shelves - draggable in sidebar only */}
          {sortedShelfPositions.map((shelf) => {
            // Calculate position percentage
            const position = (shelf.position / dimensions.height) * 100
            const isHovered = hoveredElement?.type === "shelf" && hoveredElement.index === shelf.index

            return (
              <div key={`shelf-${shelf.index}`} className="relative">
                <div
                  className={cn(
                    "absolute left-0 right-0 h-1",
                    draggingShelf === shelf.index || isHovered ? "bg-blue-500" : "bg-gray-400",
                    "cursor-ns-resize group",
                  )}
                  style={{ top: `${position}%` }}
                  onMouseDown={(e) => handleShelfDragStart(e, shelf.index)}
                  onMouseEnter={() => setHoveredElement({ type: "shelf", index: shelf.index })}
                  onMouseLeave={() => setHoveredElement(null)}
                >
                  {/* Adjustment buttons */}
                  <div
                    className={cn(
                      "absolute -left-7 top-0 bottom-0 flex items-center",
                      isHovered ? "opacity-100" : "opacity-0",
                      "group-hover:opacity-100 transition-opacity",
                    )}
                  >
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 w-5 p-0"
                            onClick={() => adjustShelfPosition(shelf.index, "up")}
                          >
                            <ArrowUpDown className="h-3 w-3" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="left">Adjust shelf position</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>

                  {/* Remove button */}
                  <div
                    className={cn(
                      "absolute -right-7 top-0 bottom-0 flex items-center",
                      isHovered ? "opacity-100" : "opacity-0",
                      "group-hover:opacity-100 transition-opacity",
                    )}
                  >
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 w-5 p-0 text-red-500 hover:text-red-600 hover:bg-red-50"
                            onClick={() => onRemoveShelf(shelf.index)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="right">Remove shelf</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>

                  {/* Position label */}
                  <div
                    className={cn(
                      "absolute left-1 -bottom-5 text-xs bg-white px-1 shadow-sm rounded border border-gray-200",
                      isHovered ? "opacity-100" : "opacity-0",
                      "group-hover:opacity-100 transition-opacity",
                    )}
                  >
                    {Math.round(shelf.position)} cm
                  </div>
                </div>
              </div>
            )
          })}

          {/* Columns - draggable in sidebar only */}
          {sortedColumnPositions.map((column) => {
            // Calculate position percentage (normalized from -width/2 to width/2)
            const position = ((column.position + dimensions.width / 2) / dimensions.width) * 100
            const isHovered = hoveredElement?.type === "column" && hoveredElement.index === column.index

            return (
              <div key={`column-${column.index}`} className="relative">
                <div
                  className={cn(
                    "absolute top-0 bottom-0 w-1",
                    draggingColumn === column.index || isHovered ? "bg-blue-500" : "bg-gray-400",
                    "cursor-ew-resize group",
                  )}
                  style={{ left: `${position}%` }}
                  onMouseDown={(e) => handleColumnDragStart(e, column.index)}
                  onMouseEnter={() => setHoveredElement({ type: "column", index: column.index })}
                  onMouseLeave={() => setHoveredElement(null)}
                >
                  {/* Adjustment buttons */}
                  <div
                    className={cn(
                      "absolute left-0 -top-7 flex justify-center",
                      isHovered ? "opacity-100" : "opacity-0",
                      "group-hover:opacity-100 transition-opacity",
                    )}
                  >
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 w-5 p-0"
                            onClick={() => adjustColumnPosition(column.index, "right")}
                          >
                            <ArrowLeftRight className="h-3 w-3" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Adjust column position</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>

                  {/* Remove button */}
                  <div
                    className={cn(
                      "absolute left-0 -bottom-7 flex justify-center",
                      isHovered ? "opacity-100" : "opacity-0",
                      "group-hover:opacity-100 transition-opacity",
                    )}
                  >
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 w-5 p-0 text-red-500 hover:text-red-600 hover:bg-red-50"
                            onClick={() => onRemoveColumn(column.index)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Remove column</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>

                  {/* Position label */}
                  <div
                    className={cn(
                      "absolute -left-6 top-1 text-xs bg-white px-1 shadow-sm rounded border border-gray-200",
                      isHovered ? "opacity-100" : "opacity-0",
                      "group-hover:opacity-100 transition-opacity",
                    )}
                  >
                    {Math.round(column.position)} cm
                  </div>
                </div>
              </div>
            )
          })}

          {/* Base/bottom panel */}
          <div className="absolute bottom-0 left-0 right-0 h-2 bg-amber-700"></div>

          {/* Add division indicators when hovering */}
          {hoveredElement && (
            <div className="absolute inset-0 pointer-events-none">
              {hoveredElement.type === "shelf" && (
                <div className="absolute left-2 right-2 h-px bg-blue-300 opacity-50" style={{ top: "25%" }} />
              )}
              {hoveredElement.type === "column" && (
                <div className="absolute top-2 bottom-2 w-px bg-blue-300 opacity-50" style={{ left: "25%" }} />
              )}
            </div>
          )}
        </div>

        {/* Dimensions */}
        <div className="absolute bottom-0 left-0 right-0 flex justify-center text-xs text-blue-600">
          <span>{dimensions.width} cm</span>
        </div>
        <div className="absolute top-0 bottom-0 left-0 flex items-center">
          <div className="transform -rotate-90 text-xs text-blue-600">
            <span>{dimensions.height} cm</span>
          </div>
        </div>
      </div>
    </div>
  )
}
