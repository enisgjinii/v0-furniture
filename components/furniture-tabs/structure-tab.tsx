"use client"
import { useState, useCallback, useRef } from "react"
import type React from "react"

import { Button } from "@/components/ui/button"
import { useFurnitureStore } from "@/store/furniture-store"
import { cn } from "@/lib/utils"
import { Info, RotateCcw, Plus } from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import type { BaseType } from "./base-tab"

interface StructureTabProps {
  furnitureType: string
  shelfCount: number
  setShelfCount: (count: number) => void
  columnCount: number
  setColumnCount: (count: number) => void
  hasMountingStrip: boolean
  setHasMountingStrip: (hasMountingStrip: boolean) => void
  dimensions: {
    width: number
    height: number
    depth: number
  }
  baseType?: BaseType
  setBaseType?: (type: BaseType) => void
  baseConfig?: {
    type: BaseType
    height: number
  }
  bevelConfig?: {
    bevel: "without" | "left" | "right" | "back"
    leftSideHeight?: number
    rightSideHeight?: number
  }
}

interface Compartment {
  id: string
  x: number // 0-1 relative position
  y: number // 0-1 relative position
  width: number // 0-1 relative width
  height: number // 0-1 relative height
  canDivideHorizontally: boolean
  canDivideVertically: boolean
}

interface Division {
  id: string
  type: "horizontal" | "vertical"
  x: number // 0-1 absolute position from left
  y: number // 0-1 absolute position from top
  width: number // 0-1 width (for horizontal lines)
  height: number // 0-1 height (for vertical lines)
  absolutePosition: number // position in cm
}

