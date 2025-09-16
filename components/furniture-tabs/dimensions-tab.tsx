"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Ruler, Package, Calculator, Link, Unlink, RotateCcw } from "lucide-react"
import { FURNITURE_TYPES } from "@/constants/furniture-constants"
import { 
  applyProportionalScaling, 
  validateDimensionConstraints,
  applyAdvancedProportionalScaling,
  type ScalingOptions,
  type ConnectedElement 
} from "@/utils/dimension-scaling-utils"

interface DimensionsTabProps {
  dimensions: {
    width: number
    height: number
    depth: number
  }
  onDimensionsChange: (dimensions: { width: number; height: number; depth: number }) => void
  furnitureType: string
  enableProportionalScaling?: boolean
  onProportionalScalingChange?: (enabled: boolean) => void
  connectedElements?: ConnectedElement[]
  scalingHistory?: Array<{
    timestamp: string
    oldDimensions: { width: number; height: number; depth: number }
    newDimensions: { width: number; height: number; depth: number }
    scalingFactors: { width: number; height: number; depth: number }
  }>
}

export function DimensionsTab({ 
  dimensions, 
  onDimensionsChange, 
  furnitureType,
  enableProportionalScaling = false,
  onProportionalScalingChange,
  connectedElements = [],
  scalingHistory = []
}: DimensionsTabProps) {
  const [localDimensions, setLocalDimensions] = useState(dimensions)
  const [isProportionalScaling, setIsProportionalScaling] = useState(enableProportionalScaling)
  const [referenceDimension, setReferenceDimension] = useState<'width' | 'height' | 'depth'>('width')
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const [scalingPreview, setScalingPreview] = useState<{
    scalingFactors: { width: number; height: number; depth: number }
    affectedElements: string[]
  } | null>(null)
  const [isLiveScaling, setIsLiveScaling] = useState(false)

  // Get furniture type configuration with safe fallbacks
  const furnitureConfig = FURNITURE_TYPES[furnitureType as keyof typeof FURNITURE_TYPES] || FURNITURE_TYPES.closet
  const constraints = {
    width: { min: 30, max: 300 },
    height: { min: 50, max: 300 },
    depth: { min: 20, max: 80 },
  }

  useEffect(() => {
    setLocalDimensions(dimensions)
  }, [dimensions])

  useEffect(() => {
    setIsProportionalScaling(enableProportionalScaling)
  }, [enableProportionalScaling])

  const validateDimensions = useCallback((newDimensions: typeof dimensions) => {
    const validation = validateDimensionConstraints(newDimensions, furnitureType, constraints)
    setValidationErrors(validation.violations)
    return validation.isValid
  }, [furnitureType, constraints])

  const handleDimensionChange = useCallback((dimension: "width" | "height" | "depth", value: number) => {
    let newDimensions: typeof dimensions
    let scalingResult = null
    
    if (isProportionalScaling && dimension === referenceDimension && connectedElements.length > 0) {
      // Use advanced proportional scaling with connected elements
      scalingResult = applyAdvancedProportionalScaling(
        localDimensions, 
        value, 
        referenceDimension,
        connectedElements,
        { 
          maintainAspectRatio: true,
          preserveMinDistances: true,
          scalingBounds: { min: 0.1, max: 5.0 }
        }
      )
      newDimensions = scalingResult.newDimensions
      
      // Set scaling preview for UI feedback
      setScalingPreview({
        scalingFactors: scalingResult.scalingFactors,
        affectedElements: scalingResult.scalingMetadata?.affectedElements || []
      })
    } else if (isProportionalScaling && dimension === referenceDimension) {
      // Apply proportional scaling based on reference dimension
      newDimensions = applyProportionalScaling(
        localDimensions, 
        value, 
        referenceDimension,
        { maintainAspectRatio: true }
      )
      
      const scalingFactors = {
        width: newDimensions.width / localDimensions.width,
        height: newDimensions.height / localDimensions.height,
        depth: newDimensions.depth / localDimensions.depth
      }
      
      setScalingPreview({
        scalingFactors,
        affectedElements: ['all dimensions']
      })
    } else {
      // Single dimension change
      newDimensions = { ...localDimensions, [dimension]: value }
      setScalingPreview(null)
    }
    
    // Validate constraints
    const isValid = validateDimensions(newDimensions)
    
    if (isValid) {
      setLocalDimensions(newDimensions)
      onDimensionsChange(newDimensions)
    } else {
      // Still update local state for UI feedback, but don't propagate invalid changes
      setLocalDimensions(newDimensions)
    }
  }, [localDimensions, isProportionalScaling, referenceDimension, onDimensionsChange, validateDimensions, connectedElements])

  const handleSliderChange = useCallback((dimension: "width" | "height" | "depth", values: number[]) => {
    handleDimensionChange(dimension, values[0])
  }, [handleDimensionChange])

  const handleInputChange = useCallback((dimension: "width" | "height" | "depth", value: string) => {
    const numValue = Number.parseInt(value) || 0
    const constraint = constraints[dimension]
    const clampedValue = Math.max(constraint.min, Math.min(constraint.max, numValue))
    handleDimensionChange(dimension, clampedValue)
  }, [constraints, handleDimensionChange])

  const handleProportionalScalingToggle = useCallback((enabled: boolean) => {
    setIsProportionalScaling(enabled)
    if (onProportionalScalingChange) {
      onProportionalScalingChange(enabled)
    }
  }, [onProportionalScalingChange])

  const resetToDefaults = useCallback(() => {
    const defaultDimensions = {
      width: furnitureConfig.width,
      height: furnitureConfig.height,
      depth: furnitureConfig.depth,
    }
    setLocalDimensions(defaultDimensions)
    setValidationErrors([])
    onDimensionsChange(defaultDimensions)
  }, [furnitureConfig, onDimensionsChange])

  // Calculate volume and surface area
  const volume = (localDimensions.width * localDimensions.height * localDimensions.depth) / 1000000 // m³
  const surfaceArea =
    (2 *
      (localDimensions.width * localDimensions.height +
        localDimensions.width * localDimensions.depth +
        localDimensions.height * localDimensions.depth)) /
    10000 // m²

  return (
    <div className="space-y-6">
      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-4">
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-red-800">Dimension Constraints</h4>
              {validationErrors.map((error, index) => (
                <p key={index} className="text-xs text-red-600">{error}</p>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Live Scaling Preview */}
      {scalingPreview && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="pt-4">
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-blue-800 flex items-center gap-2">
                <Link className="w-4 h-4" />
                Scaling Preview
              </h4>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="text-center p-2 bg-white rounded">
                  <div className="font-medium">Width</div>
                  <div className="text-blue-600">{(scalingPreview.scalingFactors.width * 100).toFixed(0)}%</div>
                </div>
                <div className="text-center p-2 bg-white rounded">
                  <div className="font-medium">Height</div>
                  <div className="text-blue-600">{(scalingPreview.scalingFactors.height * 100).toFixed(0)}%</div>
                </div>
                <div className="text-center p-2 bg-white rounded">
                  <div className="font-medium">Depth</div>
                  <div className="text-blue-600">{(scalingPreview.scalingFactors.depth * 100).toFixed(0)}%</div>
                </div>
              </div>
              {scalingPreview.affectedElements.length > 0 && (
                <div className="text-xs text-blue-600">
                  Affected: {scalingPreview.affectedElements.join(', ')}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Proportional Scaling Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Link className="w-5 h-5" />
            Scaling Options
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label className="text-sm font-medium">Proportional Scaling</Label>
              <p className="text-xs text-gray-500">
                When enabled, changing one dimension adjusts others proportionally
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={isProportionalScaling}
                onCheckedChange={handleProportionalScalingToggle}
              />
              {isProportionalScaling ? (
                <Link className="w-4 h-4 text-blue-600" />
              ) : (
                <Unlink className="w-4 h-4 text-gray-400" />
              )}
            </div>
          </div>

          {isProportionalScaling && (
            <div className="space-y-3 p-3 bg-blue-50 rounded-md">
              <Label className="text-sm font-medium">Reference Dimension</Label>
              <div className="flex gap-2">
                {(['width', 'height', 'depth'] as const).map((dim) => (
                  <Button
                    key={dim}
                    variant={referenceDimension === dim ? "default" : "outline"}
                    size="sm"
                    className="text-xs capitalize"
                    onClick={() => setReferenceDimension(dim)}
                  >
                    {dim}
                  </Button>
                ))}
              </div>
              <p className="text-xs text-blue-600">
                Changes to {referenceDimension} will scale all dimensions proportionally
              </p>
            </div>
          )}

          <div className="flex justify-between items-center">
            <Button
              variant="outline"
              size="sm"
              onClick={resetToDefaults}
              className="text-xs"
            >
              <RotateCcw className="w-3 h-3 mr-1" />
              Reset to Defaults
            </Button>
            <div className="text-xs text-gray-500">
              Current ratio: {(localDimensions.width / localDimensions.height).toFixed(2)}:1
            </div>
          </div>
        </CardContent>
      </Card>
      {/* Enhanced Dimensions Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Ruler className="w-5 h-5" />
            Furniture Dimensions
            {isProportionalScaling && (
              <Badge variant="secondary" className="text-xs">
                <Link className="w-3 h-3 mr-1" />
                Linked
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Width */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium flex items-center gap-2">
                Width
                {isProportionalScaling && referenceDimension === 'width' && (
                  <Badge variant="outline" className="text-xs px-1 py-0">
                    REF
                  </Badge>
                )}
              </Label>
              <Badge variant={validationErrors.some(e => e.includes('Width')) ? "destructive" : "secondary"}>
                {localDimensions.width} cm
              </Badge>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Slider
                  value={[localDimensions.width]}
                  onValueChange={(values) => handleSliderChange("width", values)}
                  min={constraints.width.min}
                  max={constraints.width.max}
                  step={1}
                  className="w-full"
                  disabled={isProportionalScaling && referenceDimension !== 'width'}
                />
              </div>
              <Input
                type="number"
                value={localDimensions.width}
                onChange={(e) => handleInputChange("width", e.target.value)}
                className="w-20"
                min={constraints.width.min}
                max={constraints.width.max}
                disabled={isProportionalScaling && referenceDimension !== 'width'}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span>{constraints.width.min} cm</span>
              <span>{constraints.width.max} cm</span>
            </div>
          </div>

          <Separator />

          {/* Height */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium flex items-center gap-2">
                Height
                {isProportionalScaling && referenceDimension === 'height' && (
                  <Badge variant="outline" className="text-xs px-1 py-0">
                    REF
                  </Badge>
                )}
              </Label>
              <Badge variant={validationErrors.some(e => e.includes('Height')) ? "destructive" : "secondary"}>
                {localDimensions.height} cm
              </Badge>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Slider
                  value={[localDimensions.height]}
                  onValueChange={(values) => handleSliderChange("height", values)}
                  min={constraints.height.min}
                  max={constraints.height.max}
                  step={1}
                  className="w-full"
                  disabled={isProportionalScaling && referenceDimension !== 'height'}
                />
              </div>
              <Input
                type="number"
                value={localDimensions.height}
                onChange={(e) => handleInputChange("height", e.target.value)}
                className="w-20"
                min={constraints.height.min}
                max={constraints.height.max}
                disabled={isProportionalScaling && referenceDimension !== 'height'}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span>{constraints.height.min} cm</span>
              <span>{constraints.height.max} cm</span>
            </div>
          </div>

          <Separator />

          {/* Depth */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium flex items-center gap-2">
                Depth
                {isProportionalScaling && referenceDimension === 'depth' && (
                  <Badge variant="outline" className="text-xs px-1 py-0">
                    REF
                  </Badge>
                )}
              </Label>
              <Badge variant={validationErrors.some(e => e.includes('Depth')) ? "destructive" : "secondary"}>
                {localDimensions.depth} cm
              </Badge>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Slider
                  value={[localDimensions.depth]}
                  onValueChange={(values) => handleSliderChange("depth", values)}
                  min={constraints.depth.min}
                  max={constraints.depth.max}
                  step={1}
                  className="w-full"
                  disabled={isProportionalScaling && referenceDimension !== 'depth'}
                />
              </div>
              <Input
                type="number"
                value={localDimensions.depth}
                onChange={(e) => handleInputChange("depth", e.target.value)}
                className="w-20"
                min={constraints.depth.min}
                max={constraints.depth.max}
                disabled={isProportionalScaling && referenceDimension !== 'depth'}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span>{constraints.depth.min} cm</span>
              <span>{constraints.depth.max} cm</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Calculations */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Calculator className="w-5 h-5" />
            Calculations
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{volume.toFixed(2)}</div>
              <div className="text-sm text-blue-800">Volume (m³)</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{surfaceArea.toFixed(2)}</div>
              <div className="text-sm text-green-800">Surface (m²)</div>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Aspect Ratio (W:H):</span>
              <span className="font-medium">{(localDimensions.width / localDimensions.height).toFixed(2)}:1</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Footprint:</span>
              <span className="font-medium">
                {localDimensions.width} × {localDimensions.depth} cm
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Material Thickness:</span>
              <span className="font-medium">18mm (Standard)</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Scaling History */}
      {scalingHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <RotateCcw className="w-5 h-5" />
              Scaling History
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {scalingHistory.slice(-3).reverse().map((entry, index) => (
              <div key={index} className="p-3 bg-gray-50 rounded-md text-sm">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium">Scaling Operation #{scalingHistory.length - index}</span>
                  <span className="text-xs text-gray-500">
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-gray-600">From:</span>
                    <div>{entry.oldDimensions.width} × {entry.oldDimensions.height} × {entry.oldDimensions.depth} cm</div>
                  </div>
                  <div>
                    <span className="text-gray-600">To:</span>
                    <div>{entry.newDimensions.width} × {entry.newDimensions.height} × {entry.newDimensions.depth} cm</div>
                  </div>
                </div>
                <div className="mt-2 flex gap-2">
                  <Badge variant="outline" className="text-xs">
                    W: {(entry.scalingFactors.width * 100).toFixed(0)}%
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    H: {(entry.scalingFactors.height * 100).toFixed(0)}%
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    D: {(entry.scalingFactors.depth * 100).toFixed(0)}%
                  </Badge>
                </div>
              </div>
            ))}
            {scalingHistory.length > 3 && (
              <div className="text-xs text-gray-500 text-center">
                Showing last 3 of {scalingHistory.length} operations
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Furniture Type Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Package className="w-5 h-5" />
            {furnitureType.charAt(0).toUpperCase() + furnitureType.slice(1)} Specifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Type:</span>
              <div className="font-medium capitalize">{furnitureType}</div>
            </div>
            <div>
              <span className="text-gray-600">Category:</span>
              <div className="font-medium">Storage Furniture</div>
            </div>
            <div>
              <span className="text-gray-600">Min Width:</span>
              <div className="font-medium">{constraints.width.min} cm</div>
            </div>
            <div>
              <span className="text-gray-600">Max Width:</span>
              <div className="font-medium">{constraints.width.max} cm</div>
            </div>
            <div>
              <span className="text-gray-600">Min Height:</span>
              <div className="font-medium">{constraints.height.min} cm</div>
            </div>
            <div>
              <span className="text-gray-600">Max Height:</span>
              <div className="font-medium">{constraints.height.max} cm</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
