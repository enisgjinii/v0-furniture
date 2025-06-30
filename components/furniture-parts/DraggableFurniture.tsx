"use client"

import { useState, useRef, useEffect } from "react"
import { useGesture } from "@use-gesture/react"
import { useThree } from "@react-three/fiber"
import { Box, Line } from "@react-three/drei"
import { useFurnitureStore, type RoomFurnitureItem } from "@/store/furniture-store"
import { FurnitureModel } from "@/components/furniture-model"
import * as THREE from "three"
import { findBestConnectionMatch, calculateMagnetizedPosition } from "@/utils/magnetization-utils"
import { useToast } from "@/components/ui/use-toast"

interface MaterialProps {
  material: string
  materialColor: string
  finish: string
  baseConfig?: {
    type: string
    height: number
    legStyle?: string
    legColor?: string
    hasAdjustableFeet?: boolean
  }
}

interface DraggableFurnitureProps {
  id: string
  type: string
  position: [number, number, number]
  rotation: [number, number, number]
  dimensions: { width: number; height: number; depth: number }
  materialProps?: MaterialProps
  doorsOpen?: boolean
  doorConfig?: {
    hasDoors: boolean
    type: string
    material?: string
    color?: string
    handleType?: string
    handleColor?: string
    softClose?: boolean
  }
  drawerConfig?: {
    hasDrawers: boolean
    count: number
    material?: string
    color?: string
    handleType?: string
    handleColor?: string
    softClose?: boolean
    fullExtension?: boolean
  }
  baseConfig?: {
    type: string
    height: number
    legStyle?: string
    legColor?: string
    hasAdjustableFeet?: boolean
  }
  isSelected: boolean
  onSelect: (id: string) => void
  onPositionUpdate: (id: string, position: [number, number, number]) => void
  onRotationUpdate: (id: string, rotation: [number, number, number]) => void
  onDragStart?: () => void
  onDragEnd?: () => void
  enableEditing?: boolean
  showFasteners?: boolean
}

