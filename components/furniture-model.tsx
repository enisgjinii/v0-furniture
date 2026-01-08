"use client"

/* eslint-disable @typescript-eslint/no-unused-vars, @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports, prefer-const */

import { useRef, useMemo, useEffect, useState, Suspense } from "react"
import { useFrame } from "@react-three/fiber"
import { Box, RoundedBox, Cylinder } from "@react-three/drei"
import * as THREE from "three"
import { useFurnitureStore } from "@/store/furniture-store"
import { DraggableShelf } from "@/components/furniture-parts/DraggableShelf"
import { DraggableColumn } from "@/components/furniture-parts/DraggableColumn"
import { useGLTF } from "@react-three/drei"
import { Hardware3DComponent } from "@/components/furniture-parts/Hardware3DComponent"

interface CompartmentInteriorConfig {
  id: string
  type: "empty" | "shelves" | "drawers" | "hanging-rod" | "shoe-rack" | "pull-out-basket" | "clothes-lift" | "flap"
  shelfCount?: number
  drawerCount?: number
  rodHeight?: number
  hasLighting?: boolean
  clothesLiftHeight?: number
  flapDirection?: "up" | "down"
}

interface FurnitureModelProps {
  type: string
  dimensions: {
    width: number
    height: number
    depth: number
  }
  material: string
  finish: string
  hasDoors: boolean
  shelfCount: number
  hasDrawers?: boolean
  materialColor: string
  colorConfig?: {
    bodyColor: string
    frontColor: string
    backColor: string
  }
  position?: [number, number, number]
  doorsOpen?: boolean
  segments?: number
  segmentConfig?: Array<{
    id: number
    doorDirection: string
  }>
  hasMountingStrip?: boolean
  columnCount?: number
  compartmentDoors?: Array<{
    type: string
  }>
  backPanelConfig?: {
    inset?: boolean
    thickness: number
    noOffset?: boolean
    material?: string
    color?: string
    mountingType?: "inset-in-cutout" | "inset-from-back" | "whole-back-covered" | "no-back"
  }
  thumbnailUrl?: string | null
  patternDimensions?: {
    length?: number
    width?: number
    thickness: number
    textureRepeatX?: number
    textureRepeatY?: number
  }
  patternFinishType?: string // Changed from patternCategory to patternFinishType
  baseConfig?: {
    type: string
    height: number
    legStyle?: string
    legColor?: string
    hasAdjustableFeet?: boolean
    furnitureLegId?: string
    placement?: {
      insetCm?: number
    }
  }
  doorConfig?: {
    hasDoors: boolean
    type: string
    material?: string
    color?: string
    handleType?: string
    handleColor?: string
    softClose?: boolean
    mountingType?: "overlay" | "inset"
    hingeType?: "soft-close" | "standard"
    hingePosition?: "left" | "right" | "both"
    openingAngle?: 90 | 135 | 145 | 180
    removeFront?: boolean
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
    mountingType?: "inset" | "overlay"
  }
  handleConfig?: {
    type: string
    material: string
    color: string
    size: string
    position: string
    spacing?: number
    orientation?: string
    offsetX?: number
    offsetY?: number
  }
  showFasteners?: boolean
  hardwareComponents?: Array<{
    id: string
    hardwareId: string
    name: string
    modelUrl?: string
    position: [number, number, number]
    rotation?: [number, number, number]
    scale?: number
    attachedTo: string // 'door', 'drawer', 'side', etc.
  }>
  bevelConfig?: {
    bevel: "without" | "left" | "right" | "back"
    width: number
    height: number
    depth: number
    leftSideHeight?: number
    rightSideHeight?: number
    topHeight?: number
    backDepthUpper?: number
    backHeight?: number
    topWidth?: number // Added for bevel calculation
  }
  compartmentConfigs?: CompartmentInteriorConfig[]
  customDividers?: Array<{
    id: string
    type: "horizontal" | "vertical"
    position: number
    compartmentId: string
  }>
}

interface CornerHeights {
  frontLeft: number
  frontRight: number
  backLeft: number
  backRight: number
}

interface BevelledTopPanelProps {
  width: number
  depth: number
  thickness: number
  heights: CornerHeights
  position: [number, number, number]
  material: THREE.Material
  topWidth?: number // If provided, uses this as the panel width instead of full width
  offsetX?: number // X offset from center for positioning
}

function BevelledTopPanel({
  width,
  depth,
  thickness,
  heights,
  position,
  material,
  topWidth,
  offsetX = 0,
}: BevelledTopPanelProps) {
  const { frontLeft, frontRight, backLeft, backRight } = heights
  const effectiveWidth = topWidth ?? width

  const { geometry, centerY } = useMemo(() => {
    const topValues = [frontLeft, frontRight, backLeft, backRight]
    const bottomValues = topValues.map((value) => value - thickness)
    const minY = Math.min(...bottomValues)
    const maxY = Math.max(...topValues)
    const centerY = (minY + maxY) / 2

    const panelGeometry = new THREE.BoxGeometry(effectiveWidth, thickness, depth, 1, 1, 1)
    const positionAttr = panelGeometry.attributes.position as THREE.BufferAttribute

    for (let i = 0; i < positionAttr.count; i++) {
      const x = positionAttr.getX(i)
      const z = positionAttr.getZ(i)
      const originalY = positionAttr.getY(i)
      const isTopVertex = originalY >= 0

      const normalizedX = effectiveWidth === 0 ? 0.5 : (x + effectiveWidth / 2) / effectiveWidth
      const normalizedZ = depth === 0 ? 0.5 : (z + depth / 2) / depth

      const interpolatedTop =
        backLeft * (1 - normalizedX) * (1 - normalizedZ) +
        backRight * normalizedX * (1 - normalizedZ) +
        frontLeft * (1 - normalizedX) * normalizedZ +
        frontRight * normalizedX * normalizedZ

      const interpolatedBottom = interpolatedTop - thickness
      const target = isTopVertex ? interpolatedTop : interpolatedBottom

      positionAttr.setY(i, target - centerY)
    }

    positionAttr.needsUpdate = true
    panelGeometry.computeVertexNormals()
    if (panelGeometry.attributes.normal) {
      panelGeometry.attributes.normal.needsUpdate = true
    }
    panelGeometry.computeBoundingBox()
    panelGeometry.computeBoundingSphere()

    return { geometry: panelGeometry, centerY }
  }, [effectiveWidth, depth, thickness, frontLeft, frontRight, backLeft, backRight])

  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh geometry={geometry} position={[position[0] + offsetX, position[1] + centerY, position[2]]}>
      <primitive object={material} attach="material" />
    </mesh>
  )
}

function HardwareLegModel({
  legId,
  position,
  scale,
  color = "gray",
  height = 100,
}: {
  legId: string
  position: [number, number, number]
  scale: number
  color?: string
  height?: number
}) {
  const [legComponent, setLegComponent] = useState<any>(null)
  const [modelUrl, setModelUrl] = useState<string>("")

  useEffect(() => {
    const fetchLegComponent = async () => {
      try {
        const { getHardwareComponentById } = await import("@/utils/hardware-components-service")
        const component = await getHardwareComponentById(legId)
        setLegComponent(component)

        if (component?.model_3d_url && component.model_3d_url.endsWith(".glb")) {
          setModelUrl(component.model_3d_url)
        } else {
          setModelUrl("/models/round leg 100.glb")
        }
      } catch (error) {
        console.error("[v0] Failed to fetch leg component:", error)
        setModelUrl("/models/round leg 100.glb")
      }
    }

    if (legId) {
      fetchLegComponent()
    }
  }, [legId])

  const colorMap = {
    gray: "#8B8B8B",
    black: "#2D2D2D",
    white: "#F5F5F5",
    chrome: "#C0C0C0",
  }

  const targetHeightMeters = useMemo(() => {
    if (legComponent?.dimensions?.height) return legComponent.dimensions.height / 1000
    if (legComponent?.bounding_box?.height) return legComponent.bounding_box.height / 1000
    return height / 100
  }, [height, legComponent])

  const fallbackRadius = useMemo(() => {
    const diameterMm = legComponent?.dimensions?.diameter || legComponent?.dimensions?.width || 40
    return Math.max(0.01, diameterMm / 1000 / 2)
  }, [legComponent])

  const materialColor = colorMap[color as keyof typeof colorMap] || colorMap.gray
  const materialProps = {
    color: materialColor,
    metalness: color === "chrome" ? 0.8 : 0.2,
    roughness: color === "chrome" ? 0.1 : 0.8,
  }

  const baseScale = legComponent?.default_scale ?? scale

  if (!modelUrl) {
    return (
      <group position={position} scale={[baseScale, baseScale, baseScale]}>
        <Cylinder args={[fallbackRadius, fallbackRadius, targetHeightMeters, 16]}>
          <meshStandardMaterial {...materialProps} />
        </Cylinder>
      </group>
    )
  }

  return (
    <Suspense
      fallback={
        <group position={position} scale={[baseScale, baseScale, baseScale]}>
          <Cylinder args={[fallbackRadius, fallbackRadius, targetHeightMeters, 16]}>
            <meshStandardMaterial color="#888888" />
          </Cylinder>
        </group>
      }
    >
      <LegModel
        url={modelUrl}
        position={position}
        targetHeightMeters={targetHeightMeters}
        color={color}
        baseScale={baseScale}
      />
    </Suspense>
  )
}

function LegModel({
  url,
  position,
  targetHeightMeters,
  color = "gray",
  baseScale = 1,
}: {
  url: string
  position: [number, number, number]
  targetHeightMeters: number
  color?: string
  baseScale?: number
}) {
  const colorMap = {
    gray: "#8B8B8B",
    black: "#2D2D2D",
    white: "#F5F5F5",
    chrome: "#C0C0C0",
  }

  const { scene } = useGLTF(url)

  const processedScene = useMemo(() => {
    const clone = scene.clone(true)
    const materialColor = colorMap[color as keyof typeof colorMap] || colorMap.gray

    clone.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      const mesh = child as THREE.Mesh
      const baseMaterial = mesh.material

      if (Array.isArray(baseMaterial)) {
        mesh.material = baseMaterial.map((m) => {
          const material = (m as THREE.MeshStandardMaterial).clone()
          material.color.setStyle(materialColor)
          material.metalness = color === "chrome" ? 0.8 : 0.2
          material.roughness = color === "chrome" ? 0.1 : 0.8
          material.flatShading = false
          material.dithering = true
          return material
        })
        return
      }

      if (baseMaterial instanceof THREE.Material) {
        const material = (baseMaterial as THREE.MeshStandardMaterial).clone()
        material.color.setStyle(materialColor)
        material.metalness = color === "chrome" ? 0.8 : 0.2
        material.roughness = color === "chrome" ? 0.1 : 0.8
        material.flatShading = false
        material.dithering = true
        mesh.material = material
      }
    })

    return clone
  }, [color, scene])

  const { alignedScene, sourceSize } = useMemo(() => {
    const clone = processedScene.clone(true)
    const box = new THREE.Box3().setFromObject(clone)
    const size = box.getSize(new THREE.Vector3(1, 1, 1))

    // Align model so it sits on the ground:
    // - X/Z centered
    // - bottom (minY) at 0
    const center = box.getCenter(new THREE.Vector3())
    const min = box.min
    clone.position.set(-center.x, -min.y, -center.z)

    return { alignedScene: clone, sourceSize: size }
  }, [processedScene])

  const safeTargetHeight = targetHeightMeters > 0 ? targetHeightMeters : sourceSize.y || 0.1
  const uniformScale = sourceSize.y ? (safeTargetHeight / sourceSize.y) * baseScale : baseScale

  return (
    <group position={position} scale={[uniformScale, uniformScale, uniformScale]}>
      <primitive object={alignedScene} />
    </group>
  )
}

const FURNITURE_TYPES = {
  table: { hasModel3D: false },
  closet: { hasModel3D: false },
  cabinet: { hasModel3D: false },
  desk: { hasModel3D: false },
  sideboard: { hasModel3D: false },
  wardrobe: { hasModel3D: false, modelUrl: "/models/furniture/wardrobe.glb" },
}

