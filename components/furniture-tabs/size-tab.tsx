"use client"

import { useState, useEffect } from "react"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { RotateCcw, Plus, Minus, Move, RotateCw } from "lucide-react"
import { FURNITURE_TYPES } from "@/constants/furniture-constants"
import { useFurnitureStore } from "@/store/furniture-store"
import { 
  applyComprehensiveScaling,
  calculateScalingFactors,
  type ScalingOptions 
} from "@/utils/dimension-scaling-utils"

interface SizeTabProps {
  furnitureId?: string
}

export function SizeTab({ furnitureId }: SizeTabProps) {
  // Get furniture data from store with safe defaults
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const updateFurniturePosition = useFurnitureStore((state) => state.updateFurniturePosition)
  const updateFurnitureRotation = useFurnitureStore((state) => state.updateFurnitureRotation)
  const updateFurnitureDimensions = useFurnitureStore((state) => state.updateFurnitureDimensions)
  const updateFurnitureDimensionsWithScaling = useFurnitureStore((state) => state.updateFurnitureDimensionsWithScaling)

  // Use the provided furnitureId or fall back to selectedFurnitureId
  const activeFurnitureId = furnitureId || selectedFurnitureId
  const selectedFurniture = roomFurniture.find((f) => f.id === activeFurnitureId)

  // Local state for inputs to prevent constant re-renders
  const [localDimensions, setLocalDimensions] = useState({ width: 100, height: 200, depth: 50 })
  const [localPosition, setLocalPosition] = useState([0, 0, 0])
  const [localRotation, setLocalRotation] = useState([0, 0, 0])

  // Update local state when selected furniture changes
  useEffect(() => {
    if (selectedFurniture) {
      setLocalDimensions(selectedFurniture.dimensions)
      setLocalPosition([
        selectedFurniture.position[0] * 100, // Convert meters to cm
        selectedFurniture.position[1] * 100,
        selectedFurniture.position[2] * 100,
      ])
      setLocalRotation([
        selectedFurniture.rotation[0] * (180 / Math.PI), // Convert radians to degrees
        selectedFurniture.rotation[1] * (180 / Math.PI),
        selectedFurniture.rotation[2] * (180 / Math.PI),
      ])
    }
  }, [selectedFurniture])

  const handleDimensionChange = (key: keyof typeof localDimensions, value: number) => {
    const newDimensions = { ...localDimensions, [key]: value }
    setLocalDimensions(newDimensions)
    if (selectedFurniture && activeFurnitureId) {
      updateFurnitureDimensions(activeFurnitureId, newDimensions)
    }
  }

  const handlePositionChange = (axis: number, value: number) => {
    const newPosition = [...localPosition]
    newPosition[axis] = value
    setLocalPosition(newPosition)
    if (selectedFurniture && activeFurnitureId) {
      // Convert cm to meters for the store
      const positionInMeters: [number, number, number] = [
        newPosition[0] / 100,
        newPosition[1] / 100,
        newPosition[2] / 100,
      ]
      updateFurniturePosition(activeFurnitureId, positionInMeters)
    }
  }

  const handleRotationChange = (axis: number, value: number) => {
    const newRotation = [...localRotation]
    newRotation[axis] = value
    setLocalRotation(newRotation)
    if (selectedFurniture && activeFurnitureId) {
      // Convert degrees to radians for the store
      const rotationInRadians: [number, number, number] = [
        (newRotation[0] * Math.PI) / 180,
        (newRotation[1] * Math.PI) / 180,
        (newRotation[2] * Math.PI) / 180,
      ]
      updateFurnitureRotation(activeFurnitureId, rotationInRadians)
    }
  }

  const resetToDefaults = () => {
    if (!selectedFurniture) return
    const furnitureType = FURNITURE_TYPES[selectedFurniture.type as keyof typeof FURNITURE_TYPES]
    if (!furnitureType) return

    const defaultDimensions = {
      width: furnitureType.width,
      height: furnitureType.height,
      depth: furnitureType.depth,
    }
    const defaultPosition = [0, 0, 0]
    const defaultRotation = [0, 0, 0]

    setLocalDimensions(defaultDimensions)
    setLocalPosition(defaultPosition)
    setLocalRotation(defaultRotation)

    if (activeFurnitureId) {
      updateFurnitureDimensions(activeFurnitureId, defaultDimensions)
      updateFurniturePosition(activeFurnitureId, [0, 0, 0])
      updateFurnitureRotation(activeFurnitureId, [0, 0, 0])
    }
  }

  const adjustSize = (percentage: number) => {
    if (!selectedFurniture) return
    
    const scalingFactor = 1 + percentage / 100
    const newDimensions = {
      width: Math.round(localDimensions.width * scalingFactor),
      height: Math.round(localDimensions.height * scalingFactor),
      depth: Math.round(localDimensions.depth * scalingFactor),
    }
    
    setLocalDimensions(newDimensions)
    if (activeFurnitureId) {
      // Use the scaling-aware update function
      updateFurnitureDimensionsWithScaling(activeFurnitureId, newDimensions, true)
    }
  }

  const adjustDimensionProportionally = (dimension: 'width' | 'height' | 'depth', factor: number) => {
    if (!selectedFurniture) return
    
    const newDimensions = { ...localDimensions }
    newDimensions[dimension] = Math.round(localDimensions[dimension] * factor)
    
    setLocalDimensions(newDimensions)
    if (activeFurnitureId) {
      updateFurnitureDimensionsWithScaling(activeFurnitureId, newDimensions, true)
    }
  }

  const quickRotate = (degrees: number) => {
    if (!selectedFurniture) return
    const newRotation = [...localRotation]
    newRotation[1] = (newRotation[1] + degrees) % 360
    setLocalRotation(newRotation)
    if (activeFurnitureId) {
      const rotationInRadians: [number, number, number] = [
        (newRotation[0] * Math.PI) / 180,
        (newRotation[1] * Math.PI) / 180,
        (newRotation[2] * Math.PI) / 180,
      ]
      updateFurnitureRotation(activeFurnitureId, rotationInRadians)
    }
  }

  // Show message if no furniture is selected
  if (!selectedFurniture) {
    return (
      <div className="space-y-6 p-4">
        <div className="text-center py-8">
          <div className="text-gray-400 mb-4">
            <Move className="h-12 w-12 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Furniture Selected</h3>
          <p className="text-gray-600 mb-4">Select a furniture piece from the canvas to edit its size and position.</p>
          <div className="text-sm text-gray-500">
            <p>• Click on any furniture piece in the 3D view</p>
            <p>• Or add furniture from the library on the left</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Size & Position</h3>
          <p className="text-sm text-gray-600">
            Adjust dimensions and placement of {selectedFurniture.type || "Unknown"}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={resetToDefaults}>
          <RotateCcw className="h-4 w-4 mr-2" />
          Reset
        </Button>
      </div>

      {/* Quick Size Adjustments */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Quick Resize</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => adjustSize(-10)} className="flex-1">
              <Minus className="h-3 w-3 mr-1" />
              -10%
            </Button>
            <Button variant="outline" size="sm" onClick={() => adjustSize(-5)} className="flex-1">
              <Minus className="h-3 w-3 mr-1" />
              -5%
            </Button>
            <Button variant="outline" size="sm" onClick={() => adjustSize(5)} className="flex-1">
              <Plus className="h-3 w-3 mr-1" />
              +5%
            </Button>
            <Button variant="outline" size="sm" onClick={() => adjustSize(10)} className="flex-1">
              <Plus className="h-3 w-3 mr-1" />
              +10%
            </Button>
          </div>
          <div className="text-xs text-gray-500 text-center">
            Current volume:{" "}
            {Math.round((localDimensions.width * localDimensions.height * localDimensions.depth) / 1000)} L
          </div>
        </CardContent>
      </Card>

      {/* Dimensions */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Dimensions (cm)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Width */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="width" className="text-sm font-medium">
                Width
              </Label>
              <Badge variant="secondary" className="text-xs">
                {localDimensions.width} cm
              </Badge>
            </div>
            <div className="flex items-center space-x-3">
              <Input
                id="width"
                type="number"
                value={localDimensions.width}
                onChange={(e) => handleDimensionChange("width", Number.parseInt(e.target.value) || 0)}
                className="w-20 text-sm"
                min="10"
                max="500"
              />
              <Slider
                value={[localDimensions.width]}
                onValueChange={([value]) => handleDimensionChange("width", value)}
                min={20}
                max={300}
                step={1}
                className="flex-1"
              />
            </div>
          </div>

          {/* Height */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="height" className="text-sm font-medium">
                Height
              </Label>
              <Badge variant="secondary" className="text-xs">
                {localDimensions.height} cm
              </Badge>
            </div>
            <div className="flex items-center space-x-3">
              <Input
                id="height"
                type="number"
                value={localDimensions.height}
                onChange={(e) => handleDimensionChange("height", Number.parseInt(e.target.value) || 0)}
                className="w-20 text-sm"
                min="10"
                max="300"
              />
              <Slider
                value={[localDimensions.height]}
                onValueChange={([value]) => handleDimensionChange("height", value)}
                min={20}
                max={250}
                step={1}
                className="flex-1"
              />
            </div>
          </div>

          {/* Depth */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="depth" className="text-sm font-medium">
                Depth
              </Label>
              <Badge variant="secondary" className="text-xs">
                {localDimensions.depth} cm
              </Badge>
            </div>
            <div className="flex items-center space-x-3">
              <Input
                id="depth"
                type="number"
                value={localDimensions.depth}
                onChange={(e) => handleDimensionChange("depth", Number.parseInt(e.target.value) || 0)}
                className="w-20 text-sm"
                min="10"
                max="200"
              />
              <Slider
                value={[localDimensions.depth]}
                onValueChange={([value]) => handleDimensionChange("depth", value)}
                min={20}
                max={100}
                step={1}
                className="flex-1"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* Position */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center">
            <Move className="h-4 w-4 mr-2" />
            Position (cm)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* X Position */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="pos-x" className="text-sm font-medium">
                X (Left/Right)
              </Label>
              <Badge variant="outline" className="text-xs">
                {localPosition[0].toFixed(1)} cm
              </Badge>
            </div>
            <div className="flex items-center space-x-3">
              <Input
                id="pos-x"
                type="number"
                value={localPosition[0].toFixed(1)}
                onChange={(e) => handlePositionChange(0, Number.parseFloat(e.target.value) || 0)}
                className="w-20 text-sm"
                step="0.1"
              />
              <Slider
                value={[localPosition[0]]}
                onValueChange={([value]) => handlePositionChange(0, value)}
                min={-200}
                max={200}
                step={0.5}
                className="flex-1"
              />
            </div>
          </div>

          {/* Z Position */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="pos-z" className="text-sm font-medium">
                Z (Forward/Back)
              </Label>
              <Badge variant="outline" className="text-xs">
                {localPosition[2].toFixed(1)} cm
              </Badge>
            </div>
            <div className="flex items-center space-x-3">
              <Input
                id="pos-z"
                type="number"
                value={localPosition[2].toFixed(1)}
                onChange={(e) => handlePositionChange(2, Number.parseFloat(e.target.value) || 0)}
                className="w-20 text-sm"
                step="0.1"
              />
              <Slider
                value={[localPosition[2]]}
                onValueChange={([value]) => handlePositionChange(2, value)}
                min={-200}
                max={200}
                step={0.5}
                className="flex-1"
              />
            </div>
          </div>

          {/* Y Position */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="pos-y" className="text-sm font-medium">
                Y (Up/Down)
              </Label>
              <Badge variant="outline" className="text-xs">
                {localPosition[1].toFixed(1)} cm
              </Badge>
            </div>
            <div className="flex items-center space-x-3">
              <Input
                id="pos-y"
                type="number"
                value={localPosition[1].toFixed(1)}
                onChange={(e) => handlePositionChange(1, Number.parseFloat(e.target.value) || 0)}
                className="w-20 text-sm"
                step="0.1"
              />
              <Slider
                value={[localPosition[1]]}
                onValueChange={([value]) => handlePositionChange(1, value)}
                min={0}
                max={100}
                step={0.5}
                className="flex-1"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Rotation */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center">
            <RotateCw className="h-4 w-4 mr-2" />
            Rotation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Quick Rotation */}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => quickRotate(-90)} className="flex-1">
              <RotateCcw className="h-3 w-3 mr-1" />
              -90°
            </Button>
            <Button variant="outline" size="sm" onClick={() => quickRotate(-45)} className="flex-1">
              <RotateCcw className="h-3 w-3 mr-1" />
              -45°
            </Button>
            <Button variant="outline" size="sm" onClick={() => quickRotate(45)} className="flex-1">
              <RotateCw className="h-3 w-3 mr-1" />
              +45°
            </Button>
            <Button variant="outline" size="sm" onClick={() => quickRotate(90)} className="flex-1">
              <RotateCw className="h-3 w-3 mr-1" />
              +90°
            </Button>
          </div>

          {/* Y Rotation (most common) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="rot-y" className="text-sm font-medium">
                Y Rotation (Turn)
              </Label>
              <Badge variant="outline" className="text-xs">
                {localRotation[1].toFixed(1)}°
              </Badge>
            </div>
            <div className="flex items-center space-x-3">
              <Input
                id="rot-y"
                type="number"
                value={localRotation[1].toFixed(1)}
                onChange={(e) => handleRotationChange(1, Number.parseFloat(e.target.value) || 0)}
                className="w-20 text-sm"
                step="1"
                min="0"
                max="359"
              />
              <Slider
                value={[localRotation[1]]}
                onValueChange={([value]) => handleRotationChange(1, value)}
                min={0}
                max={359}
                step={1}
                className="flex-1"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Info */}
      <div className="text-xs text-gray-500 space-y-1">
        <p>
          <strong>Tip:</strong> Use keyboard shortcuts for quick adjustments:
        </p>
        <ul className="ml-4 space-y-1">
          <li>• Arrow keys or WASD to move</li>
          <li>• E/R keys to rotate</li>
          <li>• Shift + keys for fine adjustments</li>
          <li>• Drag furniture directly in 3D view</li>
        </ul>
      </div>
    </div>
  )
}
