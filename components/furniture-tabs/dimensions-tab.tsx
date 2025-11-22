"use client"
import type { BevelConfig } from "@/types/furniture-types"
import { BevelTab } from "./bevel-tab"

interface DimensionsTabProps {
  dimensions: {
    width: number
    height: number
    depth: number
  }
  onDimensionsChange: (dimensions: { width: number; height: number; depth: number }) => void
  furnitureType: string
  bevelConfig?: BevelConfig
  onBevelChange?: (config: BevelConfig) => void
}

export function DimensionsTab({
  dimensions,
  onDimensionsChange,
  furnitureType,
  bevelConfig,
  onBevelChange,
}: DimensionsTabProps) {
  const handleBevelChange = (config: BevelConfig) => {
    // Update dimensions when bevel config changes (if present)
    if (typeof config.width === "number" && typeof config.height === "number" && typeof config.depth === "number") {
      onDimensionsChange({
        width: config.width,
        height: config.height,
        depth: config.depth,
      })
    }
    if (typeof onBevelChange === "function") {
      onBevelChange(config)
    }
  }

  const enhancedBevelConfig = {
    bevel: bevelConfig?.bevel ?? "without",
    width: bevelConfig?.width ?? dimensions.width,
    height: bevelConfig?.height ?? dimensions.height,
    depth: bevelConfig?.depth ?? dimensions.depth,
    leftSideHeight: bevelConfig?.leftSideHeight,
    rightSideHeight: bevelConfig?.rightSideHeight,
    topHeight: bevelConfig?.topHeight,
    backDepthUpper: bevelConfig?.backDepthUpper,
    backHeight: bevelConfig?.backHeight,
  }

  return (
    <div className="space-y-6">
      <BevelTab bevelConfig={enhancedBevelConfig} onBevelChange={handleBevelChange} furnitureType={furnitureType} />
    </div>
  )
}
