"use client"

import { useMemo } from "react"
import * as THREE from "three"
import { EnhancedLegModel } from "./EnhancedLegModel"
import { EnhancedPlinthModel } from "./EnhancedPlinthModel"

interface BaseConfig {
  type: "standard" | "legs" | "plinth" | "floating"
  height: number // in cm
  legStyle?: "round" | "square" | "angled" | "tapered" | "hairpin" | "hairpin-modern"
  legColor?: string
  hasAdjustableFeet?: boolean
  selectedLegId?: string
  furnitureLegId?: string
  plinthStyle?: "standard" | "recessed" | "floating" | "modern"
  hasKickPlate?: boolean
  kickPlateDepth?: number
}

interface EnhancedBaseRendererProps {
  baseConfig: BaseConfig
  width: number // in cm
  depth: number // in cm
  materialProps: any
  position?: [number, number, number]
}

export function EnhancedBaseRenderer({
  baseConfig,
  width,
  depth,
  materialProps,
  position = [0, 0, 0]
}: EnhancedBaseRendererProps) {
  // Safety check for baseConfig
  if (!baseConfig) {
    console.warn('EnhancedBaseRenderer: baseConfig is undefined')
    return null
  }
  // Calculate leg positions based on furniture dimensions
  const legPositions = useMemo(() => {
    if (baseConfig.type !== "legs") return []

    // Safety checks for dimensions
    if (!width || !depth || isNaN(width) || isNaN(depth) || width <= 0 || depth <= 0) {
      console.warn('EnhancedBaseRenderer: Invalid dimensions for leg calculation:', { width, depth })
      return []
    }

    const widthM = width / 100
    const depthM = depth / 100
    
    // Calculate optimal leg spacing
    const minLegSpacing = 0.3 // 30cm minimum spacing
    const maxLegSpacing = 0.8 // 80cm maximum spacing
    const legSpacing = Math.min(maxLegSpacing, Math.max(minLegSpacing, widthM / 3))
    
    // Calculate number of legs needed
    const legCount = Math.max(2, Math.min(4, Math.floor(widthM / legSpacing) + 1))
    
    // Calculate leg positions
    const positions: [number, number, number][] = []
    
    if (legCount === 2) {
      // Two legs at the front corners
      // Position legs so their bottom is at Y=0 and they extend to baseConfig.height
      const legY = baseConfig.height / 100 / 2 // Center the legs vertically between ground and furniture
      positions.push(
        [-widthM / 2 + 0.05, legY, -depthM / 2 + 0.05],
        [widthM / 2 - 0.05, legY, -depthM / 2 + 0.05]
      )
    } else if (legCount === 3) {
      // Three legs - two at front, one at center back
      const legY = baseConfig.height / 100 / 2
      positions.push(
        [-widthM / 2 + 0.05, legY, -depthM / 2 + 0.05],
        [widthM / 2 - 0.05, legY, -depthM / 2 + 0.05],
        [0, legY, depthM / 2 - 0.05]
      )
    } else {
      // Four legs at all corners
      const legY = baseConfig.height / 100 / 2
      positions.push(
        [-widthM / 2 + 0.05, legY, -depthM / 2 + 0.05],
        [widthM / 2 - 0.05, legY, -depthM / 2 + 0.05],
        [-widthM / 2 + 0.05, legY, depthM / 2 - 0.05],
        [widthM / 2 - 0.05, legY, depthM / 2 - 0.05]
      )
    }
    
    return positions
  }, [baseConfig.type, baseConfig.height, width, depth])

  // Calculate leg thickness based on style and furniture size
  const legThickness = useMemo(() => {
    if (baseConfig.type !== "legs") return 4
    
    // Safety checks for dimensions
    if (!width || !depth || isNaN(width) || isNaN(depth) || width <= 0 || depth <= 0) {
      console.warn('EnhancedBaseRenderer: Invalid dimensions for leg thickness calculation:', { width, depth })
      return 4 // Default thickness
    }
    
    const baseThickness = 4 // 4cm base thickness
    const sizeFactor = Math.min(2, Math.max(0.5, (width + depth) / 200)) // Scale based on furniture size
    
    switch (baseConfig.legStyle) {
      case "round":
        return baseThickness * sizeFactor
      case "square":
        return baseThickness * sizeFactor
      case "angled":
        return baseThickness * sizeFactor * 1.2
      case "tapered":
        return baseThickness * sizeFactor
      case "hairpin":
        return baseThickness * sizeFactor * 0.8
      case "hairpin-modern":
        return baseThickness * sizeFactor * 0.8
      default:
        return baseThickness * sizeFactor
    }
  }, [baseConfig.type, baseConfig.legStyle, width, depth])

  const renderLegs = () => {
    if (baseConfig.type !== "legs") return null

    // Safety checks
    if (!baseConfig.height || isNaN(baseConfig.height)) {
      console.warn('EnhancedBaseRenderer: Invalid height value for legs:', baseConfig.height)
      return null
    }

    return (
      <>
        {legPositions.map((position, index) => {
          // Additional safety check for position array
          if (!position || position.length !== 3) {
            console.warn('EnhancedBaseRenderer: Invalid leg position:', position)
            return null
          }
          
          return (
            <EnhancedLegModel
              key={index}
              position={position}
              legStyle={baseConfig.legStyle || "round"}
              legColor={baseConfig.legColor || "#222222"}
              height={baseConfig.height}
              thickness={legThickness}
              hasAdjustableFeet={baseConfig.hasAdjustableFeet || false}
            />
          )
        })}
      </>
    )
  }

  const renderPlinth = () => {
    if (baseConfig.type !== "plinth") return null

    // Safety checks
    if (!baseConfig.height || isNaN(baseConfig.height)) {
      console.warn('EnhancedBaseRenderer: Invalid height value for plinth:', baseConfig.height)
      return null
    }

    if (!width || !depth || isNaN(width) || isNaN(depth)) {
      console.warn('EnhancedBaseRenderer: Invalid dimensions for plinth:', { width, depth })
      return null
    }

    return (
      <EnhancedPlinthModel
        position={[0, 0, 0]}
        width={width}
        depth={depth}
        height={baseConfig.height}
        materialProps={materialProps}
        style={baseConfig.plinthStyle || "standard"}
        hasKickPlate={baseConfig.hasKickPlate || false}
        kickPlateDepth={baseConfig.kickPlateDepth || 3}
      />
    )
  }

  const renderFloatingBase = () => {
    if (baseConfig.type !== "floating") return null

    // Safety checks
    if (!width || !depth || isNaN(width) || isNaN(depth)) {
      console.warn('EnhancedBaseRenderer: Invalid dimensions for floating base:', { width, depth })
      return null
    }

    // Floating base is just a subtle shadow/indicator
    return (
      <mesh position={[0, 0.01, 0]}>
        <planeGeometry args={[width / 100, depth / 100]} />
        <meshStandardMaterial 
          color="#000000" 
          transparent 
          opacity={0.1} 
          side={THREE.DoubleSide}
        />
      </mesh>
    )
  }

  return (
    <group position={position}>
      {renderLegs()}
      {renderPlinth()}
      {renderFloatingBase()}
    </group>
  )
}
