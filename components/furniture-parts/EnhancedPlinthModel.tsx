"use client"

import { useMemo } from "react"
import * as THREE from "three"
import { RoundedBox } from "@react-three/drei"

interface EnhancedPlinthModelProps {
  position: [number, number, number]
  width: number // in cm
  depth: number // in cm
  height: number // in cm
  materialProps: any
  style?: "standard" | "recessed" | "floating" | "modern"
  color?: string
  hasKickPlate?: boolean
  kickPlateDepth?: number // in cm
}

export function EnhancedPlinthModel({
  position,
  width,
  depth,
  height,
  materialProps,
  style = "standard",
  color,
  hasKickPlate = true,
  kickPlateDepth = 3 // 3cm default
}: EnhancedPlinthModelProps) {
  // Safety checks
  if (!position || position.length !== 3) {
    console.warn('EnhancedPlinthModel: Invalid position array:', position)
    return null
  }

  if (!width || !depth || !height || isNaN(width) || isNaN(depth) || isNaN(height) || width <= 0 || depth <= 0 || height <= 0) {
    console.warn('EnhancedPlinthModel: Invalid dimensions:', { width, depth, height })
    return null
  }

  // Convert cm to meters
  const widthM = width / 100
  const depthM = depth / 100
  const heightM = height / 100
  const kickPlateDepthM = kickPlateDepth / 100

  // Create plinth material
  const plinthMaterial = useMemo(() => {
    if (color) {
      return new THREE.MeshStandardMaterial({
        color: color,
        metalness: 0.1,
        roughness: 0.8
      })
    }
    return materialProps
  }, [color, materialProps])

  // Create kick plate material (slightly darker)
  const kickPlateMaterial = useMemo(() => {
    const baseColor = color || materialProps.color || "#8B4513"
    const darkerColor = new THREE.Color(baseColor).multiplyScalar(0.7)
    
    return new THREE.MeshStandardMaterial({
      color: darkerColor,
      metalness: 0.1,
      roughness: 0.9
    })
  }, [color, materialProps])

  const renderStandardPlinth = () => {
    try {
      return (
        <RoundedBox
          args={[widthM - 0.05, heightM, depthM - 0.05]}
          radius={0.01}
          position={[0, heightM / 2, 0]}
          smoothness={4}
        >
          <primitive object={plinthMaterial} attach="material" />
        </RoundedBox>
      )
    } catch (error) {
      console.error('EnhancedPlinthModel: Error creating standard plinth:', error)
      return null
    }
  }

  const renderRecessedPlinth = () => {
    try {
      return (
        <group>
          {/* Outer frame */}
          <RoundedBox
            args={[widthM, heightM, depthM]}
            radius={0.01}
            position={[0, heightM / 2, 0]}
            smoothness={4}
          >
            <primitive object={plinthMaterial} attach="material" />
          </RoundedBox>

          {/* Recessed area */}
          <RoundedBox
            args={[widthM - 0.1, heightM - 0.02, depthM - 0.1]}
            radius={0.005}
            position={[0, heightM / 2, 0]}
            smoothness={4}
          >
            <meshStandardMaterial color="#222222" />
          </RoundedBox>
        </group>
      )
    } catch (error) {
      console.error('EnhancedPlinthModel: Error creating recessed plinth:', error)
      return null
    }
  }

  const renderFloatingPlinth = () => {
    try {
      return (
        <group>
          {/* Main plinth body */}
          <RoundedBox
            args={[widthM - 0.1, heightM * 0.6, depthM - 0.1]}
            radius={0.01}
            position={[0, heightM * 0.3, 0]}
            smoothness={4}
          >
            <primitive object={plinthMaterial} attach="material" />
          </RoundedBox>

          {/* Floating effect - shadow gap */}
          <RoundedBox
            args={[widthM - 0.05, heightM * 0.1, depthM - 0.05]}
            radius={0.005}
            position={[0, heightM * 0.05, 0]}
            smoothness={4}
          >
            <meshStandardMaterial color="#000000" transparent opacity={0.3} />
          </RoundedBox>
        </group>
      )
    } catch (error) {
      console.error('EnhancedPlinthModel: Error creating floating plinth:', error)
      return null
    }
  }

  const renderModernPlinth = () => {
    try {
      return (
        <group>
          {/* Main body with beveled edges */}
          <RoundedBox
            args={[widthM - 0.05, heightM, depthM - 0.05]}
            radius={0.02}
            position={[0, heightM / 2, 0]}
            smoothness={8}
          >
            <primitive object={plinthMaterial} attach="material" />
          </RoundedBox>

          {/* Top accent strip */}
          <RoundedBox
            args={[widthM - 0.1, heightM * 0.1, depthM - 0.1]}
            radius={0.005}
            position={[0, heightM * 0.95, 0]}
            smoothness={4}
          >
            <meshStandardMaterial color="#444444" metalness={0.3} roughness={0.7} />
          </RoundedBox>
        </group>
      )
    } catch (error) {
      console.error('EnhancedPlinthModel: Error creating modern plinth:', error)
      return null
    }
  }

  const renderKickPlate = () => {
    if (!hasKickPlate) return null

    try {
      return (
        <RoundedBox
          args={[widthM - 0.1, kickPlateDepthM, depthM - 0.1]}
          radius={0.005}
          position={[0, kickPlateDepthM / 2, depthM / 2 - kickPlateDepthM / 2]}
          smoothness={4}
        >
          <primitive object={kickPlateMaterial} attach="material" />
        </RoundedBox>
      )
    } catch (error) {
      console.error('EnhancedPlinthModel: Error creating kick plate:', error)
      return null
    }
  }

  return (
    <group position={position}>
      {/* Main plinth based on style */}
      {style === "standard" && renderStandardPlinth()}
      {style === "recessed" && renderRecessedPlinth()}
      {style === "floating" && renderFloatingPlinth()}
      {style === "modern" && renderModernPlinth()}

      {/* Kick plate */}
      {renderKickPlate()}
    </group>
  )
}
