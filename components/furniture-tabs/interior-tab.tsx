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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ShoppingBasket, Grid3X3, Plus } from "lucide-react"
import { useFurnitureStore } from "@/store/furniture-store"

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
  dimensions: {
    width: number
    height: number
    depth: number
  }
  baseConfig?: {
    type: "standard" | "legs" | "plinth" | "floating"
    height: number
    legStyle: string
    legColor: string
    hasAdjustableFeet: boolean
  }
  onCustomDividersChange?: (
    dividers: Array<{
      id: string
      type: "horizontal" | "vertical"
      position: number
      compartmentId: string
    }>,
  ) => void
}

function calculateCompartmentsFromDividers(
  dimensions: { width: number; height: number; depth: number },
  dividers: Array<{ id: string; type: "horizontal" | "vertical"; position: number; compartmentId: string }>,
) {
  const compartments = [
    {
      id: "root",
      x: 0,
      y: 0,
      width: dimensions.width,
      height: dimensions.height,
      level: 0,
    },
  ]

  const processedCompartments = [...compartments]

  const dividersByCompartment = dividers.reduce(
    (acc, divider) => {
      if (!acc[divider.compartmentId]) {
        acc[divider.compartmentId] = []
      }
      acc[divider.compartmentId].push(divider)
      return acc
    },
    {} as Record<string, typeof dividers>,
  )

  Object.entries(dividersByCompartment).forEach(([compartmentId, compartmentDividers]) => {
    const parentCompartment = processedCompartments.find((c) => c.id === compartmentId)
    if (!parentCompartment) return

    const sortedDividers = compartmentDividers.sort((a, b) => a.position - b.position)

    sortedDividers.forEach((divider, index) => {
      if (divider.type === "vertical") {
        const leftWidth = parentCompartment.width * divider.position
        const rightWidth = parentCompartment.width * (1 - divider.position)

        processedCompartments.push(
          {
            id: `${compartmentId}-left-${index}`,
            x: parentCompartment.x,
            y: parentCompartment.y,
            width: leftWidth,
            height: parentCompartment.height,
            level: parentCompartment.level + 1,
          },
          {
            id: `${compartmentId}-right-${index}`,
            x: parentCompartment.x + leftWidth,
            y: parentCompartment.y,
            width: rightWidth,
            height: parentCompartment.height,
            level: parentCompartment.level + 1,
          },
        )
      } else if (divider.type === "horizontal") {
        const topHeight = parentCompartment.height * divider.position
        const bottomHeight = parentCompartment.height * (1 - divider.position)

        processedCompartments.push(
          {
            id: `${compartmentId}-top-${index}`,
            x: parentCompartment.x,
            y: parentCompartment.y,
            width: parentCompartment.width,
            height: topHeight,
            level: parentCompartment.level + 1,
          },
          {
            id: `${compartmentId}-bottom-${index}`,
            x: parentCompartment.x,
            y: parentCompartment.y + topHeight,
            width: parentCompartment.width,
            height: bottomHeight,
            level: parentCompartment.level + 1,
          },
        )
      }
    })
  })

  return processedCompartments.filter((comp) => comp.level > 0 || processedCompartments.length === 1)
}

