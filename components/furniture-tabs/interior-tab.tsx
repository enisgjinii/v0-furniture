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
import { Furniture2DStandardLayout } from "@/components/furniture-2d-base"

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
  bevelConfig?: {
    bevel: "without" | "left" | "right" | "back"
    leftSideHeight?: number
    rightSideHeight?: number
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
  console.log("[v0] Calculating compartments...")
  console.log("[v0] Existing dividers:", dividers)
  console.log("[v0] Dimensions:", dimensions)

  // Group dividers by compartmentId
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

  // Return only leaf compartments (compartments without children)
  const leafCompartments = Object.values(compartments).filter((comp: any) => comp.children.length === 0)

  console.log("[v0] Generated compartments:", leafCompartments)
  return leafCompartments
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
  bevelConfig,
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

  const renderCompartmentsWithDividers = () => {
    return (
      <div className="relative w-full h-full">
        {/* Render visual dividers */}
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 160 400" preserveAspectRatio="none">
          {corpusDividers.map((divider) => {
            // Find the compartment that contains this divider
            const parentCompartment = compartments.find((comp) => {
              // Check if this compartment or its parent contains the divider
              return (
                divider.compartmentId === comp.id ||
                divider.compartmentId.startsWith(comp.id.split("-").slice(0, -1).join("-")) ||
                comp.id.startsWith(divider.compartmentId)
              )
            })

            if (!parentCompartment) return null

            // Calculate the actual compartment bounds that this divider applies to
            let compartmentX = 0,
              compartmentY = 0,
              compartmentWidth = dimensions.width,
              compartmentHeight = dimensions.height

            // For dividers with specific compartmentIds, find the correct bounds
            if (divider.compartmentId !== "root") {
              // Find all compartments that could be the parent
              const allCompartments = calculateCompartmentsFromDividers(
                dimensions,
                corpusDividers.filter((d) => d.id !== divider.id),
              )
              const targetCompartment = allCompartments.find((c) => c.id === divider.compartmentId)

              if (targetCompartment) {
                compartmentX = targetCompartment.x
                compartmentY = targetCompartment.y
                compartmentWidth = targetCompartment.width
                compartmentHeight = targetCompartment.height
              }
            }

            // Scale to SVG coordinates
            const scaledX = (compartmentX / dimensions.width) * 160
            const scaledY = (compartmentY / dimensions.height) * 400
            const scaledWidth = (compartmentWidth / dimensions.width) * 160
            const scaledHeight = (compartmentHeight / dimensions.height) * 400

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
        </svg>

        {/* Render compartments */}
        {compartments.map((compartment) => {
          return (
            <div
              key={compartment.id}
              className="absolute border border-gray-300 cursor-pointer hover:bg-blue-50 transition-colors"
              style={{
                left: `${(compartment.x / dimensions.width) * 100}%`,
                top: `${(compartment.y / dimensions.height) * 100}%`,
                width: `${(compartment.width / dimensions.width) * 100}%`,
                height: `${(compartment.height / dimensions.height) * 100}%`,
              }}
              onClick={() => handleCompartmentClick(compartment.id)}
            >
              {renderCompartmentInterior(compartment.config)}
            </div>
          )
        })}
      </div>
    )
  }

  const stats = {
    horizontal: corpusDividers.filter((d) => d.type === "horizontal").length,
    vertical: corpusDividers.filter((d) => d.type === "vertical").length,
    compartments: totalCompartments,
    baseType: baseConfig?.type || "standard",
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

            <Furniture2DStandardLayout
              title=""
              instructions=""
              dimensions={dimensions}
              stats={stats}
              showStats={false}
              className="relative bg-gray-50 rounded-lg p-4 pt-0"
              baseConfig={baseConfig}
              bevelConfig={bevelConfig}
            >
              {renderCompartmentsWithDividers()}
            </Furniture2DStandardLayout>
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
