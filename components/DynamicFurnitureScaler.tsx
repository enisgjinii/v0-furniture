/**
 * Dynamic Furniture Scaler Component
 * Handles dynamic size adjustments with proper 3D scaling and connected element updates
 */

"use client"

import { useEffect, useCallback } from "react"
import { useFurnitureStore } from "@/store/furniture-store"
import { dimensionsEqual } from "@/utils/dimension-scaling-utils"
import type { Dimensions } from "@/types/furniture-types"

interface DynamicFurnitureScalerProps {
  /** The furniture ID to monitor for dimension changes */
  furnitureId: string | null
  /** Whether to enable automatic scaling of connected elements */
  enableAutoScaling?: boolean
  /** Callback when scaling is applied */
  onScalingApplied?: (oldDimensions: Dimensions, newDimensions: Dimensions) => void
}

export function DynamicFurnitureScaler({
  furnitureId,
  enableAutoScaling = true,
  onScalingApplied
}: DynamicFurnitureScalerProps) {
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const triggerModelRefresh = useFurnitureStore((state) => state.triggerModelRefresh)
  const updateFurnitureDimensionsWithScaling = useFurnitureStore((state) => state.updateFurnitureDimensionsWithScaling)
  
  const selectedFurniture = furnitureId ? roomFurniture.find((item) => item.id === furnitureId) : null

  // Monitor dimensions changes and apply scaling when needed
  useEffect(() => {
    if (!selectedFurniture || !enableAutoScaling) return

    // Store the current dimensions for comparison
    const currentDimensions = selectedFurniture.dimensions
    
    // This effect will run when dimensions change
    // The scaling logic is handled in the store's updateFurnitureDimensionsWithScaling method
    
  }, [selectedFurniture?.dimensions, enableAutoScaling, onScalingApplied])

  // Handle manual dimension updates with scaling
  const handleDimensionUpdate = useCallback((
    newDimensions: Dimensions,
    withScaling: boolean = enableAutoScaling
  ) => {
    if (!furnitureId || !selectedFurniture) return

    const oldDimensions = selectedFurniture.dimensions
    
    // Use the scaling-aware update method
    updateFurnitureDimensionsWithScaling(furnitureId, newDimensions, withScaling)
    
    // Trigger 3D model refresh to ensure visual updates
    triggerModelRefresh()
    
    // Notify parent component of scaling application
    if (onScalingApplied && !dimensionsEqual(oldDimensions, newDimensions)) {
      onScalingApplied(oldDimensions, newDimensions)
    }
  }, [furnitureId, selectedFurniture, enableAutoScaling, updateFurnitureDimensionsWithScaling, triggerModelRefresh, onScalingApplied])

  // Expose the scaling function for external use
  if (typeof window !== 'undefined') {
    // Attach to window for debugging purposes in development
    (window as any).dynamicFurnitureScaler = {
      updateDimensions: handleDimensionUpdate,
      currentFurniture: selectedFurniture,
      enableAutoScaling
    }
  }

  // This component doesn't render anything visible
  return null
}

/**
 * Hook for using dynamic furniture scaling
 */
export function useDynamicFurnitureScaling(furnitureId: string | null) {
  const updateFurnitureDimensionsWithScaling = useFurnitureStore((state) => state.updateFurnitureDimensionsWithScaling)
  const triggerModelRefresh = useFurnitureStore((state) => state.triggerModelRefresh)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  
  const selectedFurniture = furnitureId ? roomFurniture.find((item) => item.id === furnitureId) : null

  const updateDimensions = useCallback((
    newDimensions: Dimensions,
    enableScaling: boolean = true
  ) => {
    if (!furnitureId) return

    updateFurnitureDimensionsWithScaling(furnitureId, newDimensions, enableScaling)
    triggerModelRefresh()
  }, [furnitureId, updateFurnitureDimensionsWithScaling, triggerModelRefresh])

  const updateSingleDimension = useCallback((
    dimension: 'width' | 'height' | 'depth',
    value: number,
    enableScaling: boolean = true
  ) => {
    if (!selectedFurniture) return

    const newDimensions = {
      ...selectedFurniture.dimensions,
      [dimension]: value
    }

    updateDimensions(newDimensions, enableScaling)
  }, [selectedFurniture, updateDimensions])

  return {
    selectedFurniture,
    updateDimensions,
    updateSingleDimension,
    currentDimensions: selectedFurniture?.dimensions
  }
}