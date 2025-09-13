"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Furniture2DStructureVisualizer } from "@/components/furniture-2d-structure-visualizer"
import { Package, Grid3X3, Palette, Ruler, Settings, Square, Zap } from "lucide-react"
import { useFurnitureStore } from "@/store/furniture-store"
import { Button } from "@/components/ui/button"
import { getHardwareComponentsByType, type HardwareComponent } from "@/utils/hardware-components-service"
import { Badge } from "@/components/ui/badge"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, useGLTF } from "@react-three/drei"
import { Suspense } from "react"
import { 
  scaleShelfPositions, 
  scaleColumnPositions,
  calculateOptimalShelfSpacing,
  calculateOptimalColumnSpacing
} from "@/utils/dimension-scaling-utils"

export type BaseType = "standard" | "legs" | "plinth" | "floating"
export type LegStyle = "round" | "square" | "angled" | "tapered" | "hairpin" | "hairpin-modern"
export type PlinthStyle = "standard" | "recessed" | "floating" | "modern"

export interface BaseConfig {
  type: BaseType
  height: number
  legStyle: LegStyle
  legColor: string
  hasAdjustableFeet: boolean
  selectedLegId?: string
  furnitureLegId?: string
  plinthStyle?: PlinthStyle
  hasKickPlate?: boolean
  kickPlateDepth?: number
}

interface CorpusTabProps {
  furnitureType: string
  baseConfig: BaseConfig
  onBaseConfigChange: (config: BaseConfig) => void
  shelfCount: number
  onShelfCountChange: (count: number) => void
  columnCount: number
  onColumnCountChange: (count: number) => void
  hasMountingStrip: boolean
  onMountingStripChange: (hasMountingStrip: boolean) => void
  dimensions: {
    width: number
    height: number
    depth: number
  }
  previousDimensions?: {
    width: number
    height: number
    depth: number
  }
  onCustomDividersChange?: (
    dividers: Array<{
      id: string
      type: "horizontal" | "vertical"
      position: number
      compartmentId: string
    }>,
  ) => void
  enableAutoScaling?: boolean
  onAutoScalingChange?: (enabled: boolean) => void
}

