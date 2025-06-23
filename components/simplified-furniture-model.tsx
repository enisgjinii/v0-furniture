"use client"

import type React from "react"
import { useRef, useMemo } from "react"
import * as THREE from "three"
import { useFrame } from "@react-three/fiber"

interface SimplifiedFurnitureModelProps {
  type: "table" | "closet" | "cabinet" | "desk" | "sideboard" | "bookshelf"
  width: number
  depth: number
  height: number
  position: [number, number, number]
  color: string
  texture?: string
  modelKey: string
  baseConfig?: {
    type: "standard" | "angled"
    height: number
  }
}

const SimplifiedFurnitureModel: React.FC<SimplifiedFurnitureModelProps> = ({
  type,
  width,
  depth,
  height,
  position,
  color,
  texture,
  modelKey,
  baseConfig = { type: "standard", height: 0 },
}) => {
  const groupRef = useRef<THREE.Group>(null)

  // Create a simple box geometry instead of loading GLB files
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.8,
        metalness: 0.1,
      }),
    [color],
  )

  useFrame(() => {
    // Optional: Add animation here if needed
  })

  const renderTable = () => {
    return (
      <group>
        {/* Table top */}
        <mesh material={material} position={[0, height / 200, 0]}>
          <boxGeometry args={[width / 100, height / 400, depth / 100]} />
        </mesh>
        {/* Table legs */}
        {[
          [width / 250, 0, depth / 250],
          [-width / 250, 0, depth / 250],
          [width / 250, 0, -depth / 250],
          [-width / 250, 0, -depth / 250],
        ].map((legPos, index) => (
          <mesh key={index} position={legPos as [number, number, number]} material={material}>
            <cylinderGeometry args={[0.02, 0.02, height / 100]} />
          </mesh>
        ))}
      </group>
    )
  }

  const renderBookshelf = () => {
    return renderBookshelfInternals(true)
  }

  const renderBookshelfInternals = (applyBaseOffset: boolean) => {
    const baseOffset = applyBaseOffset && baseConfig.type !== "standard" ? baseConfig.height / 100 : 0

    return (
      <>
        {/* Main body */}
        <mesh material={material} position={[0, baseOffset + height / 200, 0]}>
          <boxGeometry args={[width / 100, height / 100, depth / 100]} />
        </mesh>
        {/* Base (optional) */}
        {baseConfig.type !== "standard" && (
          <mesh material={material} position={[0, baseConfig.height / 200, 0]}>
            <boxGeometry args={[width / 100, baseConfig.height / 100, depth / 100]} />
          </mesh>
        )}
      </>
    )
  }

  const renderCabinet = () => {
    return (
      <mesh material={material} position={[0, height / 200, 0]}>
        <boxGeometry args={[width / 100, height / 100, depth / 100]} />
      </mesh>
    )
  }

  const renderDesk = () => {
    return (
      <group>
        {/* Desk top */}
        <mesh material={material} position={[0, height / 120, 0]}>
          <boxGeometry args={[width / 100, height / 400, depth / 100]} />
        </mesh>
        {/* Desk support */}
        <mesh material={material} position={[0, height / 400, 0]}>
          <boxGeometry args={[width / 150, height / 150, depth / 150]} />
        </mesh>
      </group>
    )
  }

  const renderSideboard = () => {
    return (
      <mesh material={material} position={[0, height / 200, 0]}>
        <boxGeometry args={[width / 100, height / 100, depth / 100]} />
      </mesh>
    )
  }

  // Render different furniture types
  const renderFurniture = () => {
    switch (type) {
      case "table":
        return renderTable()
      case "closet":
        return renderBookshelfInternals(false)
      case "cabinet":
        return renderCabinet()
      case "desk":
        return renderDesk()
      case "sideboard":
        return renderSideboard()
      default:
        return renderBookshelf()
    }
  }

  return (
    <group ref={groupRef} position={position} key={modelKey}>
      <group position={[0, 0, 0]}>{renderFurniture()}</group>
    </group>
  )
}

// Export both as named and default export to handle different import styles
export { SimplifiedFurnitureModel }
export default SimplifiedFurnitureModel
