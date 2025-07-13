"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { DoorOpenIcon as Door, Settings } from "lucide-react"

interface FrontConfig {
  id: string
  type: "none" | "single-door" | "double-door" | "sliding-door" | "fold-door"
  hingeType?: "standard" | "soft-close" | "push-to-open" | "tip-on"
  hingePosition?: "left" | "right" | "both"
  openingAngle?: number
}

interface FrontsTabProps {
  shelfCount: number
  columnCount: number
  frontConfigs: FrontConfig[]
  onFrontConfigChange: (compartmentId: string, config: FrontConfig) => void
}

export function FrontsTab({ shelfCount, columnCount, frontConfigs, onFrontConfigChange }: FrontsTabProps) {
  const [selectedCompartment, setSelectedCompartment] = useState<string | null>(null)

  // Calculate total compartments
  const totalCompartments = (shelfCount + 1) * (columnCount + 1)

  // Generate compartment grid
  const compartments = []
  for (let row = 0; row <= shelfCount; row++) {
    for (let col = 0; col <= columnCount; col++) {
      const id = `compartment-${row}-${col}`
      compartments.push({
        id,
        row,
        col,
        config: frontConfigs.find((c) => c.id === id) || {
          id,
          type: "none" as const,
          hingeType: "standard" as const,
          hingePosition: "left" as const,
          openingAngle: 110,
        },
      })
    }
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
    const existing = frontConfigs.find((c) => c.id === compartmentId)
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
      {/* Front Grid */}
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

            {/* Compartment Grid */}
            <div
              className="grid gap-2 mx-auto"
              style={{
                gridTemplateColumns: `repeat(${columnCount + 1}, 1fr)`,
                maxWidth: "400px",
              }}
            >
              {compartments.map((compartment) => (
                <div
                  key={compartment.id}
                  className={`
                    relative aspect-square border-2 rounded-lg p-2 cursor-pointer transition-all
                    ${getFrontColor(compartment.config.type)}
                    ${selectedCompartment === compartment.id ? "ring-2 ring-blue-500" : ""}
                    hover:shadow-md
                  `}
                  onClick={() => setSelectedCompartment(compartment.id)}
                >
                  <div className="flex flex-col items-center justify-center h-full">
                    {getFrontIcon(compartment.config.type)}
                    <span className="text-xs mt-1 text-center">
                      {compartment.config.type === "none" ? "No Front" : compartment.config.type.replace("-", " ")}
                    </span>
                  </div>

                  {/* Hinge indicator */}
                  {compartment.config.type !== "none" && compartment.config.hingeType !== "standard" && (
                    <div className="absolute top-1 right-1">
                      <Settings className="w-3 h-3 text-blue-500" />
                    </div>
                  )}

                  {/* Position label */}
                  <div className="absolute -top-2 -left-2 bg-white border border-gray-300 rounded px-1 text-xs">
                    {compartment.row},{compartment.col}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Selected Compartment Configuration */}
      {selectedCompartment && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Configure Front {selectedCompartment.split("-").slice(1).join(",")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {(() => {
              const config = compartments.find((c) => c.id === selectedCompartment)?.config
              if (!config) return null

              return (
                <>
                  <div>
                    <Label className="text-sm font-medium mb-2 block">Front Type</Label>
                    <Select
                      value={config.type}
                      onValueChange={(value) =>
                        handleFrontTypeChange(selectedCompartment, value as FrontConfig["type"])
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No Front</SelectItem>
                        <SelectItem value="single-door">Single Door</SelectItem>
                        <SelectItem value="double-door">Double Door</SelectItem>
                        <SelectItem value="sliding-door">Sliding Door</SelectItem>
                        <SelectItem value="fold-door">Fold Door</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Door-specific configurations */}
                  {config.type !== "none" && (
                    <>
                      <Separator />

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

                  {/* Quick Actions */}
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
                        // Apply to all compartments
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
          </CardContent>
        </Card>
      )}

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
