"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useFurnitureStore } from "@/store/furniture-store"
import { calculateCompartmentLayout } from "@/utils/compartment-utils"
import { cn } from "@/lib/utils"
import { Plus } from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

interface Furniture2DCustomizerProps {
  furnitureType: string
  dimensions: {
    width: number
    height: number
    depth: number
  }
  columnCount: number
}

export function Furniture2DCustomizer({ furnitureType, dimensions, columnCount }: Furniture2DCustomizerProps) {
  const [compartments, setCompartments] = useState<{ id: number; width: number; position: number }[]>([])

  const columnPositions = useFurnitureStore((state) => state.columnPositions)
  const selectedCompartment = useFurnitureStore((state) => state.selectedCompartment)
  const selectedCompartments = useFurnitureStore((state) => state.selectedCompartments)
  const selectCompartment = useFurnitureStore((state) => state.selectCompartment)
  const toggleCompartmentSelection = useFurnitureStore((state) => state.toggleCompartmentSelection)
  const compartmentOptions = useFurnitureStore((state) => state.compartmentOptions)

  // Calculate compartment layout based on furniture dimensions and columns
  useEffect(() => {
    // Convert dimensions from cm to relative units for the 2D view
    const width = dimensions.width / 100
    const height = dimensions.height / 100
    const depth = dimensions.depth / 100

    const layout = calculateCompartmentLayout(width, height, depth, columnPositions)

    // Map the layout to compartments with IDs
    const mappedCompartments = layout.widths.map((width, index) => ({
      id: index,
      width: width * 100, // Convert back to cm for display
      position: layout.positions[index] * 100, // Convert back to cm for display
    }))

    setCompartments(mappedCompartments)
  }, [dimensions, columnPositions, columnCount])

  // Get compartment type for styling
  const getCompartmentType = (id: number) => {
    const config = compartmentOptions.find((comp) => comp.id === `compartment-${id}`)
    return config?.type || "empty"
  }

  // Get background color based on compartment type
  const getCompartmentColor = (id: number) => {
    const type = getCompartmentType(id)

    if (selectedCompartment === id || selectedCompartments.includes(id)) {
      return "bg-blue-100"
    }

    switch (type) {
      case "drawer":
        return "bg-blue-50"
      case "shelf":
        return "bg-green-50"
      case "column":
        return "bg-purple-50"
      default:
        return "bg-gray-50"
    }
  }

  // Handle compartment click
  const handleCompartmentClick = (id: number, e: React.MouseEvent) => {
    e.stopPropagation()

    if (e.ctrlKey || e.metaKey) {
      toggleCompartmentSelection(id)
    } else {
      selectCompartment(id)
    }
  }

  // Calculate the aspect ratio to maintain proportions
  const aspectRatio = dimensions.width / dimensions.height

  return (
    <div className="w-full border rounded-lg overflow-hidden bg-white">
      <div className="p-2 bg-gray-100 border-b flex justify-between items-center">
        <h3 className="text-sm font-medium">Front View</h3>
        <span className="text-xs text-gray-500">Click to select compartments</span>
      </div>

      <div
        className="relative w-full"
        style={{
          paddingBottom: `${(1 / aspectRatio) * 100}%`,
          maxHeight: "400px",
        }}
      >
        {/* Container with furniture proportions */}
        <div className="absolute inset-0 border-2 border-gray-300 m-4">
          {/* Render compartments */}
          {compartments.map((compartment) => {
            // Calculate relative width as percentage of total width
            const relativeWidth = (compartment.width / dimensions.width) * 100

            // Calculate relative position from center
            const centerOffset = compartment.position - dimensions.width / 2
            const relativePosition = 50 + (centerOffset / dimensions.width) * 100

            return (
              <div
                key={compartment.id}
                className={cn(
                  "absolute top-0 bottom-0 border border-gray-400 cursor-pointer transition-colors",
                  getCompartmentColor(compartment.id),
                )}
                style={{
                  width: `${relativeWidth}%`,
                  left: `${relativePosition - relativeWidth / 2}%`,
                }}
                onClick={(e) => handleCompartmentClick(compartment.id, e)}
              >
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div
                          className={cn(
                            "w-8 h-8 rounded-full flex items-center justify-center",
                            selectedCompartment === compartment.id || selectedCompartments.includes(compartment.id)
                              ? "bg-blue-200"
                              : "bg-gray-100",
                          )}
                        >
                          <Plus
                            className={cn(
                              "w-5 h-5",
                              selectedCompartment === compartment.id || selectedCompartments.includes(compartment.id)
                                ? "text-blue-600"
                                : "text-gray-400",
                            )}
                          />
                        </div>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Compartment {compartment.id + 1}</p>
                      <p className="text-xs text-gray-500">Type: {getCompartmentType(compartment.id)}</p>
                      <p className="text-xs text-gray-500">Width: {compartment.width.toFixed(1)} cm</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                {/* Compartment number */}
                <div className="absolute bottom-2 left-0 right-0 text-center">
                  <span className="text-xs font-medium bg-white px-1 rounded">{compartment.id + 1}</span>
                </div>
              </div>
            )
          })}

          {/* Base/bottom panel */}
          <div className="absolute bottom-0 left-0 right-0 h-2 bg-amber-700"></div>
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