export default function DraggableFurniture({
  id,
  type,
  position,
  rotation,
  dimensions,
  materialProps,
  doorsOpen,
  doorConfig,
  drawerConfig,
  baseConfig,
  isSelected,
  onSelect,
  onPositionUpdate,
  onRotationUpdate,
  onDragStart,
  onDragEnd,
  enableEditing = true,
  showFasteners = true,
}: DraggableFurnitureProps) {
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture)
  const isMagnetizationEnabled = useFurnitureStore((state) => state.isMagnetizationEnabled)

  const [hovered, setHovered] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [showAlignmentGuides, setShowAlignmentGuides] = useState(false)
  const [alignmentGuides, setAlignmentGuides] = useState<{
    vertical: { x: number; visible: boolean }[]
    horizontal: { z: number; visible: boolean }[]
  }>({
    vertical: [],
    horizontal: [],
  })

  // Add rotation state and controls
  const [showRotationControls, setShowRotationControls] = useState(false)
  const [rotationAngle, setRotationAngle] = useState(rotation[1]) // Y-axis rotation

  // Create ref for the mesh
  const meshRef = useRef<THREE.Group>(null)

  // Get Three.js scene
  const { camera, viewport, gl } = useThree()

  // Add toast notifications
  const { toast } = useToast()

  // Magnetic snapping to nearby furniture
  const snapToNearbyFurniture = (
    newPosition: [number, number, number],
    furnitureDimensions: { width: number; height: number; depth: number },
  ): [number, number, number] => {
    // Create a temporary furniture item with the new position
    const tempItem: RoomFurnitureItem = {
      id,
      type,
      position: newPosition,
      rotation,
      dimensions: furnitureDimensions,
      configuration: {},
    }

    // If magnetization is enabled, use the advanced magnetization utilities
    if (isMagnetizationEnabled) {
      const snapVerticalGuides: { x: number; visible: boolean }[] = []
      const snapHorizontalGuides: { z: number; visible: boolean }[] = []
      let bestMatch = null
      let closestDistance = Number.MAX_VALUE
      let closestFurniture = null

      // Check each furniture piece for potential connections
      for (const furniture of roomFurniture) {
        if (furniture.id === id) continue // Skip self

        // Find the best connection match between the furniture items
        const match = findBestConnectionMatch(tempItem, furniture)

        if (match && match.distance < closestDistance) {
          bestMatch = match
          closestDistance = match.distance
          closestFurniture = furniture
        }
      }

      // If we found a valid connection point
      if (bestMatch && closestFurniture) {
        // Calculate the new position for furniture magnetization
        const magnetizedPosition = calculateMagnetizedPosition(tempItem, closestFurniture, bestMatch)

        // Add alignment guides for visualization
        const [x, y, z] = magnetizedPosition

        // Add vertical guide at the connection point
        snapVerticalGuides.push({
          x:
            closestFurniture.position[0] +
            (bestMatch.point2.side === "left"
              ? -closestFurniture.dimensions.width / 200
              : bestMatch.point2.side === "right"
                ? closestFurniture.dimensions.width / 200
                : 0),
          visible: true,
        })

        // Add horizontal guide at the connection point
        snapHorizontalGuides.push({
          z:
            closestFurniture.position[2] +
            (bestMatch.point2.side === "front"
              ? -closestFurniture.dimensions.depth / 200
              : bestMatch.point2.side === "back"
                ? closestFurniture.dimensions.depth / 200
                : 0),
          visible: true,
        })

        // Update alignment guides
        setAlignmentGuides({
          vertical: snapVerticalGuides,
          horizontal: snapHorizontalGuides,
        })
        setShowAlignmentGuides(true)

        return magnetizedPosition
      }
    }

    // Original snapping logic (for when magnetization is disabled)
    const SNAP_THRESHOLD = 0.15 // 15cm snap threshold
    let [x, y, z] = newPosition
    const snapVerticalGuides: { x: number; visible: boolean }[] = []
    const snapHorizontalGuides: { z: number; visible: boolean }[] = []

    // Check each furniture piece for potential snapping
    for (const furniture of roomFurniture) {
      if (furniture.id === id) continue // Skip self

      // Calculate bounds for both items
      const currentItemBounds = {
        minX: x - furnitureDimensions.width / 200, // Convert to meters
        maxX: x + furnitureDimensions.width / 200,
        centerX: x,
        minZ: z - furnitureDimensions.depth / 200,
        maxZ: z + furnitureDimensions.depth / 200,
        centerZ: z,
      }

      const otherItemBounds = {
        minX: furniture.position[0] - furniture.dimensions.width / 200,
        maxX: furniture.position[0] + furniture.dimensions.width / 200,
        centerX: furniture.position[0],
        minZ: furniture.position[2] - furniture.dimensions.depth / 200,
        maxZ: furniture.position[2] + furniture.dimensions.depth / 200,
        centerZ: furniture.position[2],
      }

      // Check for center alignment on X-axis
      if (Math.abs(currentItemBounds.centerX - otherItemBounds.centerX) < SNAP_THRESHOLD) {
        x = otherItemBounds.centerX
        snapVerticalGuides.push({ x: otherItemBounds.centerX, visible: true })
      }

      // Check for center alignment on Z-axis
      if (Math.abs(currentItemBounds.centerZ - otherItemBounds.centerZ) < SNAP_THRESHOLD) {
        z = otherItemBounds.centerZ
        snapHorizontalGuides.push({ z: otherItemBounds.centerZ, visible: true })
      }

      // Check for snapping on X-axis (align to left or right edge)
      if (Math.abs(currentItemBounds.minX - otherItemBounds.maxX) < SNAP_THRESHOLD) {
        x = otherItemBounds.maxX + furnitureDimensions.width / 200
        snapVerticalGuides.push({ x: otherItemBounds.maxX, visible: true })
      } else if (Math.abs(currentItemBounds.maxX - otherItemBounds.minX) < SNAP_THRESHOLD) {
        x = otherItemBounds.minX - furnitureDimensions.width / 200
        snapVerticalGuides.push({ x: otherItemBounds.minX, visible: true })
      }

      // Check for snapping on Z-axis (align to front or back edge)
      if (Math.abs(currentItemBounds.minZ - otherItemBounds.maxZ) < SNAP_THRESHOLD) {
        z = otherItemBounds.maxZ + furnitureDimensions.depth / 200
        snapHorizontalGuides.push({ z: otherItemBounds.maxZ, visible: true })
      } else if (Math.abs(currentItemBounds.maxZ - otherItemBounds.minZ) < SNAP_THRESHOLD) {
        z = otherItemBounds.minZ - furnitureDimensions.depth / 200
        snapHorizontalGuides.push({ z: otherItemBounds.minZ, visible: true })
      }
    }

    // Update alignment guides
    setAlignmentGuides({
      vertical: snapVerticalGuides,
      horizontal: snapHorizontalGuides,
    })
    setShowAlignmentGuides(snapVerticalGuides.length > 0 || snapHorizontalGuides.length > 0)

    return [x, y, z]
  }

  // Check for collisions with other furniture
  const checkCollisions = (
    newPosition: [number, number, number],
    furnitureDimensions: { width: number; height: number; depth: number },
  ): boolean => {
    // Calculate bounds for current item
    const [x, y, z] = newPosition
    const currentItemBounds = {
      minX: x - furnitureDimensions.width / 200,
      maxX: x + furnitureDimensions.width / 200,
      minZ: z - furnitureDimensions.depth / 200,
      maxZ: z + furnitureDimensions.depth / 200,
    }

    // Check for overlap with other furniture
    for (const furniture of roomFurniture) {
      if (furniture.id === id) continue // Skip self

      // Calculate bounds for other item
      const otherItemBounds = {
        minX: furniture.position[0] - furniture.dimensions.width / 200,
        maxX: furniture.position[0] + furniture.dimensions.width / 200,
        minZ: furniture.position[2] - furniture.dimensions.depth / 200,
        maxZ: furniture.position[2] + furniture.dimensions.depth / 200,
      }

      // Check for overlap (standard AABB collision check)
      const hasCollision =
        currentItemBounds.minX < otherItemBounds.maxX &&
        currentItemBounds.maxX > otherItemBounds.minX &&
        currentItemBounds.minZ < otherItemBounds.maxZ &&
        currentItemBounds.maxZ > otherItemBounds.minZ

      if (hasCollision) {
        return true
      }
    }

    return false
  }

  // Create state for collision indicator
  const [hasCollision, setHasCollision] = useState(false)

  // Convert screen movement to world movement based on camera orientation
  const convertScreenToWorldMovement = (screenDelta: [number, number]): [number, number] => {
    // Get camera position and target
    const cameraPosition = camera.position.clone()
    const cameraTarget = new THREE.Vector3(0, 0, 0) // Assuming we're looking at origin

    // Calculate camera direction (from camera to target)
    const cameraDirection = new THREE.Vector3()
    cameraDirection.subVectors(cameraTarget, cameraPosition).normalize()

    // Calculate camera right vector (perpendicular to direction, in XZ plane)
    const cameraRight = new THREE.Vector3()
    cameraRight.set(-cameraDirection.z, 0, cameraDirection.x).normalize()

    // Calculate camera forward vector (projected onto XZ plane)
    const cameraForward = new THREE.Vector3()
    cameraForward.set(cameraDirection.x, 0, cameraDirection.z).normalize()

    // Convert screen delta to world delta
    const factor = viewport.factor
    const screenDx = screenDelta[0] / factor // Horizontal screen movement
    const screenDz = -screenDelta[1] / factor // Vertical screen movement (inverted for intuitive movement)

    // Apply camera-relative transformation
    // Screen X movement -> world movement along camera right vector
    // Screen Y movement -> world movement along camera forward vector
    const worldDx = cameraRight.x * screenDx + cameraForward.x * screenDz
    const worldDz = cameraRight.z * screenDx + cameraForward.z * screenDz

    return [worldDx, worldDz]
  }

  // Gesture handling for dragging
  const bind = useGesture(
    {
      onDragStart: ({ event }) => {
        if (!enableEditing) return

        event?.stopPropagation()
        setIsDragging(true)
        onDragStart?.() // Notify parent to disable camera
        gl.domElement.style.cursor = "grabbing"
        
        // Log camera position for debugging
        console.log("🎥 Camera Position:", {
          position: camera.position.toArray(),
          angle: Math.atan2(camera.position.x, camera.position.z) * 180 / Math.PI,
          distance: camera.position.distanceTo(new THREE.Vector3(0, 0, 0))
        })
      },
      onDrag: ({ delta, event }) => {
        if (!isDragging || !meshRef.current || !enableEditing) return

        event?.stopPropagation()

        // Convert screen delta to world delta based on camera orientation
        const [worldDx, worldDz] = convertScreenToWorldMovement(delta)

        // Log movement for debugging
        console.log("🔄 Movement:", {
          screenDelta: delta,
          worldDelta: [worldDx, worldDz],
          cameraAngle: Math.atan2(camera.position.x, camera.position.z) * 180 / Math.PI
        })

        // Apply delta to current position
        const newPos: [number, number, number] = [position[0] + worldDx, position[1], position[2] + worldDz]

        // Check for alignment while dragging
        const alignedPos = snapToNearbyFurniture(newPos, dimensions)

        // Check for collisions
        const collision = checkCollisions(alignedPos, dimensions)
        setHasCollision(collision)

        // Only update position if no collision
        if (!collision) {
          onPositionUpdate(id, alignedPos)
        }
      },
      onDragEnd: ({ event }) => {
        if (!isDragging) return

        event?.stopPropagation()
        setIsDragging(false)
        setShowAlignmentGuides(false)
        setHasCollision(false)
        onDragEnd?.() // Notify parent to re-enable camera
        gl.domElement.style.cursor = "auto"

        // Final snap to grid
        const gridSize = 0.1 // 10cm grid
        const snappedPos: [number, number, number] = [
          Math.round(position[0] / gridSize) * gridSize,
          position[1],
          Math.round(position[2] / gridSize) * gridSize,
        ]

        // Final collision check
        const collision = checkCollisions(snappedPos, dimensions)
        if (!collision) {
          onPositionUpdate(id, snappedPos)
        }
        
        console.log("✅ Drag ended at position:", snappedPos)
      },
    },
    {
      drag: {
        pointer: { buttons: 1 }, // Left mouse button only
        delay: 0,
        filterTaps: true,
        threshold: 0.01,
      },
    },
  )

  // Show/hide rotation controls when the furniture is selected
  useEffect(() => {
    setShowRotationControls(isSelected && enableEditing)
  }, [isSelected, enableEditing])

  // Sync rotation from props to state
  useEffect(() => {
    setRotationAngle(rotation[1])
  }, [rotation])

  // Handle rotation
  const handleRotate = (direction: "left" | "right") => {
    const rotationStep = Math.PI / 4 // 45 degrees
    const newAngle = rotationAngle + (direction === "left" ? -rotationStep : rotationStep)
    setRotationAngle(newAngle)
    onRotationUpdate(id, [rotation[0], newAngle, rotation[2]])
  }

  // Handle click to select
  const handleClick = (event: THREE.Event) => {
    event.stopPropagation()
    onSelect(id)
  }

  // Handle hover
  const handlePointerOver = (event: THREE.Event) => {
    event.stopPropagation()
    setHovered(true)
    if (enableEditing) {
      gl.domElement.style.cursor = "grab"
    }
  }

  const handlePointerOut = () => {
    setHovered(false)
    if (!isDragging) {
      gl.domElement.style.cursor = "auto"
    }
  }

  // Render alignment guides
  const renderAlignmentGuides = () => {
    if (!showAlignmentGuides) return null

    return (
      <>
        {/* Vertical alignment guides */}
        {alignmentGuides.vertical.map((guide, index) => (
          <Line
            key={`vertical-${index}`}
            points={[
              [guide.x, -10, 0],
              [guide.x, 10, 0],
            ]}
            color="#4299e1"
            lineWidth={1}
            dashed
          />
        ))}

        {/* Horizontal alignment guides */}
        {alignmentGuides.horizontal.map((guide, index) => (
          <Line
            key={`horizontal-${index}`}
            points={[
              [-10, 0, guide.z],
              [10, 0, guide.z],
            ]}
            color="#4299e1"
            lineWidth={1}
            dashed
          />
        ))}
      </>
    )
  }

  // Render collision indicator
  const renderCollisionIndicator = () => {
    if (!hasCollision || !isDragging) return null

    return (
      <group position={position}>
        <Box
          args={[
            dimensions.width / 100 + 0.05, // Slightly larger than item
            dimensions.height / 100,
            dimensions.depth / 100 + 0.05,
          ]}
          position={[0, 0, 0]}
        >
          <meshBasicMaterial color="#ff0000" wireframe transparent opacity={0.7} />
        </Box>
      </group>
    )
  }

  // Add rotation controls UI
  const RotationControls = () => {
    if (!showRotationControls) return null

    return (
      <group position={[0, dimensions.height / 100 + 0.2, 0]}>
        {/* Rotation indicator */}
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.01, 16]} />
          <meshBasicMaterial color="#1e88e5" transparent opacity={0.6} />
        </mesh>

        {/* Left rotation button */}
        <group
          position={[-0.2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation()
            handleRotate("left")
          }}
        >
          <mesh>
            <boxGeometry args={[0.08, 0.08, 0.08]} />
            <meshBasicMaterial color="#f44336" />
          </mesh>
        </group>

        {/* Right rotation button */}
        <group
          position={[0.2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation()
            handleRotate("right")
          }}
        >
          <mesh>
            <boxGeometry args={[0.08, 0.08, 0.08]} />
            <meshBasicMaterial color="#4caf50" />
          </mesh>
        </group>
      </group>
    )
  }

  return (
    <>
      <group
        position={position}
        rotation={rotation}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        ref={meshRef}
        {...(enableEditing ? bind() : {})}
      >
        {/* Highlight when selected or hovered */}
        {(isSelected || hovered) && (
          <Box
            args={[
              dimensions.width / 100, // Convert to meters
              dimensions.height / 100,
              dimensions.depth / 100,
            ]}
            position={[0, 0, 0]}
          >
            <meshBasicMaterial color={isSelected ? "#4299e1" : "#ffea00"} wireframe transparent opacity={0.5} />
          </Box>
        )}

        {/* Render the actual furniture model */}
        <FurnitureModel
          type={type}
          dimensions={dimensions}
          position={[0, 0, 0]}
          material={materialProps?.material || "premium-decor"}
          materialColor={materialProps?.materialColor || "#FFFFFF"}
          finish={materialProps?.finish || "matte"}
          hasDoors={doorConfig?.hasDoors || false}
          shelfCount={0}
          columnCount={0}
          doorsOpen={doorsOpen || false}
          segments={doorConfig?.type === "double" ? 2 : 1}
          segmentConfig={[
            { id: 1, doorDirection: doorConfig?.type === "single-left" ? "left" : "right" },
            { id: 2, doorDirection: "right" },
          ]}
          compartmentDoors={[]}
          backPanelConfig={undefined}
          baseConfig={baseConfig}
          doorConfig={doorConfig}
          drawerConfig={drawerConfig}
          hasMountingStrip={false}
          showFasteners={showFasteners}
        />

        {/* Show shadow projection when dragging */}
        {isDragging && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -dimensions.height / 200, 0]} receiveShadow>
            <planeGeometry args={[dimensions.width / 100 + 0.1, dimensions.depth / 100 + 0.1]} />
            <shadowMaterial transparent opacity={0.2} />
          </mesh>
        )}
      </group>

      {/* Render alignment guides outside the transformed group */}
      {renderAlignmentGuides()}

      {/* Collision indicator */}
      {renderCollisionIndicator()}

      {/* Rotation controls */}
      <RotationControls />
    </>
  )
}
