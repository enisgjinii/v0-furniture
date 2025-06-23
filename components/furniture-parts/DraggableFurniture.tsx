"use client"

import { useState, useRef, useEffect } from "react"
import { useThree } from "@react-three/fiber"
import { useFurnitureStore } from "@/store/furniture-store"
import * as THREE from "three"
import { RealisticFurnitureModel } from "@/components/realistic-furniture-model"

interface DraggableFurnitureProps {
  item: {
    id: string
    type: string
    position: [number, number, number]
    rotation: [number, number, number]
    dimensions: {
      width: number
      height: number
      depth: number
    }
    configuration?: any
  }
  isSelected: boolean
  onSelect: () => void
  onDragStart?: () => void
  onDragEnd?: () => void
  materialProps?: {
    material: string
    materialColor: string
    finish: string
  }
  doorsOpen?: boolean
  doorConfig?: any
  drawerConfig?: any
  isAltKeyPressed?: boolean
}

export default function DraggableFurniture({
  item,
  isSelected,
  onSelect,
  onDragStart,
  onDragEnd,
  materialProps,
  doorsOpen,
  doorConfig,
  drawerConfig,
  isAltKeyPressed,
}: DraggableFurnitureProps) {
  const meshRef = useRef<THREE.Group>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [dragStart, setDragStart] = useState<{
    mouse: { x: number; y: number }
    world: { x: number; z: number }
  } | null>(null)

  const updateFurniturePosition = useFurnitureStore((state) => state.updateFurniturePosition)
  const isMagnetizationEnabled = useFurnitureStore((state) => state.isMagnetizationEnabled)

  const { camera, gl, viewport } = useThree()

  // Calculate the correct Y position so furniture sits on the floor
  const getFloorPosition = (dimensions: { width: number; height: number; depth: number }): number => {
    return dimensions.height / 200 // Half height in meters to center the furniture vertically
  }

  // Convert screen coordinates to world coordinates
  const screenToWorld = (screenX: number, screenY: number) => {
    // Get the canvas size
    const canvas = gl.domElement
    const rect = canvas.getBoundingClientRect()

    // Convert to normalized device coordinates (-1 to 1)
    const x = ((screenX - rect.left) / rect.width) * 2 - 1
    const y = -((screenY - rect.top) / rect.height) * 2 + 1

    // Create a raycaster to find the intersection with the floor plane
    const raycaster = new THREE.Raycaster()
    raycaster.setFromCamera({ x, y }, camera)

    // Create a plane at Y=0 (floor level)
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
    const intersection = new THREE.Vector3()

    // Find where the ray intersects the floor plane
    raycaster.ray.intersectPlane(floorPlane, intersection)

    return { x: intersection.x, z: intersection.z }
  }

  // Magnetization helper function
  const magnetizePosition = (position: [number, number, number]): [number, number, number] => {
    if (!isMagnetizationEnabled) return position

    const gridSize = 0.1 // 10cm grid
    const magnetizedX = Math.round(position[0] / gridSize) * gridSize
    const magnetizedZ = Math.round(position[2] / gridSize) * gridSize

    // Always keep furniture on the floor
    const floorY = getFloorPosition(item.dimensions)

    return [magnetizedX, floorY, magnetizedZ]
  }

  // Handle mouse events for dragging with 1:1 movement
  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      if (!isDragging || !dragStart || isAltKeyPressed) return

      // Convert current mouse position to world coordinates
      const currentWorld = screenToWorld(event.clientX, event.clientY)

      // Calculate the difference from drag start
      const deltaX = currentWorld.x - dragStart.world.x
      const deltaZ = currentWorld.z - dragStart.world.z

      const floorY = getFloorPosition(item.dimensions)

      // Calculate new position based on the world coordinate difference
      const newPosition: [number, number, number] = [item.position[0] + deltaX, floorY, item.position[2] + deltaZ]

      // Apply magnetization
      const finalPosition = isMagnetizationEnabled ? magnetizePosition(newPosition) : newPosition
      updateFurniturePosition(item.id, finalPosition)

      // Update drag start to current position for next frame
      setDragStart({
        mouse: { x: event.clientX, y: event.clientY },
        world: currentWorld,
      })
    }

    const handleMouseUp = () => {
      if (isDragging) {
        setIsDragging(false)
        setDragStart(null)
        onDragEnd?.()
        document.body.style.cursor = hovered ? "grab" : "default"
      }
    }

    if (isDragging) {
      document.addEventListener("mousemove", handleMouseMove)
      document.addEventListener("mouseup", handleMouseUp)
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove)
      document.removeEventListener("mouseup", handleMouseUp)
    }
  }, [
    isDragging,
    dragStart,
    item.position,
    item.dimensions,
    item.id,
    updateFurniturePosition,
    onDragEnd,
    isAltKeyPressed,
    isMagnetizationEnabled,
    hovered,
    camera,
    gl,
  ])

  // Handle click selection and drag start
  const handlePointerDown = (event: any) => {
    event.stopPropagation()

    if (!isAltKeyPressed) {
      onSelect()
      setIsDragging(true)

      // Convert initial mouse position to world coordinates
      const initialWorld = screenToWorld(event.clientX, event.clientY)

      setDragStart({
        mouse: { x: event.clientX, y: event.clientY },
        world: initialWorld,
      })

      onDragStart?.()
      document.body.style.cursor = "grabbing"
    }
  }

  // Handle hover effects
  const handlePointerOver = (event: any) => {
    event.stopPropagation()
    setHovered(true)
    if (!isDragging) {
      document.body.style.cursor = "grab"
    }
  }

  const handlePointerOut = (event: any) => {
    event.stopPropagation()
    setHovered(false)
    if (!isDragging) {
      document.body.style.cursor = "default"
    }
  }

  // Ensure furniture is positioned correctly on the floor
  const correctedPosition: [number, number, number] = [
    item.position[0],
    getFloorPosition(item.dimensions),
    item.position[2],
  ]

  return (
    <group
      ref={meshRef}
      position={correctedPosition}
      rotation={item.rotation}
      onPointerDown={handlePointerDown}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      {/* Selection indicator - positioned at the same location as furniture */}
      {isSelected && (
        <mesh position={[0, 0, 0]}>
          <boxGeometry
            args={[
              item.dimensions.width / 100 + 0.02,
              item.dimensions.height / 100 + 0.02,
              item.dimensions.depth / 100 + 0.02,
            ]}
          />
          <meshBasicMaterial color="#0066ff" transparent opacity={0.2} />
        </mesh>
      )}

      {/* Hover indicator */}
      {hovered && !isSelected && (
        <mesh position={[0, 0, 0]}>
          <boxGeometry
            args={[
              item.dimensions.width / 100 + 0.01,
              item.dimensions.height / 100 + 0.01,
              item.dimensions.depth / 100 + 0.01,
            ]}
          />
          <meshBasicMaterial color="#ffaa00" transparent opacity={0.15} />
        </mesh>
      )}

      {/* Actual furniture model - positioned at [0,0,0] relative to group */}
      <RealisticFurnitureModel
        type={item.type}
        dimensions={item.dimensions}
        position={[0, 0, 0]}
        materialColor={materialProps?.materialColor || item.configuration?.materialColor || "#8B4513"}
      />
    </group>
  )
}
