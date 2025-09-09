"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Furniture2DStructureVisualizer } from "@/components/furniture-2d-structure-visualizer"
import { Package, Grid3X3, Palette, Ruler, Settings, Scissors } from "lucide-react"
import { useFurnitureStore } from "@/store/furniture-store"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Input } from "@/components/ui/input"
import { getHardwareComponentsByType, type HardwareComponent } from "@/utils/hardware-components-service"
import { Badge } from "@/components/ui/badge"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, useGLTF } from "@react-three/drei"
import { Suspense } from "react"

// Re-export bevel types to satisfy external imports
export type { BevelConfig } from "@/store/furniture-store"
export type BevelType = import("@/store/furniture-store").BevelConfig["type"]

export type BaseType = "standard" | "legs" | "plinth" | "floating"

export interface BaseConfig {
  type: BaseType
  height: number
  legStyle: string
  legColor: string
  hasAdjustableFeet: boolean
  selectedLegId?: string
  furnitureLegId?: string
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
  onCustomDividersChange?: (
    dividers: Array<{
      id: string
      type: "horizontal" | "vertical"
      position: number
      compartmentId: string
    }>,
  ) => void
  // Bevel controls
  bevelConfig?: BevelConfig
  onBevelConfigChange?: (config: BevelConfig) => void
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
  onCustomDividersChange,
  bevelConfig,
  onBevelConfigChange,
}: CorpusTabProps) {
  // Get existing custom dividers from the furniture store
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurniture = selectedFurnitureId ? roomFurniture.find((item) => item.id === selectedFurnitureId) : null
  const existingDividers = selectedFurniture?.configuration?.customDividers || []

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

  // Bevel handlers
  const handleBevelTypeChange = (type: BevelType) => {
    if (!onBevelConfigChange || !bevelConfig) return
    onBevelConfigChange({
      ...bevelConfig,
      type,
      // If turning bevel off, keep depth but it won’t be used
    })
  }

  const handleBevelDepthChange = (depthCm: number) => {
    if (!onBevelConfigChange || !bevelConfig) return
    // Clamp to a dynamic maximum based on dimensions and selected edge
    const panelThicknessCm = 1.8 // 18mm
    const maxDepthCm = (() => {
      switch (bevelConfig.type) {
        case "left":
        case "right":
          return Math.max(0, (dimensions?.width ?? 0) - 2 * panelThicknessCm)
        case "back":
        case "front":
          return Math.max(0, (dimensions?.depth ?? 0))
        default:
          return 0
      }
    })()

    const clamped = Math.max(0, Math.min(depthCm, maxDepthCm))

    // Depth is treated in centimeters to match the canvas conversion (cm -> m)
    onBevelConfigChange({
      ...bevelConfig,
      depth: clamped,
    })
  }

  const handleBevelAngleChange = (angleDeg: number) => {
    if (!onBevelConfigChange || !bevelConfig) return
    onBevelConfigChange({
      ...bevelConfig,
      angle: angleDeg,
    })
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

      {/* Bevel Options */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Scissors className="w-5 h-5" />
            Bevel
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label className="mb-3 block text-sm font-medium">Bevel Edges</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant={bevelConfig?.type === "none" || !bevelConfig ? "default" : "outline"}
                size="sm"
                className={`w-full justify-start text-sm ${
                  bevelConfig?.type === "none" || !bevelConfig ? "bg-blue-600 hover:bg-blue-700" : ""
                }`}
                onClick={() => handleBevelTypeChange("none")}
              >
                Without bevel
              </Button>

              <Button
                variant={bevelConfig?.type === "left" ? "default" : "outline"}
                size="sm"
                className={`w-full justify-start text-sm ${
                  bevelConfig?.type === "left" ? "bg-blue-600 hover:bg-blue-700" : ""
                }`}
                onClick={() => handleBevelTypeChange("left")}
              >
                Bevel left
              </Button>

              <Button
                variant={bevelConfig?.type === "right" ? "default" : "outline"}
                size="sm"
                className={`w-full justify-start text-sm ${
                  bevelConfig?.type === "right" ? "bg-blue-600 hover:bg-blue-700" : ""
                }`}
                onClick={() => handleBevelTypeChange("right")}
              >
                Bevel right
              </Button>

              <Button
                variant={bevelConfig?.type === "back" ? "default" : "outline"}
                size="sm"
                className={`w-full justify-start text-sm ${
                  bevelConfig?.type === "back" ? "bg-blue-600 hover:bg-blue-700" : ""
                }`}
                onClick={() => handleBevelTypeChange("back")}
              >
                Bevel back
              </Button>

              <Button
                variant={bevelConfig?.type === "front" ? "default" : "outline"}
                size="sm"
                className={`w-full justify-start text-sm ${
                  bevelConfig?.type === "front" ? "bg-blue-600 hover:bg-blue-700" : ""
                }`}
                onClick={() => handleBevelTypeChange("front")}
              >
                Bevel front
              </Button>
            </div>
          </div>

          {bevelConfig && (
            <div className="mt-3 space-y-4">
              {/* Depth */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="bevel-depth" className="text-sm font-medium">
                    Depth
                  </Label>
                  <Badge variant="secondary" className="text-xs">
                    {bevelConfig.depth ?? 0} cm
                  </Badge>
                </div>
                <div className="flex items-center space-x-3">
                  {/** Dynamic maximum based on selected bevel side */}
                  {(() => {
                    const panelThicknessCm = 1.8
                    const maxDepth =
                      bevelConfig.type === "left" || bevelConfig.type === "right"
                        ? Math.max(0, (dimensions?.width ?? 0) - 2 * panelThicknessCm)
                        : bevelConfig.type === "back" || bevelConfig.type === "front"
                          ? Math.max(0, (dimensions?.depth ?? 0))
                          : 0
                    const disabled = !onBevelConfigChange || bevelConfig.type === "none"
                    return (
                      <>
                        <Input
                          id="bevel-depth"
                          type="number"
                          value={bevelConfig.depth ?? 0}
                          onChange={(e) => handleBevelDepthChange(Number.parseFloat(e.target.value) || 0)}
                          className="w-20 text-sm"
                          step="0.5"
                          min="0"
                          max={Math.max(0, Math.floor(maxDepth))}
                          disabled={disabled}
                        />
                        <Slider
                          value={[bevelConfig.depth ?? 0]}
                          onValueChange={([value]) => handleBevelDepthChange(value)}
                          min={0}
                          max={Math.max(0, Math.floor(maxDepth))}
                          step={0.5}
                          className="flex-1"
                          disabled={disabled}
                        />
                      </>
                    )
                  })()}
                </div>
              </div>

              {/* Angle */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="bevel-angle" className="text-sm font-medium">
                    Angle
                  </Label>
                  <Badge variant="secondary" className="text-xs">
                    {bevelConfig.angle ?? 45}°
                  </Badge>
                </div>
                <div className="flex items-center space-x-3">
                  <Input
                    id="bevel-angle"
                    type="number"
                    value={bevelConfig.angle ?? 45}
                    onChange={(e) => handleBevelAngleChange(Number.parseInt(e.target.value) || 0)}
                    className="w-20 text-sm"
                    min="0"
                    max="60"
                    step="1"
                    disabled={!onBevelConfigChange || bevelConfig.type === "none"}
                  />
                  <Slider
                    value={[bevelConfig.angle ?? 45]}
                    onValueChange={([value]) => handleBevelAngleChange(value)}
                    min={0}
                    max={60}
                    step={1}
                    className="flex-1"
                    disabled={bevelConfig.type === "none"}
                  />
                </div>
              </div>
            </div>
          )}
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
                          <Label className="text-xs font-medium mb-2 block">Color</Label>
                          <div className="flex gap-2">
                            <Button
                              variant={baseConfig.legColor === "black" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegColorChange("black")}
                            >
                              Black
                            </Button>
                            <Button
                              variant={baseConfig.legColor === "white" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegColorChange("white")}
                            >
                              White
                            </Button>
                            <Button
                              variant={baseConfig.legColor === "chrome" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegColorChange("chrome")}
                            >
                              Chrome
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
