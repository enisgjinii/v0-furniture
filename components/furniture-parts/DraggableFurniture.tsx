"use client"

import type React from "react"

import { useRef, useState } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import { useDrag } from "@use-gesture/react"
import * as THREE from "three"
import { useFurnitureStore } from "@/store/furniture-store"
import { Html } from "@react-three/drei"
import { RotateCw } from "lucide-react"

interface DraggableFurnitureProps {
  id: string
  position: [number, number, number]
  rotation: [number, number, number]
  dimensions: {
    width: number
    height: number
    depth: number
  }
  configuration: any
  children: React.ReactNode
  isSelected: boolean
  onSelect: () => void
}

export function DraggableFurniture({
  id,
  position,
  rotation,
  dimensions,
  configuration,
  children,
  isSelected,
  onSelect,
}: DraggableFurnitureProps) {
  const meshRef = useRef<THREE.Group>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const { camera, gl } = useThree()

  const updateFurniturePosition = useFurnitureStore((state) => state.updateFurniturePosition)
  const updateFurnitureRotation = useFurnitureStore((state) => state.updateFurnitureRotation)
  const isMagnetizationEnabled = useFurnitureStore((state) => state.isMagnetizationEnabled)

  // Room boundaries (5m x 5m room)
  const ROOM_SIZE = 5
  const ROOM_BOUNDS = {
    minX: -ROOM_SIZE / 2,
    maxX: ROOM_SIZE / 2,
    minZ: -ROOM_SIZE / 2,
    maxZ: ROOM_SIZE / 2,
  }

  const magnetizePosition = (pos: [number, number, number]): [number, number, number] => {
    if (!isMagnetizationEnabled) return pos

    const gridSize = 0.1 // 10cm grid
    return [
      Math.round(pos[0] / gridSize) * gridSize,
      pos[1], // Don't magnetize Y (height)
      Math.round(pos[2] / gridSize) * gridSize,
    ]
  }

  const constrainToRoom = (pos: [number, number, number]): [number, number, number] => {
    const halfWidth = dimensions.width / 100 / 2 // Convert cm to meters
    const halfDepth = dimensions.depth / 100 / 2

    return [
      Math.max(ROOM_BOUNDS.minX + halfWidth, Math.min(ROOM_BOUNDS.maxX - halfWidth, pos[0])),
      pos[1],
      Math.max(ROOM_BOUNDS.minZ + halfDepth, Math.min(ROOM_BOUNDS.maxZ - halfDepth, pos[2])),
    ]
  }

  const handleRotate45 = (e: React.MouseEvent) => {
    e.stopPropagation()
    const newRotation: [number, number, number] = [
      rotation[0],
      rotation[1] + Math.PI / 4, // 45 degrees in radians
      rotation[2],
    ]
    updateFurnitureRotation(id, newRotation)
  }

  const bind = useDrag(
    ({ active, movement: [mx, my], timeStamp, event }) => {
      if (event) {
        event.stopPropagation()
      }

      setIsDragging(active)

      if (active && meshRef.current) {
        // Convert mouse movement to world coordinates
        const factor = 0.01
        const newPosition: [number, number, number] = [
          position[0] + mx * factor,
          position[1],
          position[2] + my * factor,
        ]

        // Apply constraints and magnetization
        const constrainedPosition = constrainToRoom(newPosition)
        const finalPosition = magnetizePosition(constrainedPosition)

        updateFurniturePosition(id, finalPosition)
      }
    },
    {
      pointerEvents: true,
    },
  )

  // Handle keyboard rotation
  useFrame(() => {
    if (isSelected && meshRef.current) {
      const handleKeyPress = (event: KeyboardEvent) => {
        if (event.code === "KeyE") {
          const newRotation: [number, number, number] = [rotation[0], rotation[1] + Math.PI / 2, rotation[2]]
          updateFurnitureRotation(id, newRotation)
        } else if (event.code === "KeyR") {
          const newRotation: [number, number, number] = [rotation[0], rotation[1] - Math.PI / 2, rotation[2]]
          updateFurnitureRotation(id, newRotation)
        }
      }

      window.addEventListener("keydown", handleKeyPress)
      return () => window.removeEventListener("keydown", handleKeyPress)
    }
  })

  return (
    <group
      ref={meshRef}
      position={position}
      rotation={rotation}
      {...bind()}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
      onPointerEnter={(e) => {
        e.stopPropagation()
        setIsHovered(true)
        gl.domElement.style.cursor = "grab"
      }}
      onPointerLeave={(e) => {
        e.stopPropagation()
        setIsHovered(false)
        gl.domElement.style.cursor = "default"
      }}
      onPointerDown={(e) => {
        e.stopPropagation()
        gl.domElement.style.cursor = "grabbing"
      }}
      onPointerUp={(e) => {
        e.stopPropagation()
        gl.domElement.style.cursor = isHovered ? "grab" : "default"
      }}
    >
      {children}

      {/* Selection outline */}
      {isSelected && (
        <lineSegments>
          <edgesGeometry
            args={[new THREE.BoxGeometry(dimensions.width / 100, dimensions.height / 100, dimensions.depth / 100)]}
          />
          <lineBasicMaterial color="#3b82f6" linewidth={2} />
        </lineSegments>
      )}

      {/* Hover outline */}
      {isHovered && !isSelected && (
        <lineSegments>
          <edgesGeometry
            args={[new THREE.BoxGeometry(dimensions.width / 100, dimensions.height / 100, dimensions.depth / 100)]}
          />
          <lineBasicMaterial color="#10b981" linewidth={1} />
        </lineSegments>
      )}

      {/* Drag indicator */}
      {isDragging && (
        <mesh position={[0, dimensions.height / 100 / 2 + 0.1, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.02, 8]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0.7} />
        </mesh>
      )}

      {isSelected && !isDragging && (
        <Html
          position={[0, dimensions.height / 100 + 0.3, 0]}
          center
          distanceFactor={8}
          occlude={false}
          zIndexRange={[100, 0]}
        >
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={handleRotate45}
              className="bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-full shadow-2xl transition-all duration-200 flex items-center justify-center border-3 border-white hover:scale-110"
              title="Rotate 45°"
              style={{
                pointerEvents: "auto",
                minWidth: "48px",
                minHeight: "48px",
              }}
            >
              <RotateCw className="h-6 w-6" />
            </button>
            <span className="text-sm font-semibold text-gray-800 bg-white px-3 py-1 rounded-full shadow-lg border">
              45°
            </span>
          </div>
        </Html>
      )}
    </group>
  )
}