function LegModelPreview({ modelUrl, height = 100 }: { modelUrl?: string; height?: number }) {
  if (!modelUrl || !modelUrl.endsWith(".glb")) {
    return (
      <div className="w-20 h-20 bg-gray-100 rounded-md flex items-center justify-center">
        <Package className="w-8 h-8 text-gray-400" />
      </div>
    )
  }

  return (
    <div className="w-20 h-20 bg-gray-50 rounded-md overflow-hidden">
      <Canvas camera={{ position: [0, 0, 3], fov: 50 }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <Suspense fallback={null}>
          <LegModel url={modelUrl} />
        </Suspense>
        <OrbitControls enableZoom={false} enablePan={false} />
      </Canvas>
    </div>
  )
}

function LegModel({ url }: { url: string }) {
  // Validate URL before attempting to load
  if (!url || !url.endsWith('.glb')) {
    return (
      <mesh>
        <cylinderGeometry args={[0.2, 0.2, 1, 8]} />
        <meshStandardMaterial color="#888888" />
      </mesh>
    )
  }

  try {
    const { scene } = useGLTF(url)
    return <primitive object={scene} scale={[0.8, 0.8, 0.8]} />
  } catch (error) {
    console.warn('Failed to load 3D model:', url, error)
    return (
      <mesh>
        <cylinderGeometry args={[0.2, 0.2, 1, 8]} />
        <meshStandardMaterial color="#ff6b6b" />
      </mesh>
    )
  }
}

export function CorpusTab({
  furnitureType,
  baseConfig,
  onBaseConfigChange,
  shelfCount,
  onShelfCountChange,
  columnCount,
  onColumnCountChange,
  hasMountingStrip,
  onMountingStripChange,
  dimensions,
  previousDimensions,
  onCustomDividersChange,
  enableAutoScaling = true,
  onAutoScalingChange,
}: CorpusTabProps) {
  // Get existing custom dividers from the furniture store
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurniture = selectedFurnitureId ? roomFurniture.find((item) => item.id === selectedFurnitureId) : null
  const existingDividers = selectedFurniture?.configuration?.customDividers || []

  // Get store actions for shelf and column scaling
  const shelfPositions = useFurnitureStore((state) => state.shelfPositions)
  const columnPositions = useFurnitureStore((state) => state.columnPositions)
  const updateShelfPosition = useFurnitureStore((state) => state.updateShelfPosition)
  const updateColumnPosition = useFurnitureStore((state) => state.updateColumnPosition)
  const setShelfCount = useFurnitureStore((state) => state.setShelfCount)
  const setColumnCount = useFurnitureStore((state) => state.setColumnCount)

  // Initialize divisions from existing custom dividers if available
  const [divisions, setDivisions] = useState<Array<{ type: "horizontal" | "vertical"; position: number; id: string }>>(
    [],
  )

  // State to track which base option is expanded
  const [expandedOption, setExpandedOption] = useState<BaseType | null>(null)

  // State to store hardware leg components
  const [legComponents, setLegComponents] = useState<HardwareComponent[]>([])
  const [loadingLegs, setLoadingLegs] = useState(false)

  const [selectedLegComponent, setSelectedLegComponent] = useState<HardwareComponent | null>(null)

  useEffect(() => {
    const fetchLegComponents = async () => {
      if (expandedOption === "legs") {
        setLoadingLegs(true)
        try {
          const legs = await getHardwareComponentsByType("leg")
          setLegComponents(legs)

          if (baseConfig.selectedLegId) {
            const selected = legs.find((leg) => leg.id === baseConfig.selectedLegId)
            setSelectedLegComponent(selected || null)
          }
        } catch (error) {
          console.error("Failed to fetch leg components:", error)
        } finally {
          setLoadingLegs(false)
        }
      }
    }

    fetchLegComponents()
  }, [expandedOption, baseConfig.selectedLegId])

  const handleDivisionAdd = (division: { type: "horizontal" | "vertical"; position: number; id: string }) => {
    setDivisions([...divisions, division])
  }

  const handleDivisionMove = (id: string, newPosition: number) => {
    setDivisions(divisions.map((division) => (division.id === id ? { ...division, position: newPosition } : division)))
  }

  const handleDivisionRemove = (id: string) => {
    setDivisions(divisions.filter((division) => division.id !== id))
  }

  const handleCustomDividersChange = (
    dividers: Array<{ type: "horizontal" | "vertical"; position: number; id: string }>,
  ) => {
    setDivisions(dividers)
    if (onCustomDividersChange) {
      onCustomDividersChange(dividers)
    }
  }

  const handleBaseTypeChange = (type: BaseType) => {
    onBaseConfigChange({
      ...baseConfig,
      type,
      height: type === "standard" ? 0 : type === "legs" ? 15 : type === "plinth" ? 10 : 5,
    })
    setExpandedOption(expandedOption === type ? null : type)
  }

  const handleBaseHeightChange = (height: number) => {
    onBaseConfigChange({
      ...baseConfig,
      height,
    })
  }

  const handleLegStyleChange = (legStyle: string) => {
    onBaseConfigChange({
      ...baseConfig,
      legStyle,
    })
  }

  const handleLegColorChange = (legColor: string) => {
    onBaseConfigChange({
      ...baseConfig,
      legColor,
    })
  }

  const handleAdjustableFeetChange = (hasAdjustableFeet: boolean) => {
    onBaseConfigChange({
      ...baseConfig,
      hasAdjustableFeet,
    })
  }

  // Handler for selecting hardware leg components
  const handleLegComponentSelect = (legId: string) => {
    const selectedLeg = legComponents.find((leg) => leg.id === legId)
    setSelectedLegComponent(selectedLeg || null)

    console.log("[v0] Selecting leg component:", {
      legId,
      selectedLeg: selectedLeg?.name,
      currentBaseConfig: baseConfig,
    })

    const newBaseConfig = {
      ...baseConfig,
      selectedLegId: legId,
      furnitureLegId: legId,
      legStyle: "furniture-leg",
      height: selectedLeg?.dimensions?.height || baseConfig.height,
      legColor: selectedLeg?.color || baseConfig.legColor,
    }

    console.log("[v0] New baseConfig after leg selection:", newBaseConfig)

    onBaseConfigChange(newBaseConfig)
  }


  return (
    <div className="space-y-6">
      {/* 2D Structure Visualizer */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Grid3X3 className="w-5 h-5" />
            Structure Layout
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Furniture2DStructureVisualizer
            dimensions={dimensions}
            shelfCount={shelfCount}
            columnCount={columnCount}
            divisions={divisions}
            onDivisionAdd={handleDivisionAdd}
            onDivisionMove={handleDivisionMove}
            onDivisionRemove={handleDivisionRemove}
            onDividersChange={handleCustomDividersChange}
            baseConfig={baseConfig}
            existingDividers={existingDividers}
          />
        </CardContent>
      </Card>

      {/* Base Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Package className="w-5 h-5" />
            Base Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label className="mb-3 block text-sm font-medium">Base Options</Label>
            <div className="space-y-2">
              {/* No Base Option */}
              <div>
                <Button
                  variant={baseConfig.type === "standard" ? "default" : "outline"}
                  size="sm"
                  className={`w-full justify-start text-sm ${
                    baseConfig.type === "standard" ? "bg-blue-600 hover:bg-blue-700" : ""
                  }`}
                  onClick={() => handleBaseTypeChange("standard")}
                >
                  No base
                </Button>
              </div>

              {/* Legs Option */}
              <div>
                <Button
                  variant={baseConfig.type === "legs" ? "default" : "outline"}
                  size="sm"
                  className={`w-full justify-start text-sm ${
                    baseConfig.type === "legs" ? "bg-blue-600 hover:bg-blue-700" : ""
                  }`}
                  onClick={() => handleBaseTypeChange("legs")}
                >
                  Legs
                </Button>

                {expandedOption === "legs" && (
                  <div className="mt-2 ml-4 p-3 bg-gray-50 rounded-md space-y-4">
                    {loadingLegs ? (
                      <div className="text-xs text-gray-500">Loading leg options...</div>
                    ) : legComponents.length > 0 ? (
                      <div>
                        <Label className="text-xs font-medium mb-3 block flex items-center gap-1">
                          <Package className="w-3 h-3" />
                          Available Hardware Legs
                        </Label>
                        <div className="grid grid-cols-1 gap-3">
                          {legComponents.map((leg) => (
                            <div
                              key={leg.id}
                              className={`p-3 border rounded-lg cursor-pointer transition-all ${
                                baseConfig.selectedLegId === leg.id
                                  ? "border-blue-500 bg-blue-50"
                                  : "border-gray-200 hover:border-gray-300"
                              }`}
                              onClick={() => handleLegComponentSelect(leg.id)}
                            >
                              <div className="flex gap-3 mb-2">
                                <LegModelPreview modelUrl={leg.model_3d_url} height={leg.dimensions?.height} />
                                <div className="flex-1">
                                  <div className="flex justify-between items-start">
                                    <div>
                                      <h4 className="text-sm font-medium">{leg.name}</h4>
                                      <p className="text-xs text-gray-500 mt-1">{leg.description}</p>
                                    </div>
                                    <Badge variant="secondary" className="text-xs">
                                      ${leg.price}
                                    </Badge>
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-wrap gap-2 mt-2">
                                {leg.dimensions?.height && (
                                  <Badge variant="outline" className="text-xs flex items-center gap-1">
                                    <Ruler className="w-3 h-3" />
                                    {leg.dimensions.height}mm
                                  </Badge>
                                )}

                                {leg.color && (
                                  <Badge variant="outline" className="text-xs flex items-center gap-1">
                                    <Palette className="w-3 h-3" />
                                    {leg.color}
                                  </Badge>
                                )}

                                {leg.adjustment_range && (
                                  <Badge variant="outline" className="text-xs flex items-center gap-1">
                                    <Settings className="w-3 h-3" />±{leg.adjustment_range}mm
                                  </Badge>
                                )}

                                {leg.available_colors && leg.available_colors.length > 1 && (
                                  <Badge variant="outline" className="text-xs">
                                    {leg.available_colors.length} colors
                                  </Badge>
                                )}

                                {leg.height_variants && leg.height_variants.length > 1 && (
                                  <Badge variant="outline" className="text-xs">
                                    {leg.height_variants.length} heights
                                  </Badge>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>

                        {selectedLegComponent && (
                          <div className="mt-4 p-3 bg-white border rounded-lg">
                            <div className="flex gap-4 mb-4">
                              <div className="w-32 h-32 bg-gray-50 rounded-md overflow-hidden">
                                <Canvas camera={{ position: [0, 0, 4], fov: 50 }}>
                                  <ambientLight intensity={0.6} />
                                  <directionalLight position={[10, 10, 5]} intensity={1} />
                                  <pointLight position={[-10, -10, -5]} intensity={0.3} />
                                  <Suspense fallback={null}>
                                    {selectedLegComponent.model_3d_url &&
                                    selectedLegComponent.model_3d_url.endsWith(".glb") ? (
                                      <LegModel url={selectedLegComponent.model_3d_url} />
                                    ) : (
                                      <mesh>
                                        <cylinderGeometry args={[0.2, 0.2, 1, 8]} />
                                        <meshStandardMaterial color="#888888" />
                                      </mesh>
                                    )}
                                  </Suspense>
                                  <OrbitControls enableZoom={true} enablePan={false} />
                                </Canvas>
                              </div>
                              <div className="flex-1">
                                <Label className="text-xs font-medium mb-3 block">
                                  Customize: {selectedLegComponent.name}
                                </Label>
                                <p className="text-xs text-gray-600 mb-2">{selectedLegComponent.description}</p>
                                {selectedLegComponent.specifications && (
                                  <div className="text-xs text-gray-500">
                                    <strong>Specifications:</strong> {selectedLegComponent.specifications}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Height variants */}
                            {selectedLegComponent.height_variants &&
                              selectedLegComponent.height_variants.length > 1 && (
                                <div className="mb-3">
                                  <Label className="text-xs font-medium mb-2 block flex items-center gap-1">
                                    <Ruler className="w-3 h-3" />
                                    Height Options
                                  </Label>
                                  <div className="flex gap-2 flex-wrap">
                                    {selectedLegComponent.height_variants.map((height) => (
                                      <Button
                                        key={height}
                                        variant={baseConfig.height === height ? "default" : "outline"}
                                        size="sm"
                                        className="text-xs"
                                        onClick={() => handleBaseHeightChange(height)}
                                      >
                                        {height}mm
                                        {selectedLegComponent.adjustment_range && (
                                          <span className="ml-1 opacity-70">
                                            (±{selectedLegComponent.adjustment_range}mm)
                                          </span>
                                        )}
                                      </Button>
                                    ))}
                                  </div>
                                </div>
                              )}

                            {/* Color variants */}
                            {selectedLegComponent.available_colors &&
                              selectedLegComponent.available_colors.length > 1 && (
                                <div className="mb-3">
                                  <Label className="text-xs font-medium mb-2 block flex items-center gap-1">
                                    <Palette className="w-3 h-3" />
                                    Color Options
                                  </Label>
                                  <div className="flex gap-2 flex-wrap">
                                    {selectedLegComponent.available_colors.map((color) => (
                                      <Button
                                        key={color}
                                        variant={baseConfig.legColor === color ? "default" : "outline"}
                                        size="sm"
                                        className="text-xs capitalize"
                                        onClick={() => handleLegColorChange(color)}
                                      >
                                        {color}
                                      </Button>
                                    ))}
                                  </div>
                                </div>
                              )}

                            {/* Adjustable feet option */}
                            {selectedLegComponent.adjustment_range && (
                              <div>
                                <Label className="text-xs font-medium mb-2 block flex items-center gap-1">
                                  <Settings className="w-3 h-3" />
                                  Adjustment Features
                                </Label>
                                <Button
                                  variant={baseConfig.hasAdjustableFeet ? "default" : "outline"}
                                  size="sm"
                                  className="text-xs"
                                  onClick={() => handleAdjustableFeetChange(!baseConfig.hasAdjustableFeet)}
                                >
                                  {baseConfig.hasAdjustableFeet ? "Adjustable Feet Enabled" : "Enable Adjustable Feet"}
                                </Button>
                                {baseConfig.hasAdjustableFeet && (
                                  <p className="text-xs text-gray-500 mt-1">
                                    Height can be adjusted ±{selectedLegComponent.adjustment_range}mm
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs text-gray-500">No leg components available</div>
                    )}

                    {!selectedLegComponent && (
                      <>
                        <div>
                          <Label className="text-xs font-medium mb-2 block">Height</Label>
                          <div className="flex gap-2">
                            <Button
                              variant={baseConfig.height === 10 ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleBaseHeightChange(10)}
                            >
                              10cm
                            </Button>
                            <Button
                              variant={baseConfig.height === 15 ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleBaseHeightChange(15)}
                            >
                              15cm
                            </Button>
                            <Button
                              variant={baseConfig.height === 20 ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleBaseHeightChange(20)}
                            >
                              20cm
                            </Button>
                          </div>
                        </div>

                        <div>
                          <Label className="text-xs font-medium mb-2 block">Leg Style</Label>
                          <div className="grid grid-cols-2 gap-2">
                            <Button
                              variant={baseConfig.legStyle === "round" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegStyleChange("round")}
                            >
                              Round
                            </Button>
                            <Button
                              variant={baseConfig.legStyle === "square" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegStyleChange("square")}
                            >
                              Square
                            </Button>
                            <Button
                              variant={baseConfig.legStyle === "angled" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegStyleChange("angled")}
                            >
                              Angled
                            </Button>
                            <Button
                              variant={baseConfig.legStyle === "tapered" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegStyleChange("tapered")}
                            >
                              Tapered
                            </Button>
                            <Button
                              variant={baseConfig.legStyle === "hairpin" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegStyleChange("hairpin")}
                            >
                              Hairpin
                            </Button>
                            <Button
                              variant={baseConfig.legStyle === "hairpin-modern" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegStyleChange("hairpin-modern")}
                            >
                              Modern Hairpin
                            </Button>
                          </div>
                        </div>

                        <div>
                          <Label className="text-xs font-medium mb-2 block">Color</Label>
                          <div className="flex gap-2 flex-wrap">
                            <Button
                              variant={baseConfig.legColor === "#222222" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegColorChange("#222222")}
                            >
                              Black
                            </Button>
                            <Button
                              variant={baseConfig.legColor === "#FFFFFF" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegColorChange("#FFFFFF")}
                            >
                              White
                            </Button>
                            <Button
                              variant={baseConfig.legColor === "#C0C0C0" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegColorChange("#C0C0C0")}
                            >
                              Chrome
                            </Button>
                            <Button
                              variant={baseConfig.legColor === "#D4AF37" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegColorChange("#D4AF37")}
                            >
                              Gold
                            </Button>
                            <Button
                              variant={baseConfig.legColor === "#A0522D" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegColorChange("#A0522D")}
                            >
                              Wood
                            </Button>
                          </div>
                        </div>

                        <div>
                          <Label className="text-xs font-medium mb-2 block">Adjustable Feet</Label>
                          <Button
                            variant={baseConfig.hasAdjustableFeet ? "default" : "outline"}
                            size="sm"
                            className="text-xs"
                            onClick={() => handleAdjustableFeetChange(!baseConfig.hasAdjustableFeet)}
                          >
                            {baseConfig.hasAdjustableFeet ? "Enabled" : "Disabled"}
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Plinth Base Option */}
              <div>
                <Button
                  variant={baseConfig.type === "plinth" ? "default" : "outline"}
                  size="sm"
                  className={`w-full justify-start text-sm ${
                    baseConfig.type === "plinth" ? "bg-blue-600 hover:bg-blue-700" : ""
                  }`}
                  onClick={() => handleBaseTypeChange("plinth")}
                >
                  Plinth base
                </Button>

                {expandedOption === "plinth" && (
                  <div className="mt-2 ml-4 p-3 bg-gray-50 rounded-md space-y-3">
                    <div>
                      <Label className="text-xs font-medium mb-2 block">Plinth Style</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant={baseConfig.plinthStyle === "standard" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => onBaseConfigChange({ ...baseConfig, plinthStyle: "standard" })}
                        >
                          Standard
                        </Button>
                        <Button
                          variant={baseConfig.plinthStyle === "recessed" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => onBaseConfigChange({ ...baseConfig, plinthStyle: "recessed" })}
                        >
                          Recessed
                        </Button>
                        <Button
                          variant={baseConfig.plinthStyle === "floating" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => onBaseConfigChange({ ...baseConfig, plinthStyle: "floating" })}
                        >
                          Floating
                        </Button>
                        <Button
                          variant={baseConfig.plinthStyle === "modern" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => onBaseConfigChange({ ...baseConfig, plinthStyle: "modern" })}
                        >
                          Modern
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs font-medium mb-2 block">Height Range</Label>
                      <div className="flex gap-2">
                        <Button
                          variant={baseConfig.height === 8 ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleBaseHeightChange(8)}
                        >
                          8cm
                        </Button>
                        <Button
                          variant={baseConfig.height === 10 ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleBaseHeightChange(10)}
                        >
                          10cm
                        </Button>
                        <Button
                          variant={baseConfig.height === 12 ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleBaseHeightChange(12)}
                        >
                          12cm
                        </Button>
                        <Button
                          variant={baseConfig.height === 15 ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleBaseHeightChange(15)}
                        >
                          15cm
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs font-medium mb-2 block">Kick Plate</Label>
                      <div className="flex gap-2">
                        <Button
                          variant={baseConfig.hasKickPlate !== false ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => onBaseConfigChange({ ...baseConfig, hasKickPlate: true })}
                        >
                          With Kick Plate
                        </Button>
                        <Button
                          variant={baseConfig.hasKickPlate === false ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => onBaseConfigChange({ ...baseConfig, hasKickPlate: false })}
                        >
                          Without Kick Plate
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 p-3 bg-gray-50 rounded-md">
            <h3 className="text-xs font-medium mb-2 flex items-center gap-1">
              <Package className="w-3 h-3" />
              Current Selection
            </h3>
            <div className="text-xs text-gray-600 space-y-1">
              <div>
                <span className="font-medium">
                  {baseConfig.type === "standard" ? "No base" : baseConfig.type === "legs" ? "Legs" : "Plinth base"}
                </span>
                {baseConfig.height > 0 && <span> • {baseConfig.height}mm height</span>}
              </div>

              {baseConfig.type === "legs" && selectedLegComponent && (
                <div className="flex flex-wrap gap-1 mt-1">
                  <Badge variant="secondary" className="text-xs">
                    {selectedLegComponent.name}
                  </Badge>
                  {baseConfig.legColor && (
                    <Badge variant="outline" className="text-xs">
                      {baseConfig.legColor}
                    </Badge>
                  )}
                  {baseConfig.hasAdjustableFeet && selectedLegComponent.adjustment_range && (
                    <Badge variant="outline" className="text-xs">
                      ±{selectedLegComponent.adjustment_range}mm adjustable
                    </Badge>
                  )}
                </div>
              )}

              {baseConfig.type === "legs" && !selectedLegComponent && baseConfig.legColor && (
                <div>
                  <span> • {baseConfig.legColor} color</span>
                  {baseConfig.hasAdjustableFeet && <span> • Adjustable feet</span>}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

    </div>
  )
}
