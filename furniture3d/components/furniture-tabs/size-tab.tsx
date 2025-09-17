"use client"

import { useState, useEffect } from "react"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Input } from "@/components/ui/input"
import { FURNITURE_TYPES } from "@/constants/furniture-constants"

interface SizeTabProps {
  furnitureType: string
  dimensions: { 
    width: number
    height: number
    depth: number
  }
  setDimensions: (dimensions: { 
    width: number
    height: number
    depth: number
  }) => void
}

export const SizeTab = ({ 
  furnitureType, 
  dimensions, 
  setDimensions 
}: SizeTabProps) => {
  // Get min/max ranges for the current furniture type
  const ranges = {
    width: {
      min: FURNITURE_TYPES[furnitureType].minWidth || 30,
      max: FURNITURE_TYPES[furnitureType].maxWidth || 200
    },
    height: {
      min: FURNITURE_TYPES[furnitureType].minHeight || 40,
      max: FURNITURE_TYPES[furnitureType].maxHeight || 220
    },
    depth: {
      min: FURNITURE_TYPES[furnitureType].minDepth || 20,
      max: FURNITURE_TYPES[furnitureType].maxDepth || 80
    }
  }
  
  // Local state for input values
  const [widthInput, setWidthInput] = useState(dimensions.width.toString())
  const [heightInput, setHeightInput] = useState(dimensions.height.toString())
  const [depthInput, setDepthInput] = useState(dimensions.depth.toString())
  
  // Update local state when dimensions prop changes
  useEffect(() => {
    setWidthInput(dimensions.width.toString())
    setHeightInput(dimensions.height.toString())
    setDepthInput(dimensions.depth.toString())
  }, [dimensions])
  
  // Handle dimension changes and ensure they're within range
  const handleDimensionChange = (
    dimension: 'width' | 'height' | 'depth', 
    value: number
  ) => {
    // Ensure value is within min/max range
    const clampedValue = Math.max(
      ranges[dimension].min, 
      Math.min(ranges[dimension].max, value)
    )
    
    // Update dimensions
    setDimensions({
      ...dimensions,
      [dimension]: clampedValue
    })
  }
  
  // Handle input change and validate
  const handleInputChange = (
    dimension: 'width' | 'height' | 'depth', 
    value: string,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    // Allow empty string for better UX during typing
    setter(value)
    
    // Only update dimension if value is a valid number
    const numValue = parseFloat(value)
    if (!isNaN(numValue)) {
      handleDimensionChange(dimension, numValue)
    }
  }
  
  // Handle slider change
  const handleSliderChange = (
    dimension: 'width' | 'height' | 'depth', 
    values: number[]
  ) => {
    const value = values[0]
    handleDimensionChange(dimension, value)
  }
  
  return (
    <div className="space-y-6">
      {/* Width control */}
      <div className="space-y-2">
        <div className="flex justify-between">
          <Label htmlFor="width-input">Width (cm)</Label>
          <div className="w-20">
            <Input
              id="width-input"
              type="number"
              value={widthInput}
              onChange={(e) => handleInputChange('width', e.target.value, setWidthInput)}
              min={ranges.width.min}
              max={ranges.width.max}
              className="text-right"
            />
          </div>
        </div>
        <Slider
          id="width-slider"
          value={[dimensions.width]}
          min={ranges.width.min}
          max={ranges.width.max}
          step={1}
          onValueChange={(values) => handleSliderChange('width', values)}
        />
        <div className="flex justify-between text-xs text-gray-500">
          <span>{ranges.width.min}cm</span>
          <span>{ranges.width.max}cm</span>
        </div>
      </div>
      
      {/* Height control */}
      <div className="space-y-2">
        <div className="flex justify-between">
          <Label htmlFor="height-input">Height (cm)</Label>
          <div className="w-20">
            <Input
              id="height-input"
              type="number"
              value={heightInput}
              onChange={(e) => handleInputChange('height', e.target.value, setHeightInput)}
              min={ranges.height.min}
              max={ranges.height.max}
              className="text-right"
            />
          </div>
        </div>
        <Slider
          id="height-slider"
          value={[dimensions.height]}
          min={ranges.height.min}
          max={ranges.height.max}
          step={1}
          onValueChange={(values) => handleSliderChange('height', values)}
        />
        <div className="flex justify-between text-xs text-gray-500">
          <span>{ranges.height.min}cm</span>
          <span>{ranges.height.max}cm</span>
        </div>
      </div>
      
      {/* Depth control */}
      <div className="space-y-2">
        <div className="flex justify-between">
          <Label htmlFor="depth-input">Depth (cm)</Label>
          <div className="w-20">
            <Input
              id="depth-input"
              type="number"
              value={depthInput}
              onChange={(e) => handleInputChange('depth', e.target.value, setDepthInput)}
              min={ranges.depth.min}
              max={ranges.depth.max}
              className="text-right"
            />
          </div>
        </div>
        <Slider
          id="depth-slider"
          value={[dimensions.depth]}
          min={ranges.depth.min}
          max={ranges.depth.max}
          step={1}
          onValueChange={(values) => handleSliderChange('depth', values)}
        />
        <div className="flex justify-between text-xs text-gray-500">
          <span>{ranges.depth.min}cm</span>
          <span>{ranges.depth.max}cm</span>
        </div>
      </div>
    </div>
  )
}
