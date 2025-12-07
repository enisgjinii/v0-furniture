import type { BevelConfig, Dimensions } from "@/types/furniture-types"

const clampNumber = (value: number, min: number, max: number) => {
  if (Number.isNaN(value)) return min
  if (value < min) return min
  if (value > max) return max
  return value
}

const clampHeight = (value: number | undefined, maxHeight: number) => {
  if (typeof value !== "number") {
    return maxHeight
  }
  return clampNumber(value, 0, maxHeight)
}

const clampDepth = (value: number | undefined, maxDepth: number) => {
  if (typeof value !== "number") {
    return 0
  }
  return clampNumber(value, 0, maxDepth)
}

const deriveDimensions = (config: BevelConfig, fallback: Dimensions) => ({
  width: typeof config.width === "number" ? config.width : fallback.width,
  height: typeof config.height === "number" ? config.height : fallback.height,
  depth: typeof config.depth === "number" ? config.depth : fallback.depth,
})

export function normalizeBevelConfig(config: BevelConfig, fallbackDimensions: Dimensions): BevelConfig {
  const dimensions = deriveDimensions(config, fallbackDimensions)
  const nextConfig: BevelConfig = {
    ...config,
    width: dimensions.width,
    height: dimensions.height,
    depth: dimensions.depth,
  }

  const fullHeight = dimensions.height

  const setAllCorners = (value: number) => {
    nextConfig.frontLeftTopY = value
    nextConfig.frontRightTopY = value
    nextConfig.backLeftTopY = value
    nextConfig.backRightTopY = value
  }

  switch (config.bevel) {
    case "left": {
      const leftHeight = clampHeight(config.leftSideHeight ?? config.frontLeftTopY, fullHeight)
      const topHeight = clampHeight(config.topHeight ?? config.frontRightTopY, fullHeight)
      // topWidth is the width of the main top panel (default to 50% of width if not set)
      const topWidth = config.topWidth ?? Math.round(dimensions.width * 0.5)
      nextConfig.leftSideHeight = leftHeight
      nextConfig.topHeight = topHeight
      nextConfig.topWidth = topWidth
      nextConfig.frontLeftTopY = leftHeight
      nextConfig.backLeftTopY = leftHeight
      nextConfig.frontRightTopY = topHeight
      nextConfig.backRightTopY = topHeight
      break
    }
    case "right": {
      const rightHeight = clampHeight(config.rightSideHeight ?? config.frontRightTopY, fullHeight)
      const topHeight = clampHeight(config.topHeight ?? config.frontLeftTopY, fullHeight)
      // topWidth is the width of the main top panel (default to 50% of width if not set)
      const topWidth = config.topWidth ?? Math.round(dimensions.width * 0.5)
      nextConfig.rightSideHeight = rightHeight
      nextConfig.topHeight = topHeight
      nextConfig.topWidth = topWidth
      nextConfig.frontRightTopY = rightHeight
      nextConfig.backRightTopY = rightHeight
      nextConfig.frontLeftTopY = topHeight
      nextConfig.backLeftTopY = topHeight
      break
    }
    case "back": {
      const backHeight = clampHeight(config.backHeight, fullHeight)
      const bevelDepth = clampDepth(config.backDepthUpper, dimensions.depth)
      nextConfig.backHeight = backHeight
      nextConfig.backDepthUpper = bevelDepth
      nextConfig.frontLeftTopY = fullHeight
      nextConfig.frontRightTopY = fullHeight
      nextConfig.backLeftTopY = backHeight
      nextConfig.backRightTopY = backHeight
      break
    }
    default: {
      nextConfig.leftSideHeight = fullHeight
      nextConfig.rightSideHeight = fullHeight
      nextConfig.topHeight = fullHeight
      nextConfig.backHeight = fullHeight
      nextConfig.backDepthUpper = 0
      setAllCorners(fullHeight)
      break
    }
  }

  if (config.bevel !== "back") {
    nextConfig.backDepthUpper = 0
    nextConfig.backHeight = fullHeight
  }

  return nextConfig
}
