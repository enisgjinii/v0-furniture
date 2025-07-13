"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Package, Shirt, FootprintsIcon as Shoe, Lightbulb, ShoppingBasket } from "lucide-react"

interface CompartmentConfig {
  id: string
  type: "empty" | "shelves" | "drawers" | "hanging-rod" | "shoe-rack" | "pull-out-basket"
  shelfCount?: number
  drawerCount?: number
  rodHeight?: number
  hasLighting?: boolean
}

interface InteriorTabProps {
  shelfCount: number
  columnCount: number
  compartmentConfigs: CompartmentConfig[]
  onCompartmentConfigChange: (compartmentId: string, config: CompartmentConfig) => void
}

export function InteriorTab({
  shelfCount,
  columnCount,
  compartmentConfigs,
  onCompartmentConfigChange,
}: InteriorTabProps) {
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
        config: compartmentConfigs.find((c) => c.id === id) || {
          id,
          type: "empty" as const,
          hasLighting: false,
        },
      })
    }
  }

  const handleCompartmentTypeChange = (compartmentId: string, type: CompartmentConfig["type"]) => {
    const baseConfig: CompartmentConfig = {
      id: compartmentId,
      type,
      hasLighting: false,
    }

    // Add type-specific defaults
    switch (type) {
      case "shelves":
        baseConfig.shelfCount = 2
        break
      case "drawers":
        baseConfig.drawerCount = 3
        break
      case "hanging-rod":
        baseConfig.rodHeight = 170
        break
    }

    onCompartmentConfigChange(compartmentId, baseConfig)
  }

  const handleCompartmentConfigUpdate = (compartmentId: string, updates: Partial<CompartmentConfig>) => {
    const existing = compartmentConfigs.find((c) => c.id === compartmentId)
    if (existing) {
      onCompartmentConfigChange(compartmentId, { ...existing, ...updates })
    }
  }

  const getCompartmentIcon = (type: CompartmentConfig["type"]) => {
    switch (type) {
      case "shelves":
        return <Package className="w-4 h-4" />
      case "drawers":
        return <Package className="w-4 h-4" />
      case "hanging-rod":
        return <Shirt className="w-4 h-4" />
      case "shoe-rack":
        return <Shoe className="w-4 h-4" />
      case "pull-out-basket":
        return <ShoppingBasket className="w-4 h-4" />
      default:
        return <div className="w-4 h-4 border border-dashed border-gray-400 rounded" />
    }
  }

  const getCompartmentColor = (type: CompartmentConfig["type"]) => {
    switch (type) {
      case "shelves":
        return "bg-blue-100 border-blue-300 text-blue-800"
      case "drawers":
        return "bg-green-100 border-green-300 text-green-800"
      case "hanging-rod":
        return "bg-purple-100 border-purple-300 text-purple-800"
      case "shoe-rack":
        return "bg-orange-100 border-orange-300 text-orange-800"
      case "pull-out-basket":
        return "bg-yellow-100 border-yellow-300 text-yellow-800"
      default:
        return "bg-gray-100 border-gray-300 text-gray-600"
    }
  }

  return (
    <div className="space-y-6">
      {/* Compartment Grid */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Package className="w-5 h-5" />
            Compartment Layout
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">
                {shelfCount + 1} rows × {columnCount + 1} columns
              </span>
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
                    ${getCompartmentColor(compartment.config.type)}
                    ${selectedCompartment === compartment.id ? "ring-2 ring-blue-500" : ""}
                    hover:shadow-md
                  `}
                  onClick={() => setSelectedCompartment(compartment.id)}
                >
                  <div className="flex flex-col items-center justify-center h-full">
                    {getCompartmentIcon(compartment.config.type)}
                    <span className="text-xs mt-1 text-center">
                      {compartment.config.type === "empty" ? "Empty" : compartment.config.type.replace("-", " ")}
                    </span>
                  </div>

                  {/* Lighting indicator */}
                  {compartment.config.hasLighting && (
                    <div className="absolute top-1 right-1">
                      <Lightbulb className="w-3 h-3 text-yellow-500" />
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
              Configure Compartment {selectedCompartment.split("-").slice(1).join(",")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {(() => {
              const config = compartments.find((c) => c.id === selectedCompartment)?.config
              if (!config) return null

              return (
                <>
                  <div>
                    <Label className="text-sm font-medium mb-2 block">Interior Type</Label>
                    <Select
                      value={config.type}
                      onValueChange={(value) =>
                        handleCompartmentTypeChange(selectedCompartment, value as CompartmentConfig["type"])
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="empty">Empty Space</SelectItem>
                        <SelectItem value="shelves">Fixed Shelves</SelectItem>
                        <SelectItem value="drawers">Drawers</SelectItem>
                        <SelectItem value="hanging-rod">Hanging Rod</SelectItem>
                        <SelectItem value="shoe-rack">Shoe Rack</SelectItem>
                        <SelectItem value="pull-out-basket">Pull-out Basket</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Type-specific configurations */}
                  {config.type === "shelves" && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Label className="text-sm font-medium">Number of Shelves</Label>
                        <Badge variant="secondary">{config.shelfCount || 2}</Badge>
                      </div>
                      <Slider
                        value={[config.shelfCount || 2]}
                        onValueChange={(value) =>
                          handleCompartmentConfigUpdate(selectedCompartment, { shelfCount: value[0] })
                        }
                        min={1}
                        max={6}
                        step={1}
                        className="w-full"
                      />
                    </div>
                  )}

                  {config.type === "drawers" && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Label className="text-sm font-medium">Number of Drawers</Label>
                        <Badge variant="secondary">{config.drawerCount || 3}</Badge>
                      </div>
                      <Slider
                        value={[config.drawerCount || 3]}
                        onValueChange={(value) =>
                          handleCompartmentConfigUpdate(selectedCompartment, { drawerCount: value[0] })
                        }
                        min={1}
                        max={8}
                        step={1}
                        className="w-full"
                      />
                    </div>
                  )}

                  {config.type === "hanging-rod" && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Label className="text-sm font-medium">Rod Height</Label>
                        <Badge variant="secondary">{config.rodHeight || 170}cm</Badge>
                      </div>
                      <Slider
                        value={[config.rodHeight || 170]}
                        onValueChange={(value) =>
                          handleCompartmentConfigUpdate(selectedCompartment, { rodHeight: value[0] })
                        }
                        min={100}
                        max={200}
                        step={5}
                        className="w-full"
                      />
                    </div>
                  )}

                  <Separator />

                  {/* Lighting */}
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-sm font-medium">LED Lighting</Label>
                      <p className="text-xs text-gray-500">Add interior lighting to this compartment</p>
                    </div>
                    <Switch
                      checked={config.hasLighting || false}
                      onCheckedChange={(checked) =>
                        handleCompartmentConfigUpdate(selectedCompartment, { hasLighting: checked })
                      }
                    />
                  </div>

                  {/* Quick Actions */}
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCompartmentTypeChange(selectedCompartment, "empty")}
                    >
                      Clear
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        // Apply to all compartments
                        compartments.forEach((comp) => {
                          onCompartmentConfigChange(comp.id, { ...config, id: comp.id })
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

      {/* Interior Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Interior Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Empty:</span>
                <Badge variant="outline">{compartments.filter((c) => c.config.type === "empty").length}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Shelves:</span>
                <Badge variant="outline">{compartments.filter((c) => c.config.type === "shelves").length}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Drawers:</span>
                <Badge variant="outline">{compartments.filter((c) => c.config.type === "drawers").length}</Badge>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Hanging:</span>
                <Badge variant="outline">{compartments.filter((c) => c.config.type === "hanging-rod").length}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Shoe Racks:</span>
                <Badge variant="outline">{compartments.filter((c) => c.config.type === "shoe-rack").length}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">With Lighting:</span>
                <Badge variant="outline">{compartments.filter((c) => c.config.hasLighting).length}</Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
