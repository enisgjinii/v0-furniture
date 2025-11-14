"use client"

import type React from "react"

import { useRef, useState } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import { useDrag } from "@use-gesture/react"
import * as THREE from "three"
import { useFurnitureStore } from "@/store/furniture-store"
import { Html } from "@react-three/drei"
import { RotateCw } from 'lucide-react'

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
  
  const targetPositionRef = useRef<THREE.Vector3>(new THREE.Vector3(...position))
  const dragOffsetRef = useRef<THREE.Vector3>(new THREE.Vector3())
  const isDraggingRef = useRef(false)
  const raycasterRef = useRef(new THREE.Raycaster())
  const pointerRef = useRef(new THREE.Vector2())
  
  const { camera, gl } = useThree()

  const updateFurniturePosition = useFurnitureStore((state) => state.updateFurniturePosition)
  const updateFurnitureRotation = useFurnitureStore((state) => state.updateFurnitureRotation)
  const isMagnetizationEnabled = useFurnitureStore((state) => state.isMagnetizationEnabled)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture)

  const ROOM_SIZE = 5 // This creates a 10m x 10m room when multiplied by 2
  const ROOM_BOUNDS = {
    minX: -ROOM_SIZE,
    maxX: ROOM_SIZE,
    minZ: -ROOM_SIZE,
    maxZ: ROOM_SIZE,
  }

  const SNAP_THRESHOLD = 0.01 // 1cm in meters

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

  const getBackEdgeZ = (
    pos: [number, number, number],
    dims: { width: number; height: number; depth: number },
    rot: [number, number, number]
  ): number => {
    const halfDepth = dims.depth / 100 / 2
    const rotY = rot[1]
    const backOffset = Math.cos(rotY) * halfDepth
    return pos[2] + backOffset
  }

  const checkCollision = (
    pos: [number, number, number],
    dims: { width: number; height: number; depth: number },
    rot: [number, number, number],
    excludeId: string
  ): boolean => {
    const halfWidth = dims.width / 100 / 2
    const halfDepth = dims.depth / 100 / 2

    // Create a simple AABB bounding box for this furniture
    // (Note: This is a simplified check - for rotated furniture, it uses the larger dimension)
    const maxDimension = Math.max(halfWidth, halfDepth)
    const minX = pos[0] - maxDimension
    const maxX = pos[0] + maxDimension
    const minZ = pos[2] - maxDimension
    const maxZ = pos[2] + maxDimension

    for (const other of roomFurniture) {
      if (other.id === excludeId) continue

      const otherHalfWidth = other.dimensions.width / 100 / 2
      const otherHalfDepth = other.dimensions.depth / 100 / 2
      const otherMaxDimension = Math.max(otherHalfWidth, otherHalfDepth)

      const otherMinX = other.position[0] - otherMaxDimension
      const otherMaxX = other.position[0] + otherMaxDimension
      const otherMinZ = other.position[2] - otherMaxDimension
      const otherMaxZ = other.position[2] + otherMaxDimension

      // Check for overlap
      const overlapsX = minX < otherMaxX && maxX > otherMinX
      const overlapsZ = minZ < otherMaxZ && maxZ > otherMinZ

      if (overlapsX && overlapsZ) {
        return true // Collision detected
      }
    }

    return false // No collision
  }

  const snapToNearbyFurniture = (pos: [number, number, number]): [number, number, number] => {
    let snappedPos: [number, number, number] = [...pos]
    let bestSnapDistance = SNAP_THRESHOLD
    let foundSnap = false
    
    const currentHalfWidth = dimensions.width / 100 / 2
    const currentHalfDepth = dimensions.depth / 100 / 2
    
    for (const other of roomFurniture) {
      if (other.id === id) continue
      
      const otherHalfWidth = other.dimensions.width / 100 / 2
      const otherHalfDepth = other.dimensions.depth / 100 / 2
      
      // Check for side-by-side snapping on X-axis (left-right)
      const currentX = pos[0]
      const otherX = other.position[0]
      
      // Try snapping to right side of other furniture
      const snapToRightX = otherX + otherHalfWidth + currentHalfWidth
      const distanceToRight = Math.abs(currentX - snapToRightX)
      
      if (distanceToRight < bestSnapDistance) {
        const testPos: [number, number, number] = [snapToRightX, pos[1], pos[2]]
        if (!checkCollision(testPos, dimensions, rotation, id)) {
          snappedPos[0] = snapToRightX
          foundSnap = true
          bestSnapDistance = distanceToRight
        }
      }
      
      // Try snapping to left side of other furniture
      const snapToLeftX = otherX - otherHalfWidth - currentHalfWidth
      const distanceToLeft = Math.abs(currentX - snapToLeftX)
      
      if (distanceToLeft < bestSnapDistance) {
        const testPos: [number, number, number] = [snapToLeftX, pos[1], pos[2]]
        if (!checkCollision(testPos, dimensions, rotation, id)) {
          snappedPos[0] = snapToLeftX
          foundSnap = true
          bestSnapDistance = distanceToLeft
        }
      }
      
      // If snapped on X-axis, also try to align Z-axis (depth)
      if (foundSnap) {
        const zDistance = Math.abs(pos[2] - other.position[2])
        if (zDistance < SNAP_THRESHOLD) {
          snappedPos[2] = other.position[2]
        }
      }
    }
    
    return snappedPos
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
    ({ active, xy: [x, y], first, event }) => {
      if (event) {
        event.stopPropagation()
      }

      setIsDragging(active)
      isDraggingRef.current = active

      if (first && meshRef.current) {
        const raycaster = raycasterRef.current
        const pointer = pointerRef.current

        const rect = gl.domElement.getBoundingClientRect()
        pointer.x = ((x - rect.left) / rect.width) * 2 - 1
        pointer.y = -((y - rect.top) / rect.height) * 2 + 1

        raycaster.setFromCamera(pointer, camera)

        const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -position[1])

        const intersectionPoint = new THREE.Vector3()
        raycaster.ray.intersectPlane(floorPlane, intersectionPoint)

        if (intersectionPoint) {
          dragOffsetRef.current.set(
            position[0] - intersectionPoint.x,
            0,
            position[2] - intersectionPoint.z
          )
        }
      }

      if (active && meshRef.current) {
        const raycaster = raycasterRef.current
        const pointer = pointerRef.current

        const rect = gl.domElement.getBoundingClientRect()
        pointer.x = ((x - rect.left) / rect.width) * 2 - 1
        pointer.y = -((y - rect.top) / rect.height) * 2 + 1

        raycaster.setFromCamera(pointer, camera)

        const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -position[1])
        const intersectionPoint = new THREE.Vector3()
        raycaster.ray.intersectPlane(floorPlane, intersectionPoint)

        if (intersectionPoint) {
          const newPosition: [number, number, number] = [
            intersectionPoint.x + dragOffsetRef.current.x,
            position[1],
            intersectionPoint.z + dragOffsetRef.current.z,
          ]

          let constrainedPosition = constrainToRoom(newPosition)
          
          // Check for collision and adjust if needed
          if (checkCollision(constrainedPosition, dimensions, rotation, id)) {
            // If there's a collision, keep the current position (don't allow movement)
            constrainedPosition = [meshRef.current.position.x, position[1], meshRef.current.position.z]
          }
          
          const snappedPosition = snapToNearbyFurniture(constrainedPosition)
          const finalPosition = magnetizePosition(snappedPosition)

          targetPositionRef.current.set(finalPosition[0], finalPosition[1], finalPosition[2])
        }
      }
    },
    {
      pointerEvents: true,
    },
  )

  useFrame((state, delta) => {
    if (meshRef.current && isDraggingRef.current) {
      const smoothingFactor = 15 // Higher = faster following (10-20 is good range)
      const lerpAmount = 1 - Math.exp(-smoothingFactor * delta)

      const currentPos = meshRef.current.position
      currentPos.x += (targetPositionRef.current.x - currentPos.x) * lerpAmount
      currentPos.z += (targetPositionRef.current.z - currentPos.z) * lerpAmount

      updateFurniturePosition(id, [currentPos.x, currentPos.y, currentPos.z])
    }
  })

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

      {isSelected && (
        <lineSegments>
          <edgesGeometry
            args={[new THREE.BoxGeometry(dimensions.width / 100, dimensions.height / 100, dimensions.depth / 100)]}
          />
          <lineBasicMaterial color="#3b82f6" linewidth={2} />
        </lineSegments>
      )}

      {isHovered && !isSelected && (
        <lineSegments>
          <edgesGeometry
            args={[new THREE.BoxGeometry(dimensions.width / 100, dimensions.height / 100, dimensions.depth / 100)]}
          />
          <lineBasicMaterial color="#10b981" linewidth={1} />
        </lineSegments>
      )}

      {isDragging && (
        <>
          <mesh position={[0, -dimensions.height / 100 / 2 + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[Math.max(dimensions.width, dimensions.depth) / 100 / 2 + 0.2, 32]} />
            <meshBasicMaterial color="#000000" transparent opacity={0.3} />
          </mesh>
        </>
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
