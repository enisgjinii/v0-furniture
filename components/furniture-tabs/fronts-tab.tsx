"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { DoorOpenIcon as Door } from "lucide-react"
import { useFurnitureStore } from "@/store/furniture-store"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

interface FrontConfig {
  id: string
  type: "none" | "single-door" | "double-door" | "sliding-door" | "fold-door"
  hingeType?: "standard" | "soft-close" | "push-to-open" | "tip-on"
  hingePosition?: "left" | "right" | "both"
  openingAngle?: number
}

interface FrontsTabProps {
  dimensions: { width: number; height: number; depth: number }
  shelfCount: number
  columnCount: number
  frontConfigs: FrontConfig[]
  onFrontConfigChange: (compartmentId: string, config: FrontConfig) => void
}

export function FrontsTab({ dimensions, shelfCount, columnCount, frontConfigs, onFrontConfigChange }: FrontsTabProps) {
  const [selectedCompartment, setSelectedCompartment] = useState<string | null>(null)
  const [showConfigDialog, setShowConfigDialog] = useState(false)

  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurniture = selectedFurnitureId ? roomFurniture.find((item) => item.id === selectedFurnitureId) : null
  const existingDividers = selectedFurniture?.configuration?.customDividers || []

  const safeFrontConfigs = frontConfigs || []

  const calculateCompartments = () => {
    console.log("[v0] Calculating compartments...")
    console.log("[v0] Selected furniture ID:", selectedFurnitureId)
    console.log("[v0] Room furniture count:", roomFurniture.length)
    console.log("[v0] Selected furniture:", selectedFurniture)
    console.log("[v0] Existing dividers:", existingDividers)
    console.log("[v0] Dimensions:", dimensions)

    const compartments = []

    const verticalDividers = existingDividers
      .filter((d) => d.type === "vertical")
      .sort((a, b) => a.position - b.position)

    const horizontalDividers = existingDividers
      .filter((d) => d.type === "horizontal")
      .sort((a, b) => a.position - b.position)

    console.log("[v0] Vertical dividers:", verticalDividers)
    console.log("[v0] Horizontal dividers:", horizontalDividers)

    const columnBoundaries = [
      0,
      ...verticalDividers.map((d) => {
        // If position is between 0 and 1, treat as percentage
        const position = d.position <= 1 ? d.position * dimensions.width : d.position
        console.log("[v0] Converting divider position:", d.position, "to:", position)
        return position
      }),
      dimensions.width,
    ]

    const rowBoundaries = [
      0,
      ...horizontalDividers.map((d) => {
        // If position is between 0 and 1, treat as percentage
        const position = d.position <= 1 ? d.position * dimensions.height : d.position
        return position
      }),
      dimensions.height,
    ]

    console.log("[v0] Column boundaries:", columnBoundaries)
    console.log("[v0] Row boundaries:", rowBoundaries)

    for (let rowIndex = 0; rowIndex < rowBoundaries.length - 1; rowIndex++) {
      for (let colIndex = 0; colIndex < columnBoundaries.length - 1; colIndex++) {
        const id = `compartment-${rowIndex}-${colIndex}`
        const x = columnBoundaries[colIndex]
        const y = rowBoundaries[rowIndex]
        const width = columnBoundaries[colIndex + 1] - x
        const height = rowBoundaries[rowIndex + 1] - y

        if (width < 5 || height < 5) {
          console.log("[v0] Skipping compartment with invalid dimensions:", { id, width, height })
          continue
        }

        compartments.push({
          id,
          row: rowIndex,
          col: colIndex,
          x,
          y,
          width,
          height,
          config: safeFrontConfigs.find((c) => c.id === id) || {
            id,
            type: "none" as const,
            hingeType: "standard",
            hingePosition: "left" as const,
            openingAngle: 110,
          },
        })
      }
    }

    console.log("[v0] Generated compartments:", compartments)
    return compartments
  }

  const compartments = calculateCompartments()
  const totalCompartments = compartments.length

  const handleCompartmentSelect = (compartmentId: string) => {
    setSelectedCompartment(compartmentId)
    setShowConfigDialog(true)
  }

  const handleFrontTypeChange = (compartmentId: string, type: FrontConfig["type"]) => {
    const baseConfig: FrontConfig = {
      id: compartmentId,
      type,
      hingeType: "standard",
      hingePosition: type === "double-door" ? "both" : "left",
      openingAngle: 110,
    }

    onFrontConfigChange(compartmentId, baseConfig)
  }

  const handleFrontConfigUpdate = (compartmentId: string, updates: Partial<FrontConfig>) => {
    const existing = safeFrontConfigs.find((c) => c.id === compartmentId)
    if (existing) {
      onFrontConfigChange(compartmentId, { ...existing, ...updates })
    }
  }

  const getFrontIcon = (type: FrontConfig["type"]) => {
    switch (type) {
      case "single-door":
        return <Door className="w-4 h-4" />
      case "double-door":
        return (
          <div className="flex">
            <Door className="w-3 h-4" />
            <Door className="w-3 h-4" />
          </div>
        )
      case "sliding-door":
        return (
          <div className="w-4 h-4 border-2 border-current rounded-sm relative">
            <div className="absolute inset-0 border border-current rounded-sm transform translate-x-0.5"></div>
          </div>
        )
      case "fold-door":
        return (
          <div className="w-4 h-4 border-2 border-current rounded-sm relative">
            <div className="absolute inset-y-0 left-1/2 w-0 border-l border-current"></div>
          </div>
        )
      default:
        return <div className="w-4 h-4 border border-dashed border-gray-400 rounded" />
    }
  }

  const getFrontColor = (type: FrontConfig["type"]) => {
    switch (type) {
      case "single-door":
        return "bg-blue-100 border-blue-300 text-blue-800"
      case "double-door":
        return "bg-green-100 border-green-300 text-green-800"
      case "sliding-door":
        return "bg-purple-100 border-purple-300 text-purple-800"
      case "fold-door":
        return "bg-orange-100 border-orange-300 text-orange-800"
      default:
        return "bg-gray-100 border-gray-300 text-gray-600"
    }
  }

  return (
    <div className="space-y-6">
      {/* Front Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Door className="w-5 h-5" />
            Front Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Configure doors and fronts for each compartment</span>
              <Badge variant="secondary">{totalCompartments} compartments</Badge>
            </div>

            <div
              className="relative border-2 border-gray-300 bg-gray-50"
              style={{ aspectRatio: `${dimensions.width}/${dimensions.height}` }}
            >
              {/* Furniture outline */}
              <svg
                className="absolute inset-0 w-full h-full"
                viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
                preserveAspectRatio="none"
              >
                {/* Draw existing dividers (read-only) */}
                {existingDividers.map((divider) => (
                  <line
                    key={divider.id}
                    x1={divider.type === "vertical" ? divider.position : 0}
                    y1={divider.type === "horizontal" ? divider.position : 0}
                    x2={divider.type === "vertical" ? divider.position : dimensions.width}
                    y2={divider.type === "horizontal" ? divider.position : dimensions.height}
                    stroke="#666"
                    strokeWidth="2"
                  />
                ))}

                {compartments.map((compartment) => {
                  const { config } = compartment

                  if (config.type === "none") {
                    return (
                      <g key={compartment.id}>
                        <rect
                          x={compartment.x}
                          y={compartment.y}
                          width={compartment.width}
                          height={compartment.height}
                          fill="transparent"
                          stroke="transparent"
                          strokeWidth="2"
                          className="cursor-pointer hover:fill-blue-100 hover:stroke-blue-300"
                          onClick={() => handleCompartmentSelect(compartment.id)}
                        />
                        {/* Empty compartment indicator */}
                        <circle
                          cx={compartment.x + compartment.width / 2}
                          cy={compartment.y + compartment.height / 2}
                          r="8"
                          fill="none"
                          stroke="#999"
                          strokeWidth="1"
                          strokeDasharray="2,2"
                          className="pointer-events-none"
                        />
                        <text
                          x={compartment.x + compartment.width / 2}
                          y={compartment.y + compartment.height / 2}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fontSize="12"
                          fill="#666"
                          className="pointer-events-none"
                        >
                          +
                        </text>
                      </g>
                    )
                  }

                  // Render doors with handles
                  return (
                    <g key={compartment.id}>
                      {/* Clickable area */}
                      <rect
                        x={compartment.x}
                        y={compartment.y}
                        width={compartment.width}
                        height={compartment.height}
                        fill="transparent"
                        stroke="transparent"
                        strokeWidth="2"
                        className="cursor-pointer hover:fill-blue-100 hover:stroke-blue-300"
                        onClick={() => handleCompartmentSelect(compartment.id)}
                      />

                      {config.type === "single-door" && (
                        <>
                          {/* Single door panel */}
                          <rect
                            x={compartment.x + 2}
                            y={compartment.y + 2}
                            width={compartment.width - 4}
                            height={compartment.height - 4}
                            fill="white"
                            stroke="#333"
                            strokeWidth="1"
                            className="pointer-events-none"
                          />
                          {/* Door handle - positioned on the right side */}
                          <rect
                            x={compartment.x + compartment.width - 12}
                            y={compartment.y + compartment.height / 2 - 15}
                            width="3"
                            height="30"
                            fill="#666"
                            className="pointer-events-none"
                          />
                        </>
                      )}

                      {config.type === "double-door" && (
                        <>
                          {/* Left door panel */}
                          <rect
                            x={compartment.x + 2}
                            y={compartment.y + 2}
                            width={compartment.width / 2 - 3}
                            height={compartment.height - 4}
                            fill="white"
                            stroke="#333"
                            strokeWidth="1"
                            className="pointer-events-none"
                          />
                          {/* Right door panel */}
                          <rect
                            x={compartment.x + compartment.width / 2 + 1}
                            y={compartment.y + 2}
                            width={compartment.width / 2 - 3}
                            height={compartment.height - 4}
                            fill="white"
                            stroke="#333"
                            strokeWidth="1"
                            className="pointer-events-none"
                          />
                          {/* Left door handle */}
                          <rect
                            x={compartment.x + compartment.width / 2 - 8}
                            y={compartment.y + compartment.height / 2 - 15}
                            width="3"
                            height="30"
                            fill="#666"
                            className="pointer-events-none"
                          />
                          {/* Right door handle */}
                          <rect
                            x={compartment.x + compartment.width / 2 + 5}
                            y={compartment.y + compartment.height / 2 - 15}
                            width="3"
                            height="30"
                            fill="#666"
                            className="pointer-events-none"
                          />
                        </>
                      )}

                      {config.type === "sliding-door" && (
                        <>
                          {/* Sliding door panel */}
                          <rect
                            x={compartment.x + 2}
                            y={compartment.y + 2}
                            width={compartment.width - 4}
                            height={compartment.height - 4}
                            fill="white"
                            stroke="#333"
                            strokeWidth="1"
                            className="pointer-events-none"
                          />
                          {/* Sliding door track indicator */}
                          <line
                            x1={compartment.x + 2}
                            y1={compartment.y + 2}
                            x2={compartment.x + compartment.width - 2}
                            y2={compartment.y + 2}
                            stroke="#999"
                            strokeWidth="2"
                            className="pointer-events-none"
                          />
                          {/* Sliding door handle - on the right edge */}
                          <rect
                            x={compartment.x + compartment.width - 8}
                            y={compartment.y + compartment.height / 2 - 15}
                            width="3"
                            height="30"
                            fill="#666"
                            className="pointer-events-none"
                          />
                        </>
                      )}
                    </g>
                  )
                })}

                <rect
                  x="0"
                  y={dimensions.height - 8}
                  width={dimensions.width}
                  height="8"
                  fill="#8B4513"
                  className="pointer-events-none"
                />
              </svg>

              {/* Dimensions display */}
              <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs text-blue-600 font-medium">
                {dimensions.width} cm
              </div>
              <div className="absolute left-0 top-1/2 transform -translate-y-1/2 -rotate-90 text-xs text-blue-600 font-medium">
                {dimensions.height} cm
              </div>
            </div>

            <div className="text-xs text-gray-500 text-center">
              Click on compartments to configure door types. Structure is defined in the Corpus section.
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Selected Compartment Configuration Dialog */}
      <Dialog open={showConfigDialog} onOpenChange={setShowConfigDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Configure Front</DialogTitle>
            <DialogDescription>
              Choose door type and configuration for compartment {selectedCompartment?.split("-").slice(1).join(",")}
            </DialogDescription>
          </DialogHeader>

          {selectedCompartment && (
            <div className="space-y-4">
              {(() => {
                const config = compartments.find((c) => c.id === selectedCompartment)?.config
                if (!config) return null

                return (
                  <>
                    <div>
                      <Label className="text-sm font-medium mb-3 block">Door Type</Label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => handleFrontTypeChange(selectedCompartment, "none")}
                          className={`p-3 border-2 rounded-lg text-left transition-colors ${
                            config.type === "none"
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <div className="w-6 h-6 border border-dashed border-gray-400 rounded" />
                            <span className="font-medium text-sm">No Front</span>
                          </div>
                          <p className="text-xs text-gray-500">Open compartment</p>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleFrontTypeChange(selectedCompartment, "single-door")}
                          className={`p-3 border-2 rounded-lg text-left transition-colors ${
                            config.type === "single-door"
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <Door className="w-6 h-6" />
                            <span className="font-medium text-sm">Single Door</span>
                          </div>
                          <p className="text-xs text-gray-500">Left or right hinged</p>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleFrontTypeChange(selectedCompartment, "double-door")}
                          className={`p-3 border-2 rounded-lg text-left transition-colors ${
                            config.type === "double-door"
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <div className="flex">
                              <Door className="w-5 h-6" />
                              <Door className="w-5 h-6" />
                            </div>
                            <span className="font-medium text-sm">Double Door</span>
                          </div>
                          <p className="text-xs text-gray-500">Two doors, center opening</p>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleFrontTypeChange(selectedCompartment, "sliding-door")}
                          className={`p-3 border-2 rounded-lg text-left transition-colors ${
                            config.type === "sliding-door"
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <div className="w-6 h-6 border-2 border-current rounded-sm relative">
                              <div className="absolute inset-0 border border-current rounded-sm transform translate-x-0.5"></div>
                            </div>
                            <span className="font-medium text-sm">Sliding Door</span>
                          </div>
                          <p className="text-xs text-gray-500">Space-saving slide</p>
                        </button>
                      </div>
                    </div>

                    {config.type !== "none" && (
                      <>
                        <Separator />

                        {config.type === "single-door" && (
                          <div>
                            <Label className="text-sm font-medium mb-3 block">Door Opening Direction</Label>
                            <div className="grid grid-cols-2 gap-3">
                              <button
                                type="button"
                                onClick={() => handleFrontConfigUpdate(selectedCompartment, { hingePosition: "left" })}
                                className={`p-3 border-2 rounded-lg text-center transition-colors ${
                                  config.hingePosition === "left"
                                    ? "border-blue-500 bg-blue-50"
                                    : "border-gray-200 hover:border-gray-300"
                                }`}
                              >
                                <div className="flex justify-center mb-1">
                                  <div className="w-8 h-6 border-2 border-current rounded-sm relative">
                                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-current rounded-l-sm"></div>
                                  </div>
                                </div>
                                <span className="text-sm font-medium">Left Hinge</span>
                                <p className="text-xs text-gray-500">Opens to the right</p>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleFrontConfigUpdate(selectedCompartment, { hingePosition: "right" })}
                                className={`p-3 border-2 rounded-lg text-center transition-colors ${
                                  config.hingePosition === "right"
                                    ? "border-blue-500 bg-blue-50"
                                    : "border-gray-200 hover:border-gray-300"
                                }`}
                              >
                                <div className="flex justify-center mb-1">
                                  <div className="w-8 h-6 border-2 border-current rounded-sm relative">
                                    <div className="absolute right-0 top-0 bottom-0 w-1 bg-current rounded-r-sm"></div>
                                  </div>
                                </div>
                                <span className="text-sm font-medium">Right Hinge</span>
                                <p className="text-xs text-gray-500">Opens to the left</p>
                              </button>
                            </div>
                          </div>
                        )}

                        <div>
                          <Label className="text-sm font-medium mb-2 block">Hinge Type</Label>
                          <Select
                            value={config.hingeType}
                            onValueChange={(value) =>
                              handleFrontConfigUpdate(selectedCompartment, {
                                hingeType: value as FrontConfig["hingeType"],
                              })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="standard">Standard Hinge</SelectItem>
                              <SelectItem value="soft-close">Soft Close</SelectItem>
                              <SelectItem value="push-to-open">Push to Open</SelectItem>
                              <SelectItem value="tip-on">Tip-On (Touch)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {config.type !== "sliding-door" && (
                          <div>
                            <Label className="text-sm font-medium mb-2 block">Hinge Position</Label>
                            <Select
                              value={config.hingePosition}
                              onValueChange={(value) =>
                                handleFrontConfigUpdate(selectedCompartment, {
                                  hingePosition: value as FrontConfig["hingePosition"],
                                })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="left">Left Side</SelectItem>
                                <SelectItem value="right">Right Side</SelectItem>
                                {config.type === "double-door" && <SelectItem value="both">Both Sides</SelectItem>}
                              </SelectContent>
                            </Select>
                          </div>
                        )}

                        {config.type !== "sliding-door" && (
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <Label className="text-sm font-medium">Opening Angle</Label>
                              <Badge variant="secondary">{config.openingAngle || 110}°</Badge>
                            </div>
                            <Slider
                              value={[config.openingAngle || 110]}
                              onValueChange={(value) =>
                                handleFrontConfigUpdate(selectedCompartment, { openingAngle: value[0] })
                              }
                              min={90}
                              max={180}
                              step={5}
                              className="w-full"
                            />
                            <div className="flex justify-between text-xs text-gray-500 mt-1">
                              <span>90°</span>
                              <span>135°</span>
                              <span>180°</span>
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    <Separator />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleFrontTypeChange(selectedCompartment, "none")}
                      >
                        Remove Front
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          compartments.forEach((comp) => {
                            onFrontConfigChange(comp.id, { ...config, id: comp.id })
                          })
                        }}
                      >
                        Apply to All
                      </Button>
                    </div>
                  </>
                )
              })()}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Front Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Front Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">No Front:</span>
                <Badge variant="outline">{compartments.filter((c) => c.config.type === "none").length}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Single Door:</span>
                <Badge variant="outline">{compartments.filter((c) => c.config.type === "single-door").length}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Double Door:</span>
                <Badge variant="outline">{compartments.filter((c) => c.config.type === "double-door").length}</Badge>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Sliding:</span>
                <Badge variant="outline">{compartments.filter((c) => c.config.type === "sliding-door").length}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Soft Close:</span>
                <Badge variant="outline">
                  {compartments.filter((c) => c.config.hingeType === "soft-close").length}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Push-to-Open:</span>
                <Badge variant="outline">
                  {compartments.filter((c) => c.config.hingeType === "push-to-open").length}
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
