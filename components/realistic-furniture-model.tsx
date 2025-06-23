"use client"

import { useMemo } from "react"

interface RealisticFurnitureModelProps {
  type: string
  dimensions: {
    width: number
    height: number
    depth: number
  }
  position: [number, number, number]
  materialColor?: string
}

export function RealisticFurnitureModel({
  type,
  dimensions,
  position,
  materialColor = "#8B4513",
}: RealisticFurnitureModelProps) {
  // Convert dimensions from cm to meters
  const width = dimensions.width / 100
  const height = dimensions.height / 100
  const depth = dimensions.depth / 100

  // Position furniture so bottom sits on floor (Y=0)
  const furniturePosition: [number, number, number] = [
    position[0],
    position[1], // Use the passed position directly
    position[2],
  ]

  const furnitureModel = useMemo(() => {
    switch (type.toLowerCase()) {
      case "closet":
      case "wardrobe":
        return (
          <group position={furniturePosition}>
            {/* Main cabinet body */}
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[width, height, depth]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>

            {/* Door frames */}
            <mesh position={[-width * 0.25, 0, depth * 0.51]}>
              <boxGeometry args={[width * 0.45, height * 0.9, 0.02]} />
              <meshStandardMaterial color="#f0f0f0" />
            </mesh>
            <mesh position={[width * 0.25, 0, depth * 0.51]}>
              <boxGeometry args={[width * 0.45, height * 0.9, 0.02]} />
              <meshStandardMaterial color="#f0f0f0" />
            </mesh>

            {/* Door handles */}
            <mesh position={[-width * 0.1, 0, depth * 0.52]}>
              <cylinderGeometry args={[0.01, 0.01, 0.05]} />
              <meshStandardMaterial color="#666666" />
            </mesh>
            <mesh position={[width * 0.1, 0, depth * 0.52]}>
              <cylinderGeometry args={[0.01, 0.01, 0.05]} />
              <meshStandardMaterial color="#666666" />
            </mesh>
          </group>
        )

      case "table":
        return (
          <group position={furniturePosition}>
            {/* Table top */}
            <mesh position={[0, height * 0.4, 0]}>
              <boxGeometry args={[width, height * 0.1, depth]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>

            {/* Table legs */}
            <mesh position={[-width * 0.4, -height * 0.1, -depth * 0.4]}>
              <cylinderGeometry args={[0.02, 0.02, height * 0.8]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>
            <mesh position={[width * 0.4, -height * 0.1, -depth * 0.4]}>
              <cylinderGeometry args={[0.02, 0.02, height * 0.8]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>
            <mesh position={[-width * 0.4, -height * 0.1, depth * 0.4]}>
              <cylinderGeometry args={[0.02, 0.02, height * 0.8]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>
            <mesh position={[width * 0.4, -height * 0.1, depth * 0.4]}>
              <cylinderGeometry args={[0.02, 0.02, height * 0.8]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>
          </group>
        )

      case "cabinet":
        return (
          <group position={furniturePosition}>
            {/* Main cabinet body */}
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[width, height, depth]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>

            {/* Cabinet doors */}
            <mesh position={[-width * 0.25, 0, depth * 0.51]}>
              <boxGeometry args={[width * 0.45, height * 0.8, 0.02]} />
              <meshStandardMaterial color="#f0f0f0" />
            </mesh>
            <mesh position={[width * 0.25, 0, depth * 0.51]}>
              <boxGeometry args={[width * 0.45, height * 0.8, 0.02]} />
              <meshStandardMaterial color="#f0f0f0" />
            </mesh>

            {/* Handles */}
            <mesh position={[-width * 0.1, 0, depth * 0.52]}>
              <boxGeometry args={[0.02, 0.1, 0.02]} />
              <meshStandardMaterial color="#666666" />
            </mesh>
            <mesh position={[width * 0.1, 0, depth * 0.52]}>
              <boxGeometry args={[0.02, 0.1, 0.02]} />
              <meshStandardMaterial color="#666666" />
            </mesh>
          </group>
        )

      case "desk":
        return (
          <group position={furniturePosition}>
            {/* Desktop */}
            <mesh position={[0, height * 0.4, 0]}>
              <boxGeometry args={[width, height * 0.05, depth]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>

            {/* Desk pedestal */}
            <mesh position={[width * 0.3, -height * 0.1, 0]}>
              <boxGeometry args={[width * 0.3, height * 0.7, depth * 0.8]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>
          </group>
        )

      case "sideboard":
        return (
          <group position={furniturePosition}>
            {/* Main body */}
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[width, height, depth]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>

            {/* Three doors */}
            <mesh position={[-width * 0.33, 0, depth * 0.51]}>
              <boxGeometry args={[width * 0.28, height * 0.8, 0.02]} />
              <meshStandardMaterial color="#f0f0f0" />
            </mesh>
            <mesh position={[0, 0, depth * 0.51]}>
              <boxGeometry args={[width * 0.28, height * 0.8, 0.02]} />
              <meshStandardMaterial color="#f0f0f0" />
            </mesh>
            <mesh position={[width * 0.33, 0, depth * 0.51]}>
              <boxGeometry args={[width * 0.28, height * 0.8, 0.02]} />
              <meshStandardMaterial color="#f0f0f0" />
            </mesh>
          </group>
        )

      case "bookshelf":
        return (
          <group position={furniturePosition}>
            {/* Main frame */}
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[width, height, depth]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>

            {/* Shelves */}
            <mesh position={[0, height * 0.25, depth * 0.4]}>
              <boxGeometry args={[width * 0.9, 0.02, depth * 0.8]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>
            <mesh position={[0, 0, depth * 0.4]}>
              <boxGeometry args={[width * 0.9, 0.02, depth * 0.8]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>
            <mesh position={[0, -height * 0.25, depth * 0.4]}>
              <boxGeometry args={[width * 0.9, 0.02, depth * 0.8]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>
          </group>
        )

      default:
        return (
          <group position={furniturePosition}>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[width, height, depth]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>
          </group>
        )
    }
  }, [type, width, height, depth, materialColor])

  return <>{furnitureModel}</>
}

export default RealisticFurnitureModel
