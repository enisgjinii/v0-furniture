"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { useGesture } from "@use-gesture/react"
import { useThree } from "@react-three/fiber"
import { Box, Line, Sphere, Html, Edges } from "@react-three/drei"
import { useFurnitureStore, type RoomFurnitureItem } from "@/store/furniture-store"
import { FurnitureModel } from "@/components/furniture-model"
import * as THREE from "three"
import { findBestConnectionMatch, calculateMagnetizedPosition, connectionPointsMap } from "@/utils/magnetization-utils"
import { useToast } from "@/components/ui/use-toast"
import { RotateCw } from "lucide-react"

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
  item: RoomFurnitureItem
  isSelected: boolean
  onSelect: () => void
  materialProps?: MaterialProps
  textureUrl?: string | null
  patternFinishType?: string
  patternDimensions?: {
    length?: number
    width?: number
    thickness?: number
    textureRepeatX?: number
    textureRepeatY?: number
  }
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
  onDragStart?: () => void
  onDragEnd?: () => void
  isAltKeyPressed?: boolean
  showFasteners?: boolean
}

export default function DraggableFurniture({
  item,
  isSelected,
  onSelect,
  materialProps,
  textureUrl,
  patternFinishType,
  patternDimensions,
  doorsOpen,
  doorConfig,
  drawerConfig,
  onDragStart,
  onDragEnd,
  isAltKeyPressed = false,
  showFasteners = true,
}: DraggableFurnitureProps) {
  const updateFurniturePosition = useFurnitureStore((state) => state.updateFurniturePosition)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture)
  const isMagnetizationEnabled = useFurnitureStore((state) => state.isMagnetizationEnabled)
  const updateFurnitureRotation = useFurnitureStore(
    (state) =>
      state.updateFurnitureRotation ||
      ((id: string, rotation: [number, number, number]) => {
        console.warn("updateFurnitureRotation not implemented in store, using fallback")
        const item = roomFurniture.find((item) => item.id === id)
        if (item) {
          item.rotation = rotation
        }
      }),
  )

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

  // Add refs to avoid too many renders from alignment updates
  const alignmentGuidesRef = useRef<{
    vertical: { x: number; visible: boolean }[]
    horizontal: { z: number; visible: boolean }[]
  }>({
    vertical: [],
    horizontal: [],
  })
  const showAlignmentGuidesRef = useRef(false)

  // Add rotation state and controls
  const [showRotationControls, setShowRotationControls] = useState(false)
  const [rotationAngle, setRotationAngle] = useState(item.rotation[1]) // Y-axis rotation

  // Create ref for the mesh
  const meshRef = useRef<THREE.Group>(null)

  // Get Three.js scene
  const { scene, camera, viewport } = useThree()

  // Magnetic snapping to nearby furniture
  const snapToNearbyFurniture = (
    position: [number, number, number],
    dimensions: { width: number; height: number; depth: number },
  ): [number, number, number] => {
    // Create a temporary furniture item with the new position
    const tempItem: RoomFurnitureItem = {
      ...item,
      position: position,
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
        if (furniture.id === item.id) continue // Skip self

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

        // Update alignment guides with refs first to avoid extra renders
        alignmentGuidesRef.current = {
          vertical: snapVerticalGuides,
          horizontal: snapHorizontalGuides,
        }
        showAlignmentGuidesRef.current = true

        // Only update state once per frame to avoid excessive re-renders
        if (isDragging) {
          // Use a debounced or throttled update for the visible state
          setAlignmentGuides(alignmentGuidesRef.current)
          setShowAlignmentGuides(true)
        }

        return magnetizedPosition
      }

      // If no magnetic connection, fall back to the original snapping logic
    }

    // Original snapping logic (for when magnetization is disabled)
    const SNAP_THRESHOLD = 0.15 // 15cm snap threshold
    let [x, y, z] = position
    const snapVerticalGuides: { x: number; visible: boolean }[] = []
    const snapHorizontalGuides: { z: number; visible: boolean }[] = []

    // Check each furniture piece for potential snapping
    for (const furniture of roomFurniture) {
      if (furniture.id === item.id) continue // Skip self

      // Calculate bounds for both items
      const currentItemBounds = {
        minX: x - dimensions.width / 200, // Convert to meters
        maxX: x + dimensions.width / 200,
        centerX: x,
        minZ: z - dimensions.depth / 200,
        maxZ: z + dimensions.depth / 200,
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
        x = otherItemBounds.maxX + dimensions.width / 200
        snapVerticalGuides.push({ x: otherItemBounds.maxX, visible: true })
      } else if (Math.abs(currentItemBounds.maxX - otherItemBounds.minX) < SNAP_THRESHOLD) {
        x = otherItemBounds.minX - dimensions.width / 200
        snapVerticalGuides.push({ x: otherItemBounds.minX, visible: true })
      }

      // Check for snapping on Z-axis (align to front or back edge)
      if (Math.abs(currentItemBounds.minZ - otherItemBounds.maxZ) < SNAP_THRESHOLD) {
        z = otherItemBounds.maxZ + dimensions.depth / 200
        snapHorizontalGuides.push({ z: otherItemBounds.maxZ, visible: true })
      } else if (Math.abs(currentItemBounds.maxZ - otherItemBounds.minZ) < SNAP_THRESHOLD) {
        z = otherItemBounds.minZ - dimensions.depth / 200
        snapHorizontalGuides.push({ z: otherItemBounds.minZ, visible: true })
      }
    }

    // Update alignment guides reference first
    alignmentGuidesRef.current = {
      vertical: snapVerticalGuides,
      horizontal: snapHorizontalGuides,
    }
    showAlignmentGuidesRef.current = snapVerticalGuides.length > 0 || snapHorizontalGuides.length > 0

    // Only update state when necessary
    if (isDragging) {
      setAlignmentGuides(alignmentGuidesRef.current)
      setShowAlignmentGuides(showAlignmentGuidesRef.current)
    }

    return [x, y, z]
  }

  // Snap position to grid
  const snapPositionToGrid = (position: [number, number, number]): [number, number, number] => {
    const gridSize = 0.1 // 10cm grid
    const [x, y, z] = position
    const snappedX = Math.round(x / gridSize) * gridSize
    const snappedZ = Math.round(z / gridSize) * gridSize
    return [snappedX, y, snappedZ]
  }

  // Check for collisions with other furniture
  const checkCollisions = (
    position: [number, number, number],
    dimensions: { width: number; height: number; depth: number },
  ): boolean => {
    // Calculate bounds for current item
    const [x, y, z] = position
    const currentItemBounds = {
      minX: x - dimensions.width / 200,
      maxX: x + dimensions.width / 200,
      minZ: z - dimensions.depth / 200,
      maxZ: z + dimensions.depth / 200,
    }

    // Check for overlap with other furniture
    for (const furniture of roomFurniture) {
      if (furniture.id === item.id) continue // Skip self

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

  // Add state to track if connection points should be visible
  const [showConnectionPoints, setShowConnectionPoints] = useState(false)

  // Show/hide rotation controls when the furniture is selected
  useEffect(() => {
    setShowRotationControls(isSelected)
  }, [isSelected])

  // Sync rotation from props to state
  useEffect(() => {
    setRotationAngle(item.rotation[1])
  }, [item.rotation])

  // Show/hide connection points when the furniture is selected or dragging
  useEffect(() => {
    setShowConnectionPoints(isSelected || isDragging)
  }, [isSelected, isDragging])

  // Update method called when item is selected
  const handleSelect = () => {
    // Call original onSelect
    onSelect()
    // Show rotation controls
    setShowRotationControls(true)
  }

  // When item is deselected, hide rotation controls
  useEffect(() => {
    if (!isSelected) {
      setShowRotationControls(false)
    }
  }, [isSelected])

  // Render collision indicator
  const renderCollisionIndicator = () => {
    if (!hasCollision || !isDragging) return null

    return (
      <group position={item.position}>
        <Box
          args={[
            item.dimensions.width / 100 + 0.05, // Slightly larger than item
            item.dimensions.height / 100,
            item.dimensions.depth / 100 + 0.05,
          ]}
          position={[0, 0, 0]}
        >
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          <Edges color="#ff0000" />
        </Box>
      </group>
    )
  }

  // Render connection points for visualization
  const renderConnectionPoints = () => {
    if (!showConnectionPoints || !isMagnetizationEnabled) return null

    // Get connection points for this furniture type
    const getPoints = connectionPointsMap[item.type]
    if (!getPoints) return null

    const connectionPoints = getPoints(item.dimensions)

    return (
      <>
        {connectionPoints.map((point) => (
          <Sphere
            key={point.id}
            args={[0.03]} // Small sphere
            position={point.relativePosition}
          >
            <meshBasicMaterial
              color={
                point.side === "left" || point.side === "right"
                  ? "#2196f3" // Blue for left/right
                  : point.side === "top" || point.side === "bottom"
                    ? "#4caf50" // Green for top/bottom
                    : "#ff9800" // Orange for front/back
              }
              transparent
              opacity={0.7}
            />
          </Sphere>
        ))}
      </>
    )
  }

  // Add state to track magnetized connections
  const [magnetizedConnections, setMagnetizedConnections] = useState<{
    connectedTo: string[]
    connectionSides: string[]
  }>({
    connectedTo: [],
    connectionSides: [],
  })

  // Add a ref to track previous connections
  const previousConnectionsRef = useRef<string[]>([])

  // Add toast notifications
  const { toast } = useToast()

  // Check for magnetized connections on mount and position change
  useEffect(() => {
    if (!isMagnetizationEnabled) {
      setMagnetizedConnections({ connectedTo: [], connectionSides: [] })
      previousConnectionsRef.current = []
      return
    }

    const connectedTo: string[] = []
    const connectionSides: string[] = []

    // Check each furniture piece for connections
    for (const furniture of roomFurniture) {
      if (furniture.id === item.id) continue // Skip self

      // Find the best connection match
      const match = findBestConnectionMatch(item, furniture)

      if (match && match.distance < match.point1.magnetThreshold) {
        connectedTo.push(furniture.id)
        connectionSides.push(match.point1.side)
      }
    }

    // Check if any new connections were made
    const newConnections = connectedTo.filter((id) => !previousConnectionsRef.current.includes(id))

    // Show toast notification for new connections
    if (newConnections.length > 0 && isDragging) {
      // Get the furniture type names
      const newlyConnectedItems = roomFurniture
        .filter((furniture) => newConnections.includes(furniture.id))
        .map((furniture) => furniture.type.charAt(0).toUpperCase() + furniture.type.slice(1))

      if (newlyConnectedItems.length > 0) {
        toast({
          title: "Furniture Magnetized",
          description: `${item.type.charAt(0).toUpperCase() + item.type.slice(1)} connected to ${newlyConnectedItems.join(", ")}`,
          variant: "default",
        })
      }
    }

    // Update the previous connections ref
    previousConnectionsRef.current = connectedTo

    setMagnetizedConnections({
      connectedTo,
      connectionSides,
    })
  }, [item.position, roomFurniture, isMagnetizationEnabled, item, toast, isDragging])

  // Render magnetization indicator
  const renderMagnetizationIndicator = () => {
    if (!isMagnetizationEnabled || magnetizedConnections.connectedTo.length === 0) return null

    return (
      <>
        {magnetizedConnections.connectionSides.map((side, index) => {
          // Determine position and rotation based on the connection side
          let position: [number, number, number] = [0, 0, 0]

          switch (side) {
            case "left":
              position = [-item.dimensions.width / 200, 0, 0]
              break
            case "right":
              position = [item.dimensions.width / 200, 0, 0]
              break
            case "top":
              position = [0, item.dimensions.height / 200, 0]
              break
            case "bottom":
              position = [0, -item.dimensions.height / 200, 0]
              break
            case "front":
              position = [0, 0, item.dimensions.depth / 200]
              break
            case "back":
              position = [0, 0, -item.dimensions.depth / 200]
              break
          }

          return (
            <group key={`magnet-${index}`} position={position}>
              {/* Circular magnetization indicator */}
              <Sphere args={[0.05]}>
                <meshBasicMaterial color="#f50057" transparent opacity={0.8} />
              </Sphere>

              {/* Pulsating effect */}
              <PulsatingRing side={side} />
            </group>
          )
        })}
      </>
    )
  }

  // Pulsating ring effect to indicate magnetization
  const PulsatingRing = ({ side }: { side: string }) => {
    const [scale, setScale] = useState(1.0)
    const scaleRef = useRef(1.0)
    const ringRef = useRef<THREE.Mesh>(null)

    // Animation loop for pulsating effect
    useEffect(() => {
      let animationFrame: number
      const startTime = Date.now()

      const animate = () => {
        const elapsedTime = Date.now() - startTime
        // Scale between 1 and 1.5 with a 1-second cycle
        scaleRef.current = 1 + 0.5 * Math.sin(elapsedTime / 500)

        // Apply scale directly to the mesh instead of using state
        if (ringRef.current) {
          ringRef.current.scale.set(scaleRef.current, scaleRef.current, scaleRef.current)
          // Update opacity based on scale
          const material = ringRef.current.material as THREE.MeshBasicMaterial
          if (material) {
            material.opacity = 0.6 - (scaleRef.current - 1) * 0.4
          }
        }

        animationFrame = requestAnimationFrame(animate)
      }

      animate()
      return () => cancelAnimationFrame(animationFrame)
    }, [])

    // Determine rotation based on the side
    let rotation: [number, number, number] = [0, 0, 0]
    switch (side) {
      case "left":
      case "right":
        rotation = [0, 0, Math.PI / 2]
        break
      case "top":
      case "bottom":
        rotation = [Math.PI / 2, 0, 0]
        break
      case "front":
      case "back":
        rotation = [0, Math.PI / 2, 0]
        break
    }

    return (
      <group rotation={rotation}>
        <mesh ref={ringRef}>
          <ringGeometry args={[0.055, 0.075, 32]} />
          <meshBasicMaterial color="#f50057" transparent opacity={0.6} />
        </mesh>
      </group>
    )
  }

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
    const screenDz = screenDelta[1] / factor // Vertical screen movement

    // Apply camera-relative transformation
    // Screen X movement -> world movement along camera right vector
    // Screen Y movement -> world movement along camera forward vector
    const worldDx = cameraRight.x * screenDx + cameraForward.x * screenDz
    const worldDz = cameraRight.z * screenDx + cameraForward.z * screenDz

    return [worldDx, worldDz]
  }

  // Update the onDrag handler to check for Alt key
  const bind = useGesture(
    {
      onDragStart: () => {
        setIsDragging(true)
        // Call the parent's onDragStart handler if provided
        onDragStart?.()
      },
      onDrag: ({ delta, event }) => {
        // If Alt key is pressed, skip furniture movement and let camera rotate
        if (isAltKeyPressed) return

        if (!meshRef.current) return

        // Convert screen delta to world delta based on camera orientation
        const [worldDx, worldDz] = convertScreenToWorldMovement(delta)

        // Apply delta to current position
        const newPos: [number, number, number] = [
          item.position[0] + worldDx,
          item.position[1],
          item.position[2] + worldDz,
        ]

        // Check for alignment while dragging
        const alignedPos = snapToNearbyFurniture(newPos, item.dimensions)

        // Check for collisions
        const collision = checkCollisions(alignedPos, item.dimensions)
        setHasCollision(collision)

        // Only update position if no collision
        if (!collision) {
          updateFurniturePosition(item.id, alignedPos)
        }
      },
      onDragEnd: () => {
        setIsDragging(false)
        setShowAlignmentGuides(false)
        setHasCollision(false)

        // Only finalize position if Alt key is not pressed
        if (!isAltKeyPressed) {
          // On drag end, snap to grid and nearby furniture
          let snappedPos = snapPositionToGrid(item.position)
          snappedPos = snapToNearbyFurniture(snappedPos, item.dimensions)

          // Final collision check
          const collision = checkCollisions(snappedPos, item.dimensions)
          if (!collision) {
            updateFurniturePosition(item.id, snappedPos)
          }
        }

        // Call the parent's onDragEnd handler if provided
        onDragEnd?.()
      },
    },
    {
      // Configure specifically for left mouse button (primary button)
      drag: {
        pointer: {
          buttons: 1, // 1 = left button, 2 = right button, 4 = middle button
        },
        // This makes the drag start immediately without delay
        delay: 0,
        // Use this to ensure furniture dragging takes priority over camera controls
        filterTaps: true,
        // Add this to ensure drag works even if camera controls are active
        from: () => [item.position[0], item.position[2]],
        // Threshold to start dragging (small value means responsive dragging)
        threshold: 0.01,
      },
    },
  )

  // Render alignment guides
  const renderAlignmentGuides = () => {
    if (!showAlignmentGuides && !showAlignmentGuidesRef.current) return null

    // Use the ref for rendering when possible to avoid state-based renders
    const guides = showAlignmentGuides ? alignmentGuides : alignmentGuidesRef.current

    return (
      <>
        {/* Vertical alignment guides */}
        {guides.vertical.map((guide, index) => (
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
        {guides.horizontal.map((guide, index) => (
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

  // Handle rotation
  const handleRotate = (direction: "left" | "right") => {
    const rotationStep = Math.PI / 4 // 45 degrees
    const newAngle = rotationAngle + (direction === "left" ? -rotationStep : rotationStep)
    setRotationAngle(newAngle)
    updateFurnitureRotation(item.id, [item.rotation[0], newAngle, item.rotation[2]])
  }

  const handleRotate45 = (e: React.MouseEvent) => {
    e.stopPropagation()
    const rotationStep = Math.PI / 4 // 45 degrees
    const newAngle = rotationAngle + rotationStep
    setRotationAngle(newAngle)
    updateFurnitureRotation(item.id, [item.rotation[0], newAngle, item.rotation[2]])
  }

  // Add rotation controls UI
  const RotationControls = () => {
    if (!showRotationControls) return null

    return (
      <group position={[0, item.dimensions.height / 100 + 0.2, 0]}>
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
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[0.06, 0.06]} />
            <meshBasicMaterial color="#ffffff" />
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
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[0.06, 0.06]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      </group>
    )
  }

  return (
    <>
      <group
        position={item.position}
        rotation={item.rotation}
        onClick={(e) => {
          e.stopPropagation()
          handleSelect()
        }}
        onPointerOver={(e) => {
          setHovered(true)
          // Change cursor to indicate the item is draggable
          if (e.object) {
            document.body.style.cursor = "grab"
          }
        }}
        onPointerOut={(e) => {
          setHovered(false)
          // Reset cursor
          document.body.style.cursor = "auto"
        }}
        onPointerDown={(e) => {
          // Change cursor to indicate item is being dragged
          if (e.object) {
            document.body.style.cursor = "grabbing"
          }
        }}
        onPointerUp={(e) => {
          // Change cursor back to grab when released but still hovering
          if (e.object) {
            document.body.style.cursor = "grab"
          }
        }}
        ref={meshRef}
        {...bind()}
      >
        {/* Highlight when selected or hovered */}
        {(isSelected || hovered) && (
          <Box
            args={[
              item.dimensions.width / 100, // Convert to meters
              item.dimensions.height / 100,
              item.dimensions.depth / 100,
            ]}
            position={[0, 0, 0]}
          >
            {/* Transparent base; show crisp outline edges only */}
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            <Edges color={isSelected ? "#4299e1" : "#ffea00"} />
          </Box>
        )}

        {isSelected && !isDragging && (
          <Html
            position={[0, item.dimensions.height / 100 + 0.3, 0]}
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

        {/* Connection points visualization */}
        {renderConnectionPoints()}

        {/* Magnetization indicator */}
        {renderMagnetizationIndicator()}

        {/* Render the actual furniture model */}
        <FurnitureModel
          type={item.type}
          dimensions={item.dimensions}
          position={[0, 0, 0]}
          material={materialProps?.material || item.configuration?.material || "premium-decor"}
          materialColor={materialProps?.materialColor || item.configuration?.materialColor || "#FFFFFF"}
          finish={materialProps?.finish || item.configuration?.finish || "matte"}
          thumbnailUrl={textureUrl || item.configuration?.textureUrl || null}
          patternFinishType={patternFinishType || item.configuration?.patternFinishType || materialProps?.finish || "solid"}
          patternDimensions={{
            length: patternDimensions?.length,
            width: patternDimensions?.width,
            thickness: patternDimensions?.thickness,
            textureRepeatX: patternDimensions?.textureRepeatX || (item.configuration as any)?.textureRepeatX,
            textureRepeatY: patternDimensions?.textureRepeatY || (item.configuration as any)?.textureRepeatY,
          }}
          hasDoors={item.configuration?.doorConfig?.hasDoors || item.configuration?.hasDoors || false}
          shelfCount={item.configuration?.shelfCount || 0}
          columnCount={item.configuration?.columnCount || 0}
          doorsOpen={doorsOpen !== undefined ? doorsOpen : item.configuration?.doorsOpen || false}
          segments={item.configuration?.doorConfig?.type === "double" ? 2 : 1}
          segmentConfig={[
            { id: 1, doorDirection: item.configuration?.doorConfig?.type === "single-left" ? "left" : "right" },
            { id: 2, doorDirection: "right" },
          ]}
          compartmentDoors={item.configuration?.compartmentDoors || []}
          backPanelConfig={item.configuration?.backPanelConfig}
          baseConfig={item.configuration?.baseConfig}
          doorConfig={item.configuration?.doorConfig}
          drawerConfig={drawerConfig}
          bevelConfig={item.configuration?.bevelConfig}
          hasMountingStrip={item.configuration?.hasMountingStrip || false}
          showFasteners={showFasteners}
        />

        {/* Show shadow projection when dragging */}
        {isDragging && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -item.dimensions.height / 200, 0]} receiveShadow>
            <planeGeometry args={[item.dimensions.width / 100 + 0.1, item.dimensions.depth / 100 + 0.1]} />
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