function BasicWardrobeModel({
  dimensions,
  materialProps,
  position = [0, 0, 0],
  colorConfig,
}: {
  dimensions: { width: number; height: number; depth: number }
  materialProps: any
  position?: [number, number, number]
  colorConfig?: {
    bodyColor: string
    frontColor: string
    backColor: string
  }
}) {
  const mainPanelThickness = 0.018 // 18mm thickness for left, right, upper, lower panels
  const backPanelThickness = 0.008 // 8mm thickness for back panel

  // Calculate panel dimensions based on user specifications
  // Left and right panels: 200x60cm (minus back panel thickness)
  const leftRightPanelWidth = 0.6 - backPanelThickness // 60cm minus back panel thickness
  const leftRightPanelHeight = 2.0 // 200cm

  // Upper and lower panels: 80cm (minus left/right panel thickness) x 60cm (minus back panel thickness)
  const upperLowerPanelWidth = 0.8 - mainPanelThickness * 2 // 80cm minus thickness of left/right panels (typically 18mm each)
  const upperLowerPanelDepth = 0.6 - backPanelThickness // 60cm minus back panel thickness

  // Back panel dimensions
  const backPanelWidth = upperLowerPanelWidth // Same as upper/lower panel width
  const backPanelHeight = leftRightPanelHeight // Same as left/right panel height

  const bodyMaterial = useMemo(
    () => ({
      ...materialProps,
      roughness: 0.7, // Natural wood roughness
      metalness: 0.0, // Wood is not metallic
      color: colorConfig?.bodyColor || materialProps.color || "#E8D5B7", // Light wood color as default
    }),
    [materialProps, colorConfig?.bodyColor],
  )

  const frontMaterial = useMemo(
    () => ({
      ...materialProps,
      roughness: 0.7, // Natural wood roughness
      metalness: 0.0, // Wood is not metallic
      color: colorConfig?.frontColor || materialProps.color || "#E8D5B7", // Light wood color as default
    }),
    [materialProps, colorConfig?.frontColor],
  )

  const backMaterial = useMemo(
    () => ({
      ...materialProps,
      roughness: 0.8, // Slightly rougher for back panel
      metalness: 0.0, // Wood is not metallic
      color: colorConfig?.backColor || materialProps.color || "#E8D5B7", // Light wood color as default
    }),
    [materialProps, colorConfig?.backColor],
  )

  return (
    <group position={position}>
      {/* Left Panel - 200x60cm (minus back panel thickness) */}
      <RoundedBox
        args={[mainPanelThickness, leftRightPanelHeight, leftRightPanelWidth]}
        position={[-(upperLowerPanelWidth / 2) - mainPanelThickness / 2, 0, 0]}
        radius={0.001}
        smoothness={4}
      >
        <meshStandardMaterial {...bodyMaterial} />
      </RoundedBox>

      {/* Right Panel - 200x60cm (minus back panel thickness) */}
      <RoundedBox
        args={[mainPanelThickness, leftRightPanelHeight, leftRightPanelWidth]}
        position={[upperLowerPanelWidth / 2 + mainPanelThickness / 2, 0, 0]}
        radius={0.001}
        smoothness={4}
      >
        <meshStandardMaterial {...bodyMaterial} />
      </RoundedBox>

      {/* Upper Panel - 80cm (minus left/right thickness) x 60cm (minus back thickness) */}
      <RoundedBox
        args={[upperLowerPanelWidth, mainPanelThickness, upperLowerPanelDepth]}
        position={[0, leftRightPanelHeight / 2 - mainPanelThickness / 2, 0]}
        radius={0.001}
        smoothness={4}
      >
        <meshStandardMaterial {...bodyMaterial} />
      </RoundedBox>

      {/* Lower Panel - 80cm (minus left/right thickness) x 60cm (minus back thickness) */}
      <RoundedBox
        args={[upperLowerPanelWidth, mainPanelThickness, upperLowerPanelDepth]}
        position={[0, -(leftRightPanelHeight / 2) + mainPanelThickness / 2, 0]}
        radius={0.001}
        smoothness={4}
      >
        <meshStandardMaterial {...bodyMaterial} />
      </RoundedBox>

      {/* Back Panel - fits between the constructed frame */}
      <RoundedBox
        args={[backPanelWidth, backPanelHeight, backPanelThickness]}
        position={[0, 0, -(upperLowerPanelDepth / 2) + backPanelThickness / 2]}
        radius={0.001}
        smoothness={4}
      >
        <meshStandardMaterial {...backMaterial} />
      </RoundedBox>

      {/* Connection points between left panel and top/bottom panels */}
      <Cylinder
        args={[0.003, 0.003, mainPanelThickness * 1.2, 8]}
        position={[
          -(upperLowerPanelWidth / 2),
          leftRightPanelHeight / 2 - mainPanelThickness / 2,
          upperLowerPanelDepth / 4,
        ]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <meshStandardMaterial color="#333333" />
      </Cylinder>
      <Cylinder
        args={[0.003, 0.003, mainPanelThickness * 1.2, 8]}
        position={[
          -(upperLowerPanelWidth / 2),
          leftRightPanelHeight / 2 - mainPanelThickness / 2,
          -upperLowerPanelDepth / 4,
        ]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <meshStandardMaterial color="#333333" />
      </Cylinder>
      <Cylinder
        args={[0.003, 0.003, mainPanelThickness * 1.2, 8]}
        position={[
          -(upperLowerPanelWidth / 2),
          -(leftRightPanelHeight / 2) + mainPanelThickness / 2,
          upperLowerPanelDepth / 4,
        ]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <meshStandardMaterial color="#333333" />
      </Cylinder>
      <Cylinder
        args={[0.003, 0.003, mainPanelThickness * 1.2, 8]}
        position={[
          -(upperLowerPanelWidth / 2),
          -(leftRightPanelHeight / 2) + mainPanelThickness / 2,
          -upperLowerPanelDepth / 4,
        ]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <meshStandardMaterial color="#333333" />
      </Cylinder>

      {/* Connection points between right panel and top/bottom panels */}
      <Cylinder
        args={[0.003, 0.003, mainPanelThickness * 1.2, 8]}
        position={[
          upperLowerPanelWidth / 2,
          leftRightPanelHeight / 2 - mainPanelThickness / 2,
          upperLowerPanelDepth / 4,
        ]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <meshStandardMaterial color="#333333" />
      </Cylinder>
      <Cylinder
        args={[0.003, 0.003, mainPanelThickness * 1.2, 8]}
        position={[
          upperLowerPanelWidth / 2,
          leftRightPanelHeight / 2 - mainPanelThickness / 2,
          -upperLowerPanelDepth / 4,
        ]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <meshStandardMaterial color="#333333" />
      </Cylinder>
      <Cylinder
        args={[0.003, 0.003, mainPanelThickness * 1.2, 8]}
        position={[
          upperLowerPanelWidth / 2,
          -(leftRightPanelHeight / 2) + mainPanelThickness / 2,
          upperLowerPanelDepth / 4,
        ]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <meshStandardMaterial color="#333333" />
      </Cylinder>
      <Cylinder
        args={[0.003, 0.003, mainPanelThickness * 1.2, 8]}
        position={[
          upperLowerPanelWidth / 2,
          -(leftRightPanelHeight / 2) + mainPanelThickness / 2,
          -upperLowerPanelDepth / 4,
        ]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <meshStandardMaterial color="#333333" />
      </Cylinder>

      {/* Connection points for back panel to frame */}
      <Cylinder
        args={[0.002, 0.002, backPanelThickness * 2, 8]}
        position={[-upperLowerPanelWidth / 4, upperLowerPanelDepth / 4, -(upperLowerPanelDepth / 2)]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <meshStandardMaterial color="#333333" />
      </Cylinder>
      <Cylinder
        args={[0.002, 0.002, backPanelThickness * 2, 8]}
        position={[upperLowerPanelWidth / 4, upperLowerPanelDepth / 4, -(upperLowerPanelDepth / 2)]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <meshStandardMaterial color="#333333" />
      </Cylinder>
      <Cylinder
        args={[0.002, 0.002, backPanelThickness * 2, 8]}
        position={[-upperLowerPanelWidth / 4, -upperLowerPanelDepth / 4, -(upperLowerPanelDepth / 2)]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <meshStandardMaterial color="#333333" />
      </Cylinder>
      <Cylinder
        args={[0.002, 0.002, backPanelThickness * 2, 8]}
        position={[upperLowerPanelWidth / 4, -upperLowerPanelDepth / 4, -(upperLowerPanelDepth / 2)]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <meshStandardMaterial color="#333333" />
      </Cylinder>

      {/* Edge lines to highlight panel boundaries */}
      <Box
        args={[upperLowerPanelWidth + mainPanelThickness, 0.001, 0.001]}
        position={[0, leftRightPanelHeight / 2, upperLowerPanelDepth / 2]}
      >
        <meshStandardMaterial color="#222222" />
      </Box>
      <Box
        args={[upperLowerPanelWidth + mainPanelThickness, 0.001, 0.001]}
        position={[0, -leftRightPanelHeight / 2, upperLowerPanelDepth / 2]}
      >
        <meshStandardMaterial color="#222222" />
      </Box>
      <Box
        args={[0.001, leftRightPanelHeight, 0.001]}
        position={[-(upperLowerPanelWidth / 2) - mainPanelThickness / 2, 0, upperLowerPanelDepth / 2]}
      >
        <meshStandardMaterial color="#222222" />
      </Box>
      <Box
        args={[0.001, leftRightPanelHeight, 0.001]}
        position={[upperLowerPanelWidth / 2 + mainPanelThickness / 2, 0, upperLowerPanelDepth / 2]}
      >
        <meshStandardMaterial color="#222222" />
      </Box>
    </group>
  )
}

export function FurnitureModel({
  type,
  dimensions,
  material,
  finish,
  hasDoors = false,
  shelfCount,
  materialColor,
  colorConfig,
  position = [0, 0, 0],
  doorsOpen = false,
  segments = 2,
  segmentConfig = [
    { id: 1, doorDirection: "left" },
    { id: 2, doorDirection: "right" },
    { id: 3, doorDirection: "left" },
  ],
  hasMountingStrip = false,
  columnCount = 0,
  compartmentDoors = [],
  backPanelConfig,
  thumbnailUrl = null,
  patternDimensions = {
    length: 100,
    width: 100,
    thickness: 18,
    textureRepeatX: 1,
    textureRepeatY: 1,
  },
  patternFinishType = "solid", // Changed from patternCategory to patternFinishType
  baseConfig = {
    type: "standard",
    height: 0,
    legStyle: "round",
    legColor: "#222222",
    hasAdjustableFeet: false,
  },
  doorConfig,
  drawerConfig,
  handleConfig,
  showFasteners = true,
  hardwareComponents = [],
  bevelConfig = {
    bevel: "without",
    width: dimensions.width,
    height: dimensions.height,
    depth: dimensions.depth,
  },
  compartmentConfigs = [],
  customDividers = [],
}: FurnitureModelProps) {
  // Get the grid visibility state from the store
  const isGridVisible = useFurnitureStore((state) => state.isGridVisible)

  // Get compartment options from the store to check which compartments have drawers/shelves
  const compartmentOptions = useFurnitureStore((state) => state.compartmentOptions)
  const selectedCompartments = useFurnitureStore((state) => state.selectedCompartments)

  // Get the shelf and column positions directly from the Zustand store
  const shelfPositionsFromStore = useFurnitureStore((state) => state.shelfPositions)
  const columnPositionsFromStore = useFurnitureStore((state) => state.columnPositions)
  const updateColumnPosition = useFurnitureStore((state) => state.updateColumnPosition)

  // Get actions from the store
  const setShelfCount = useFurnitureStore((state) => state.setShelfCount)
  const setColumnCount = useFurnitureStore((state) => state.setColumnCount)
  const selectedCompartment = useFurnitureStore((state) => state.selectedCompartment)

  // Add debug logs for compartment selection
  useEffect(() => {
    console.log("FurnitureModel: selectedCompartment changed to", selectedCompartment)
  }, [selectedCompartment])

  // Add debug logs for multi-compartment selection
  useEffect(() => {
    console.log("FurnitureModel: selectedCompartments changed to", selectedCompartments)
  }, [selectedCompartments])

  // Add debug logs for bevel configuration
  useEffect(() => {
    console.log("FurnitureModel: bevelConfig changed to", bevelConfig)
  }, [bevelConfig])

  // Convert dimensions from cm to Three.js units (meters)
  const width = dimensions.width / 100
  const height = dimensions.height / 100
  const depth = dimensions.depth / 100

  // Door thickness (2cm)
  const doorThickness = 0.02

  // Door opening angle (default 110 degrees, or from config)
  const doorOpenAngle = doorConfig?.openingAngle ? (Math.PI * doorConfig.openingAngle) / 180 : (Math.PI * 110) / 180

  // Door inset when opened (2cm)
  const doorInset = 0.02

  // Door outset/inset based on mounting type
  // Inset: door sits recessed inside the 4 structural panels
  // Overlay: door covers/overlaps the edges of the 4 structural panels
  const isInset = doorConfig?.mountingType === "inset"
  // Standard panel thickness for door positioning calculations (18mm)
  const doorPanelThickness = 0.018
  // Inset: position Z so door is flush with or behind the front edge of side panels
  // Overlay: position Z so door sits slightly in front of the frame
  const doorOutset = isInset ? -doorPanelThickness / 2 : doorThickness / 2 + 0.002
  // Inset doors are smaller (fit inside the opening between panels)
  // Overlay doors cover the panel edges
  const insetDoorGap = isInset ? doorPanelThickness : 0

  // Create a stable texture loader reference
  const textureLoader = useMemo(() => new THREE.TextureLoader(), [])

  // Use a ref to track the current texture
  const textureRef = useRef<THREE.Texture | null>(null)

  // State to track loading status
  const [isTextureLoading, setIsTextureLoading] = useState(false)
  const [textureError, setTextureError] = useState<Error | null>(null)

  // Load texture when thumbnailUrl changes
  useEffect(() => {
    // Clean up previous texture if it exists
    if (textureRef.current) {
      textureRef.current.dispose()
      textureRef.current = null
    }

    if (!thumbnailUrl) {
      return
    }

    setIsTextureLoading(true)
    setTextureError(null)

    // Set a flag to track if the component is still mounted
    let isMounted = true

    textureLoader.load(
      thumbnailUrl,
      (loadedTexture) => {
        if (!isMounted) {
          loadedTexture.dispose()
          return
        }

        // Configure the texture
        loadedTexture.wrapS = THREE.RepeatWrapping
        loadedTexture.wrapT = THREE.RepeatWrapping
        loadedTexture.magFilter = THREE.LinearFilter
        loadedTexture.minFilter = THREE.LinearMipmapLinearFilter

        // Set repeat values
        const repeatX = patternDimensions.textureRepeatX || 1
        const repeatY = patternDimensions.textureRepeatY || 1
        loadedTexture.repeat.set(repeatX, repeatY)

        // Enable anisotropy for sharper textures at angles
        loadedTexture.anisotropy = 16

        // Store the texture in the ref
        textureRef.current = loadedTexture
        setIsTextureLoading(false)
      },
      undefined,
      (error) => {
        if (isMounted) {
          console.error(`Failed to load thumbnail: ${thumbnailUrl}:`, error)
          setTextureError(error instanceof Error ? error : new Error(String(error)))
          setIsTextureLoading(false)
        }
      },
    )

    // Cleanup function
    return () => {
      isMounted = false
      if (textureRef.current) {
        textureRef.current.dispose()
        textureRef.current = null
      }
    }
  }, [thumbnailUrl, patternDimensions.textureRepeatX, patternDimensions.textureRepeatY, textureLoader])

  // Get material properties based on pattern category and finish
  const getMaterialPropertiesForFinishType = (finishType: string) => {
    // Default properties
    let roughness = 0.5
    let metalness = 0.0
    let clearcoat = 0.0
    let clearcoatRoughness = 0.0
    let normalScale = 1.0
    let envMapIntensity = 1.0

    console.log(`Applying finish type: ${finishType}`)

    // Determine properties based on finishType
    switch (finishType) {
      case "glossy":
        roughness = 0.1
        metalness = 0.2
        clearcoat = 0.8
        clearcoatRoughness = 0.1
        envMapIntensity = 1.5
        break

      case "matte":
        roughness = 0.9
        metalness = 0.0
        clearcoat = 0.0
        break

      case "oiled":
        roughness = 0.5
        clearcoat = 0.2
        break

      case "brushed":
        roughness = 0.3
        metalness = 0.6
        normalScale = 0.7
        break

      case "polished":
        roughness = 0.1
        clearcoat = 0.9
        clearcoatRoughness = 0.05
        envMapIntensity = 2.0
        break

      case "natural":
        roughness = 0.7
        metalness = 0.0
        break

      case "wood":
        roughness = 0.7
        metalness = 0.0
        normalScale = 0.5
        break

      case "marble":
        roughness = 0.2
        metalness = 0.1
        clearcoat = 0.8
        clearcoatRoughness = 0.1
        envMapIntensity = 1.5
        break

      case "metal":
        roughness = 0.2
        metalness = 0.8
        envMapIntensity = 2.0
        break

      case "fabric":
        roughness = 0.9
        metalness = 0.0
        break

      case "concrete":
        roughness = 0.8
        metalness = 0.1
        break

      case "laminate":
        roughness = 0.4
        metalness = 0.0
        clearcoat = 0.3
        break

      case "veneer":
        roughness = 0.6
        metalness = 0.0
        clearcoat = 0.3
        break

      case "solid":
      default:
        roughness = 0.5
        metalness = 0.0
        break
    }

    return {
      roughness,
      metalness,
      clearcoat,
      clearcoatRoughness,
      normalScale,
      envMapIntensity,
    }
  }

  // Create a single consistent material for the entire furniture piece
  const furnitureMaterial = useMemo(() => {
    // Use pattern finishType directly
    const properties = getMaterialPropertiesForFinishType(patternFinishType)

    console.log(`[v0] Creating furniture material with texture:`, {
      hasTexture: !!textureRef.current,
      textureUrl: thumbnailUrl,
      materialColor,
      properties,
      defaultWoodColor: "#E8D5B7",
    })

    const materialConfig = {
      map: textureRef.current || null,
      color: textureRef.current ? "#F5E6D3" : "#E8D5B7", // Light oak/birch color when no texture, slightly warmer when texture is present
      roughness: textureRef.current ? 0.7 : 0.8, // Natural wood roughness
      metalness: 0.0, // Wood is not metallic
      envMapIntensity: 0.3, // Subtle environment reflection for natural wood
      flatShading: false,
      dithering: true,
      side: THREE.DoubleSide, // Ensure material is visible from both sides
    }

    // For materials that need clearcoat, use MeshPhysicalMaterial
    if (properties.clearcoat > 0) {
      return new THREE.MeshPhysicalMaterial({
        ...materialConfig,
        clearcoat: properties.clearcoat,
        clearcoatRoughness: properties.clearcoatRoughness,
      })
    }

    // For other materials, use MeshStandardMaterial
    return new THREE.MeshStandardMaterial({
      ...materialConfig,
    })
  }, [materialColor, patternFinishType, textureRef.current, thumbnailUrl])

  // Create material properties based on finish and category
  const materialProps = useMemo(() => {
    // Use pattern finishType directly
    const properties = getMaterialPropertiesForFinishType(patternFinishType)

    console.log(`[v0] Applying material: finishType=${patternFinishType}`)
    console.log(
      `[v0] Material properties: roughness=${properties.roughness}, metalness=${properties.metalness}, clearcoat=${properties.clearcoat}`,
    )
    console.log(`[v0] Has texture:`, !!textureRef.current, thumbnailUrl)

    const baseProps = {
      color: "#FFFFFF",
      roughness: properties.roughness,
      metalness: properties.metalness,
    }

    // Add clearcoat if needed
    if (properties.clearcoat > 0) {
      Object.assign(baseProps, {
        clearcoat: properties.clearcoat,
        clearcoatRoughness: properties.clearcoatRoughness,
      })
    }

    // Add environment map intensity if needed
    if (properties.envMapIntensity !== 1.0) {
      Object.assign(baseProps, {
        envMapIntensity: properties.envMapIntensity,
      })
    }

    if (textureRef.current) {
      return {
        ...baseProps,
        map: textureRef.current,
      }
    }

    return baseProps
  }, [materialColor, patternFinishType, textureRef.current, thumbnailUrl])

  // Create material properties for the doors based on doorConfig
  const getDoorMaterialProps = () => {
    // If doorConfig is provided, use its material and color
    if (doorConfig?.material && doorConfig?.color) {
      // Start with the standard material props
      const baseMaterialProps = { ...materialProps }

      // Override with door-specific color
      console.log("Using door material:", doorConfig.material, "with color:", doorConfig.color)
      return {
        ...baseMaterialProps,
        color: doorConfig.color,
      }
    }

    // Fall back to the furniture material if door material not specified
    console.log("Using default material for doors:", materialProps.color)
    return materialProps
  }

  // Get door material props once to use in all door renderings
  const doorMaterialProps = getDoorMaterialProps()

  // Create a group ref for the entire furniture piece
  const groupRef = useRef<THREE.Group>(null)

  // Create refs for the door animations
  const doorRefs = useRef<(THREE.Group | null)[]>([])

  // Create refs for door positions (for inset animation)
  const doorPositionRefs = useRef<THREE.Vector3[]>([])

  // Initialize door refs array for compartment doors
  const compartmentDoorRefs = useRef<(THREE.Group | null)[][]>([])

  // Initialize door refs
  useEffect(() => {
    // Initialize doorRefs with the correct length
    if (doorRefs.current.length !== segments) {
      doorRefs.current = Array(segments).fill(null)
    }

    // Initialize doorPositionRefs with the correct length
    if (doorPositionRefs.current.length !== segments) {
      doorPositionRefs.current = Array(segments)
        .fill(null)
        .map((_, i) => doorPositionRefs.current[i] || new THREE.Vector3(0, 0, 0))
    }
  }, [segments])

  // Initialize compartment door refs
  useEffect(() => {
    // Initialize compartmentDoorRefs with the correct structure
    if (compartmentDoors.length > 0 && compartmentDoorRefs.current.length !== compartmentDoors.length) {
      compartmentDoorRefs.current = Array(compartmentDoors.length)
        .fill(null)
        .map(() => [null, null])
    }
  }, [compartmentDoors.length])

  // Rotate the furniture slightly on load and animate doors
  useFrame((state, delta) => {
    // Remove the automatic rotation that was causing the furniture to be turned
    // if (groupRef.current && groupRef.current.rotation.y === 0) {
    //   groupRef.current.rotation.y = Math.PI / 6
    // }

    // Keep only the door animation code here
    // Animate doors opening/closing
    if (hasDoors) {
      // Animate main doors if no columns
      if (columnCount === 0) {
        if (segments === 2) {
          // Two doors - left door opens left, right door opens right
          if (doorRefs.current[0]) {
            // Left door rotation
            const targetRotation = doorsOpen ? -doorOpenAngle : 0
            doorRefs.current[0].rotation.y = THREE.MathUtils.lerp(
              doorRefs.current[0].rotation.y,
              targetRotation,
              delta * 3,
            )

            // Left door position (inset when opened)
            const targetX = doorsOpen ? doorInset : 0
            doorRefs.current[0].position.x = THREE.MathUtils.lerp(doorRefs.current[0].position.x, targetX, delta * 3)
          }

          if (doorRefs.current[1]) {
            // Right door rotation
            const targetRotation = doorsOpen ? doorOpenAngle : 0
            doorRefs.current[1].rotation.y = THREE.MathUtils.lerp(
              doorRefs.current[1].rotation.y,
              targetRotation,
              delta * 3,
            )

            // Right door position (inset when opened)
            const targetX = doorsOpen ? -doorInset : 0
            doorRefs.current[1].position.x = THREE.MathUtils.lerp(doorRefs.current[1].position.x, targetX, delta * 3)
          }
        } else {
          // Single door
          if (doorRefs.current[0]) {
            // Determine direction from doorConfig (hingePosition or type)
            const isLeft = doorConfig?.hingePosition === "left" || doorConfig?.type === "single-left"
            const direction = isLeft ? -1 : 1

            // Single door rotation
            const targetRotation = doorsOpen ? doorOpenAngle * direction : 0
            doorRefs.current[0].rotation.y = THREE.MathUtils.lerp(
              doorRefs.current[0].rotation.y,
              targetRotation,
              delta * 3,
            )

            // Single door position (inset when opened)
            const targetX = doorsOpen ? doorInset * -direction : 0
            doorRefs.current[0].position.x = THREE.MathUtils.lerp(doorRefs.current[0].position.x, targetX, delta * 3)
          }
        }
      } else {
        // Animate compartment doors - check if compartment has customizations first
        compartmentDoors.forEach((door, compartmentIndex) => {
          if (door.type === "none") return

          // FIXED: Door opening is now controlled entirely by user interaction
          // Previously, doors would stay open if compartments had customizations,
          // which prevented normal open/close functionality for closets
          const shouldKeepDoorOpen = doorsOpen // Allow user to control door state

          // Simplified door animation
          if (compartmentDoorRefs.current[compartmentIndex]?.[0]) {
            const isLeft =
              door.type === "single-left" ||
              (door.type === "double" && compartmentDoorRefs.current[compartmentIndex]?.[0])
            const isRight =
              door.type === "single-right" ||
              (door.type === "double" && compartmentDoorRefs.current[compartmentIndex]?.[1])

            if (isLeft) {
              // If shouldKeepDoorOpen is true, use -doorOpenAngle (open), otherwise 0 (closed)
              const targetRotation = shouldKeepDoorOpen ? -doorOpenAngle : 0
              compartmentDoorRefs.current[compartmentIndex][0]!.rotation.y = THREE.MathUtils.lerp(
                compartmentDoorRefs.current[compartmentIndex][0]!.rotation.y,
                targetRotation,
                delta * 3,
              )
            }

            if (isRight && compartmentDoorRefs.current[compartmentIndex]?.[1]) {
              // If shouldKeepDoorOpen is true, use doorOpenAngle (open), otherwise 0 (closed)
              const targetRotation = shouldKeepDoorOpen ? doorOpenAngle : 0
              compartmentDoorRefs.current[compartmentIndex][1]!.rotation.y = THREE.MathUtils.lerp(
                compartmentDoorRefs.current[compartmentIndex][1]!.rotation.y,
                targetRotation,
                delta * 3,
              )
            }
          }
        })
      }
    }
  })

  // Calculate thickness of materials based on pattern dimensions
  const panelThickness = patternDimensions.thickness
    ? patternDimensions.thickness / 1000
    : type === "table"
      ? 0.02
      : 0.018

  // Define edge radius for all panels (1mm)
  const edgeRadius = 0.001

  // Debug log for door config
  useEffect(() => {
    console.log("[FurnitureModel] doorConfig updated:", doorConfig)
    console.log("[FurnitureModel] segments:", segments)
    console.log("[FurnitureModel] segmentConfig:", segmentConfig)
  }, [doorConfig, segments, segmentConfig])

  // --- Handle model mapping (GLB) ---
  type HandleSize = "small" | "medium" | "large"
  const handleModelUrls: Record<string, string> = {
    knob: "/models/round_handle.glb",
    bar: "/models/Arch_handle_1.glb",
    bow: "/models/Arch_handle_2.glb",
    shell: "/models/elipse_handle.glb",
  }

  const getHandleModelUrl = (type?: string): string | undefined => {
    if (!type) return undefined
    if (type in handleModelUrls) return handleModelUrls[type]
    // Map a few aliases
    if (type === "rail" || type === "edge") return handleModelUrls.bar
    return undefined
  }

  const sizeToScale = (size?: HandleSize): number => {
    switch (size) {
      case "small":
        return 0.7
      case "large":
        return 1.2
      default:
        return 1.0
    }
  }

  const renderGLBHandle = (
    position: [number, number, number],
    opts?: { isRightSide?: boolean; size?: HandleSize; color?: string; rotateY?: number },
  ) => {
    const handleType = handleConfig?.type || doorConfig?.handleType || drawerConfig?.handleType
    const modelUrl = getHandleModelUrl(handleType)
    if (!modelUrl) return null

    const scale = sizeToScale(opts?.size) * 0.8 // base tweak for typical cabinet scale
    const rotationY = opts?.rotateY ?? 0
    // Lightly offset outwards to sit on the front face
    const pos: [number, number, number] = [position[0], position[1], position[2]]

    // Use color from opts (passed from renderDoorHandle), fall back to handleConfig, then doorConfig
    const handleColor = opts?.color || handleConfig?.color || doorConfig?.handleColor || "#888888"

    return (
      <Hardware3DComponent
        hardwareId={`handle-${handleType}`}
        name={`Handle ${handleType}`}
        modelUrl={modelUrl}
        position={pos}
        rotation={[0, rotationY, 0]}
        scale={scale}
        materialOverride={{
          color: handleColor,
          metalness: 0.7,
          roughness: 0.3,
        }}
      />
    )
  }

  // Add a function to render different door handle types
  // Handle positioning is based on door type and hinge position:
  // - Single door with left hinge: handle on right side
  // - Single door with right hinge: handle on left side
  // - Double door: handles near center (opposite sides of each door)
  const renderDoorHandle = (
    position: [number, number, number],
    isRightSide = false,
    doorWidth?: number,
    doorHeight?: number,
  ) => {
    // Get handle type and color - prioritize handleConfig from Handles Tab over doorConfig
    const handleType = handleConfig?.type || doorConfig?.handleType || "bar"
    const handleColor = handleConfig?.color || doorConfig?.handleColor || "#888888"
    const handlePosition = handleConfig?.position || "center" // center, top, bottom

    // Calculate handle offset from door edge (typically 3-5cm from edge)
    const handleEdgeOffset = 0.04 // 4cm from edge
    const effectiveDoorWidth = doorWidth || width
    const effectiveDoorHeight = doorHeight || height

    // Calculate vertical position offset based on handleConfig.position
    let verticalOffset = 0
    if (handlePosition === "top") {
      verticalOffset = effectiveDoorHeight / 2 - 0.1 // 10cm from top
    } else if (handlePosition === "bottom") {
      verticalOffset = -effectiveDoorHeight / 2 + 0.1 // 10cm from bottom
    }
    // Adjust the position with vertical offset
    const adjustedPosition: [number, number, number] = [position[0], position[1] + verticalOffset, position[2]]

    // Prefer GLB handle when available
    const glb = getHandleModelUrl(handleType)
    if (glb) {
      // Rotate to face forward; if right side, mirror via rotateY
      let rotateY = Math.PI / 2

      // Fix for bow handle rotation
      if (handleType === "bow") {
        rotateY += Math.PI / 2
      }

      return renderGLBHandle([adjustedPosition[0], adjustedPosition[1], adjustedPosition[2]], {
        isRightSide,
        size: (handleConfig?.size || "medium") as "small" | "medium" | "large",
        rotateY,
        color: handleColor,
      })
    }

    // Set default position offset for Z
    let [x, y, z] = adjustedPosition
    z = z + doorThickness / 2 // Position handle on the surface of the door

    // Adjust X position based on which side the handle should be on
    // For single doors: handle is on the opposite side of the hinge
    // For double doors: handles are near the center opening
    if (isRightSide) {
      x = x - effectiveDoorWidth / 2 + handleEdgeOffset
    } else {
      x = x + effectiveDoorWidth / 2 - handleEdgeOffset
    }

    switch (handleType) {
      case "knob":
        // Round knob handle
        return (
          <group position={[x, y, z]}>
            <Cylinder args={[0.015, 0.015, 0.02, 16]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            <Cylinder args={[0.02, 0.015, 0.005, 16]} position={[0, 0, 0.0125]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
          </group>
        )

      case "edge":
        // Edge pull handle (recessed into door edge)
        return (
          <group
            position={[x, y, z - doorThickness / 2 - 0.005]}
            rotation={[0, isRightSide ? Math.PI / 2 : -Math.PI / 2, 0]}
          >
            <Box args={[0.02, 0.08, 0.01]}>
              <meshStandardMaterial color="#333333" />
            </Box>
          </group>
        )

      case "invisible":
        // No visible handle (push-to-open mechanism)
        return null

      case "shell":
        // Shell/cup handle
        return (
          <group position={[x, y, z]}>
            <mesh rotation={[0, 0, 0]}>
              <sphereGeometry args={[0.025, 16, 8, 0, Math.PI]} />
              <meshStandardMaterial color={handleColor} metalness={0.7} roughness={0.3} side={2} />
            </mesh>
          </group>
        )

      case "bow":
        // Bow/arch handle
        return (
          <group position={[x, y, z]}>
            {/* Mounting points */}
            <Cylinder args={[0.004, 0.004, 0.015, 8]} position={[-0.04, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            <Cylinder args={[0.004, 0.004, 0.015, 8]} position={[0.04, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            {/* Bow arc */}
            <mesh position={[0, 0, 0.02]}>
              <torusGeometry args={[0.04, 0.005, 8, 16, Math.PI]} />
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
        )

      case "rail":
        // Rail handle (long horizontal bar)
        return (
          <group position={[x, y, z]}>
            {/* Rail mounts */}
            <Cylinder args={[0.006, 0.006, 0.02, 8]} position={[-0.06, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            <Cylinder args={[0.006, 0.006, 0.02, 8]} position={[0.06, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            {/* Rail bar */}
            <Cylinder args={[0.006, 0.006, 0.14, 8]} position={[0, 0, 0.015]} rotation={[0, 0, Math.PI / 2]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
          </group>
        )

      case "bar":
      default:
        // Standard bar handle (vertical orientation for doors)
        return (
          <group position={[x, y, z]}>
            {/* Bar handle mounts */}
            <Cylinder args={[0.005, 0.005, 0.02, 8]} position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            <Cylinder args={[0.005, 0.005, 0.02, 8]} position={[0, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>

            {/* Bar handle (vertical) */}
            <Cylinder args={[0.005, 0.005, 0.1, 8]} position={[0, 0, 0.015]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
          </group>
        )
    }
  }

  // Create material properties for the drawers based on drawerConfig
  const getDrawerMaterialProps = () => {
    // If drawerConfig is provided, use its material and color
    if (drawerConfig?.material && drawerConfig?.color) {
      // Start with the standard material props
      const baseMaterialProps = { ...materialProps }

      // Override with drawer-specific color
      console.log("Using drawer material:", drawerConfig.material, "with color:", drawerConfig.color)
      return {
        ...baseMaterialProps,
        color: drawerConfig.color,
      }
    }

    // Fall back to the furniture material if door material not specified
    console.log("Using default material for drawers:", materialProps.color)
    return materialProps
  }

  // Get drawer material props once to use in all drawer renderings
  const drawerMaterialProps = getDrawerMaterialProps()

  // Add a function to render different drawer handle types
  // Drawer handles are typically centered horizontally and positioned near the top of the drawer front
  const renderDrawerHandle = (position: [number, number, number], drawerWidth?: number) => {
    // Get handle type and color - prioritize handleConfig from Handles Tab
    const handleType = handleConfig?.type || drawerConfig?.handleType || "bar"
    const handleColor = handleConfig?.color || drawerConfig?.handleColor || "#888888"

    // Prefer GLB handle when available
    const glb = getHandleModelUrl(handleType)
    if (glb) {
      return renderGLBHandle([position[0], position[1], position[2]], {
        size: (handleConfig?.size || "medium") as "small" | "medium" | "large",
        color: handleColor,
      })
    }

    // Set default position offset for Z
    const [x, y, z] = position

    switch (handleType) {
      case "knob":
        // Round knob handle - centered on drawer
        return (
          <group position={[x, y, z]}>
            <Cylinder args={[0.015, 0.015, 0.02, 16]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            <Cylinder args={[0.02, 0.015, 0.005, 16]} position={[0, 0, 0.0125]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
          </group>
        )

      case "edge":
        // Edge pull handle (recessed into drawer front top edge)
        return (
          <group position={[x, y + 0.02, z - 0.01]}>
            <Box args={[0.1, 0.015, 0.01]}>
              <meshStandardMaterial color="#333333" />
            </Box>
          </group>
        )

      case "push":
      case "invisible":
        // No visible handle (push-to-open mechanism)
        return null

      case "shell":
        // Shell/cup handle - horizontal orientation for drawers
        return (
          <group position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh>
              <sphereGeometry args={[0.025, 16, 8, 0, Math.PI]} />
              <meshStandardMaterial color={handleColor} metalness={0.7} roughness={0.3} side={2} />
            </mesh>
          </group>
        )

      case "bow":
        // Bow/arch handle - horizontal for drawers
        return (
          <group position={[x, y, z]}>
            {/* Mounting points */}
            <Cylinder args={[0.004, 0.004, 0.015, 8]} position={[-0.04, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            <Cylinder args={[0.004, 0.004, 0.015, 8]} position={[0.04, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            {/* Bow arc - rotated for horizontal orientation */}
            <mesh position={[0, 0, 0.02]} rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[0.04, 0.005, 8, 16, Math.PI]} />
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
        )

      case "rail":
        // Rail handle - horizontal bar for drawers
        const railWidth = Math.min(drawerWidth ? drawerWidth * 0.6 : 0.12, 0.2)
        return (
          <group position={[x, y, z]}>
            {/* Rail mounts */}
            <Cylinder args={[0.006, 0.006, 0.02, 8]} position={[-railWidth / 2, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            <Cylinder args={[0.006, 0.006, 0.02, 8]} position={[railWidth / 2, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            {/* Rail bar */}
            <Cylinder args={[0.006, 0.006, railWidth, 8]} position={[0, 0, 0.015]} rotation={[0, 0, Math.PI / 2]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
          </group>
        )

      case "bar":
      default:
        // Standard bar handle - horizontal for drawers
        const barWidth = Math.min(drawerWidth ? drawerWidth * 0.5 : 0.1, 0.15)
        return (
          <group position={[x, y, z]}>
            {/* Bar handle mounts */}
            <Cylinder args={[0.005, 0.005, 0.02, 8]} position={[-barWidth / 2, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            <Cylinder args={[0.005, 0.005, 0.02, 8]} position={[barWidth / 2, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>

            {/* Bar handle (horizontal) */}
            <Cylinder args={[0.005, 0.005, barWidth, 8]} position={[0, 0, 0.015]} rotation={[0, 0, Math.PI / 2]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
          </group>
        )
    }
  }

  // Render flap handles
  // Flap handles are typically centered horizontally and positioned based on flap direction
  const renderFlapHandle = (position: [number, number, number], isUpFlap: boolean, flapWidth?: number) => {
    // Get handle type and color - prioritize handleConfig from Handles Tab
    const handleType = handleConfig?.type || doorConfig?.handleType || "bar"
    const handleColor = handleConfig?.color || doorConfig?.handleColor || "#888888"

    const [x, y, z] = position

    switch (handleType) {
      case "knob":
        return (
          <group position={[x, y, z]}>
            <Cylinder args={[0.012, 0.012, 0.018, 16]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
          </group>
        )

      case "edge":
        // Edge pull - horizontal for flaps
        return (
          <group position={[x, y, z - 0.01]}>
            <Box args={[0.08, 0.012, 0.008]}>
              <meshStandardMaterial color="#333333" />
            </Box>
          </group>
        )

      case "invisible":
      case "push":
        return null

      case "bar":
      default:
        // Horizontal bar handle for flaps
        const barWidth = Math.min(flapWidth ? flapWidth * 0.4 : 0.08, 0.12)
        return (
          <group position={[x, y, z]}>
            {/* Bar handle mounts */}
            <Cylinder args={[0.004, 0.004, 0.015, 8]} position={[-barWidth / 2, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            <Cylinder args={[0.004, 0.004, 0.015, 8]} position={[barWidth / 2, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            {/* Bar handle */}
            <Cylinder args={[0.004, 0.004, barWidth, 8]} position={[0, 0, 0.012]} rotation={[0, 0, Math.PI / 2]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
          </group>
        )
    }
  }

  // Render shelf and column fasteners (dowels, screws)
  const renderFasteners = () => {
    if (!showFasteners) return null

    return (
      <group>
        {/* Shelf fasteners */}
        {shelfPositionsFromStore.map((shelf) => (
          <group key={`shelf-fasteners-${shelf.index}`}>
            {/* Left side dowels */}
            <group position={[-width / 2 + panelThickness / 2, shelf.position, 0]}>
              <Cylinder args={[0.005, 0.005, 0.03, 8]} rotation={[0, Math.PI / 2, 0]} position={[0, 0, depth / 4]}>
                <meshStandardMaterial color="#8B4513" />
              </Cylinder>
              <Cylinder args={[0.005, 0.005, 0.03, 8]} rotation={[0, Math.PI / 2, 0]} position={[0, 0, -depth / 4]}>
                <meshStandardMaterial color="#8B4513" />
              </Cylinder>
            </group>

            {/* Right side dowels */}
            <group position={[width / 2 - panelThickness / 2, shelf.position, 0]}>
              <Cylinder args={[0.005, 0.005, 0.03, 8]} rotation={[0, Math.PI / 2, 0]} position={[0, 0, depth / 4]}>
                <meshStandardMaterial color="#8B4513" />
              </Cylinder>
              <Cylinder args={[0.005, 0.005, 0.03, 8]} rotation={[0, Math.PI / 2, 0]} position={[0, 0, -depth / 4]}>
                <meshStandardMaterial color="#8B4513" />
              </Cylinder>
            </group>
          </group>
        ))}

        {/* Column fasteners */}
        {columnPositionsFromStore.map((column) => (
          <group key={`column-fasteners`}>
            <group position={[column.position, height - panelThickness / 2, 0]}>
              <Cylinder args={[0.005, 0.005, 0.03, 8]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, depth / 4]}>
                <meshStandardMaterial color="#8B4513" />
              </Cylinder>
              <Cylinder args={[0.005, 0.005, 0.03, 8]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -depth / 4]}>
                <meshStandardMaterial color="#8B4513" />
              </Cylinder>
            </group>

            {/* Bottom dowels */}
            <group position={[column.position, panelThickness / 2, 0]}>
              <Cylinder args={[0.005, 0.005, 0.03, 8]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, depth / 4]}>
                <meshStandardMaterial color="#8B4513" />
              </Cylinder>
              <Cylinder args={[0.005, 0.005, 0.03, 8]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -depth / 4]}>
                <meshStandardMaterial color="#8B4513" />
              </Cylinder>
            </group>
          </group>
        ))}

        {/* Corner joints - where side panels meet top and bottom */}
        {/* Top left corner */}
        <group position={[-width / 2 + panelThickness / 2, height - panelThickness / 2, 0]}>
          <Cylinder args={[0.006, 0.006, 0.04, 8]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, depth / 4]}>
            <meshStandardMaterial color="#696969" />
          </Cylinder>
          <Cylinder args={[0.006, 0.006, 0.04, 8]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -depth / 4]}>
            <meshStandardMaterial color="#696969" />
          </Cylinder>
        </group>

        {/* Top right corner */}
        <group position={[width / 2 - panelThickness / 2, height - panelThickness / 2, 0]}>
          <Cylinder args={[0.006, 0.006, 0.04, 8]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, depth / 4]}>
            <meshStandardMaterial color="#696969" />
          </Cylinder>
          <Cylinder args={[0.006, 0.006, 0.04, 8]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -depth / 4]}>
            <meshStandardMaterial color="#696969" />
          </Cylinder>
        </group>

        {/* Bottom left corner */}
        <group position={[-width / 2 + panelThickness / 2, panelThickness / 2, 0]}>
          <Cylinder args={[0.006, 0.006, 0.04, 8]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, depth / 4]}>
            <meshStandardMaterial color="#696969" />
          </Cylinder>
          <Cylinder args={[0.006, 0.006, 0.04, 8]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -depth / 4]}>
            <meshStandardMaterial color="#696969" />
          </Cylinder>
        </group>
      </group>
    )
  }

  // Render interior elements for compartments
  const renderInteriorElements = () => {
    if (!compartmentConfigs || !customDividers) return null

    // Import the compartment helper
    const { calculateCompartmentsFromDividers } = require("@/utils/compartment-helpers")

    // Calculate compartments from dividers
    const compartments = calculateCompartmentsFromDividers(
      { width: dimensions.width, height: dimensions.height, depth: dimensions.depth },
      customDividers,
    )

    return (
      <group>
        {compartments.map((compartment: any) => {
          // Find the config for this compartment
          const config = compartmentConfigs.find((c) => c.id === compartment.id)
          if (!config || config.type === "empty") return null

          // Convert compartment dimensions from cm to meters
          const compWidth = compartment.width / 100
          const compHeight = compartment.height / 100
          const compDepth = depth - panelThickness * 2
          const compX = (compartment.x - dimensions.width / 2) / 100
          const compY = (compartment.y - dimensions.height / 2) / 100 + compHeight / 2

          return (
            <group key={compartment.id} position={[compX, compY, 0]}>
              {config.type === "shelves" && renderShelvesInterior(config, compWidth, compHeight, compDepth)}
              {config.type === "drawers" && renderDrawersInterior(config, compWidth, compHeight, compDepth)}
              {config.type === "hanging-rod" && renderHangingRod(config, compWidth, compHeight, compDepth)}
              {config.type === "shoe-rack" && renderShoeRack(config, compWidth, compHeight, compDepth)}
              {config.type === "pull-out-basket" && renderPullOutBasket(config, compWidth, compHeight, compDepth)}
              {config.type === "clothes-lift" && renderClothesLift(config, compWidth, compHeight, compDepth)}
              {config.type === "flap" && renderFlapDoor(config, compWidth, compHeight, compDepth)}
              {config.hasLighting && renderLEDLighting(compWidth, compHeight, compDepth)}
            </group>
          )
        })}
      </group>
    )
  }

  // Component to load and render clothes lift model
  const ClothesLiftModel = ({ position, width }: { position: [number, number, number]; width: number }) => {
    const { scene } = useGLTF("/models/clothes lift.glb")
    const clonedScene = scene.clone()

    // Scale the model to fit the compartment width
    const scale = width / 0.6 // Assuming the model is about 60cm wide

    return <primitive object={clonedScene} position={position} scale={scale * 0.01} rotation={[0, 0, 0]} />
  }

  // Render clothes lift interior
  const renderClothesLift = (
    config: CompartmentInteriorConfig,
    compWidth: number,
    compHeight: number,
    compDepth: number,
  ) => {
    const liftHeight = (config.clothesLiftHeight || 100) / 100 // Convert cm to meters
    const liftY = compHeight / 2 - liftHeight

    return (
      <group>
        {/* Use actual clothes lift 3D model */}
        <ClothesLiftModel position={[0, liftY, 0]} width={compWidth} />
      </group>
    )
  }

  // Render flap door interior
  const renderFlapDoor = (
    config: CompartmentInteriorConfig,
    compWidth: number,
    compHeight: number,
    compDepth: number,
  ) => {
    const flapThickness = 0.018
    const flapHeight = Math.min(compHeight * 0.4, 0.3) // 40% of compartment height, max 30cm
    const isUpFlap = config.flapDirection === "up"
    const flapY = isUpFlap ? compHeight / 2 - flapHeight / 2 : -compHeight / 2 + flapHeight / 2
    const hingeY = isUpFlap ? compHeight / 2 - 0.01 : -compHeight / 2 + 0.01

    // Handle position: near the edge opposite to the hinge
    const handleY = isUpFlap ? flapY - flapHeight / 2 + 0.03 : flapY + flapHeight / 2 - 0.03

    return (
      <group>
        {/* Flap panel */}
        <RoundedBox
          args={[compWidth - 0.01, flapHeight, flapThickness]}
          position={[0, flapY, compDepth / 2 - flapThickness / 2]}
          radius={0.002}
          smoothness={4}
        >
          <primitive object={furnitureMaterial} attach="material" />
        </RoundedBox>

        {/* Hinge mechanism */}
        <Cylinder
          args={[0.006, 0.006, compWidth - 0.02, 8]}
          rotation={[0, 0, Math.PI / 2]}
          position={[0, hingeY, compDepth / 2 - 0.02]}
        >
          <meshStandardMaterial color="#888888" metalness={0.7} roughness={0.3} />
        </Cylinder>

        {/* Flap handle - using the dedicated flap handle renderer */}
        {renderFlapHandle([0, handleY, compDepth / 2 + flapThickness / 2], isUpFlap, compWidth)}

        {/* Gas struts for up-opening flaps */}
        {isUpFlap && (
          <>
            <Cylinder
              args={[0.004, 0.004, flapHeight * 0.6, 8]}
              rotation={[Math.PI / 6, 0, 0]}
              position={[-compWidth / 2 + 0.05, flapY - flapHeight * 0.15, compDepth / 2 - 0.05]}
            >
              <meshStandardMaterial color="#333333" metalness={0.6} roughness={0.4} />
            </Cylinder>
            <Cylinder
              args={[0.004, 0.004, flapHeight * 0.6, 8]}
              rotation={[Math.PI / 6, 0, 0]}
              position={[compWidth / 2 - 0.05, flapY - flapHeight * 0.15, compDepth / 2 - 0.05]}
            >
              <meshStandardMaterial color="#333333" metalness={0.6} roughness={0.4} />
            </Cylinder>
          </>
        )}
      </group>
    )
  }

  // Render shelves interior
  const renderShelvesInterior = (
    config: CompartmentInteriorConfig,
    compWidth: number,
    compHeight: number,
    compDepth: number,
  ) => {
    const shelfCount = config.shelfCount || 2
    const shelfThickness = 0.018
    const shelves = []

    for (let i = 0; i < shelfCount; i++) {
      const shelfY = -compHeight / 2 + ((i + 1) * compHeight) / (shelfCount + 1)
      shelves.push(
        <RoundedBox
          key={`interior-shelf-${i}`}
          args={[compWidth - 0.01, shelfThickness, compDepth]}
          position={[0, shelfY, 0]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>,
      )
    }

    return <group>{shelves}</group>
  }

  // Render drawers interior
  const renderDrawersInterior = (
    config: CompartmentInteriorConfig,
    compWidth: number,
    compHeight: number,
    compDepth: number,
  ) => {
    const drawerCount = config.drawerCount || 3
    const drawerHeight = compHeight / drawerCount
    const drawerThickness = 0.015
    const drawers = []

    for (let i = 0; i < drawerCount; i++) {
      const drawerY = -compHeight / 2 + i * drawerHeight + drawerHeight / 2

      // Drawer box
      drawers.push(
        <group key={`interior-drawer-${i}`} position={[0, drawerY, 0]}>
          {/* Drawer front */}
          <RoundedBox
            args={[compWidth - 0.02, drawerHeight - 0.01, drawerThickness]}
            radius={0.001}
            position={[0, drawerY, compDepth / 2 - drawerThickness / 2]}
            smoothness={4}
          >
            <meshStandardMaterial {...drawerMaterialProps} />
          </RoundedBox>

          {/* Drawer sides */}
          <Box
            args={[drawerThickness, drawerHeight - 0.01, compDepth - drawerThickness]}
            position={[-compWidth / 2 + drawerThickness / 2 + 0.01, 0, -drawerThickness / 2]}
          >
            <meshStandardMaterial color="#D3D3D3" />
          </Box>
          <Box
            args={[drawerThickness, drawerHeight - 0.01, compDepth - drawerThickness]}
            position={[compWidth / 2 - drawerThickness / 2 - 0.01, 0, -drawerThickness / 2]}
          >
            <meshStandardMaterial color="#D3D3D3" />
          </Box>

          {/* Drawer back */}
          <Box
            args={[compWidth - 0.04, drawerHeight - 0.01, drawerThickness]}
            position={[0, 0, -compDepth / 2 + drawerThickness / 2]}
          >
            <meshStandardMaterial color="#D3D3D3" />
          </Box>

          {/* Drawer bottom */}
          <Box
            args={[compWidth - 0.04, drawerThickness, compDepth - drawerThickness]}
            position={[0, -drawerHeight / 2 + drawerThickness / 2 + 0.005, -drawerThickness / 2]}
          >
            <meshStandardMaterial color="#D3D3D3" />
          </Box>

          {/* Drawer handle */}
          {renderDrawerHandle([0, drawerY, compDepth / 2])}
        </group>,
      )
    }

    return <group>{drawers}</group>
  }

  // Render hanging rod
  const renderHangingRod = (
    config: CompartmentInteriorConfig,
    compWidth: number,
    compHeight: number,
    compDepth: number,
  ) => {
    const rodHeight = (config.rodHeight || 170) / 100 // Convert cm to meters
    const rodY = -compHeight / 2 + rodHeight
    const rodRadius = 0.012

    return (
      <group>
        {/* Hanging rod - using actual clothes rail model */}
        <Cylinder
          args={[rodRadius, rodRadius, compWidth - 0.05, 16]}
          rotation={[0, 0, Math.PI / 2]}
          position={[0, rodY, 0]}
        >
          <meshStandardMaterial color="#C0C0C0" metalness={0.8} roughness={0.2} />
        </Cylinder>

        {/* Rod supports - using actual clothes rail support models */}
        {/* Left support */}
        <RodSupportModel position={[-compWidth / 2 + 0.03, rodY, 0]} />
        {/* Right support */}
        <RodSupportModel position={[compWidth / 2 - 0.03, rodY, 0]} />
      </group>
    )
  }

  // Component to load and render clothes rail support model
  const RodSupportModel = ({ position }: { position: [number, number, number] }) => {
    const { scene } = useGLTF("/models/clothes rail support.glb")
    const clonedScene = scene.clone()

    return <primitive object={clonedScene} position={position} scale={0.01} rotation={[Math.PI / 2, 0, 0]} />
  }

  // Render shoe rack
  const renderShoeRack = (
    config: CompartmentInteriorConfig,
    compWidth: number,
    compHeight: number,
    compDepth: number,
  ) => {
    const rackCount = 4
    const rackThickness = 0.008
    const racks = []

    for (let i = 0; i < rackCount; i++) {
      const rackY = -compHeight / 2 + ((i + 1) * compHeight) / (rackCount + 1)
      racks.push(
        <group key={`shoe-rack-${i}`}>
          {/* Angled shelf for shoes */}
          <Box
            args={[compWidth - 0.02, rackThickness, compDepth * 0.8]}
            position={[0, rackY, -compDepth * 0.1]}
            rotation={[-Math.PI / 12, 0, 0]}
          >
            <meshStandardMaterial color="#8B7355" />
          </Box>

          {/* Support bars */}
          <Cylinder
            args={[0.008, 0.008, compWidth - 0.02, 8]}
            rotation={[0, 0, Math.PI / 2]}
            position={[0, rackY - 0.02, compDepth / 2 - 0.05]}
          >
            <meshStandardMaterial color="#666666" />
          </Cylinder>
        </group>,
      )
    }

    return <group>{racks}</group>
  }

  // Render pull-out basket
  const renderPullOutBasket = (
    config: CompartmentInteriorConfig,
    compWidth: number,
    compHeight: number,
    compDepth: number,
  ) => {
    const basketHeight = Math.min(compHeight - 0.05, 0.25)
    const basketWidth = compWidth - 0.04
    const basketDepth = compDepth - 0.02
    const wireThickness = 0.004
    const wireSpacing = 0.03

    return (
      <group position={[0, 0, 0]}>
        {/* Basket frame */}
        <Box args={[basketWidth, wireThickness, basketDepth]} position={[0, -basketHeight / 2, 0]}>
          <meshStandardMaterial color="#888888" metalness={0.7} roughness={0.3} />
        </Box>
        <Box args={[basketWidth, wireThickness, basketDepth]} position={[0, basketHeight / 2, 0]}>
          <meshStandardMaterial color="#888888" metalness={0.7} roughness={0.3} />
        </Box>

        {/* Vertical wires */}
        {Array.from({ length: Math.floor(basketWidth / wireSpacing) }).map((_, i) => {
          const x = -basketWidth / 2 + i * wireSpacing
          return (
            <Cylinder
              key={`wire-v-${i}`}
              args={[wireThickness / 2, wireThickness / 2, basketHeight, 6]}
              position={[x, 0, basketDepth / 2 - 0.01]}
            >
              <meshStandardMaterial color="#888888" metalness={0.7} roughness={0.3} />
            </Cylinder>
          )
        })}

        {/* Horizontal wires */}
        {Array.from({ length: Math.floor(basketDepth / wireSpacing) }).map((_, i) => {
          const z = -basketDepth / 2 + i * wireSpacing
          return (
            <Cylinder
              key={`wire-h-${i}`}
              args={[wireThickness / 2, wireThickness / 2, basketWidth, 6]}
              rotation={[0, 0, Math.PI / 2]}
              position={[0, 0, z]}
            >
              <meshStandardMaterial color="#888888" metalness={0.7} roughness={0.3} />
            </Cylinder>
          )
        })}

        {/* Slide rails */}
        <Box args={[0.01, 0.01, basketDepth]} position={[-basketWidth / 2 - 0.01, 0, 0]}>
          <meshStandardMaterial color="#666666" metalness={0.6} roughness={0.4} />
        </Box>
        <Box args={[0.01, 0.01, basketDepth]} position={[basketWidth / 2 + 0.01, 0, 0]}>
          <meshStandardMaterial color="#666666" metalness={0.6} roughness={0.4} />
        </Box>
      </group>
    )
  }

  // Render LED lighting
  const renderLEDLighting = (compWidth: number, compHeight: number, compDepth: number) => {
    return (
      <group>
        {/* LED strip */}
        <Box args={[compWidth - 0.02, 0.005, 0.01]} position={[0, compHeight / 2 - 0.01, compDepth / 2 - 0.02]}>
          <meshStandardMaterial color="#FFFFFF" emissive="#FFFF99" emissiveIntensity={0.5} />
        </Box>

        {/* Point light for illumination */}
        <pointLight
          position={[0, compHeight / 2 - 0.05, compDepth / 4]}
          intensity={0.3}
          distance={compHeight}
          color="#FFFFCC"
        />
      </group>
    )
  }

  // Render a basic table
  const renderTable = () => {
    const legThickness = 0.05
    // Adjust the leg height based on baseConfig
    const legHeight = baseConfig.type === "legs" ? baseConfig.height / 100 : height - panelThickness
    const topThickness = panelThickness

    // Get leg color from baseConfig
    const legColor = baseConfig.legColor || "#222222"

    return (
      <>
        {/* Table top with rounded edges */}
        <RoundedBox
          args={[width, topThickness, depth]}
          radius={edgeRadius}
          position={[0, height - topThickness / 2, 0]}
          smoothness={4}
        >
          <primitive object={furnitureMaterial} attach="material" />
        </RoundedBox>

        {/* Table legs - with proper style, thickness, and color */}
        {[
          [-width / 2 + legThickness / 2, legHeight / 2, -depth / 2 + legThickness / 2] as [number, number, number],
          [width / 2 - legThickness / 2, legHeight / 2, -depth / 2 + legThickness / 2] as [number, number, number],
          [-width / 2 + legThickness / 2, legHeight / 2, depth / 2 - legThickness / 2] as [number, number, number],
          [width / 2 - legThickness / 2, legHeight / 2, depth / 2 - legThickness / 2] as [number, number, number],
        ].map((position, index) => (
          <Box key={index} args={[legThickness, legHeight, legThickness]} position={position}>
            <meshStandardMaterial color={legColor} metalness={0.2} roughness={0.8} />
          </Box>
        ))}

        {/* Fasteners */}
        {renderFasteners()}
      </>
    )
  }

  // Helper to render furniture base based on baseConfig
  const renderBase = () => {
    const baseHeight = baseConfig.height / 100 // Convert from cm to meters

    console.log("[v0] Base config:", baseConfig)
    console.log("[v0] Base type:", baseConfig.type)
    console.log("[v0] Leg style:", baseConfig.legStyle)
    console.log("[v0] Furniture leg ID:", baseConfig.furnitureLegId)

    switch (baseConfig.type) {
      case "legs":
        const legThickness = baseConfig.legStyle === "round" ? 0.04 : 0.05
        const legColor = baseConfig.legColor || "#222222"

        console.log(
          "[v0] Checking hardware leg condition:",
          baseConfig.legStyle === "furniture-leg",
          "&&",
          !!baseConfig.furnitureLegId,
        )

        if (
          baseConfig.legStyle === "furniture-leg" &&
          baseConfig.furnitureLegId &&
          baseConfig.furnitureLegId !== "default-leg"
        ) {
          console.log("[v0] Rendering hardware legs with ID:", baseConfig.furnitureLegId)
          // Inset from edges: driven by Base tab placement.insetCm
          // Account for panel thickness to align legs with inner edge of base panels
          const configuredInset = (baseConfig.placement?.insetCm ?? 0) / 100
          // For hardware legs, inset at least panelThickness from outer edge
          const legInsetX = Math.max(configuredInset, panelThickness)
          const legInsetZ = Math.max(configuredInset, panelThickness)

          // Legs sit on the floor (y=0) and extend up to baseHeight.
          // Our GLB leg model is aligned so its bottom is at local y=0.
          const legY = 0

          const legConfigs = [
            { pos: [-width / 2 + legInsetX, legY, depth / 2 - legInsetZ], rotation: [0, Math.PI / 2, 0] }, // Front-left - faces right (inward)
            { pos: [width / 2 - legInsetX, legY, depth / 2 - legInsetZ], rotation: [0, Math.PI, 0] }, // Front-right - faces back (inward)
            { pos: [-width / 2 + legInsetX, legY, -depth / 2 + legInsetZ], rotation: [0, 0, 0] }, // Back-left - faces forward (inward)
            { pos: [width / 2 - legInsetX, legY, -depth / 2 + legInsetZ], rotation: [0, -Math.PI / 2, 0] }, // Back-right - faces left (inward)
          ]

          return (
            <group>
              {legConfigs.map((config, index) => (
                <group
                  key={index}
                  position={config.pos as [number, number, number]}
                  rotation={config.rotation as [number, number, number]}
                >
                  <HardwareLegModel
                    legId={baseConfig.furnitureLegId!}
                    position={[0, 0, 0]}
                    scale={1}
                    color={legColor}
                    height={baseConfig.height}
                  />
                </group>
              ))}
            </group>
          )
        }

        console.log("[v0] Rendering default legs with style:", baseConfig.legStyle)

        // Calculate leg positions including middle legs if width > 80cm
        // Legs are positioned at corners, aligned with inner edge of side panels
        // The leg should be positioned so its center is at panelThickness from the outer edge
        const configuredInsetDefault = (baseConfig.placement?.insetCm ?? 0) / 100
        // Leg inset from outer edge: at minimum, align with inner panel edge (panelThickness)
        // plus half the leg thickness so the leg doesn't overlap the panel
        const legInsetX = Math.max(configuredInsetDefault, panelThickness) + legThickness / 2
        const legInsetZ = Math.max(configuredInsetDefault, panelThickness) + legThickness / 2
        // Default primitive legs are centered on their geometry height.
        // Place them so they sit on the floor (bottom at y=0).
        const legY = baseHeight / 2
        const legPositions: [number, number, number][] = [
          // Back-left leg
          [-width / 2 + legInsetX, legY, -depth / 2 + legInsetZ],
          // Back-right leg
          [width / 2 - legInsetX, legY, -depth / 2 + legInsetZ],
          // Front-left leg
          [-width / 2 + legInsetX, legY, depth / 2 - legInsetZ],
          // Front-right leg
          [width / 2 - legInsetX, legY, depth / 2 - legInsetZ],
        ]

        // Add middle leg(s) if width exceeds 80cm
        if (width > 0.8) {
          // Calculate number of middle legs needed (one per 80cm span after first 80cm)
          const extraSpan = width - 0.8
          const middleLegCount = Math.floor(extraSpan / 0.8) + 1

          // Distribute middle legs evenly across the width
          for (let i = 0; i < middleLegCount; i++) {
            const xPosition = -width / 2 + 0.8 * (i + 1)
            // Back middle leg
            legPositions.push([xPosition, legY, -depth / 2 + legInsetZ])
            // Front middle leg
            legPositions.push([xPosition, legY, depth / 2 - legInsetZ])
          }
        }

        // Default leg rendering for other styles
        return (
          <>
            {legPositions.map((position, index) => (
              <group key={index} position={position}>
                {baseConfig.legStyle === "round" ? (
                  // Cylinder is vertical by default (along Y axis) - no rotation needed
                  <Cylinder args={[legThickness / 2, legThickness / 2, baseHeight, 16]}>
                    <meshStandardMaterial color={legColor} metalness={0.2} roughness={0.8} />
                  </Cylinder>
                ) : (
                  <Box args={[legThickness, baseHeight, legThickness]}>
                    <meshStandardMaterial color={legColor} metalness={0.2} roughness={0.8} />
                  </Box>
                )}
                {/* Add adjustable feet if enabled */}
                {baseConfig.hasAdjustableFeet && (
                  <Cylinder args={[0.015, 0.02, 0.01, 16]} position={[0, -0.005, 0]}>
                    <meshStandardMaterial color="#444" metalness={0.7} roughness={0.3} />
                  </Cylinder>
                )}
              </group>
            ))}
          </>
        )

      // The plinth base pushes bottom/back panels up and adds a front kickboard panel
      case "plinth":
        // Plinth base: front kickboard panel covering the opening at the bottom
        const plinthHeightVal = baseConfig.height / 100 // Convert cm to meters
        const kickboardWidth = width - 2 * panelThickness // Inner width between side panels
        const kickboardZ = depth / 2 - panelThickness / 2 // At front, inset by panel thickness

        return (
          <RoundedBox
            args={[kickboardWidth, plinthHeightVal, panelThickness]}
            radius={edgeRadius}
            position={[0, -height / 2 + plinthHeightVal / 2, kickboardZ]}
            smoothness={4}
          >
            <meshStandardMaterial {...materialProps} />
          </RoundedBox>
        )

      case "raised":
        // Render raised base (thicker plinth with recessed area)
        return (
          <>
            {/* Outer frame */}
            <RoundedBox
              args={[width, baseHeight, depth]}
              radius={edgeRadius}
              position={[0, -baseHeight / 2, 0]}
              smoothness={4}
            >
              <meshStandardMaterial {...materialProps} />
            </RoundedBox>

            {/* Recessed area */}
            <RoundedBox
              args={[width - 0.1, baseHeight - 0.02, depth - 0.1]}
              radius={edgeRadius}
              position={[0, -baseHeight / 2, 0]}
              smoothness={4}
            >
              <meshStandardMaterial color="#222222" />
            </RoundedBox>
          </>
        )

      case "wall-mounted":
        // Render wall mounting brackets and wall background
        return (
          <>
            {/* Wall background - larger visible wall */}
            <Box
              args={[Math.max(width * 1.5, 2), Math.max(height * 1.3, 2.5), 0.02]}
              position={[0, height / 2, -depth / 2 - 0.02]}
            >
              <meshStandardMaterial color="#F5F5F5" roughness={0.9} />
            </Box>

            {/* Wall mounting rail (horizontal bar at top) */}
            <Box args={[width - 0.2, 0.04, 0.04]} position={[0, height - 0.05, -depth / 2 + 0.02]}>
              <meshStandardMaterial color="#999999" metalness={0.5} roughness={0.4} />
            </Box>

            {/* Left mounting bracket */}
            <group position={[-width / 2 + 0.15, height - 0.1, -depth / 2]}>
              {/* Vertical bracket plate */}
              <Box args={[0.06, 0.15, 0.01]}>
                <meshStandardMaterial color="#666666" metalness={0.7} roughness={0.3} />
              </Box>
              {/* Horizontal support arm */}
              <Box args={[0.04, 0.04, 0.08]} position={[0, -0.05, 0.04]}>
                <meshStandardMaterial color="#666666" metalness={0.7} roughness={0.3} />
              </Box>
              {/* Mounting screws */}
              <Cylinder args={[0.005, 0.005, 0.015, 8]} position={[0, 0.05, -0.01]} rotation={[Math.PI / 2, 0, 0]}>
                <meshStandardMaterial color="#333333" metalness={0.8} roughness={0.2} />
              </Cylinder>
              <Cylinder args={[0.005, 0.005, 0.015, 8]} position={[0, -0.05, -0.01]} rotation={[Math.PI / 2, 0, 0]}>
                <meshStandardMaterial color="#333333" metalness={0.8} roughness={0.2} />
              </Cylinder>
            </group>

            {/* Right mounting bracket */}
            <group position={[width / 2 - 0.15, height - 0.1, -depth / 2]}>
              {/* Vertical bracket plate */}
              <Box args={[0.06, 0.15, 0.01]}>
                <meshStandardMaterial color="#666666" metalness={0.7} roughness={0.3} />
              </Box>
              {/* Horizontal support arm */}
              <Box args={[0.04, 0.04, 0.08]} position={[0, -0.05, 0.04]}>
                <meshStandardMaterial color="#666666" metalness={0.7} roughness={0.3} />
              </Box>
              {/* Mounting screws */}
              <Cylinder args={[0.005, 0.005, 0.015, 8]} position={[0, 0.05, -0.01]} rotation={[Math.PI / 2, 0, 0]}>
                <meshStandardMaterial color="#333333" metalness={0.8} roughness={0.2} />
              </Cylinder>
              <Cylinder args={[0.005, 0.005, 0.015, 8]} position={[0, -0.05, -0.01]} rotation={[Math.PI / 2, 0, 0]}>
                <meshStandardMaterial color="#333333" metalness={0.8} roughness={0.2} />
              </Cylinder>
            </group>

            {/* Optional middle bracket for wider furniture */}
            {width > 1.2 && (
              <group position={[0, height - 0.1, -depth / 2]}>
                {/* Vertical bracket plate */}
                <Box args={[0.06, 0.15, 0.01]}>
                  <meshStandardMaterial color="#666666" metalness={0.7} roughness={0.3} />
                </Box>
                {/* Horizontal support arm */}
                <Box args={[0.04, 0.04, 0.08]} position={[0, -0.05, 0.04]}>
                  <meshStandardMaterial color="#666666" metalness={0.7} roughness={0.3} />
                </Box>
                {/* Mounting screws */}
                <Cylinder args={[0.005, 0.005, 0.015, 8]} position={[0, 0.05, -0.01]} rotation={[Math.PI / 2, 0, 0]}>
                  <meshStandardMaterial color="#333333" metalness={0.8} roughness={0.2} />
                </Cylinder>
                <Cylinder args={[0.005, 0.005, 0.015, 8]} position={[0, -0.05, -0.01]} rotation={[Math.PI / 2, 0, 0]}>
                  <meshStandardMaterial color="#333333" metalness={0.8} roughness={0.2} />
                </Cylinder>
              </group>
            )}
          </>
        )

      default:
        // For standard base, we don't render anything
        return null
    }
  }

  // Render a basic bookshelf
  const renderBookshelfInternals = () => {
    // This function should contain the actual bookshelf geometry
    return (
      <group>
        {/* Example: Top, bottom, and side panels */}
        <RoundedBox
          args={[width, panelThickness, depth]}
          radius={edgeRadius}
          position={[0, height - panelThickness / 2, 0]}
          smoothness={4}
        >
          <primitive object={furnitureMaterial} attach="material" />
        </RoundedBox>
        <RoundedBox
          args={[width, panelThickness, depth]}
          radius={edgeRadius}
          position={[0, panelThickness / 2, 0]}
          smoothness={4}
        >
          <primitive object={furnitureMaterial} attach="material" />
        </RoundedBox>
        <RoundedBox
          args={[panelThickness, height - 2 * panelThickness, depth]}
          radius={edgeRadius}
          position={[-width / 2 + panelThickness / 2, height / 2, 0]}
          smoothness={4}
        >
          <primitive object={furnitureMaterial} attach="material" />
        </RoundedBox>
        <RoundedBox
          args={[panelThickness, height - 2 * panelThickness, depth]}
          radius={edgeRadius}
          position={[width / 2 - panelThickness / 2, height / 2, 0]}
          smoothness={4}
        >
          <primitive object={furnitureMaterial} attach="material" />
        </RoundedBox>

        {/* Back Panel */}
        {backPanelConfig && backPanelConfig.mountingType !== "no-back" && (
          <Box
            args={[
              width - (backPanelConfig.mountingType === "whole-back-covered" ? 0 : 2 * panelThickness),
              height - (backPanelConfig.mountingType === "whole-back-covered" ? 0 : 2 * panelThickness),
              backPanelConfig.thickness ? backPanelConfig.thickness / 1000 : 0.008,
            ]}
            position={[
              0,
              height / 2,
              backPanelConfig.mountingType === "whole-back-covered"
                ? -depth / 2 + (backPanelConfig.thickness ? backPanelConfig.thickness / 2000 : 0.004)
                : -depth / 2 + (backPanelConfig.thickness ? backPanelConfig.thickness / 2000 : 0.004),
            ]}
          >
            <meshStandardMaterial color={backPanelConfig.color || "#E8D5B7"} />
          </Box>
        )}
      </group>
    )
  }

  const renderBookshelf = () => {
    // Remove the base offset positioning that was causing floating
    // The furniture should sit directly on the floor (y=0)

    return <group position={[0, -height / 2, 0]}>{renderBookshelfInternals()}</group>
  }

  // Render a basic cabinet
  const renderCabinet = () => {
    // Lift the cabinet body only when using legs, so legs sit on the floor
    // and the furniture body rests on top of them.
    const baseOffset = baseConfig?.type === "legs" ? baseConfig.height / 100 : 0

    // Check if we have drawers from drawerConfig
    const hasDrawers = drawerConfig?.hasDrawers || false
    const drawerCount = drawerConfig?.count || 2

    // Calculate drawer height (if we have drawers)
    const totalDrawerHeight = hasDrawers ? height / 3 : 0 // Allocate 1/3 of height for drawers

    // Calculate door height
    const doorHeight = height - totalDrawerHeight - panelThickness

    // Helper function to clamp bevel height values
    const clampBevelHeightValue = (value: number | undefined): number => {
      if (typeof value !== "number" || Number.isNaN(value)) {
        return height
      }
      const meters = value / 100
      const minHeight = Math.max(panelThickness * 2, 0.01)
      return Math.max(minHeight, Math.min(height, meters))
    }

    const normalizedTopHeight = bevelConfig?.topHeight ? clampBevelHeightValue(bevelConfig.topHeight) : height
    const normalizedLeftHeight = bevelConfig?.leftSideHeight
      ? clampBevelHeightValue(bevelConfig.leftSideHeight)
      : height
    const normalizedRightHeight = bevelConfig?.rightSideHeight
      ? clampBevelHeightValue(bevelConfig.rightSideHeight)
      : height
    const rawCabinetBackHeight = typeof bevelConfig?.backHeight === "number" ? bevelConfig.backHeight / 100 : null
    const rawCabinetBackDepth =
      typeof bevelConfig?.backDepthUpper === "number" ? bevelConfig.backDepthUpper / 100 : null
    const normalizedCabinetBackHeight =
      rawCabinetBackHeight !== null ? clampBevelHeightValue(bevelConfig!.backHeight) : height
    const normalizedCabinetBackDepth =
      rawCabinetBackDepth !== null ? Math.max(0, Math.min(depth, rawCabinetBackDepth)) : 0
    const hasBackBevel =
      bevelConfig?.bevel === "back" &&
      rawCabinetBackHeight !== null &&
      rawCabinetBackDepth !== null &&
      normalizedCabinetBackDepth > 0 &&
      normalizedCabinetBackHeight < height - 1e-6

    // backDepthUpper represents the depth of the flat top portion from the FRONT
    // So the slope starts at (depth - backBevelFlatDepth) from the back
    const backBevelFlatDepth = normalizedCabinetBackDepth // Purple line value = flat top depth from front
    const backBevelSlopeStart = depth - backBevelFlatDepth // Where slope starts (from back)

    console.log("[v0] Back bevel geometry:", {
      hasBackBevel,
      depth,
      normalizedCabinetBackDepth,
      backBevelFlatDepth,
      backBevelSlopeStart,
      height,
      normalizedCabinetBackHeight,
      bevelConfigBackDepthUpper: bevelConfig?.backDepthUpper,
      bevelConfigBackHeight: bevelConfig?.backHeight,
    })

    // normalizedCabinetBackDepth is the depth of the bevel (distance from back to start of bevel)
    const backBevelSlopeStartForLeftRight = depth - (bevelConfig?.depth ?? 0) / 100 // Flat top depth when bevel is left/right
    const backBevelSlopeSpanForLeftRight = (bevelConfig?.depth ?? 0) / 100 // Span of the bevel

    // Resolve back panel thickness from configuration (stored in mm for latest configs)
    const backPanelThickness = (() => {
      const value = backPanelConfig?.thickness
      if (typeof value !== "number") {
        return 0.008
      }
      if (value <= 0) {
        return 0.008
      }
      if (value <= 0.5) {
        return Math.max(value, 0.003)
      }
      return Math.max(value / 1000, 0.003)
    })()

    const isWholeCovered = backPanelConfig?.mountingType === "whole-back-covered"
    const isInsetMount =
      backPanelConfig?.mountingType === "inset-in-cutout" || backPanelConfig?.mountingType === "inset-from-back"

    const backPanelInset = isInsetMount && !backPanelConfig?.noOffset ? backPanelThickness * 2 : 0
    const backPanelSideExtension = isInsetMount ? Math.min(backPanelThickness * 0.75, panelThickness) : 0
    const backPanelSideInset = backPanelSideExtension

    const panelDepthReduction = isWholeCovered ? backPanelThickness : 0
    const adjustedPanelDepth = depth - panelDepthReduction

    const internalDepth = Math.max(depth - backPanelThickness, 0.05)
    const shelfDepth = Math.max(isInsetMount ? internalDepth - backPanelInset : internalDepth, 0.05)

    const topBottomPanelDepth = Math.max(
      isWholeCovered
        ? depth - backPanelThickness
        : isInsetMount
          ? depth - backPanelInset - backPanelThickness
          : depth - backPanelThickness,
      0.05,
    )

    const topBottomPanelWidth = width - 2 * panelThickness

    // When whole-back-covered: panels are shorter and shifted forward, back panel sits at the very back
    const sidePanelZPosition = isWholeCovered ? panelDepthReduction / 2 : 0
    const topBottomPanelZPosition = isWholeCovered ? panelDepthReduction / 2 : depth / 2 - topBottomPanelDepth / 2
    const backPanelZPosition = isWholeCovered
      ? -depth / 2 + backPanelThickness / 2
      : -depth / 2 + backPanelThickness / 2

    // For inset types: use internal width plus side extension
    const adjustedInternalWidth = isWholeCovered
      ? width // Use the actual width of the furniture
      : width - 2 * panelThickness + backPanelSideExtension * 2

    // For other types: use calculated back panel height
    const backPanelDisplayHeight = isWholeCovered ? height : height

    console.log("[v0] Back panel config:", {
      mountingType: backPanelConfig?.mountingType,
      isWholeCovered,
      width,
      height,
      depth,
      panelThickness,
      backPanelThickness,
      panelDepthReduction,
      adjustedPanelDepth,
      topBottomPanelDepth,
      sidePanelZPosition,
      topBottomPanelZPosition,
      backPanelZPosition,
      adjustedInternalWidth,
      backPanelDisplayHeight,
    })

    const backPanelColor = backPanelConfig?.color || materialColor || "#E8D5B7"

    // Column placement range calculation
    const halfColumnThickness = 0.02 // Half of the column thickness (e.g., 2cm column -> 1cm half)
    const columnThickness = 0.04 // 4cm column thickness

    const columnPlacementRange = {
      min: -width / 2 + panelThickness + halfColumnThickness,
      max: width / 2 - panelThickness - halfColumnThickness,
      hasValidRange: width > panelThickness * 2 + columnThickness,
    }

    // Function to render the back panel
    const renderBackPanel = () => {
      const backPanelWidthActual = isWholeCovered ? width : width - 2 * panelThickness
      const backPanelHeightActual = isWholeCovered
        ? height
        : hasBackBevel
          ? Math.max(normalizedCabinetBackHeight - backPanelInset, panelThickness * 2)
          : Math.max(height - backPanelInset, panelThickness * 2)

      const backPanelZOffset = isWholeCovered
        ? -depth / 2 + backPanelThickness / 2
        : -depth / 2 + backPanelThickness / 2

      return (
        <Box
          args={[backPanelWidthActual, backPanelHeightActual, backPanelThickness]}
          position={[0, isWholeCovered ? height / 2 : backPanelHeightActual / 2, backPanelZOffset]}
        >
          <meshStandardMaterial color={backPanelColor} />
        </Box>
      )
    }

    // Function to calculate interior height at a given x position
    const computeInteriorHeight = (x: number): number => {
      let h = height // Start with full height
      if (bevelConfig?.bevel === "left" && bevelConfig.leftSideHeight !== undefined) {
        // For left bevel, height is constant up to panelThickness on the right side
        if (x < width / 2 - panelThickness) {
          h = Math.min(h, bevelConfig.leftSideHeight / 100)
        }
      }
      if (bevelConfig?.bevel === "right" && bevelConfig.rightSideHeight !== undefined) {
        // For right bevel, height is constant up to panelThickness on the left side
        if (x > -width / 2 + panelThickness) {
          h = Math.min(h, bevelConfig.rightSideHeight / 100)
        }
      }
      if (bevelConfig?.bevel === "back" && bevelConfig.backHeight !== undefined) {
        // For back bevel, calculate height based on distance from front
        const frontBackBevelStart = bevelConfig.backDepthUpper ? bevelConfig.backDepthUpper / 100 : depth
        if (x > -width / 2 + panelThickness && x < width / 2 - panelThickness) {
          const distanceToFront = x + width / 2 // Distance from the front edge
          if (distanceToFront < frontBackBevelStart) {
            // Before the bevel starts, full height
            h = height
          } else {
            // Within the bevel slope
            const slopeFactor = (distanceToFront - frontBackBevelStart) / (depth - frontBackBevelStart)
            h =
              normalizedCabinetBackHeight +
              (height - normalizedCabinetBackHeight) * Math.max(0, Math.min(1, slopeFactor))
          }
        }
      }
      // Ensure height is at least panel thickness
      return Math.max(h, panelThickness * 1.5)
    }

    const chamferRadius = Math.min(0.005, panelThickness * 0.15) // 5mm or 15% of panel thickness
    const chamferSegments = 2

    return (
      <group
        key={`bevel-${bevelConfig?.bevel || "without"}-${bevelConfig?.leftSideHeight || 0}-${bevelConfig?.rightSideHeight || 0}-${bevelConfig?.backHeight || 0}`}
      >
        <group position={[0, baseOffset, 0]}>
          {/* Left side panel - with notch for back panel and bevel support */}
          {hasBackBevel ? (
            // Shape drawn in XY plane (depth along X, height along Y), then rotated
            // X=0 is at the BACK of the cabinet, X=depth is at the FRONT
            <mesh position={[-width / 2, 0, depth / 2]} rotation={[0, Math.PI / 2, 0]}>
              <extrudeGeometry
                args={[
                  new THREE.Shape([
                    new THREE.Vector2(0, 0), // Bottom back
                    new THREE.Vector2(0, normalizedCabinetBackHeight), // Top back (at backHeight - orange line)
                    new THREE.Vector2(backBevelSlopeStart, height), // Where slope meets full height (purple line position)
                    new THREE.Vector2(depth, height), // Top front (full height)
                    new THREE.Vector2(depth, 0), // Bottom front
                  ]),
                  {
                    depth: panelThickness,
                    bevelEnabled: true,
                    bevelThickness: chamferRadius,
                    bevelSize: chamferRadius,
                    bevelSegments: chamferSegments,
                  },
                ]}
              />
              <primitive object={furnitureMaterial} attach="material" />
            </mesh>
          ) : bevelConfig?.bevel === "left" && bevelConfig.leftSideHeight !== undefined ? (
            // Left bevel case - side panel is a trapezoid shape
            <mesh
              position={[-width / 2 + panelThickness / 2, bevelConfig.leftSideHeight / 100 / 2, depth / 2]}
              rotation={[0, 0, -Math.atan((height - bevelConfig.leftSideHeight / 100) / depth)]}
            >
              <boxGeometry
                args={[
                  panelThickness,
                  Math.sqrt(Math.pow(depth, 2) + Math.pow(height - bevelConfig.leftSideHeight / 100, 2)),
                  panelThickness,
                ]}
              />
              <primitive object={furnitureMaterial} attach="material" />
            </mesh>
          ) : (
            // Standard case
            <RoundedBox
              args={[
                panelThickness,
                bevelConfig?.bevel === "left" &&
                bevelConfig.leftSideHeight &&
                bevelConfig.leftSideHeight !== dimensions.height
                  ? bevelConfig.leftSideHeight / 100 - panelThickness // Overlay: side panel stops under top panel
                  : height,
                isWholeCovered ? adjustedPanelDepth : depth,
              ]}
              radius={edgeRadius}
              position={[
                -width / 2 + panelThickness / 2,
                bevelConfig?.bevel === "left" &&
                bevelConfig.leftSideHeight &&
                bevelConfig.leftSideHeight !== dimensions.height
                  ? (bevelConfig.leftSideHeight / 100 - panelThickness) / 2
                  : height / 2,
                sidePanelZPosition, // Use calculated position
              ]}
              smoothness={4}
            >
              <primitive object={furnitureMaterial} attach="material" />
            </RoundedBox>
          )}

          {/* Right side panel - with notch for back panel and bevel support */}
          {hasBackBevel ? (
            <mesh position={[width / 2 - panelThickness, 0, depth / 2]} rotation={[0, Math.PI / 2, 0]}>
              <extrudeGeometry
                args={[
                  new THREE.Shape([
                    new THREE.Vector2(0, 0), // Bottom back
                    new THREE.Vector2(0, normalizedCabinetBackHeight), // Top back (at backHeight - orange line)
                    new THREE.Vector2(backBevelSlopeStart, height), // Where slope meets full height (purple line position)
                    new THREE.Vector2(depth, height), // Top front (full height)
                    new THREE.Vector2(depth, 0), // Bottom front
                  ]),
                  {
                    depth: panelThickness,
                    bevelEnabled: true,
                    bevelThickness: chamferRadius,
                    bevelSize: chamferRadius,
                    bevelSegments: chamferSegments,
                  },
                ]}
              />
              <primitive object={furnitureMaterial} attach="material" />
            </mesh>
          ) : bevelConfig?.bevel === "right" && bevelConfig.rightSideHeight !== undefined ? (
            // Right bevel case - side panel is a trapezoid shape
            <mesh
              position={[width / 2 - panelThickness / 2, bevelConfig.rightSideHeight / 100 / 2, depth / 2]}
              rotation={[0, 0, Math.atan((height - bevelConfig.rightSideHeight / 100) / depth)]}
            >
              <boxGeometry
                args={[
                  panelThickness,
                  Math.sqrt(Math.pow(depth, 2) + Math.pow(height - bevelConfig.rightSideHeight / 100, 2)),
                  panelThickness,
                ]}
              />
              <primitive object={furnitureMaterial} attach="material" />
            </mesh>
          ) : (
            // Standard case
            <RoundedBox
              args={[
                panelThickness,
                bevelConfig?.bevel === "right" &&
                bevelConfig.rightSideHeight &&
                bevelConfig.rightSideHeight !== dimensions.height
                  ? bevelConfig.rightSideHeight / 100
                  : height,
                isWholeCovered ? adjustedPanelDepth : depth,
              ]}
              radius={edgeRadius}
              position={[
                width / 2 - panelThickness / 2,
                bevelConfig?.bevel === "right" &&
                bevelConfig.rightSideHeight &&
                bevelConfig.rightSideHeight !== dimensions.height
                  ? bevelConfig.rightSideHeight / 100 / 2
                  : height / 2,
                sidePanelZPosition, // Use calculated position
              ]}
              smoothness={4}
            >
              <primitive object={furnitureMaterial} attach="material" />
            </RoundedBox>
          )}

          {/* Left side panel notch fill */}
          {!(bevelConfig?.bevel === "left") && isInsetMount && backPanelSideExtension > 0 && (
            <RoundedBox
              args={[backPanelSideExtension, height, depth - backPanelInset]}
              radius={edgeRadius}
              position={[-width / 2 + panelThickness - backPanelSideExtension / 2, height / 2, backPanelInset / 2]}
              smoothness={4}
            >
              <meshStandardMaterial {...materialProps} />
            </RoundedBox>
          )}

          {/* Right side panel notch fill */}
          {!(bevelConfig?.bevel === "right") && isInsetMount && backPanelSideExtension > 0 && (
            <RoundedBox
              args={[backPanelSideExtension, height, depth - backPanelInset]}
              radius={edgeRadius}
              position={[width / 2 - panelThickness + backPanelSideExtension / 2, height / 2, backPanelInset / 2]}
              smoothness={4}
            >
              <meshStandardMaterial {...materialProps} />
            </RoundedBox>
          )}

          {/* Top panel */}
          {bevelConfig?.bevel === "left" &&
          bevelConfig.leftSideHeight &&
          bevelConfig.leftSideHeight !== dimensions.height ? (
            (() => {
              const topPanelWidth = bevelConfig.topWidth ? bevelConfig.topWidth / 100 : width
              const topPanelOffsetX = (width - topPanelWidth) / 2 // Offset to position from right side

              return (
                <RoundedBox
                  args={[topPanelWidth, panelThickness, topBottomPanelDepth]}
                  radius={edgeRadius}
                  position={[topPanelOffsetX, height - panelThickness / 2, topBottomPanelZPosition]}
                  smoothness={4}
                >
                  <primitive object={furnitureMaterial} attach="material" />
                </RoundedBox>
              )
            })()
          ) : bevelConfig?.bevel === "right" &&
            bevelConfig.rightSideHeight &&
            bevelConfig.rightSideHeight !== dimensions.height ? (
            <BevelledTopPanel
              width={width} // Use full width for the top panel that spans across
              depth={topBottomPanelDepth}
              thickness={panelThickness}
              position={[0, 0, topBottomPanelZPosition]} // Use calculated position
              material={furnitureMaterial}
              heights={{
                frontLeft: normalizedLeftHeight,
                backLeft: normalizedLeftHeight,
                frontRight: normalizedTopHeight,
                backRight: normalizedTopHeight,
              }}
              topWidth={width - panelThickness} // Adjust width to fit within side panels
              offsetX={-panelThickness / 2} // Offset to align with the left side panel edge
            />
          ) : hasBackBevel ? (
            <RoundedBox
              args={[topBottomPanelWidth, panelThickness, backBevelFlatDepth]}
              radius={edgeRadius}
              position={[0, height - panelThickness / 2, depth / 2 - backBevelFlatDepth / 2]}
              smoothness={4}
            >
              <primitive object={furnitureMaterial} attach="material" />
            </RoundedBox>
          ) : (
            // Default top panel
            <RoundedBox
              args={[topBottomPanelWidth, panelThickness, topBottomPanelDepth]}
              radius={edgeRadius}
              position={[0, height - panelThickness / 2, topBottomPanelZPosition]} // Use calculated position
              smoothness={4}
            >
              <primitive object={furnitureMaterial} attach="material" />
            </RoundedBox>
          )}

          {/* Bottom panel - inset between side panels with dynamic depth, aligned to front */}
          <RoundedBox
            args={[topBottomPanelWidth, panelThickness, topBottomPanelDepth]}
            radius={edgeRadius}
            position={[0, panelThickness / 2, topBottomPanelZPosition]} // Use calculated position
            smoothness={4}
          >
            <primitive object={furnitureMaterial} attach="material" />
          </RoundedBox>

          {renderBackPanel()}

          {/* Shelves - inset between side panels - replace with draggable shelves */}
          {shelfPositionsFromStore.map((shelf) => (
            <group key={`shelf-group-${shelf.index}`} position={[0, 0, backPanelInset / 2]}>
              <DraggableShelf
                key={`draggable-shelf-${shelf.index}`}
                index={shelf.index}
                minHeight={hasDrawers ? totalDrawerHeight + panelThickness * 2 : panelThickness * 2}
                maxHeight={height - panelThickness * 2}
                dimensions={[width - 2 * panelThickness, panelThickness, shelfDepth]}
                materialProps={materialProps}
              />
            </group>
          ))}

          {/* Column Dividers - inset between top and bottom - replace with draggable columns */}
          {columnPlacementRange.hasValidRange &&
            columnPositionsFromStore.map((column) => {
              const columnX = typeof column.position === "number" ? column.position : 0

              const samplePositions = [columnX]
              if (halfColumnThickness > 0) {
                samplePositions.push(columnX - halfColumnThickness, columnX + halfColumnThickness)
              }

              const exteriorHeight = Math.max(
                panelThickness * 2,
                Math.min(
                  height,
                  ...samplePositions.map((sampleX) => {
                    let h = height
                    if (bevelConfig?.bevel === "left" && bevelConfig.leftSideHeight !== undefined) {
                      h = Math.min(h, bevelConfig.leftSideHeight / 100)
                    }
                    if (bevelConfig?.bevel === "right" && bevelConfig.rightSideHeight !== undefined) {
                      h = Math.min(h, bevelConfig.rightSideHeight / 100)
                    }
                    if (bevelConfig?.bevel === "back" && bevelConfig.backHeight !== undefined) {
                      const backBevelStartX = -width / 2 + panelThickness + halfColumnThickness
                      const backBevelEndX = width / 2 - panelThickness - halfColumnThickness

                      if (sampleX >= backBevelStartX && sampleX <= backBevelEndX) {
                        const distanceToCenter = Math.abs(sampleX)
                        const slopeFactor =
                          (distanceToCenter - backBevelStartX) / (width / 2 - backBevelStartX - halfColumnThickness)
                        const currentBevelHeight =
                          normalizedCabinetBackHeight +
                          (height - normalizedCabinetBackHeight) * Math.max(0, Math.min(1, slopeFactor))
                        h = Math.min(h, currentBevelHeight)
                      }
                    }
                    return h
                  }),
                ),
              )

              const leftInteriorHeight = Math.max(
                0,
                exteriorHeight - panelThickness,
                computeInteriorHeight(columnX - halfColumnThickness),
              )
              const rightInteriorHeight = Math.max(
                0,
                exteriorHeight - panelThickness,
                computeInteriorHeight(columnX + halfColumnThickness),
              )
              const maxInteriorHeight = Math.max(leftInteriorHeight, rightInteriorHeight)
              const usableHeight = Math.max(maxInteriorHeight, panelThickness * 1.25) // Ensure minimum height for column
              const columnCenterY = panelThickness + usableHeight / 2

              if (usableHeight <= panelThickness * 1.25 || maxInteriorHeight <= 0) {
                return null
              }

              return (
                <group key={`column-group-${column.index}`} position={[0, columnCenterY, backPanelInset / 2]}>
                  <DraggableColumn
                    key={`draggable-column-${column.index}`}
                    index={column.index}
                    minX={columnPlacementRange.min}
                    maxX={columnPlacementRange.max}
                    dimensions={[columnThickness, usableHeight, shelfDepth]}
                    materialProps={materialProps}
                    topProfile={{
                      left: leftInteriorHeight,
                      right: rightInteriorHeight,
                    }}
                  />
                </group>
              )
            })}

          {/* Mounting holes and dowels for adjustable shelves */}
          {hasMountingStrip && (
            <>
              {/* Mounting strip hole arrays */}
              {(() => {
                // Standard furniture mounting strip spacing: 32mm (3.2cm)
                const holeSpacing = 0.032 // 32mm in meters
                const holeDiameter = 0.005 // 5mm diameter holes
                const holeDepth = 0.012 // 12mm depth
                const edgeMarginTop = 0.05 // 5cm from top
                const edgeMarginBottom = 0.05 // 5cm from bottom
                const frontBackMargin = 0.037 // 37mm from front/back edges

                // Calculate usable height for holes
                const usableHeight = height - edgeMarginTop - edgeMarginBottom
                const holeCount = Math.floor(usableHeight / holeSpacing) + 1

                // Generate hole positions
                const holes = []

                for (let i = 0; i < holeCount; i++) {
                  const yPos = -height / 2 + edgeMarginBottom + i * holeSpacing

                  // Left side panel holes - two rows (front and back)
                  holes.push(
                    <Cylinder
                      key={`left-front-${i}`}
                      args={[holeDiameter, holeDiameter, holeDepth, 16]}
                      rotation={[0, 0, Math.PI / 2]}
                      position={[-width / 2 + panelThickness / 2, yPos, depth / 2 - frontBackMargin]}
                    >
                      <meshStandardMaterial color="#333333" />
                    </Cylinder>,
                  )
                  holes.push(
                    <Cylinder
                      key={`left-back-${i}`}
                      args={[holeDiameter, holeDiameter, holeDepth, 16]}
                      rotation={[0, 0, Math.PI / 2]}
                      position={[-width / 2 + panelThickness / 2, yPos, -depth / 2 + frontBackMargin]}
                    >
                      <meshStandardMaterial color="#333333" />
                    </Cylinder>,
                  )

                  // Right side panel holes - two rows (front and back)
                  holes.push(
                    <Cylinder
                      key={`right-front-${i}`}
                      args={[holeDiameter, holeDiameter, holeDepth, 16]}
                      rotation={[0, 0, Math.PI / 2]}
                      position={[width / 2 - panelThickness / 2, yPos, depth / 2 - frontBackMargin]}
                    >
                      <meshStandardMaterial color="#333333" />
                    </Cylinder>,
                  )
                  holes.push(
                    <Cylinder
                      key={`right-back-${i}`}
                      args={[holeDiameter, holeDiameter, holeDepth, 16]}
                      rotation={[0, 0, Math.PI / 2]}
                      position={[width / 2 - panelThickness / 2, yPos, -depth / 2 + frontBackMargin]}
                    >
                      <meshStandardMaterial color="#333333" />
                    </Cylinder>,
                  )
                }

                return <group>{holes}</group>
              })()}
            </>
          )}

          {/* Doors - only render if explicitly enabled and not removed */}
          {(() => {
            const shouldRender = (hasDoors || doorConfig?.hasDoors) && !doorConfig?.removeFront
            console.log("[FurnitureModel] Door render check:", {
              hasDoors,
              doorConfigHasDoors: doorConfig?.hasDoors,
              removeFront: doorConfig?.removeFront,
              shouldRender,
              doorConfigType: doorConfig?.type,
              segments,
              columnCount,
              compartmentDoorsLength: compartmentDoors.length,
            })
            return shouldRender
          })() && (
            <>
              {columnCount === 0 ? (
                // Original door logic for no columns
                segments === 2 ? (
                  // Two doors - each hinged on the side panels
                  // Inset: doors fit inside the frame opening (smaller, recessed)
                  // Overlay: doors cover the panel edges (full size, proud)
                  <>
                    <group
                      position={[isInset ? -width / 2 + insetDoorGap : -width / 2, height / 2, depth / 2 + doorOutset]}
                    >
                      <group ref={(el) => (doorRefs.current[0] = el)} position={[0, 0, 0]}>
                        <RoundedBox
                          args={[
                            // Inset: each door is half width minus gap for fitting inside
                            // Overlay: full half width to cover panel edges
                            isInset ? (width - insetDoorGap * 2) / 2 - 0.002 : width / 2,
                            // Inset: reduced height to fit inside top/bottom panels
                            // Overlay: full height to cover top/bottom panels
                            isInset ? height - insetDoorGap * 2 - 0.002 : height,
                            doorThickness,
                          ]}
                          radius={edgeRadius}
                          position={[isInset ? (width - insetDoorGap * 2) / 4 : width / 4, 0, 0]}
                          smoothness={4}
                        >
                          <meshStandardMaterial {...doorMaterialProps} />
                        </RoundedBox>
                        {/* Door handle */}
                        {renderDoorHandle(
                          [isInset ? (width - insetDoorGap * 2) / 4 : width / 4, 0, doorThickness / 2],
                          false,
                        )}
                      </group>
                    </group>

                    <group
                      position={[isInset ? width / 2 - insetDoorGap : width / 2, height / 2, depth / 2 + doorOutset]}
                    >
                      <group ref={(el) => (doorRefs.current[1] = el)} position={[0, 0, 0]}>
                        <RoundedBox
                          args={[
                            isInset ? (width - insetDoorGap * 2) / 2 - 0.002 : width / 2,
                            isInset ? height - insetDoorGap * 2 - 0.002 : height,
                            doorThickness,
                          ]}
                          radius={edgeRadius}
                          position={[isInset ? -(width - insetDoorGap * 2) / 4 : -width / 4, 0, 0]}
                          smoothness={4}
                        >
                          <meshStandardMaterial {...doorMaterialProps} />
                        </RoundedBox>
                        {/* Door handle */}
                        {renderDoorHandle(
                          [isInset ? -(width - insetDoorGap * 2) / 4 : -width / 4, 0, doorThickness / 2],
                          true,
                        )}
                      </group>
                    </group>
                  </>
                ) : (
                  // Single full-height door
                  // Inset: door fits inside the frame opening
                  // Overlay: door covers the panel edges
                  <group
                    position={[
                      doorConfig?.hingePosition === "left" || doorConfig?.type === "single-left"
                        ? isInset
                          ? -width / 2 + insetDoorGap
                          : -width / 2
                        : isInset
                          ? width / 2 - insetDoorGap
                          : width / 2,
                      height / 2,
                      depth / 2 + doorOutset,
                    ]}
                  >
                    <group ref={(el) => (doorRefs.current[0] = el)} position={[0, 0, 0]}>
                      <RoundedBox
                        args={[
                          // Inset: smaller to fit inside panels, Overlay: full width to cover edges
                          isInset ? width - insetDoorGap * 2 - 0.002 : width,
                          isInset ? height - insetDoorGap * 2 - 0.002 : height,
                          doorThickness,
                        ]}
                        radius={edgeRadius}
                        position={[
                          doorConfig?.hingePosition === "left" || doorConfig?.type === "single-left"
                            ? isInset
                              ? (width - insetDoorGap * 2) / 2
                              : width / 2
                            : isInset
                              ? -(width - insetDoorGap * 2) / 2
                              : -width / 2,
                          0,
                          0,
                        ]}
                        smoothness={4}
                      >
                        <meshStandardMaterial {...doorMaterialProps} />
                      </RoundedBox>
                      {/* Door handle */}
                      {renderDoorHandle(
                        [
                          doorConfig?.hingePosition === "left" || doorConfig?.type === "single-left"
                            ? isInset
                              ? (width - insetDoorGap * 2) / 2
                              : width / 2
                            : isInset
                              ? -(width - insetDoorGap * 2) / 2
                              : -width / 2,
                          0,
                          doorThickness / 2,
                        ],
                        doorConfig?.hingePosition === "right" || doorConfig?.type === "single-right",
                      )}
                    </group>
                  </group>
                )
              ) : (
                // Compartment doors for when we have columns
                <>
                  {(() => {
                    // Calculate actual compartment bounds from dividers
                    const { calculateCompartmentsFromDividers } = require("@/utils/compartment-helpers")
                    const leafCompartments = calculateCompartmentsFromDividers(
                      { width: dimensions.width, height: dimensions.height, depth: dimensions.depth },
                      customDividers,
                    )

                    return compartmentDoors.map((door, compartmentIndex) => {
                      if (door.type === "none") return null

                      // Get the compartment bounds - match by index
                      const compartment = leafCompartments[compartmentIndex]
                      if (!compartment) return null

                      // Convert from cm to meters
                      const compWidth = compartment.width / 100
                      const compHeight = compartment.height / 100
                      // Calculate X position: compartment.x is from left edge in cm
                      const compCenterX = (compartment.x + compartment.width / 2 - dimensions.width / 2) / 100
                      const compCenterY =
                        (compartment.y + compartment.height / 2 - dimensions.height / 2) / 100 + height / 2

                      // Apply inset/overlay gap
                      const insetGap = doorConfig?.mountingType === "inset" ? 0.004 : 0
                      const doorWidth = compWidth - insetGap * 2
                      const doorHeight = compHeight - insetGap * 2

                      if (door.type === "single-left") {
                        // Single door with left hinge - hinge on left, handle on right
                        return (
                          <group
                            key={`door-${compartmentIndex}-left`}
                            position={[compCenterX - doorWidth / 2, compCenterY, depth / 2 + doorOutset]}
                          >
                            <group
                              ref={(el) => {
                                if (compartmentDoorRefs.current[compartmentIndex]) {
                                  compartmentDoorRefs.current[compartmentIndex][0] = el
                                }
                              }}
                              position={[0, 0, 0]}
                            >
                              <RoundedBox
                                args={[doorWidth, doorHeight, doorThickness]}
                                radius={edgeRadius}
                                position={[doorWidth / 2, 0, 0]}
                                smoothness={4}
                              >
                                <meshStandardMaterial {...doorMaterialProps} />
                              </RoundedBox>
                              {/* Door handle - on right side (opposite to hinge) */}
                              {renderDoorHandle([doorWidth / 2, 0, doorThickness / 2], false, doorWidth)}
                            </group>
                          </group>
                        )
                      } else if (door.type === "single-right") {
                        // Single door with right hinge - hinge on right, handle on left
                        return (
                          <group
                            key={`door-${compartmentIndex}-right`}
                            position={[compCenterX + doorWidth / 2, compCenterY, depth / 2 + doorOutset]}
                          >
                            <group
                              ref={(el) => {
                                if (compartmentDoorRefs.current[compartmentIndex]) {
                                  compartmentDoorRefs.current[compartmentIndex][0] = el
                                }
                              }}
                              position={[0, 0, 0]}
                            >
                              <RoundedBox
                                args={[doorWidth, doorHeight, doorThickness]}
                                radius={edgeRadius}
                                position={[-doorWidth / 2, 0, 0]}
                                smoothness={4}
                              >
                                <meshStandardMaterial {...doorMaterialProps} />
                              </RoundedBox>
                              {/* Door handle - on left side (opposite to hinge) */}
                              {renderDoorHandle([-doorWidth / 2, 0, doorThickness / 2], true, doorWidth)}
                            </group>
                          </group>
                        )
                      } else if (door.type === "double") {
                        // Double doors - both hinged on outer edges, handles in center
                        const halfDoorWidth = doorWidth / 2 - 0.002 // Small gap between doors
                        return (
                          <group key={`door-${compartmentIndex}-double`}>
                            {/* Left door */}
                            <group position={[compCenterX - doorWidth / 2, compCenterY, depth / 2 + doorOutset]}>
                              <RoundedBox
                                args={[halfDoorWidth, doorHeight, doorThickness]}
                                radius={edgeRadius}
                                position={[halfDoorWidth / 2, 0, 0]}
                                smoothness={4}
                              >
                                <meshStandardMaterial {...doorMaterialProps} />
                              </RoundedBox>
                              {renderDoorHandle([halfDoorWidth / 2, 0, doorThickness / 2], false, halfDoorWidth)}
                            </group>
                            {/* Right door */}
                            <group position={[compCenterX + doorWidth / 2, compCenterY, depth / 2 + doorOutset]}>
                              <RoundedBox
                                args={[halfDoorWidth, doorHeight, doorThickness]}
                                radius={edgeRadius}
                                position={[-halfDoorWidth / 2, 0, 0]}
                                smoothness={4}
                              >
                                <meshStandardMaterial {...doorMaterialProps} />
                              </RoundedBox>
                              {renderDoorHandle([-halfDoorWidth / 2, 0, doorThickness / 2], true, halfDoorWidth)}
                            </group>
                          </group>
                        )
                      }
                      return null
                    })
                  })()}
                </>
              )}
            </>
          )}

          {/* Debug visualization when doors should render but aren't visible */}
          {(hasDoors || doorConfig?.hasDoors) && !doorConfig?.removeFront && (
            <Box args={[width * 0.95, height * 0.95, 0.01]} position={[0, 0, depth / 2 + 0.05]}>
              <meshBasicMaterial color="#ff0000" opacity={0.3} transparent wireframe />
            </Box>
          )}

          {/* Base is rendered outside the body offset so it stays on the floor */}

          {/* Drawers */}
          {hasDrawers && (
            <>
              {Array.from({ length: drawerCount }).map((_, i) => {
                const drawerHeight = totalDrawerHeight / drawerCount
                const drawerThickness = 0.02

                // Calculate drawer dimensions and positioning based on mounting type
                const mountingType = drawerConfig?.mountingType || "overlay"
                const drawerGap = 0.002 // Small gap between drawers

                // Inset: drawer sits flush inside frame, overlay: extends over panel edges
                const drawerWidth =
                  mountingType === "inset"
                    ? width - 0.04 // Inset: fits within internal frame
                    : width - 0.01 // Overlay: covers panel edges

                // Calculate Z position based on mounting type
                // Inset: flush with front panel edge, Overlay: extends beyond frame
                const drawerZ =
                  mountingType === "inset"
                    ? depth / 2 - panelThickness + drawerThickness / 2 + 0.001 // Inset: recessed
                    : depth / 2 + drawerThickness / 2 + 0.002 // Overlay: protrudes

                const drawerY = totalDrawerHeight / 2 + i * drawerHeight - totalDrawerHeight / 2 + drawerHeight / 2

                return (
                  <group key={`drawer-${i}`}>
                    <RoundedBox
                      args={[drawerWidth, drawerHeight - drawerGap, drawerThickness]}
                      radius={0.005}
                      position={[0, drawerY, drawerZ]}
                      smoothness={4}
                    >
                      <meshStandardMaterial {...getDrawerMaterialProps()} />
                    </RoundedBox>
                    {/* Drawer handle - centered horizontally, at vertical center of drawer */}
                    {renderDrawerHandle([0, drawerY, drawerZ + drawerThickness / 2], drawerWidth)}
                  </group>
                )
              })}
            </>
          )}

          {/* Interior Elements */}
          {renderInteriorElements()}

          {/* Fasteners */}
          {renderFasteners()}
        </group>

        {/* Render base only if it's not 'standard' or 'none' type */}
        {baseConfig.type !== "standard" && baseConfig.type !== "none" && renderBase()}
      </group>
    )
  }

  // Create a unique key for the group to ensure proper remounting when props change
  const modelKey = `${type}-${dimensions.width}-${dimensions.height}-${dimensions.depth}-${thumbnailUrl || "no-thumbnail"}-${patternFinishType}`

  // Add a function to handle adding a new shelf
  const handleAddShelf = () => {
    const newShelfCount = shelfPositionsFromStore.length + 1
    setShelfCount(newShelfCount, height)
  }

  // Add a function to handle adding a new column
  const handleAddColumn = () => {
    const newColumnCount = columnPositionsFromStore.length + 1
    setColumnCount(newColumnCount, width)
  }

  const renderFurniture = () => {
    switch (type) {
      case "table":
        return renderTable()
      case "cabinet":
      case "desk":
      case "sideboard":
        return renderCabinet()
      case "wardrobe":
        // Use the general cabinet renderer for wardrobes as well
        return renderCabinet()
      case "closet":
        // Special case for closet to handle its unique structure if needed
        return renderCabinet()
      case "bookshelf":
        return renderBookshelf()
      default:
        // Fallback for unknown types
        console.warn(`Unknown furniture type: ${type}`)
        return null
    }
  }

  return (
    <group ref={groupRef} position={position} key={modelKey}>
      <group position={[0, 0, 0]}>{renderFurniture()}</group>
    </group>
  )
}
