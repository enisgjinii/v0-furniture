"use client"

import { useState, useRef, useEffect } from "react"
import { useGesture } from "@use-gesture/react"
import { useThree, useFrame } from "@react-three/fiber"
import { Box, Line, Html, Sphere, Cylinder } from "@react-three/drei"
import { useFurnitureStore } from "@/store/furniture-store"
import { FurnitureModel } from "@/components/furniture-model"
import * as THREE from "three"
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
  const [isRotating, setIsRotating] = useState(false)
  const [showAlignmentGuides, setShowAlignmentGuides] = useState(false)
  const [alignmentGuides, setAlignmentGuides] = useState<{
    vertical: { x: number; visible: boolean }[]
    horizontal: { z: number; visible: boolean }[]
  }>({
    vertical: [],
    horizontal: [],
  })

  // Smooth animation states
  const [targetPosition, setTargetPosition] = useState<[number, number, number]>(position)
  const [targetRotation, setTargetRotation] = useState<[number, number, number]>(rotation)
  const [animatedPosition, setAnimatedPosition] = useState<[number, number, number]>(position)
  const [animatedRotation, setAnimatedRotation] = useState<[number, number, number]>(rotation)

  // Create refs for the mesh and controls
  const meshRef = useRef<THREE.Group>(null)
  const controlsRef = useRef<THREE.Group>(null)

  // Get Three.js scene
  const { camera, viewport, gl, raycaster } = useThree()

  // Add toast notifications
  const { toast } = useToast()

  // Smooth animation frame with lerp
  useFrame((state, delta) => {
    const lerpFactor = Math.min(delta * 12, 1) // Smooth interpolation speed

    // Smooth position animation
    setAnimatedPosition((prev) => [
      THREE.MathUtils.lerp(prev[0], targetPosition[0], lerpFactor),
      THREE.MathUtils.lerp(prev[1], targetPosition[1], lerpFactor),
      THREE.MathUtils.lerp(prev[2], targetPosition[2], lerpFactor),
    ])

    // Smooth rotation animation
    setAnimatedRotation((prev) => [
      THREE.MathUtils.lerp(prev[0], targetRotation[0], lerpFactor),
      THREE.MathUtils.lerp(prev[1], targetRotation[1], lerpFactor),
      THREE.MathUtils.lerp(prev[2], targetRotation[2], lerpFactor),
    ])

    // Update mesh transform
    if (meshRef.current) {
      meshRef.current.position.set(...animatedPosition)
      meshRef.current.rotation.set(...animatedRotation)
    }

    // Floating animation for controls
    if (controlsRef.current && isSelected) {
      const time = state.clock.elapsedTime
      const floatOffset = Math.sin(time * 3) * 0.02 // Gentle floating
      controlsRef.current.position.y = dimensions.height / 100 + 0.4 + floatOffset
    }
  })

  // Update targets when props change
  useEffect(() => {
    setTargetPosition(position)
  }, [position])

  useEffect(() => {
    setTargetRotation(rotation)
  }, [rotation])

  // Magnetic snapping function
  const snapToNearbyFurniture = (
    newPosition: [number, number, number],
    furnitureDimensions: { width: number; height: number; depth: number },
  ): [number, number, number] => {
    if (!isMagnetizationEnabled) return newPosition

    const SNAP_THRESHOLD = 0.15 // 15cm snap threshold
    let [x, y, z] = newPosition
    const snapVerticalGuides: { x: number; visible: boolean }[] = []
    const snapHorizontalGuides: { z: number; visible: boolean }[] = []

    // Check each furniture piece for potential snapping
    for (const furniture of roomFurniture) {
      if (furniture.id === id) continue // Skip self

      // Calculate bounds for both items
      const currentItemBounds = {
        minX: x - furnitureDimensions.width / 200,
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

      // Check for edge snapping
      if (Math.abs(currentItemBounds.minX - otherItemBounds.maxX) < SNAP_THRESHOLD) {
        x = otherItemBounds.maxX + furnitureDimensions.width / 200
        snapVerticalGuides.push({ x: otherItemBounds.maxX, visible: true })
      } else if (Math.abs(currentItemBounds.maxX - otherItemBounds.minX) < SNAP_THRESHOLD) {
        x = otherItemBounds.minX - furnitureDimensions.width / 200
        snapVerticalGuides.push({ x: otherItemBounds.minX, visible: true })
      }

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

  // Convert screen movement to world movement
  const convertScreenToWorldMovement = (screenDelta: [number, number]): [number, number] => {
    const cameraPosition = camera.position.clone()
    const cameraTarget = new THREE.Vector3(0, 0, 0)

    const cameraDirection = new THREE.Vector3()
    cameraDirection.subVectors(cameraTarget, cameraPosition).normalize()

    const cameraRight = new THREE.Vector3()
    cameraRight.set(-cameraDirection.z, 0, cameraDirection.x).normalize()

    const cameraForward = new THREE.Vector3()
    cameraForward.set(cameraDirection.x, 0, cameraDirection.z).normalize()

    const factor = viewport.factor
    const screenDx = screenDelta[0] / factor
    const screenDz = screenDelta[1] / factor

    const worldDx = cameraRight.x * screenDx + cameraForward.x * screenDz
    const worldDz = cameraRight.z * screenDx + cameraForward.z * screenDz

    return [worldDx, worldDz]
  }

  // Handle smooth rotation
  const handleRotate = (direction: "left" | "right") => {
    const rotationStep = Math.PI / 4 // 45 degrees
    const newRotation: [number, number, number] = [
      targetRotation[0],
      targetRotation[1] + (direction === "left" ? -rotationStep : rotationStep),
      targetRotation[2],
    ]

    setTargetRotation(newRotation)
    onRotationUpdate(id, newRotation)

    // Visual feedback
    toast({
      title: "Furniture Rotated",
      description: `Rotated ${direction} by 45°`,
      duration: 1000,
    })
  }

  // Gesture handling for smooth dragging
  const bind = useGesture(
    {
      onDragStart: () => {
        if (!enableEditing) return
        setIsDragging(true)
        onDragStart?.()
      },
      onDrag: ({ delta }) => {
        if (!enableEditing) return

        // Convert screen delta to world delta
        const [worldDx, worldDz] = convertScreenToWorldMovement(delta)

        // Apply delta to current target position
        const newPos: [number, number, number] = [
          targetPosition[0] + worldDx,
          targetPosition[1],
          targetPosition[2] + worldDz,
        ]

        // Apply snapping
        const snappedPos = snapToNearbyFurniture(newPos, dimensions)

        setTargetPosition(snappedPos)
        onPositionUpdate(id, snappedPos)
      },
      onDragEnd: () => {
        if (!enableEditing) return
        setIsDragging(false)
        setShowAlignmentGuides(false)
        onDragEnd?.()
      },
    },
    {
      drag: {
        pointer: { buttons: 1 },
        delay: 0,
        filterTaps: true,
        threshold: 0.01,
      },
    },
  )

  // Render alignment guides
  const renderAlignmentGuides = () => {
    if (!showAlignmentGuides) return null

    return (
      <>
        {alignmentGuides.vertical.map((guide, index) => (
          <Line
            key={`vertical-${index}`}
            points={[
              [guide.x, -10, 0],
              [guide.x, 10, 0],
            ]}
            color="#4299e1"
            lineWidth={2}
            dashed
          />
        ))}

        {alignmentGuides.horizontal.map((guide, index) => (
          <Line
            key={`horizontal-${index}`}
            points={[
              [-10, 0, guide.z],
              [10, 0, guide.z],
            ]}
            color="#4299e1"
            lineWidth={2}
            dashed
          />
        ))}
      </>
    )
  }

  // Enhanced 3D Controls Component
  const FurnitureControls = () => {
    if (!isSelected || !enableEditing) return null

    return (
      <group ref={controlsRef} position={[0, dimensions.height / 100 + 0.4, 0]}>
        {/* Central Move Handle - Larger sphere */}
        <group
          position={[0, 0, 0]}
          onPointerOver={() => (document.body.style.cursor = "grab")}
          onPointerOut={() => (document.body.style.cursor = "auto")}
          onPointerDown={() => (document.body.style.cursor = "grabbing")}
          onPointerUp={() => (document.body.style.cursor = "grab")}
          {...bind()}
        >
          <Sphere args={[0.08]}>
            <meshStandardMaterial color="#1e88e5" transparent opacity={0.8} />
          </Sphere>
          <Html center>
            <div className="bg-white rounded-full w-10 h-10 flex items-center justify-center shadow-lg border-2 border-blue-400 text-blue-600 font-bold text-lg pointer-events-none">
              ⊕
            </div>
          </Html>
        </group>

        {/* Left Rotation Control */}
        <group
          position={[-0.3, 0, 0]}
          onClick={(e) => {
            e.stopPropagation()
            handleRotate("left")
          }}
          onPointerOver={() => (document.body.style.cursor = "pointer")}
          onPointerOut={() => (document.body.style.cursor = "auto")}
        >
          <Cylinder args={[0.06, 0.06, 0.03, 16]}>
            <meshStandardMaterial color="#f44336" />
          </Cylinder>
          <Html center>
            <div className="bg-white rounded-full w-8 h-8 flex items-center justify-center shadow-lg border-2 border-red-400 text-red-600 font-bold text-sm pointer-events-none">
              ↺
            </div>
          </Html>
        </group>

        {/* Right Rotation Control */}
        <group
          position={[0.3, 0, 0]}
          onClick={(e) => {
            e.stopPropagation()
            handleRotate("right")
          }}
          onPointerOver={() => (document.body.style.cursor = "pointer")}
          onPointerOut={() => (document.body.style.cursor = "auto")}
        >
          <Cylinder args={[0.06, 0.06, 0.03, 16]}>
            <meshStandardMaterial color="#4caf50" />
          </Cylinder>
          <Html center>
            <div className="bg-white rounded-full w-8 h-8 flex items-center justify-center shadow-lg border-2 border-green-400 text-green-600 font-bold text-sm pointer-events-none">
              ↻
            </div>
          </Html>
        </group>

        {/* Connection lines for visual clarity */}
        <Line
          points={[
            [-0.3, 0, 0],
            [0, 0, 0],
            [0.3, 0, 0],
          ]}
          color="#1e88e5"
          lineWidth={2}
          transparent
          opacity={0.5}
        />

        {/* Floating indicator ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
          <torusGeometry args={[0.2, 0.01, 8, 32]} />
          <meshBasicMaterial color="#1e88e5" transparent opacity={0.3} />
        </mesh>
      </group>
    )
  }

  return (
    <>
      <group
        ref={meshRef}
        onClick={(e) => {
          e.stopPropagation()
          onSelect(id)
        }}
        onPointerOver={(e) => {
          setHovered(true)
          if (enableEditing && !isDragging) {
            document.body.style.cursor = "pointer"
          }
        }}
        onPointerOut={(e) => {
          setHovered(false)
          if (!isDragging) {
            document.body.style.cursor = "auto"
          }
        }}
      >
        {/* Selection highlight */}
        {(isSelected || hovered) && (
          <Box
            args={[dimensions.width / 100 + 0.02, dimensions.height / 100 + 0.02, dimensions.depth / 100 + 0.02]}
            position={[0, 0, 0]}
          >
            <meshBasicMaterial
              color={isSelected ? "#1e88e5" : "#ffea00"}
              wireframe
              transparent
              opacity={isSelected ? 0.6 : 0.4}
            />
          </Box>
        )}

        {/* Furniture model */}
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

        {/* Drag shadow when moving */}
        {isDragging && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -dimensions.height / 200, 0]} receiveShadow>
            <planeGeometry args={[dimensions.width / 100 + 0.1, dimensions.depth / 100 + 0.1]} />
            <shadowMaterial transparent opacity={0.3} />
          </mesh>
        )}
      </group>

      {/* Render alignment guides outside the transformed group */}
      {renderAlignmentGuides()}

      {/* Enhanced 3D Controls */}
      <FurnitureControls />
    </>
  )
}