export function StructureTab({
  furnitureType,
  shelfCount,
  setShelfCount,
  columnCount,
  setColumnCount,
  hasMountingStrip,
  setHasMountingStrip,
  dimensions,
  baseType = "standard",
  setBaseType,
  baseConfig,
  bevelConfig,
}: StructureTabProps) {
  const [compartments, setCompartments] = useState<Compartment[]>([
    {
      id: "root",
      x: 0,
      y: 0,
      width: 1,
      height: 1,
      canDivideHorizontally: true,
      canDivideVertically: true,
    },
  ])
  const [divisions, setDivisions] = useState<Division[]>([])
  const [selectedCompartmentId, setSelectedCompartmentId] = useState<string | null>(null)
  const [showDivisionOptions, setShowDivisionOptions] = useState(false)
  const [draggedDivisionId, setDraggedDivisionId] = useState<string | null>(null)
  const [hoveredDivisionId, setHoveredDivisionId] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const selectedCompartment = useFurnitureStore((state) => state.selectedCompartment)
  const selectedCompartments = useFurnitureStore((state) => state.selectedCompartments)

  // Calculate aspect ratio and container dimensions
  const aspectRatio = dimensions.width / dimensions.height
  const containerHeight = 400
  const containerWidth = containerHeight * aspectRatio

  // Safety checks for selectedCompartments access
  const safeSelectedCompartments = selectedCompartments || []
  const safeSelectedCompartment = selectedCompartment

  // Handle compartment click
  const handleCompartmentClick = useCallback((compartmentId: string) => {
    setSelectedCompartmentId(compartmentId)
    setShowDivisionOptions(true)
  }, [])

  // Handle division drag
  const handleDivisionMouseDown = useCallback(
    (e: React.MouseEvent, divisionId: string) => {
      e.preventDefault()
      e.stopPropagation()
      setDraggedDivisionId(divisionId)

      const handleMouseMove = (moveEvent: MouseEvent) => {
        if (!containerRef.current) return

        const containerRect = containerRef.current.getBoundingClientRect()
        const division = divisions.find((d) => d.id === divisionId)
        if (!division) return

        let newPosition: number
        let newAbsolutePosition: number

        if (division.type === "horizontal") {
          // Horizontal line - moves vertically
          const relativeY = (moveEvent.clientY - containerRect.top) / containerRect.height
          newPosition = Math.max(0.05, Math.min(0.95, relativeY))
          newAbsolutePosition = newPosition * dimensions.height
        } else {
          // Vertical line - moves horizontally
          const relativeX = (moveEvent.clientX - containerRect.left) / containerRect.width
          newPosition = Math.max(0.05, Math.min(0.95, relativeX))
          newAbsolutePosition = newPosition * dimensions.width
        }

        setDivisions((prev) =>
          prev.map((d) => {
            if (d.id === divisionId) {
              if (d.type === "horizontal") {
                return { ...d, y: newPosition, absolutePosition: newAbsolutePosition }
              } else {
                return { ...d, x: newPosition, absolutePosition: newAbsolutePosition }
              }
            }
            return d
          }),
        )

        // Recalculate compartments based on new division positions
        recalculateCompartments()
      }

      const handleMouseUp = () => {
        setDraggedDivisionId(null)
        document.removeEventListener("mousemove", handleMouseMove)
        document.removeEventListener("mouseup", handleMouseUp)
      }

      document.addEventListener("mousemove", handleMouseMove)
      document.addEventListener("mouseup", handleMouseUp)
    },
    [divisions, dimensions],
  )

  // Recalculate compartments based on division positions
  const recalculateCompartments = useCallback(() => {
    const horizontalDivisions = divisions.filter((d) => d.type === "horizontal").sort((a, b) => a.y - b.y)
    const verticalDivisions = divisions.filter((d) => d.type === "vertical").sort((a, b) => a.x - b.x)

    const newCompartments: Compartment[] = []

    // Create grid of compartments based on divisions
    const yPositions = [0, ...horizontalDivisions.map((d) => d.y), 1]
    const xPositions = [0, ...verticalDivisions.map((d) => d.x), 1]

    for (let i = 0; i < yPositions.length - 1; i++) {
      for (let j = 0; j < xPositions.length - 1; j++) {
        const x = xPositions[j]
        const y = yPositions[i]
        const width = xPositions[j + 1] - xPositions[j]
        const height = yPositions[i + 1] - yPositions[i]

        newCompartments.push({
          id: `compartment-${i}-${j}-${Date.now()}`,
          x,
          y,
          width,
          height,
          canDivideHorizontally: height > 0.15,
          canDivideVertically: width > 0.15,
        })
      }
    }

    setCompartments(newCompartments)
  }, [divisions])

  // Add division to a compartment
  const addDivision = useCallback(
    (compartmentId: string, type: "horizontal" | "vertical") => {
      const compartment = compartments.find((c) => c.id === compartmentId)
      if (!compartment) return

      // Check if division is possible
      if (type === "horizontal" && !compartment.canDivideHorizontally) return
      if (type === "vertical" && !compartment.canDivideVertically) return

      const newDivisionId = `${type}-${Date.now()}`

      let newDivision: Division

      if (type === "horizontal") {
        // Add horizontal shelf in the middle of the compartment
        const divisionY = compartment.y + compartment.height * 0.5
        newDivision = {
          id: newDivisionId,
          type,
          x: compartment.x,
          y: divisionY,
          width: compartment.width,
          height: 0,
          absolutePosition: divisionY * dimensions.height,
        }
        setShelfCount(shelfCount + 1)
      } else {
        // Add vertical divider in the middle of the compartment
        const divisionX = compartment.x + compartment.width * 0.5
        newDivision = {
          id: newDivisionId,
          type,
          x: divisionX,
          y: compartment.y,
          width: 0,
          height: compartment.height,
          absolutePosition: divisionX * dimensions.width,
        }
        setColumnCount(columnCount + 1)
      }

      // Update state
      setDivisions((prev) => [...prev, newDivision])
      setSelectedCompartmentId(null)
      setShowDivisionOptions(false)

      // Recalculate compartments
      setTimeout(recalculateCompartments, 0)
    },
    [compartments, shelfCount, columnCount, setShelfCount, setColumnCount, dimensions, recalculateCompartments],
  )

  // Reset all divisions
  const resetDivisions = useCallback(() => {
    setCompartments([
      {
        id: "root",
        x: 0,
        y: 0,
        width: 1,
        height: 1,
        canDivideHorizontally: true,
        canDivideVertically: true,
      },
    ])
    setDivisions([])
    setSelectedCompartmentId(null)
    setShowDivisionOptions(false)
    setShelfCount(0)
    setColumnCount(0)
  }, [setShelfCount, setColumnCount])

  // Cancel division selection
  const cancelDivision = useCallback(() => {
    setSelectedCompartmentId(null)
    setShowDivisionOptions(false)
  }, [])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-medium">Structure Editor</h3>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="h-4 w-4 text-gray-400" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs">Click compartments to divide them, then drag lines to adjust positions</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={resetDivisions}
            className="flex items-center gap-1 bg-transparent"
          >
            <RotateCcw className="h-3 w-3" />
            <span className="text-xs">Reset</span>
          </Button>
        </div>
      </div>

      {/* Shelf Mounting Strip - available for bookshelves and cabinets */}
      {/* {["bookshelf", "cabinet"].includes(furnitureType) && (
        <div className="flex items-center justify-between mt-2 md:mt-4">
          <div className="flex flex-col pr-4">
            <Label htmlFor="has-mounting-strip" className="text-sm font-medium mb-0.5 md:mb-1">
              Shelf Mounting Strip
            </Label>
            <span className="text-xs text-gray-500 max-w-[200px] md:max-w-none">Add strip with mounting holes for adjustable shelves</span>
          </div>
          <Switch id="has-mounting-strip" checked={hasMountingStrip} onCheckedChange={setHasMountingStrip} />
        </div>
      )} */}

      {/* 2D Furniture Visualizer */}
      <div className="border rounded-lg overflow-hidden bg-white">
        <div className="p-3 bg-gray-50 border-b">
          <div className="flex justify-between items-center text-sm">
            <span>
              <strong>Compartments:</strong> {compartments.length}
            </span>
            <span className="text-gray-500">
              {dimensions.width}cm × {dimensions.height}cm
            </span>
          </div>
        </div>

        <div className="p-4">
          <div
            ref={containerRef}
            className="relative mx-auto bg-amber-50 select-none overflow-hidden"
            style={{
              width: `${Math.min(containerWidth, 600)}px`,
              height: `${Math.min(containerHeight, 400)}px`,
              aspectRatio: aspectRatio,
              clipPath: (() => {
                const hasBevel = bevelConfig && bevelConfig.bevel !== "without"
                const leftHeight = bevelConfig?.leftSideHeight || dimensions.height
                const rightHeight = bevelConfig?.rightSideHeight || dimensions.height
                const fullHeight = dimensions.height

                if (hasBevel && bevelConfig.bevel === "left") {
                  const bevelStartPercent = ((fullHeight - leftHeight) / fullHeight) * 100
                  return `polygon(0 ${bevelStartPercent}%, 0 100%, 100% 100%, 100% 0, 0 0)`
                } else if (hasBevel && bevelConfig.bevel === "right") {
                  const bevelStartPercent = ((fullHeight - rightHeight) / fullHeight) * 100
                  return `polygon(0 0, 0 100%, 100% 100%, 100% ${bevelStartPercent}%, 100% 0)`
                }
                return "none"
              })(),
            }}
          >
            {/* Furniture outline with bevel support */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 1 }}>
              {/* Calculate bevel dimensions */}
              {(() => {
                const hasBevel = bevelConfig && bevelConfig.bevel !== "without"
                const leftHeight = bevelConfig?.leftSideHeight || dimensions.height
                const rightHeight = bevelConfig?.rightSideHeight || dimensions.height
                const fullHeight = dimensions.height

                // Convert to percentages for SVG
                const leftHeightPercent = (leftHeight / fullHeight) * 100
                const rightHeightPercent = (rightHeight / fullHeight) * 100

                // Base height in percentage
                const baseHeight = baseConfig?.height || 0
                const baseHeightPercent = (baseHeight / fullHeight) * 100

                if (hasBevel && (bevelConfig.bevel === "left" || bevelConfig.bevel === "right")) {
                  // Draw beveled outline
                  const points =
                    bevelConfig.bevel === "left"
                      ? `0,${100 - leftHeightPercent} 0,100 100,100 100,0 0,0` // Left bevel
                      : `0,0 0,100 100,100 100,${100 - rightHeightPercent} 100,0` // Right bevel

                  return (
                    <>
                      <polyline
                        points={points}
                        fill="none"
                        stroke="#92400e"
                        strokeWidth="4"
                        vectorEffect="non-scaling-stroke"
                      />
                      {/* Plinth base if present */}
                      {baseHeightPercent > 0 && (
                        <rect
                          x="0"
                          y={`${100 - baseHeightPercent}%`}
                          width="100%"
                          height={`${baseHeightPercent}%`}
                          fill="#d97706"
                          stroke="#92400e"
                          strokeWidth="2"
                        />
                      )}
                    </>
                  )
                } else {
                  // Draw regular rectangle outline
                  return (
                    <>
                      <rect
                        x="0"
                        y="0"
                        width="100%"
                        height="100%"
                        fill="none"
                        stroke="#92400e"
                        strokeWidth="4"
                        vectorEffect="non-scaling-stroke"
                      />
                      {/* Plinth base if present */}
                      {baseHeightPercent > 0 && (
                        <rect
                          x="0"
                          y={`${100 - baseHeightPercent}%`}
                          width="100%"
                          height={`${baseHeightPercent}%`}
                          fill="#d97706"
                          stroke="#92400e"
                          strokeWidth="2"
                        />
                      )}
                    </>
                  )
                }
              })()}
            </svg>

            {/* Compartments */}
            {compartments.map((compartment) => {
              const isSelected = selectedCompartmentId === compartment.id
              const canDivide = compartment.canDivideHorizontally || compartment.canDivideVertically

              return (
                <div
                  key={compartment.id}
                  className={cn(
                    "absolute border border-gray-300 cursor-pointer transition-all",
                    isSelected
                      ? "bg-blue-100 border-blue-400 border-2"
                      : canDivide
                        ? "hover:bg-gray-100 hover:border-gray-400"
                        : "cursor-not-allowed opacity-50",
                  )}
                  style={{
                    left: `${compartment.x * 100}%`,
                    top: `${compartment.y * 100}%`,
                    width: `${compartment.width * 100}%`,
                    height: `${compartment.height * 100}%`,
                  }}
                  onClick={() => canDivide && handleCompartmentClick(compartment.id)}
                >
                  {/* Plus icon for dividable compartments */}
                  {canDivide && !isSelected && (
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                      <div className="w-8 h-8 bg-white rounded-full shadow-md flex items-center justify-center border">
                        <Plus className="h-4 w-4 text-gray-600" />
                      </div>
                    </div>
                  )}

                  {/* Selection indicator */}
                  {isSelected && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-xs bg-blue-500 text-white px-2 py-1 rounded">Click to divide</div>
                    </div>
                  )}
                </div>
              )
            })}

            {/* Division lines */}
            {divisions.map((division) => {
              const isHovered = hoveredDivisionId === division.id
              const isDragged = draggedDivisionId === division.id
              const isActive = isHovered || isDragged

              if (division.type === "horizontal") {
                return (
                  <div
                    key={division.id}
                    className={cn(
                      "absolute h-1 cursor-ns-resize group z-10",
                      isActive ? "bg-blue-500" : "bg-amber-700",
                      "hover:bg-blue-500 transition-colors",
                    )}
                    style={{
                      left: `${division.x * 100}%`,
                      top: `${division.y * 100}%`,
                      width: `${division.width * 100}%`,
                    }}
                    onMouseDown={(e) => handleDivisionMouseDown(e, division.id)}
                    onMouseEnter={() => setHoveredDivisionId(division.id)}
                    onMouseLeave={() => setHoveredDivisionId(null)}
                  >
                    {/* Position label */}
                    <div
                      className={cn(
                        "absolute left-2 -top-5 text-xs bg-white px-1 shadow-sm rounded border",
                        isActive ? "opacity-100" : "opacity-0",
                        "group-hover:opacity-100 transition-opacity",
                      )}
                    >
                      {Math.round(division.absolutePosition)}cm
                    </div>
                  </div>
                )
              } else {
                return (
                  <div
                    key={division.id}
                    className={cn(
                      "absolute w-1 cursor-ew-resize group z-10",
                      isActive ? "bg-blue-500" : "bg-amber-700",
                      "hover:bg-blue-500 transition-colors",
                    )}
                    style={{
                      left: `${division.x * 100}%`,
                      top: `${division.y * 100}%`,
                      height: `${division.height * 100}%`,
                    }}
                    onMouseDown={(e) => handleDivisionMouseDown(e, division.id)}
                    onMouseEnter={() => setHoveredDivisionId(division.id)}
                    onMouseLeave={() => setHoveredDivisionId(null)}
                  >
                    {/* Position label */}
                    <div
                      className={cn(
                        "absolute -left-6 top-2 text-xs bg-white px-1 shadow-sm rounded border",
                        isActive ? "opacity-100" : "opacity-0",
                        "group-hover:opacity-100 transition-opacity",
                      )}
                    >
                      {Math.round(division.absolutePosition)}cm
                    </div>
                  </div>
                )
              }
            })}
          </div>
        </div>

        {/* Instructions */}
        <div className="p-3 bg-gray-50 border-t text-xs text-gray-600">
          <p>
            <strong>Instructions:</strong> Click compartments to divide them. Drag the brown lines to adjust shelf and
            divider positions. The 3D view is for preview only.
          </p>
        </div>
      </div>

      {/* Division Options Modal */}
      {showDivisionOptions && selectedCompartmentId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 shadow-xl max-w-sm w-full mx-4">
            <h4 className="text-lg font-medium mb-4">Divide Compartment</h4>
            <p className="text-sm text-gray-600 mb-4">How would you like to divide this compartment?</p>

            <div className="space-y-3">
              {compartments.find((c) => c.id === selectedCompartmentId)?.canDivideHorizontally && (
                <Button
                  onClick={() => addDivision(selectedCompartmentId, "horizontal")}
                  className="w-full flex items-center gap-2"
                  variant="outline"
                >
                  <div className="w-6 h-6 border border-gray-400 relative">
                    <div className="absolute top-1/2 left-0 right-0 h-px bg-gray-400 transform -translate-y-1/2"></div>
                  </div>
                  Add Shelf (Horizontal Division)
                </Button>
              )}

              {compartments.find((c) => c.id === selectedCompartmentId)?.canDivideVertically && (
                <Button
                  onClick={() => addDivision(selectedCompartmentId, "vertical")}
                  className="w-full flex items-center gap-2"
                  variant="outline"
                >
                  <div className="w-6 h-6 border border-gray-400 relative">
                    <div className="absolute top-0 bottom-0 left-1/2 w-px bg-gray-400 transform -translate-x-1/2"></div>
                  </div>
                  Add Divider (Vertical Division)
                </Button>
              )}
            </div>

            <div className="flex gap-2 mt-4">
              <Button onClick={cancelDivision} variant="outline" className="flex-1 bg-transparent">
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Current Structure Summary */}
      <div className="bg-gray-50 p-4 rounded-md">
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <span className="font-medium">Shelves:</span>
            <span className="ml-2">{shelfCount}</span>
          </div>
          <div>
            <span className="font-medium">Dividers:</span>
            <span className="ml-2">{columnCount}</span>
          </div>
          <div>
            <span className="font-medium">Compartments:</span>
            <span className="ml-2">{compartments.length}</span>
          </div>
        </div>
      </div>

      {/* Selection Status */}
      {(safeSelectedCompartment !== null || safeSelectedCompartments.length > 0) && (
        <div className="text-xs text-gray-500 p-3 bg-blue-50 rounded-md">
          {safeSelectedCompartment !== null ? (
            <p>
              <strong>Selected:</strong> Compartment {safeSelectedCompartment + 1}
            </p>
          ) : safeSelectedCompartments.length > 0 ? (
            <p>
              <strong>Selected:</strong> {safeSelectedCompartments.length} compartments
            </p>
          ) : null}
        </div>
      )}
    </div>
  )
}
