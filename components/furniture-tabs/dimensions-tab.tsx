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
  bevelConfig = { type: "none" },
  onBevelChange = () => {},
}: DimensionsTabProps) {
  const handleBevelChange = (config: BevelConfig) => {
    // Update dimensions when bevel config changes
    if (config.width !== undefined && config.height !== undefined && config.depth !== undefined) {
      onDimensionsChange({
        width: config.width,
        height: config.height,
        depth: config.depth,
      })
    }
    onBevelChange(config)
  }

  const enhancedBevelConfig = {
    ...bevelConfig,
    width: dimensions.width,
    height: dimensions.height,
    depth: dimensions.depth,
  }

  return (
    <div className="space-y-6">
      <BevelTab bevelConfig={enhancedBevelConfig} onBevelChange={handleBevelChange} />
    </div>
  )
}
