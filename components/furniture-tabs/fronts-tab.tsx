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
import { Furniture2DStandardLayout } from "@/components/furniture-2d-base"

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

    // Group dividers by compartmentId
    const dividersByCompartment = existingDividers.reduce(
      (acc, divider) => {
        if (!acc[divider.compartmentId]) {
          acc[divider.compartmentId] = []
        }
        acc[divider.compartmentId].push(divider)
        return acc
      },
      {} as Record<string, typeof existingDividers>,
    )

    // Initialize with root compartment
    const compartments: Record<string, any> = {
      root: {
        id: "root",
        x: 0,
        y: 0,
        width: dimensions.width,
        height: dimensions.height,
        level: 0,
        children: [],
        dividers: [],
      },
    }

    // Recursive function to rebuild compartments (same logic as Furniture2DStructureVisualizer)
    const rebuildCompartment = (compartmentId: string, compartment: any) => {
      const compartmentDividers = dividersByCompartment[compartmentId] || []

      if (compartmentDividers.length > 0) {
        // Handle single divider per compartment
        const divider = compartmentDividers[0]
        const child1Id = `${compartmentId}-1`
        const child2Id = `${compartmentId}-2`

        let child1: any, child2: any

        if (divider.type === "horizontal") {
          const splitY = compartment.y + compartment.height * divider.position

          child1 = {
            id: child1Id,
            x: compartment.x,
            y: compartment.y,
            width: compartment.width,
            height: compartment.height * divider.position,
            level: compartment.level + 1,
            children: [],
            dividers: [],
          }

          child2 = {
            id: child2Id,
            x: compartment.x,
            y: splitY,
            width: compartment.width,
            height: compartment.height * (1 - divider.position),
            level: compartment.level + 1,
            children: [],
            dividers: [],
          }
        } else {
          const splitX = compartment.x + compartment.width * divider.position

          child1 = {
            id: child1Id,
            x: compartment.x,
            y: compartment.y,
            width: compartment.width * divider.position,
            height: compartment.height,
            level: compartment.level + 1,
            children: [],
            dividers: [],
          }

          child2 = {
            id: child2Id,
            x: splitX,
            y: compartment.y,
            width: compartment.width * (1 - divider.position),
            height: compartment.height,
            level: compartment.level + 1,
            children: [],
            dividers: [],
          }
        }

        // Update parent compartment
        compartments[compartmentId] = {
          ...compartment,
          dividers: compartmentDividers,
          children: [child1Id, child2Id],
        }

        // Add child compartments
        compartments[child1Id] = child1
        compartments[child2Id] = child2

        // Recursively process children
        rebuildCompartment(child1Id, child1)
        rebuildCompartment(child2Id, child2)
      }
    }

    rebuildCompartment("root", compartments.root)

    // Return only leaf compartments (compartments without children) with proper config mapping
    const leafCompartments = Object.values(compartments)
      .filter((comp: any) => comp.children.length === 0)
      .map((comp: any) => ({
        ...comp,
        config: safeFrontConfigs.find((c) => c.id === comp.id) || {
          id: comp.id,
          type: "none" as const,
          hingeType: "standard",
          hingePosition: "left" as const,
          openingAngle: 110,
        },
      }))

    console.log("[v0] Generated compartments:", leafCompartments)
    return leafCompartments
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

  const renderCompartments = () => {
    return (
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 160 400" preserveAspectRatio="none">
        {existingDividers.map((divider) => {
          // Calculate the actual compartment bounds that this divider applies to
          const findCompartmentBounds = (compartmentId: string) => {
            if (compartmentId === "root") {
              return { x: 0, y: 0, width: dimensions.width, height: dimensions.height }
            }

            // Parse the compartment ID to understand the hierarchy
            const parts = compartmentId.split("-")
            const currentBounds = { x: 0, y: 0, width: dimensions.width, height: dimensions.height }

            // Traverse the hierarchy to find the correct bounds
            for (let i = 1; i < parts.length; i++) {
              const currentPath = parts.slice(0, i + 1).join("-")
              const relevantDivider = existingDividers.find((d) => d.compartmentId === parts.slice(0, i).join("-"))

              if (relevantDivider) {
                if (relevantDivider.type === "vertical") {
                  if (parts[i] === "1") {
                    // Left side
                    currentBounds.width = currentBounds.width * relevantDivider.position
                  } else {
                    // Right side
                    const leftWidth = currentBounds.width * relevantDivider.position
                    currentBounds.x += leftWidth
                    currentBounds.width = currentBounds.width - leftWidth
                  }
                } else {
                  // Horizontal divider
                  if (parts[i] === "1") {
                    // Top side
                    currentBounds.height = currentBounds.height * relevantDivider.position
                  } else {
                    // Bottom side
                    const topHeight = currentBounds.height * relevantDivider.position
                    currentBounds.y += topHeight
                    currentBounds.height = currentBounds.height - topHeight
                  }
                }
              }
            }

            return currentBounds
          }

          const compartmentBounds = findCompartmentBounds(divider.compartmentId)

          // Scale to SVG coordinates
          const scaledX = (compartmentBounds.x / dimensions.width) * 160
          const scaledY = (compartmentBounds.y / dimensions.height) * 400
          const scaledWidth = (compartmentBounds.width / dimensions.width) * 160
          const scaledHeight = (compartmentBounds.height / dimensions.height) * 400

          if (divider.type === "vertical") {
            const lineX = scaledX + scaledWidth * divider.position
            return (
              <line
                key={divider.id}
                x1={lineX}
                y1={scaledY}
                x2={lineX}
                y2={scaledY + scaledHeight}
                stroke="#666"
                strokeWidth="2"
              />
            )
          } else {
            const lineY = scaledY + scaledHeight * divider.position
            return (
              <line
                key={divider.id}
                x1={scaledX}
                y1={lineY}
                x2={scaledX + scaledWidth}
                y2={lineY}
                stroke="#666"
                strokeWidth="2"
              />
            )
          }
        })}

        {compartments.map((compartment) => {
          const { config } = compartment

          const scaledX = (compartment.x / dimensions.width) * 160
          const scaledY = (compartment.y / dimensions.height) * 400
          const scaledWidth = (compartment.width / dimensions.width) * 160
          const scaledHeight = (compartment.height / dimensions.height) * 400

          console.log("[v0] Compartment click handler attached for:", compartment.id)

          if (config.type === "none") {
            return (
              <g key={compartment.id}>
                <rect
                  x={scaledX}
                  y={scaledY}
                  width={scaledWidth}
                  height={scaledHeight}
                  fill="transparent"
                  stroke="transparent"
                  strokeWidth="2"
                  className="cursor-pointer hover:fill-blue-100 hover:stroke-blue-300"
                  onClick={(e) => {
                    e.stopPropagation()
                    console.log("[v0] Compartment clicked:", compartment.id)
                    handleCompartmentSelect(compartment.id)
                  }}
                />
                {/* Empty compartment indicator */}
                <circle
                  cx={scaledX + scaledWidth / 2}
                  cy={scaledY + scaledHeight / 2}
                  r="8"
                  fill="none"
                  stroke="#999"
                  strokeWidth="1"
                  strokeDasharray="2,2"
                  className="pointer-events-none"
                />
                <text
                  x={scaledX + scaledWidth / 2}
                  y={scaledY + scaledHeight / 2}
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
                x={scaledX}
                y={scaledY}
                width={scaledWidth}
                height={scaledHeight}
                fill="transparent"
                stroke="transparent"
                strokeWidth="2"
                className="cursor-pointer hover:fill-blue-100 hover:stroke-blue-300"
                onClick={(e) => {
                  e.stopPropagation()
                  console.log("[v0] Compartment clicked:", compartment.id)
                  handleCompartmentSelect(compartment.id)
                }}
              />

              {config.type === "single-door" && (
                <>
                  {/* Single door panel */}
                  <rect
                    x={scaledX + 2}
                    y={scaledY + 2}
                    width={scaledWidth - 4}
                    height={scaledHeight - 4}
                    fill="white"
                    stroke="#333"
                    strokeWidth="1"
                    className="pointer-events-none"
                  />
                  {/* Door handle - positioned on the right side */}
                  <rect
                    x={scaledX + scaledWidth - 12}
                    y={scaledY + scaledHeight / 2 - 15}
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
                    x={scaledX + 2}
                    y={scaledY + 2}
                    width={scaledWidth / 2 - 3}
                    height={scaledHeight - 4}
                    fill="white"
                    stroke="#333"
                    strokeWidth="1"
                    className="pointer-events-none"
                  />
                  {/* Right door panel */}
                  <rect
                    x={scaledX + scaledWidth / 2 + 1}
                    y={scaledY + 2}
                    width={scaledWidth / 2 - 3}
                    height={scaledHeight - 4}
                    fill="white"
                    stroke="#333"
                    strokeWidth="1"
                    className="pointer-events-none"
                  />
                  {/* Left door handle */}
                  <rect
                    x={scaledX + scaledWidth / 2 - 8}
                    y={scaledY + scaledHeight / 2 - 15}
                    width="3"
                    height="30"
                    fill="#666"
                    className="pointer-events-none"
                  />
                  {/* Right door handle */}
                  <rect
                    x={scaledX + scaledWidth / 2 + 5}
                    y={scaledY + scaledHeight / 2 - 15}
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
                    x={scaledX + 2}
                    y={scaledY + 2}
                    width={scaledWidth - 4}
                    height={scaledHeight - 4}
                    fill="white"
                    stroke="#333"
                    strokeWidth="1"
                    className="pointer-events-none"
                  />
                  {/* Sliding door track indicator */}
                  <line
                    x1={scaledX + 2}
                    y1={scaledY + 2}
                    x2={scaledX + scaledWidth - 2}
                    y2={scaledY + 2}
                    stroke="#999"
                    strokeWidth="2"
                    className="pointer-events-none"
                  />
                  {/* Sliding door handle - on the right edge */}
                  <rect
                    x={scaledX + scaledWidth - 8}
                    y={scaledY + scaledHeight / 2 - 15}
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
      </svg>
    )
  }

  return (
    <div className="space-y-6">
      {/* Front Configuration */}
      <Furniture2DStandardLayout
        title="Front Configuration"
        instructions="Click compartments to configure door types • Structure is defined in the Corpus section"
        dimensions={dimensions}
        stats={{
          horizontal: existingDividers.filter((d) => d.type === "horizontal").length,
          vertical: existingDividers.filter((d) => d.type === "vertical").length,
          compartments: totalCompartments,
          baseType: selectedFurniture?.configuration?.baseType || "standard",
        }}
        onReset={() => {
          // Reset all fronts to none
          compartments.forEach((comp) => {
            onFrontConfigChange(comp.id, {
              id: comp.id,
              type: "none",
              hingeType: "standard",
              hingePosition: "left",
              openingAngle: 110,
            })
          })
        }}
        customContent={renderCompartments()}
      />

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