export function InteriorTab({
  shelfCount,
  columnCount,
  compartmentConfigs,
  onCompartmentConfigChange,
  dimensions,
  baseConfig = {
    type: "standard",
    height: 0,
    legStyle: "",
    legColor: "",
    hasAdjustableFeet: false,
  },
  onCustomDividersChange,
}: InteriorTabProps) {
  const [selectedCompartmentForConfig, setSelectedCompartmentForConfig] = useState<string | null>(null)
  const [isConfigDialogOpen, setIsConfigDialogOpen] = useState(false)

  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurniture = selectedFurnitureId ? roomFurniture.find((item) => item.id === selectedFurnitureId) : null
  const corpusDividers = selectedFurniture?.configuration?.customDividers || []

  const compartments = calculateCompartmentsFromDividers(dimensions, corpusDividers).map((comp) => ({
    ...comp,
    config: compartmentConfigs.find((c) => c.id === comp.id) || {
      id: comp.id,
      type: "empty" as const,
      hasLighting: false,
    },
  }))

  const totalCompartments = compartments.length

  const handleCompartmentClick = (compartmentId: string) => {
    setSelectedCompartmentForConfig(compartmentId)
    setIsConfigDialogOpen(true)
  }

  const handleCompartmentTypeChange = (compartmentId: string, type: CompartmentConfig["type"]) => {
    const baseConfig: CompartmentConfig = {
      id: compartmentId,
      type,
      hasLighting: false,
    }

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

  const renderCompartmentInterior = (config: CompartmentConfig) => {
    const elements = []

    switch (config.type) {
      case "hanging-rod":
        elements.push(<div key="hanging-rod" className="absolute top-2 left-1 right-1 h-1 bg-red-500 rounded-full" />)
        break
      case "shelves":
        const shelfCount = config.shelfCount || 2
        for (let i = 0; i < shelfCount; i++) {
          const topPosition = 10 + (i * 80) / shelfCount
          elements.push(
            <div
              key={`shelf-${i}`}
              className="absolute left-1 right-1 h-0.5 bg-amber-700 rounded"
              style={{ top: `${topPosition}%` }}
            />,
          )
        }
        break
      case "drawers":
        const drawerCount = config.drawerCount || 3
        for (let i = 0; i < drawerCount; i++) {
          const topPosition = 5 + (i * 90) / drawerCount
          const height = 80 / drawerCount
          elements.push(
            <div
              key={`drawer-${i}`}
              className="absolute left-1 right-1 bg-gray-300 border border-gray-400 rounded-sm"
              style={{
                top: `${topPosition}%`,
                height: `${height}%`,
              }}
            />,
          )
        }
        break
      case "shoe-rack":
        for (let i = 0; i < 4; i++) {
          const topPosition = 15 + i * 20
          elements.push(
            <div
              key={`shoe-${i}`}
              className="absolute left-1 right-1 h-0.5 bg-gray-600 rounded"
              style={{ top: `${topPosition}%` }}
            />,
          )
        }
        break
      case "pull-out-basket":
        elements.push(
          <div key="basket" className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <ShoppingBasket className="w-6 h-6 text-gray-600" />
          </div>,
        )
        break
      default:
        elements.push(
          <div key="empty" className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <Plus className="w-6 h-6 text-gray-400" />
          </div>,
        )
    }

    if (config.hasLighting) {
      elements.push(<div key="lighting" className="absolute top-1 right-1 w-2 h-2 bg-yellow-400 rounded-full" />)
    }

    return elements
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Grid3X3 className="w-5 h-5" />
            Compartment Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-medium">Interior Layout</h3>
                <p className="text-sm text-gray-600">Click on compartments to customize their interior</p>
              </div>
              <Badge variant="secondary">{totalCompartments} compartments</Badge>
            </div>

            <div className="relative bg-gray-50 rounded-lg p-4">
              <div
                className="relative border-2 border-gray-800 bg-white mx-auto"
                style={{
                  width: `${Math.min(400, dimensions.width * 2)}px`,
                  height: `${Math.min(500, dimensions.height * 1.5)}px`,
                }}
              >
                <div className="absolute -top-6 left-0 right-0 text-center text-sm text-blue-600 font-medium">
                  {dimensions.width} cm
                </div>
                <div className="absolute -left-8 top-0 bottom-0 flex items-center">
                  <div className="transform -rotate-90 text-sm text-blue-600 font-medium">{dimensions.height} cm</div>
                </div>

                {compartments.map((compartment) => {
                  const containerWidth = Math.min(400, dimensions.width * 2)
                  const containerHeight = Math.min(500, dimensions.height * 1.5)
                  const scaleX = containerWidth / dimensions.width
                  const scaleY = containerHeight / dimensions.height

                  return (
                    <div
                      key={compartment.id}
                      className="absolute border border-gray-300 cursor-pointer hover:bg-blue-50 transition-colors"
                      style={{
                        left: `${compartment.x * scaleX}px`,
                        top: `${compartment.y * scaleY}px`,
                        width: `${compartment.width * scaleX}px`,
                        height: `${compartment.height * scaleY}px`,
                      }}
                      onClick={() => handleCompartmentClick(compartment.id)}
                    >
                      {renderCompartmentInterior(compartment.config)}
                    </div>
                  )
                })}

                {baseConfig.type !== "floating" && (
                  <div className="absolute -bottom-3 left-0 right-0 h-3 bg-amber-800 rounded-b" />
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isConfigDialogOpen} onOpenChange={setIsConfigDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Configure Compartment</DialogTitle>
          </DialogHeader>
          {selectedCompartmentForConfig && (
            <div className="space-y-4">
              {(() => {
                const config = compartmentConfigs.find((c) => c.id === selectedCompartmentForConfig) || {
                  id: selectedCompartmentForConfig,
                  type: "empty" as const,
                  hasLighting: false,
                }

                return (
                  <>
                    <div>
                      <Label className="text-sm font-medium mb-2 block">Interior Type</Label>
                      <Select
                        value={config.type}
                        onValueChange={(value) => {
                          handleCompartmentTypeChange(selectedCompartmentForConfig, value as CompartmentConfig["type"])
                        }}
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

                    {config.type === "shelves" && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Label className="text-sm font-medium">Number of Shelves</Label>
                          <Badge variant="secondary">{config.shelfCount || 2}</Badge>
                        </div>
                        <Slider
                          value={[config.shelfCount || 2]}
                          onValueChange={(value) =>
                            handleCompartmentConfigUpdate(selectedCompartmentForConfig, {
                              shelfCount: value[0],
                            })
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
                            handleCompartmentConfigUpdate(selectedCompartmentForConfig, {
                              drawerCount: value[0],
                            })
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
                            handleCompartmentConfigUpdate(selectedCompartmentForConfig, {
                              rodHeight: value[0],
                            })
                          }
                          min={100}
                          max={200}
                          step={5}
                          className="w-full"
                        />
                      </div>
                    )}

                    <Separator />

                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-sm font-medium">LED Lighting</Label>
                        <p className="text-xs text-gray-500">Add interior lighting to this compartment</p>
                      </div>
                      <Switch
                        checked={config.hasLighting || false}
                        onCheckedChange={(checked) =>
                          handleCompartmentConfigUpdate(selectedCompartmentForConfig, {
                            hasLighting: checked,
                          })
                        }
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                      <Button variant="outline" onClick={() => setIsConfigDialogOpen(false)}>
                        Close
                      </Button>
                    </div>
                  </>
                )
              })()}
            </div>
          )}
        </DialogContent>
      </Dialog>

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
