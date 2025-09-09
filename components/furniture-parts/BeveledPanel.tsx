"use client"

import React, { useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'

interface BeveledPanelProps {
  dimensions: [number, number, number] // width, height, depth
  position: [number, number, number]
  bevelConfig?: {
    type: "none" | "left" | "right" | "back" | "front" | "multiple"
    depth: number
    angle?: number
    edges?: Array<{
      edge: "left" | "right" | "back" | "front"
      depth: number
      angle?: number
      material?: string
      color?: string
    }>
  }
  material?: any
  bevelMaterial?: any
  edgeRadius?: number
  smoothness?: number
}

export function BeveledPanel({
  dimensions,
  position,
  bevelConfig,
  material,
  bevelMaterial,
  edgeRadius = 0.002,
  smoothness = 4
}: BeveledPanelProps) {
  const [width, height, depth] = dimensions

  // Helper function to check if an edge should be beveled
  const shouldBevelEdge = (edge: "left" | "right" | "back" | "front") => {
    if (!bevelConfig || bevelConfig.type === "none") return false;
    
    if (bevelConfig.type === "multiple") {
      return bevelConfig.edges?.some(e => e.edge === edge) || false;
    }
    
    return bevelConfig.type === edge;
  };

  // Helper function to get bevel depth for a specific edge
  const getBevelDepthForEdge = (edge: "left" | "right" | "back" | "front") => {
    if (!bevelConfig || bevelConfig.type === "none") return 0;
    
    if (bevelConfig.type === "multiple") {
      const edgeConfig = bevelConfig.edges?.find(e => e.edge === edge);
      return edgeConfig ? edgeConfig.depth / 100 : 0;
    }
    
    return bevelConfig.type === edge ? bevelConfig.depth / 100 : 0;
  };

  // Helper function to get bevel angle for a specific edge
  const getBevelAngleForEdge = (edge: "left" | "right" | "back" | "front") => {
    if (!bevelConfig || bevelConfig.type === "none") return 45;
    
    if (bevelConfig.type === "multiple") {
      const edgeConfig = bevelConfig.edges?.find(e => e.edge === edge);
      return edgeConfig?.angle || bevelConfig.angle || 45;
    }
    
    return bevelConfig.angle || 45;
  };

  // Calculate adjusted dimensions based on bevels
  const adjustedDimensions = useMemo(() => {
    const leftBevel = getBevelDepthForEdge("left")
    const rightBevel = getBevelDepthForEdge("right")
    const backBevel = getBevelDepthForEdge("back")
    const frontBevel = getBevelDepthForEdge("front")

    return {
      width: width - leftBevel - rightBevel,
      height: height,
      depth: depth - backBevel - frontBevel,
      leftOffset: leftBevel,
      rightOffset: rightBevel,
      backOffset: backBevel,
      frontOffset: frontBevel
    }
  }, [width, height, depth, bevelConfig])

  // Create custom geometry for angled bevels
  const createBevelGeometry = (edge: "left" | "right" | "back" | "front", bevelDepth: number, angle: number): [number, number, number] => {
    // Calculate the actual cut depth based on angle
    const angleRad = (angle * Math.PI) / 180
    const cutDepth = bevelDepth / Math.tan(angleRad)

    // For now, we'll use simple box geometry, but this could be enhanced
    // with custom buffer geometry for true angled cuts
    switch (edge) {
      case "left":
        return [bevelDepth, height, depth]
      case "right":
        return [bevelDepth, height, depth]
      case "back":
        return [width, height, bevelDepth]
      case "front":
        return [width, height, bevelDepth]
      default:
        return [bevelDepth, height, depth]
    }
  }

  if (!bevelConfig || bevelConfig.type === "none") {
    // Simple panel without bevels
    return (
      <RoundedBox
        args={[width, height, depth]}
        radius={edgeRadius}
        position={position}
        smoothness={smoothness}
      >
        {material}
      </RoundedBox>
    )
  }

  // Panel with bevels
  return (
    <group position={position}>
      {/* Main panel body */}
      <RoundedBox
        args={[adjustedDimensions.width, adjustedDimensions.height, adjustedDimensions.depth]}
        radius={edgeRadius}
        position={[
          (adjustedDimensions.leftOffset - adjustedDimensions.rightOffset) / 2,
          0,
          (adjustedDimensions.backOffset - adjustedDimensions.frontOffset) / 2
        ]}
        smoothness={smoothness}
      >
        {material}
      </RoundedBox>

      {/* Left bevel */}
      {shouldBevelEdge("left") && (
        <mesh position={[
          -width / 2 + getBevelDepthForEdge("left") / 2,
          0,
          (adjustedDimensions.backOffset - adjustedDimensions.frontOffset) / 2
        ]}>
          <boxGeometry args={createBevelGeometry("left", getBevelDepthForEdge("left"), getBevelAngleForEdge("left"))} />
          {bevelMaterial || material}
        </mesh>
      )}

      {/* Right bevel */}
      {shouldBevelEdge("right") && (
        <mesh position={[
          width / 2 - getBevelDepthForEdge("right") / 2,
          0,
          (adjustedDimensions.backOffset - adjustedDimensions.frontOffset) / 2
        ]}>
          <boxGeometry args={createBevelGeometry("right", getBevelDepthForEdge("right"), getBevelAngleForEdge("right"))} />
          {bevelMaterial || material}
        </mesh>
      )}

      {/* Back bevel */}
      {shouldBevelEdge("back") && (
        <mesh position={[
          (adjustedDimensions.leftOffset - adjustedDimensions.rightOffset) / 2,
          0,
          depth / 2 - getBevelDepthForEdge("back") / 2
        ]}>
          <boxGeometry args={createBevelGeometry("back", getBevelDepthForEdge("back"), getBevelAngleForEdge("back"))} />
          {bevelMaterial || material}
        </mesh>
      )}

      {/* Front bevel */}
      {shouldBevelEdge("front") && (
        <mesh position={[
          (adjustedDimensions.leftOffset - adjustedDimensions.rightOffset) / 2,
          0,
          -depth / 2 + getBevelDepthForEdge("front") / 2
        ]}>
          <boxGeometry args={createBevelGeometry("front", getBevelDepthForEdge("front"), getBevelAngleForEdge("front"))} />
          {bevelMaterial || material}
        </mesh>
      )}
    </group>
  )
}
