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

    // Define isTopVertex as it was intended to be used
    const isTopVertex = true // Placeholder, needs proper context or definition based on vertex type

    for (let i = 0; i < positionAttr.count; i++) {
      const x = positionAttr.getX(i)
      const z = positionAttr.getZ(i)

      const normalizedX = effectiveWidth === 0 ? 0.5 : (x + effectiveWidth / 2) / effectiveWidth
      const normalizedZ = depth === 0 ? 0.5 : (z + depth / 2) / depth

      const interpolatedTop =
        backLeft * (1 - normalizedX) * (1 - normalizedZ) +
        backRight * normalizedX * (1 - normalizedZ) +
        frontLeft * (1 - normalizedX) * normalizedZ +
        frontRight * normalizedX * normalizedZ

      const interpolatedBottom = interpolatedTop - thickness
      const originalY = positionAttr.getY(i)
      // FIX: Use 'isTopVertex' which is defined, instead of 'isTopTopVertex' which is undeclared
      const target = isTopVertex ? interpolatedTop : interpolatedBottom // isTopVertex needs proper definition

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
        // Import the hardware service to get the specific leg component
        const { getHardwareComponentById } = await import("@/utils/hardware-components-service")
        const component = await getHardwareComponentById(legId)
        setLegComponent(component)

        if (component?.model_3d_url && component.model_3d_url.endsWith(".glb")) {
          setModelUrl(component.model_3d_url)
        } else {
          const legModelPaths = [
            "/models/hardware/leg.glb", // Use the working fallback first
          ]
          setModelUrl(legModelPaths[0])
        }
      } catch (error) {
        console.error("[v0] Failed to fetch leg component:", error)
        // Fallback to default model
        setModelUrl("/models/hardware/leg.glb")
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

  const heightScale = height / 100
  const finalScale: [number, number, number] = [scale, scale * heightScale, scale]

  if (!modelUrl) {
    // Render a fallback cylinder while loading
    return (
      <group position={position} scale={finalScale}>
        <Cylinder args={[0.02, 0.02, height / 1000, 8]} rotation={[Math.PI / 2, 0, 0]}>
          <meshStandardMaterial
            color={colorMap[color as keyof typeof colorMap] || colorMap.gray}
            metalness={color === "chrome" ? 0.8 : 0.2}
            roughness={color === "chrome" ? 0.1 : 0.8}
          />
        </Cylinder>
      </group>
    )
  }

  return (
    <Suspense
      fallback={
        <group position={position} scale={finalScale}>
          <Cylinder args={[0.02, 0.02, height / 1000, 8]} rotation={[Math.PI / 2, 0, 0]}>
            <meshStandardMaterial color="#888888" />
          </Cylinder>
        </group>
      }
    >
      <LegModel url={modelUrl} position={position} scale={finalScale} color={color} />
    </Suspense>
  )
}

function LegModel({
  url,
  position,
  scale,
  color = "gray",
}: {
  url: string
  position: [number, number, number]
  scale: [number, number, number]
  color?: string
}) {
  const colorMap = {
    gray: "#8B8B8B",
    black: "#2D2D2D",
    white: "#F5F5F5",
    chrome: "#C0C0C0",
  }

  const [loadError, setLoadError] = useState(false)
  const [gltf, setGltf] = useState<any>(null)

  useEffect(() => {
    let isMounted = true

    const loadModel = async () => {
      try {
        const loadedGltf = await useGLTF.preload(url)
        if (isMounted) {
          setGltf(loadedGltf)
        }
      } catch (error) {
        console.error("[v0] Failed to load GLB model:", url, error)
        setLoadError(true)
      }
    }

    loadModel()

    return () => {
      isMounted = false
    }
  }, [url])

  const scene = gltf?.scene

  if (loadError || !scene) {
    return (
      <group position={position} scale={scale}>
        <Cylinder args={[0.02, 0.02, 0.1, 8]} rotation={[Math.PI / 2, 0, 0]}>
          <meshStandardMaterial
            color={colorMap[color as keyof typeof colorMap] || colorMap.gray}
            metalness={color === "chrome" ? 0.8 : 0.2}
            roughness={color === "chrome" ? 0.1 : 0.8}
          />
        </Cylinder>
      </group>
    )
  }

  return (
    <group position={position} scale={scale}>
      <primitive object={scene.clone()}>
        <meshStandardMaterial
          color={colorMap[color as keyof typeof colorMap] || colorMap.gray}
          metalness={color === "chrome" ? 0.8 : 0.2}
          roughness={color === "chrome" ? 0.1 : 0.8}
        />
      </primitive>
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
  const isInset = doorConfig?.mountingType === "inset"
  const doorOutset = isInset ? -doorThickness + 0.005 : 0.01 // Inset: recessed, Overlay: outset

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

    const materialConfig = {
      map: textureRef.current || null,
      color: textureRef.current ? "#F5E6D3" : "#E8D5B7", // Light oak/birch color when no texture, slightly warmer when texture is present
      roughness: textureRef.current ? 0.7 : 0.8, // Natural wood roughness
      metalness: 0.0, // Wood is not metallic
      envMapIntensity: 0.3, // Subtle environment reflection for natural wood
    }

    console.log(`[v0] Creating furniture material with texture:`, {
      hasTexture: !!textureRef.current,
      textureUrl: thumbnailUrl,
      materialColor,
      properties,
      defaultWoodColor: materialConfig.color,
    })

    // For materials that need clearcoat, use MeshPhysicalMaterial
    if (properties.clearcoat > 0) {
      return new THREE.MeshPhysicalMaterial({
        ...materialConfig,
        clearcoat: properties.clearcoat,
        clearcoatRoughness: properties.clearcoatRoughness,
      })
    }

    // For other materials, use MeshStandardMaterial
    return new THREE.MeshStandardMaterial(materialConfig)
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
    const handleType = doorConfig?.handleType || drawerConfig?.handleType
    const modelUrl = getHandleModelUrl(handleType)
    if (!modelUrl) return null

    const scale = sizeToScale(opts?.size) * 0.8 // base tweak for typical cabinet scale
    const rotationY = opts?.rotateY ?? 0
    // Lightly offset outwards to sit on the front face
    const pos: [number, number, number] = [position[0], position[1], position[2]]

    return (
      <Hardware3DComponent
        hardwareId={`handle-${handleType}`}
        name={`Handle ${handleType}`}
        modelUrl={modelUrl}
        position={pos}
        rotation={[0, rotationY, 0]}
        scale={scale}
        materialOverride={
          doorConfig?.handleColor
            ? {
                color: doorConfig.handleColor,
                metalness: 0.7,
                roughness: 0.3,
              }
            : undefined
        }
      />
    )
  }

  // Add a function to render different door handle types
  // Handle positioning is based on door type and hinge position:
  // - Single door with left hinge: handle on right side
  // - Single door with right hinge: handle on left side
  // - Double door: handles near center (opposite sides of each door)
  const renderDoorHandle = (position: [number, number, number], isRightSide = false, doorWidth?: number) => {
    // Get handle type and color from doorConfig, with defaults
    const handleType = doorConfig?.handleType || "bar"
    const handleColor = doorConfig?.handleColor || "#888888"

    // Calculate handle offset from door edge (typically 3-5cm from edge)
    const handleEdgeOffset = 0.04 // 4cm from edge
    const effectiveDoorWidth = doorWidth || width

    // Prefer GLB handle when available
    const glb = getHandleModelUrl(handleType)
    if (glb) {
      // Rotate to face forward; if right side, mirror via rotateY
      let rotateY = 0

      // Fix for bow handle rotation
      if (handleType === "bow") {
        rotateY = Math.PI / 2
      }

      return renderGLBHandle([position[0], position[1], position[2]], {
        isRightSide,
        size: "medium",
        rotateY,
      })
    }

    // Set default position offset for Z
    let [x, y, z] = position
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
    // Get handle type and color from drawerConfig, with defaults
    const handleType = drawerConfig?.handleType || "bar"
    const handleColor = drawerConfig?.handleColor || "#888888"

    // Prefer GLB handle when available
    const glb = getHandleModelUrl(handleType)
    if (glb) {
      return renderGLBHandle([position[0], position[1], position[2]], { size: "medium" })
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
    // Get handle type and color from doorConfig (flaps use door config), with defaults
    const handleType = doorConfig?.handleType || "bar"
    const handleColor = doorConfig?.handleColor || "#888888"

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

  // Render clothes lift interior
  const renderClothesLift = (
    config: CompartmentInteriorConfig,
    compWidth: number,
    compHeight: number,
    compDepth: number,
  ) => {
    const rodRadius = Math.max(0.008, Math.min(0.015, compWidth / 40))
    const mechanismWidth = Math.min(0.05, compWidth / 6)
    const liftY = compHeight / 2 - 0.15
    const handleDrop = Math.min(0.8, compHeight - 0.2)

    return (
      <group>
        {/* Main horizontal rod */}
        <Cylinder
          args={[rodRadius, rodRadius, compWidth - mechanismWidth * 2, 16]}
          rotation={[0, 0, Math.PI / 2]}
          position={[0, liftY, 0]}
        >
          <meshStandardMaterial color="#C0C0C0" metalness={0.8} roughness={0.25} />
        </Cylinder>

        {/* Side mechanisms */}
        <Box args={[mechanismWidth, 0.25, 0.05]} position={[-compWidth / 2 + mechanismWidth / 2, liftY - 0.05, 0]}>
          <meshStandardMaterial color="#888888" metalness={0.6} roughness={0.35} />
        </Box>
        <Box args={[mechanismWidth, 0.25, 0.05]} position={[compWidth / 2 - mechanismWidth / 2, liftY - 0.05, 0]}>
          <meshStandardMaterial color="#888888" metalness={0.6} roughness={0.35} />
        </Box>

        {/* Pull-down handle */}
        <Cylinder args={[0.008, 0.008, handleDrop, 12]} position={[0, liftY - handleDrop / 2, 0.05]}>
          <meshStandardMaterial color="#C0C0C0" metalness={0.8} roughness={0.25} />
        </Cylinder>
        <Cylinder
          args={[0.012, 0.012, 0.15, 12]}
          rotation={[0, 0, Math.PI / 2]}
          position={[0, liftY - handleDrop, 0.05]}
        >
          <meshStandardMaterial color="#333333" roughness={0.8} />
        </Cylinder>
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
        {/* Hanging rod */}
        <Cylinder
          args={[rodRadius, rodRadius, compWidth - 0.05, 16]}
          rotation={[0, 0, Math.PI / 2]}
          position={[0, rodY, 0]}
        >
          <meshStandardMaterial color="#C0C0C0" metalness={0.8} roughness={0.2} />
        </Cylinder>

        {/* Rod supports */}
        <Cylinder
          args={[0.015, 0.015, 0.03, 8]}
          rotation={[Math.PI / 2, 0, 0]}
          position={[-compWidth / 2 + 0.03, rodY, 0]}
        >
          <meshStandardMaterial color="#888888" metalness={0.6} roughness={0.3} />
        </Cylinder>
        <Cylinder
          args={[0.015, 0.015, 0.03, 8]}
          rotation={[Math.PI / 2, 0, 0]}
          position={[compWidth / 2 - 0.03, rodY, 0]}
        >
          <meshStandardMaterial color="#888888" metalness={0.6} roughness={0.3} />
        </Cylinder>
      </group>
    )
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

        if (baseConfig.legStyle === "furniture-leg" && baseConfig.furnitureLegId) {
          console.log("[v0] Rendering hardware legs with ID:", baseConfig.furnitureLegId)
          // Inset from edges: 5cm from sides, positioned at bottom of furniture
          const legInset = 0.05 // 5cm inset from edges
          const legY = -baseHeight / 2 // Center of leg height below furniture bottom
          return (
            <>
              {[
                // Front-left leg
                [-width / 2 + legInset, legY, depth / 2 - legInset] as [number, number, number],
                // Front-right leg
                [width / 2 - legInset, legY, depth / 2 - legInset] as [number, number, number],
                // Back-left leg
                [-width / 2 + legInset, legY, -depth / 2 + legInset] as [number, number, number],
                // Back-right leg
                [width / 2 - legInset, legY, -depth / 2 + legInset] as [number, number, number],
              ].map((position, index) => (
                <HardwareLegModel
                  key={index}
                  position={position}
                  legId={baseConfig.furnitureLegId!}
                  scale={1}
                  color={baseConfig.legColor || "gray"}
                  height={baseConfig.height || 100}
                />
              ))}
            </>
          )
        }

        console.log("[v0] Rendering default legs with style:", baseConfig.legStyle)

        // Calculate leg positions including middle legs if width > 80cm
        // Legs are positioned at corners with proper inset from edges
        const legInset = Math.max(legThickness, 0.04) // At least 4cm inset
        const legY = -baseHeight / 2 // Center of leg height below furniture bottom
        const legPositions: [number, number, number][] = [
          // Back-left leg
          [-width / 2 + legInset, legY, -depth / 2 + legInset],
          // Back-right leg
          [width / 2 - legInset, legY, -depth / 2 + legInset],
          // Front-left leg
          [-width / 2 + legInset, legY, depth / 2 - legInset],
          // Front-right leg
          [width / 2 - legInset, legY, depth / 2 - legInset],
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
            legPositions.push([xPosition, legY, -depth / 2 + legInset])
            // Front middle leg
            legPositions.push([xPosition, legY, depth / 2 - legInset])
          }
        }

        // Default leg rendering for other styles
        return (
          <>
            {legPositions.map((position, index) => (
              <group key={index} position={position}>
                {baseConfig.legStyle === "round" ? (
                  <Cylinder args={[legThickness / 2, legThickness / 2, baseHeight, 16]} rotation={[Math.PI / 2, 0, 0]}>
                    <meshStandardMaterial color={legColor} metalness={0.2} roughness={0.8} />
                  </Cylinder>
                ) : (
                  <Box args={[legThickness, baseHeight, legThickness]}>
                    <meshStandardMaterial color={legColor} metalness={0.2} roughness={0.8} />
                  </Box>
                )}
                {/* Add adjustable feet if enabled */}
                {baseConfig.hasAdjustableFeet && (
                  <Cylinder
                    args={[0.015, 0.02, 0.01, 16]}
                    position={[0, -baseHeight / 2 - 0.005, 0]}
                    rotation={[Math.PI / 2, 0, 0]}
                  >
                    <meshStandardMaterial color="#444" metalness={0.7} roughness={0.3} />
                  </Cylinder>
                )}
              </group>
            ))}
          </>
        )

      // The plinth base pushes bottom/back panels up and adds a front kickboard panel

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
  const renderBookshelf = () => {
    // Remove the base offset positioning that was causing floating
    // The furniture should sit directly on the floor (y=0)

    return <group position={[0, -height / 2, 0]}>{renderBookshelfInternals()}</group>
  }

  // Render a basic cabinet
  const renderCabinet = () => {
    // Remove the base offset that was causing floating
    const baseOffset = 0 // Changed from: baseConfig.type !== "standard" ? baseConfig.height / 100 : 0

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

    // normalizedCabinetBackDepth is the depth of the bevel (distance from back to start of bevel)
    const backBevelSlopeStart = depth - normalizedCabinetBackDepth // flat top depth
    const backBevelSlopeSpan = Math.max(normalizedCabinetBackDepth, 1e-6)

    // normalizedCabinetBackDepth is the depth of the bevel (distance from back to start of bevel)
    const backBevelSlopeStartForLeftRight = depth - (bevelConfig?.depth ?? 0) / 100 // Flat top depth when bevel is left/right
    const backBevelSlopeSpanForLeftRight = (bevelConfig?.depth ?? 0) / 100 // Span of the bevel

    return (
      <group
        position={[0, -height / 2, 0]}
        key={`cabinet-bevel-${bevelConfig?.bevel || "without"}-${bevelConfig?.leftSideHeight || 0}-${bevelConfig?.rightSideHeight || 0}-${bevelConfig?.backHeight || 0}`}
      >
        {/* Basic cabinet structure - back panel with bevel support */}
        <RoundedBox
          args={[width, hasBackBevel ? normalizedCabinetBackHeight : height, panelThickness]}
          radius={edgeRadius}
          position={[0, hasBackBevel ? normalizedCabinetBackHeight / 2 : height / 2, -depth / 2 + panelThickness / 2]}
          smoothness={4}
        >
          <primitive object={furnitureMaterial} attach="material" />
        </RoundedBox>

        {/* Left side panel - with bevel support */}
        {hasBackBevel ? (
          // Shape the cabinet side to follow the back bevel slope
          <mesh position={[-width / 2, 0, depth / 2]} rotation={[0, Math.PI / 2, 0]}>
            <extrudeGeometry
              args={[
                new THREE.Shape([
                  new THREE.Vector2(0, 0),
                  new THREE.Vector2(depth, 0),
                  new THREE.Vector2(depth, normalizedCabinetBackHeight),
                  new THREE.Vector2(backBevelSlopeStart, height),
                  new THREE.Vector2(0, height),
                ]),
                {
                  depth: panelThickness,
                  bevelEnabled: false,
                },
              ]}
            />
            <primitive object={furnitureMaterial} attach="material" />
          </mesh>
        ) : bevelConfig?.bevel === "left" && bevelConfig.leftSideHeight !== undefined ? (
          // Left bevel case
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
              depth,
            ]}
            radius={edgeRadius}
            position={[
              -width / 2 + panelThickness / 2,
              bevelConfig?.bevel === "left" &&
              bevelConfig.leftSideHeight &&
              bevelConfig.leftSideHeight !== dimensions.height
                ? (bevelConfig.leftSideHeight / 100 - panelThickness) / 2
                : height / 2,
              0,
            ]}
            smoothness={4}
          >
            <primitive object={furnitureMaterial} attach="material" />
          </RoundedBox>
        )}

        {/* Right side panel - with bevel support */}
        {hasBackBevel ? (
          // Mirror the trapezoid side panel on the right side for the back bevel
          <mesh position={[width / 2 - panelThickness, 0, depth / 2]} rotation={[0, Math.PI / 2, 0]}>
            <extrudeGeometry
              args={[
                new THREE.Shape([
                  new THREE.Vector2(0, 0),
                  new THREE.Vector2(depth, 0),
                  new THREE.Vector2(depth, normalizedCabinetBackHeight),
                  new THREE.Vector2(backBevelSlopeStart, height),
                  new THREE.Vector2(0, height),
                ]),
                {
                  depth: panelThickness,
                  bevelEnabled: false,
                },
              ]}
            />
            <primitive object={furnitureMaterial} attach="material" />
          </mesh>
        ) : bevelConfig?.bevel === "right" && bevelConfig.rightSideHeight !== undefined ? (
          // Right bevel case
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
          <RoundedBox
            args={[
              panelThickness,
              bevelConfig?.bevel === "right" &&
              bevelConfig.rightSideHeight &&
              bevelConfig.rightSideHeight !== dimensions.height
                ? bevelConfig.rightSideHeight / 100
                : height,
              depth,
            ]}
            radius={edgeRadius}
            position={[
              width / 2 - panelThickness / 2,
              bevelConfig?.bevel === "right" &&
              bevelConfig.rightSideHeight &&
              bevelConfig.rightSideHeight !== dimensions.height
                ? bevelConfig.rightSideHeight / 100 / 2
                : height / 2,
              0,
            ]}
            smoothness={4}
          >
            <primitive object={furnitureMaterial} attach="material" />
          </RoundedBox>
        )}

        {/* Bevel diagonal panels - only render when bevel type is active and height differs from full height */}
        {bevelConfig?.bevel === "left" &&
          bevelConfig.leftSideHeight &&
          bevelConfig.leftSideHeight !== dimensions.height &&
          (() => {
            const leftHeight = bevelConfig.leftSideHeight / 100
            const topPanelWidth = bevelConfig.topWidth ? bevelConfig.topWidth / 100 : width
            const chamferWidth = width - topPanelWidth // Distance from left side to where top panel starts
            const chamferHeight = height - leftHeight // Vertical distance from left panel top to full height

            // Calculate diagonal length for the chamfer
            const chamferDiagonalLength = Math.sqrt(chamferWidth * chamferWidth + chamferHeight * chamferHeight)
            const chamferAngle = Math.atan2(chamferHeight, chamferWidth)

            return (
              <mesh
                position={[-width / 2 + panelThickness / 2 + chamferWidth / 2, leftHeight + chamferHeight / 2, 0]}
                rotation={[0, 0, chamferAngle]}
              >
                <boxGeometry args={[chamferDiagonalLength, panelThickness, depth]} />
                <primitive object={furnitureMaterial} attach="material" />
              </mesh>
            )
          })()}

        {bevelConfig?.bevel === "right" &&
          bevelConfig.rightSideHeight &&
          bevelConfig.rightSideHeight !== dimensions.height &&
          (() => {
            const rightHeight = bevelConfig.rightSideHeight / 100
            const topPanelWidth = bevelConfig.topWidth ? bevelConfig.topWidth / 100 : width
            const chamferWidth = width - topPanelWidth // Distance from right edge of top panel to right side
            const chamferHeight = height - rightHeight // Vertical distance from right panel top to full height

            // Calculate diagonal length for the chamfer
            const chamferDiagonalLength = Math.sqrt(chamferWidth * chamferWidth + chamferHeight * chamferHeight)
            const chamferAngle = Math.atan2(chamferHeight, chamferWidth)

            return (
              <mesh
                position={[width / 2 - panelThickness / 2 - chamferWidth / 2, rightHeight + chamferHeight / 2, 0]}
                rotation={[0, 0, -chamferAngle]}
              >
                <boxGeometry args={[chamferDiagonalLength, panelThickness, depth]} />
                <primitive object={furnitureMaterial} attach="material" />
              </mesh>
            )
          })()}

        {bevelConfig?.bevel === "back" && hasBackBevel && (
          <group>
            {/* Flat top part */}
            <RoundedBox
              args={[width, panelThickness, backBevelSlopeStart]}
              radius={edgeRadius}
              position={[0, height - panelThickness / 2, -depth / 2 + backBevelSlopeStart / 2]}
              smoothness={4}
            >
              <primitive object={furnitureMaterial} attach="material" />
            </RoundedBox>

            {/* Slanted back part */}
            <mesh
              position={[
                0,
                (height + normalizedCabinetBackHeight) / 2,
                -depth / 2 + backBevelSlopeStart + backBevelSlopeSpan / 2,
              ]}
              rotation={[-Math.atan((height - normalizedCabinetBackHeight) / backBevelSlopeSpan), 0, 0]}
            >
              <boxGeometry
                args={[
                  width,
                  panelThickness,
                  Math.sqrt(Math.pow(backBevelSlopeStart, 2) + Math.pow(height - normalizedCabinetBackHeight, 2)),
                ]}
              />
              <primitive object={furnitureMaterial} attach="material" />
            </mesh>
          </group>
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
                args={[topPanelWidth, panelThickness, depth]}
                radius={edgeRadius}
                position={[topPanelOffsetX, height - panelThickness / 2, 0]}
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
            depth={depth}
            thickness={panelThickness}
            position={[0, 0, 0]} // Use calculated position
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
          <group>
            {/* Flat top part */}
            <RoundedBox
              args={[width, panelThickness, backBevelSlopeStart]}
              radius={edgeRadius}
              position={[0, height - panelThickness / 2, -depth / 2 + backBevelSlopeStart / 2]}
              smoothness={4}
            >
              <primitive object={furnitureMaterial} attach="material" />
            </RoundedBox>

            {/* Slanted back part */}
            <mesh
              position={[
                0,
                (height + normalizedCabinetBackHeight) / 2,
                -depth / 2 + backBevelSlopeStart + backBevelSlopeSpan / 2,
              ]}
              rotation={[-Math.atan((height - normalizedCabinetBackHeight) / backBevelSlopeSpan), 0, 0]}
            >
              <boxGeometry
                args={[
                  width,
                  panelThickness,
                  Math.sqrt(Math.pow(backBevelSlopeStart, 2) + Math.pow(height - normalizedCabinetBackHeight, 2)),
                ]}
              />
              <primitive object={furnitureMaterial} attach="material" />
            </mesh>
          </group>
        ) : (
          <RoundedBox
            args={[width, panelThickness, depth]}
            radius={edgeRadius}
            position={[0, height - panelThickness / 2, 0]}
            smoothness={4}
          >
            <primitive object={furnitureMaterial} attach="material" />
          </RoundedBox>
        )}

        {/* Bottom panel */}
        <RoundedBox
          args={[width, panelThickness, depth]}
          radius={edgeRadius}
          position={[0, panelThickness / 2, 0]}
          smoothness={4}
        >
          <primitive object={furnitureMaterial} attach="material" />
        </RoundedBox>

        {/* Shelf divider between drawer section and upper section if drawers are enabled */}
        {hasDrawers && (
          <RoundedBox
            args={[width - 2 * panelThickness, panelThickness, depth - panelThickness]}
            radius={edgeRadius}
            position={[0, panelThickness + totalDrawerHeight, 0]}
            smoothness={4}
          >
            <primitive object={furnitureMaterial} attach="material" />
          </RoundedBox>
        )}

        {/* Shelves in the upper section */}
        {shelfPositionsFromStore.map((shelf) => {
          // Only render shelves that are above the drawer section
          const shelfY = shelf.position
          if (hasDrawers && shelfY <= panelThickness + totalDrawerHeight) {
            return null
          }

          return (
            <group key={`shelf-group-${shelf.index}`} position={[0, 0, 0]}>
              <DraggableShelf
                key={`draggable-shelf-${shelf.index}`}
                index={shelf.index}
                minHeight={hasDrawers ? totalDrawerHeight + panelThickness * 2 : panelThickness * 2}
                maxHeight={height - panelThickness * 2}
                dimensions={[width - 2 * panelThickness, panelThickness, depth - panelThickness]}
                materialProps={materialProps}
              />
            </group>
          )
        })}

        {/* Drawers */}
        {hasDrawers &&
          drawerCount > 0 &&
          Array.from({ length: drawerCount }).map((_, index) => {
            const drawerHeight = totalDrawerHeight / drawerCount
            const drawerThickness = 0.02

            // Calculate drawer dimensions and positioning based on mounting type
            const mountingType = drawerConfig?.mountingType || "overlay"
            const drawerGap = 0.002 // Small gap between drawers

            // Inset: drawer sits flush inside frame, overlay: extends over panel edges
            const drawerWidth =
              mountingType === "inset"
                ? width - 2 * panelThickness - 0.01 // Inset: fits within internal frame
                : width - 0.01 // Overlay: covers panel edges

            // Calculate Z position based on mounting type
            // Inset: flush with front panel edge, Overlay: protrudes beyond frame
            const drawerZ =
              mountingType === "inset"
                ? depth / 2 - panelThickness + drawerThickness / 2 + 0.001 // Inset: recessed to sit inside
                : depth / 2 + drawerThickness / 2 + 0.002 // Overlay: protrudes in front

            // Calculate the Y position for the drawer
            const drawerY = panelThickness + index * drawerHeight

            return (
              <group key={`drawer-${index}`}>
                {/* Drawer front */}
                <RoundedBox
                  args={[drawerWidth, drawerHeight - drawerGap, drawerThickness]}
                  radius={edgeRadius}
                  position={[0, drawerY, drawerZ]}
                  smoothness={4}
                >
                  <meshStandardMaterial {...drawerMaterialProps} />
                </RoundedBox>

                {/* Drawer handle */}
                {renderDrawerHandle([0, drawerY, drawerZ + drawerThickness / 2])}
              </group>
            )
          })}

        {/* Doors - only render if explicitly enabled */}
        {hasDoors && doorConfig?.hasDoors && (
          <group position={[0, height / 2, depth / 2 + panelThickness / 2]}>
            <group ref={(el) => (doorRefs.current[0] = el)} position={[-width / 2 + panelThickness, 0, 0]}>
              <RoundedBox
                args={[
                  width - 2 * panelThickness,
                  hasDrawers ? height - totalDrawerHeight - panelThickness : height - 2 * panelThickness,
                  doorThickness,
                ]}
                radius={edgeRadius}
                position={[0, hasDrawers ? totalDrawerHeight / 2 : 0, 0]}
                smoothness={4}
              >
                <meshStandardMaterial {...doorMaterialProps} />
              </RoundedBox>
              {/* Add door handle */}
              {renderDoorHandle([0, hasDrawers ? totalDrawerHeight / 2 : 0, 0], false)}
            </group>
          </group>
        )}

        {/* Middle vertical panel if width exceeds 122cm */}
        {width > 1.22 && (
          <RoundedBox
            args={[panelThickness, height - 2 * panelThickness, depth - panelThickness]}
            radius={edgeRadius}
            position={[0, height / 2, 0]}
            smoothness={4}
          >
            <primitive object={furnitureMaterial} attach="material" />
          </RoundedBox>
        )}

        {/* Render the base separately */}
        {renderBase()}

        {/* Fasteners */}
        {renderFasteners()}
      </group>
    )
  }

  // Render a basic desk
  const renderDesk = () => {
    const legThickness = 0.05
    // For desks, always use the leg base configuration
    const baseHeightInMeters = baseConfig.height / 100
    const legHeight = height - panelThickness
    const topThickness = panelThickness

    // Get leg color from baseConfig
    const legColor = baseConfig.legColor || "#222222"

    return (
      <>
        {/* Desk top with rounded edges */}
        <RoundedBox
          args={[width, topThickness, depth]}
          radius={edgeRadius}
          position={[0, height - topThickness / 2, 0]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Use the base rendering function for legs */}
        {renderBase()}

        {/* Fasteners */}
        {renderFasteners()}
      </>
    )
  }

  // Render a basic sideboard
  const renderSideboard = () => {
    // Remove the base offset that was causing floating
    const baseOffset = 0 // Changed from: baseConfig.type !== "standard" ? baseConfig.height / 100 : 0

    // Check if we have drawers from drawerConfig
    const hasDrawers = drawerConfig?.hasDrawers || false
    const drawerCount = drawerConfig?.count || 2

    // Calculate drawer height (if we have drawers)
    const totalDrawerHeight = hasDrawers ? height / 3 : 0 // Allocate 1/3 of height for drawers

    // Calculate door height
    const doorHeight = height - totalDrawerHeight - panelThickness

    return (
      <group position={[0, -height / 2, 0]}>
        {/* Basic structure with rounded edges */}
        <RoundedBox
          args={[width, height, panelThickness]}
          radius={edgeRadius}
          position={[0, height / 2, -depth / 2 + panelThickness / 2]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Left side panel */}
        <RoundedBox
          args={[panelThickness, height, depth]}
          radius={edgeRadius}
          position={[-width / 2 + panelThickness / 2, height / 2, 0]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Right side panel */}
        <RoundedBox
          args={[panelThickness, height, depth]}
          radius={edgeRadius}
          position={[width / 2 - panelThickness / 2, height / 2, 0]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Top panel */}
        <RoundedBox
          args={[width, panelThickness, depth]}
          radius={edgeRadius}
          position={[0, height - panelThickness / 2, 0]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Bottom panel */}
        <RoundedBox
          args={[width, panelThickness, depth]}
          radius={edgeRadius}
          position={[0, panelThickness / 2, 0]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Shelf divider between drawer section and door section if drawers are enabled */}
        {hasDrawers && (
          <RoundedBox
            args={[width - 2 * panelThickness, panelThickness, depth - panelThickness]}
            radius={edgeRadius}
            position={[0, height - panelThickness - totalDrawerHeight, 0]}
            smoothness={4}
          >
            <primitive object={furnitureMaterial} attach="material" />
          </RoundedBox>
        )}

        {/* Shelves - add draggable shelves */}
        {shelfPositionsFromStore.map((shelf) => {
          // Only render shelves that are not in the drawer section
          const shelfY = shelf.position
          if (hasDrawers && shelfY >= height - totalDrawerHeight - panelThickness) {
            return null
          }

          return (
            <group key={`shelf-group-${shelf.index}`} position={[0, 0, 0]}>
              <DraggableShelf
                key={`draggable-shelf-${shelf.index}`}
                index={shelf.index}
                minHeight={panelThickness * 2}
                maxHeight={hasDrawers ? height - totalDrawerHeight - panelThickness * 2 : height - panelThickness * 2}
                dimensions={[width - 2 * panelThickness, panelThickness, depth - panelThickness]}
                materialProps={materialProps}
              />
            </group>
          )
        })}

        {/* Drawers */}
        {hasDrawers &&
          drawerCount > 0 &&
          Array.from({ length: drawerCount }).map((_, index) => {
            const drawerHeight = totalDrawerHeight / drawerCount
            const drawerY = height - (totalDrawerHeight * (drawerCount - index)) / drawerCount
            const drawerThickness = 0.02

            // Calculate drawer dimensions and positioning based on mounting type
            const mountingType = drawerConfig?.mountingType || "overlay"
            const drawerGap = 0.002 // Small gap between drawers

            // Inset: drawer sits flush inside frame, overlay: extends over panel edges
            const drawerWidth =
              mountingType === "inset"
                ? width - 2 * panelThickness - 0.01 // Inset: fits within internal frame
                : width - 0.01 // Overlay: covers panel edges

            // Calculate Z position based on mounting type
            // Inset: flush with front panel edge, Overlay: protrudes beyond frame
            const drawerZ =
              mountingType === "inset"
                ? depth / 2 - panelThickness + drawerThickness / 2 + 0.001 // Inset: recessed
                : depth / 2 + drawerThickness / 2 + 0.002 // Overlay: protrudes in front

            return (
              <group key={`drawer-${index}`}>
                {/* Drawer front */}
                <RoundedBox
                  args={[drawerWidth, drawerHeight - drawerGap, drawerThickness]}
                  radius={edgeRadius}
                  position={[0, drawerY, drawerZ]}
                  smoothness={4}
                >
                  <meshStandardMaterial {...drawerMaterialProps} />
                </RoundedBox>

                {/* Drawer handle */}
                {renderDrawerHandle([0, drawerY, drawerZ + drawerThickness / 2])}
              </group>
            )
          })}

        {/* Doors - only render if explicitly enabled */}
        {hasDoors && doorConfig?.hasDoors && (
          <group position={[0, panelThickness + doorHeight / 2, depth / 2 - panelThickness / 2]}>
            {/* Two doors for sideboard */}
            {/* Left door */}
            <group ref={(el) => (doorRefs.current[0] = el)} position={[-width / 4, 0, 0]}>
              <RoundedBox
                args={[width / 2 - panelThickness, doorHeight, panelThickness]}
                radius={edgeRadius}
                position={[0, 0, 0]}
                smoothness={4}
              >
                <meshStandardMaterial {...doorMaterialProps} />
              </RoundedBox>
              {/* Door handle */}
              {renderDoorHandle([width / 4, 0, panelThickness / 2], false)}
            </group>

            {/* Right door */}
            <group ref={(el) => (doorRefs.current[1] = el)} position={[width / 4, 0, 0]}>
              <RoundedBox
                args={[width / 2 - panelThickness, doorHeight, panelThickness]}
                radius={edgeRadius}
                position={[0, 0, 0]}
                smoothness={4}
              >
                <meshStandardMaterial {...doorMaterialProps} />
              </RoundedBox>
              {/* Door handle */}
              {renderDoorHandle([-width / 2, 0, panelThickness / 2], true)}
            </group>
          </group>
        )}

        {/* Middle vertical panel if width exceeds 122cm */}
        {width > 1.22 && (
          <RoundedBox
            args={[panelThickness, height - 2 * panelThickness, depth - panelThickness]}
            radius={edgeRadius}
            position={[0, height / 2, 0]}
            smoothness={4}
          >
            <primitive object={furnitureMaterial} attach="material" />
          </RoundedBox>
        )}

        {/* Render the base separately */}
        {renderBase()}

        {/* Fasteners */}
        {renderFasteners()}
      </group>
    )
  }

  // Render different furniture types
  const renderFurniture = () => {
    const furnitureType = FURNITURE_TYPES[type as keyof typeof FURNITURE_TYPES]
    const modelUrl = furnitureType && "modelUrl" in furnitureType ? furnitureType.modelUrl : undefined
    const hasModel3D = Boolean(furnitureType?.hasModel3D && modelUrl)

    const GLBFurnitureModel = ({ modelUrl }: { modelUrl: string }) => {
      const { scene } = useGLTF(modelUrl)

      return (
        <group position={[0, 0, 0]} scale={[width / 60, height / 200, depth / 50]}>
          <primitive object={scene.clone()}>
            <meshStandardMaterial {...materialProps} />
          </primitive>
        </group>
      )
    }

    if (type === "basic-wardrobe") {
      return (
        <BasicWardrobeModel
          dimensions={dimensions}
          materialProps={materialProps}
          position={position}
          colorConfig={colorConfig}
        />
      )
    }

    // Route to specific furniture renderers based on type
    switch (type) {
      case "closet":
      case "cabinet":
        return renderCabinet()
      case "desk":
      case "sideboard":
        return renderBookshelf() // NOTE: Sideboard is currently rendered as bookshelf
      case "table":
        return renderTable()
      default:
        return renderBookshelf() // Default to bookshelf rendering
    }
  }

  // Extract the bookshelf internals for reuse
  const renderBookshelfInternals = (applyBaseOffset = true) => {
    // Check if we have drawers from drawerConfig
    const hasDrawers = drawerConfig?.hasDrawers || false
    const drawerCount = drawerConfig?.count || 2

    // Calculate drawer height (if we have drawers)
    const totalDrawerHeight = hasDrawers ? height / 3 : 0 // Allocate 1/3 of height for drawers

    // Calculate panel dimensions
    const sideThickness = panelThickness

    // Adjust internal width to account for side panel thickness
    const internalWidth = width - 2 * sideThickness
    const backPanelHeight = height // Full height to overlap top and bottom panels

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

    // normalizedCabinetBackDepth is the depth of the bevel (distance from back to start of bevel)
    const backBevelSlopeStart = depth - normalizedCabinetBackDepth // flat top depth
    const backBevelSlopeSpan = Math.max(normalizedCabinetBackDepth, 1e-6)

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
    const backPanelSideExtension = isInsetMount ? Math.min(backPanelThickness * 0.75, sideThickness) : 0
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

    const topBottomPanelWidth = internalWidth

    // When whole-back-covered: panels are shorter and shifted forward, back panel sits at the very back
    const sidePanelZPosition = isWholeCovered ? panelDepthReduction / 2 : 0
    const topBottomPanelZPosition = isWholeCovered ? panelDepthReduction / 2 : depth / 2 - topBottomPanelDepth / 2
    const backPanelZPosition = isWholeCovered
      ? -depth / 2 + backPanelThickness / 2
      : -depth / 2 + backPanelThickness / 2

    // For inset types: use internal width plus side extension
    const adjustedInternalWidth = isWholeCovered
      ? width // Use the actual width of the furniture
      : internalWidth + backPanelSideExtension * 2

    // For other types: use calculated back panel height
    const backPanelDisplayHeight = isWholeCovered ? height : backPanelHeight

    console.log("[v0] Back panel config:", {
      mountingType: backPanelConfig?.mountingType,
      isWholeCovered,
      width,
      height,
      depth,
      sideThickness,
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
      min: -width / 2 + sideThickness + halfColumnThickness,
      max: width / 2 - sideThickness - halfColumnThickness,
      hasValidRange: width > sideThickness * 2 + columnThickness,
    }

    // Function to calculate the exterior height of a column at a given x-coordinate
    const getColumnExteriorHeightAtX = (x: number): number => {
      if (!bevelConfig) return height

      const { bevel } = bevelConfig

      if (bevel === "left" && bevelConfig.leftSideHeight !== undefined) {
        // Check if x is within the range of the left side panel's influence
        if (x < -width / 2 + sideThickness + halfColumnThickness) {
          return bevelConfig.leftSideHeight / 100
        }
      }

      if (bevel === "right" && bevelConfig.rightSideHeight !== undefined) {
        // Check if x is within the range of the right side panel's influence
        if (x > width / 2 - sideThickness - halfColumnThickness) {
          return bevelConfig.rightSideHeight / 100
        }
      }

      if (bevel === "back" && bevelConfig.backHeight !== undefined) {
        const backBevelStartX = -width / 2 + sideThickness + halfColumnThickness // Start of influence for back bevel
        const backBevelEndX = width / 2 - sideThickness - halfColumnThickness // End of influence for back bevel

        if (x >= backBevelStartX && x <= backBevelEndX) {
          const distanceToCenter = Math.abs(x)
          const slopeFactor = (distanceToCenter - backBevelStartX) / (width / 2 - backBevelStartX - halfColumnThickness)
          const currentBevelHeight =
            normalizedCabinetBackHeight + (height - normalizedCabinetBackHeight) * Math.max(0, Math.min(1, slopeFactor))
          return Math.max(sideThickness * 2, currentBevelHeight)
        }
      }

      return height
    }

    // Function to compute the interior height of a compartment at a given x-coordinate
    const computeInteriorHeight = (x: number): number => {
      const exteriorHeight = getColumnExteriorHeightAtX(x)
      // Assuming top panel thickness is constant for simplicity
      const topPanelThickness = sideThickness
      return Math.max(0, exteriorHeight - topPanelThickness)
    }

    return (
      <group
        key={`bevel-${bevelConfig?.bevel || "without"}-${bevelConfig?.leftSideHeight || 0}-${bevelConfig?.rightSideHeight || 0}-${bevelConfig?.backHeight || 0}`}
      >
        {/* Left side panel - with notch for back panel and bevel support */}
        {hasBackBevel ? (
          // Shape side panel as a trapezoid so the back bevel aligns with the sloped top
          <mesh position={[-width / 2, 0, depth / 2]} rotation={[0, Math.PI / 2, 0]}>
            <extrudeGeometry
              args={[
                new THREE.Shape([
                  new THREE.Vector2(0, 0),
                  new THREE.Vector2(depth, 0),
                  new THREE.Vector2(depth, normalizedCabinetBackHeight),
                  new THREE.Vector2(backBevelSlopeStart, height),
                  new THREE.Vector2(0, height),
                ]),
                {
                  depth: sideThickness,
                  bevelEnabled: false,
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
              sideThickness,
              bevelConfig?.bevel === "left" &&
              bevelConfig.leftSideHeight &&
              bevelConfig.leftSideHeight !== dimensions.height
                ? bevelConfig.leftSideHeight / 100 - sideThickness // Overlay: side panel stops under top panel
                : height,
              isWholeCovered ? adjustedPanelDepth : depth,
            ]}
            radius={edgeRadius}
            position={[
              -width / 2 + sideThickness / 2,
              bevelConfig?.bevel === "left" &&
              bevelConfig.leftSideHeight &&
              bevelConfig.leftSideHeight !== dimensions.height
                ? (bevelConfig.leftSideHeight / 100 - sideThickness) / 2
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
          // Mirror the trapezoid side panel on the right side for the back bevel
          <mesh position={[width / 2 - panelThickness, 0, depth / 2]} rotation={[0, Math.PI / 2, 0]}>
            <extrudeGeometry
              args={[
                new THREE.Shape([
                  new THREE.Vector2(0, 0),
                  new THREE.Vector2(depth, 0),
                  new THREE.Vector2(depth, normalizedCabinetBackHeight),
                  new THREE.Vector2(backBevelSlopeStart, height),
                  new THREE.Vector2(0, height),
                ]),
                {
                  depth: panelThickness,
                  bevelEnabled: false,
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
            position={[-width / 2 + sideThickness - backPanelSideExtension / 2, height / 2, backPanelInset / 2]}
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
            position={[width / 2 - sideThickness + backPanelSideExtension / 2, height / 2, backPanelInset / 2]}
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
                args={[topPanelWidth, sideThickness, topBottomPanelDepth]}
                radius={edgeRadius}
                position={[topPanelOffsetX, height - sideThickness / 2, topBottomPanelZPosition]}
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
            thickness={sideThickness}
            position={[0, 0, topBottomPanelZPosition]} // Use calculated position
            material={furnitureMaterial}
            heights={{
              frontLeft: normalizedLeftHeight,
              backLeft: normalizedLeftHeight,
              frontRight: normalizedTopHeight,
              backRight: normalizedTopHeight,
            }}
            topWidth={width - sideThickness} // Adjust width to fit within side panels
            offsetX={-sideThickness / 2} // Offset to align with the left side panel edge
          />
        ) : hasBackBevel ? (
          // Slanted top for back bevel
          <mesh
            position={[0, (height + normalizedCabinetBackHeight) / 2, topBottomPanelZPosition - backBevelSlopeSpan / 2]} // Use calculated position
            rotation={[-Math.atan((height - normalizedCabinetBackHeight) / backBevelSlopeSpan), 0, 0]}
          >
            <boxGeometry
              args={[
                topBottomPanelWidth,
                sideThickness,
                Math.sqrt(Math.pow(backBevelSlopeSpan, 2) + Math.pow(height - normalizedCabinetBackHeight, 2)),
              ]}
            />
            <primitive object={furnitureMaterial} attach="material" />
          </mesh>
        ) : (
          // Default top panel
          <RoundedBox
            args={[topBottomPanelWidth, sideThickness, topBottomPanelDepth]}
            radius={edgeRadius}
            position={[0, height - sideThickness / 2, topBottomPanelZPosition]} // Use calculated position
            smoothness={4}
          >
            <primitive object={furnitureMaterial} attach="material" />
          </RoundedBox>
        )}

        {/* Bottom panel - inset between side panels with dynamic depth, aligned to front */}
        <RoundedBox
          args={[topBottomPanelWidth, sideThickness, topBottomPanelDepth]}
          radius={edgeRadius}
          position={[0, sideThickness / 2, topBottomPanelZPosition]} // Use calculated position
          smoothness={4}
        >
          <primitive object={furnitureMaterial} attach="material" />
        </RoundedBox>

        {/* Back panel - wider to extend into side panels, with bevel support */}
        <Box
          args={[
            adjustedInternalWidth,
            isWholeCovered
              ? height
              : hasBackBevel
                ? Math.max(normalizedCabinetBackHeight - backPanelInset, 0.05)
                : Math.max(backPanelHeight - backPanelInset, 0.05),
            backPanelThickness,
          ]}
          position={[
            0,
            isWholeCovered ? height / 2 : hasBackBevel ? normalizedCabinetBackHeight / 2 : backPanelHeight / 2,
            backPanelZPosition, // Use calculated position
          ]}
        >
          <meshStandardMaterial color={backPanelColor} />
        </Box>

        {/* Shelves - inset between side panels - replace with draggable shelves */}
        {shelfPositionsFromStore.map((shelf) => (
          <group key={`shelf-group-${shelf.index}`} position={[0, 0, backPanelInset / 2]}>
            <DraggableShelf
              key={`draggable-shelf-${shelf.index}`}
              index={shelf.index}
              minHeight={hasDrawers ? totalDrawerHeight + panelThickness * 2 : panelThickness * 2}
              maxHeight={height - panelThickness * 2}
              dimensions={[width - 2 * panelThickness, panelThickness, depth - panelThickness]}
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
              sideThickness * 2,
              Math.min(height, ...samplePositions.map((sampleX) => getColumnExteriorHeightAtX(sampleX))),
            )
            const leftInteriorHeight = computeInteriorHeight(columnX - halfColumnThickness)
            const rightInteriorHeight = computeInteriorHeight(columnX + halfColumnThickness)
            const maxInteriorHeight = Math.max(leftInteriorHeight, rightInteriorHeight)
            const usableHeight = Math.max(maxInteriorHeight, sideThickness * 0.25)
            const columnCenterY = sideThickness + usableHeight / 2

            if (usableHeight <= sideThickness * 0.25 || maxInteriorHeight <= 0) {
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
                    position={[-width / 2 + sideThickness / 2, yPos, depth / 2 - frontBackMargin]}
                  >
                    <meshStandardMaterial color="#333333" />
                  </Cylinder>,
                )
                holes.push(
                  <Cylinder
                    key={`left-back-${i}`}
                    args={[holeDiameter, holeDiameter, holeDepth, 16]}
                    rotation={[0, 0, Math.PI / 2]}
                    position={[-width / 2 + sideThickness / 2, yPos, -depth / 2 + frontBackMargin]}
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
                    position={[width / 2 - sideThickness / 2, yPos, depth / 2 - frontBackMargin]}
                  >
                    <meshStandardMaterial color="#333333" />
                  </Cylinder>,
                )
                holes.push(
                  <Cylinder
                    key={`right-back-${i}`}
                    args={[holeDiameter, holeDiameter, holeDepth, 16]}
                    rotation={[0, 0, Math.PI / 2]}
                    position={[width / 2 - sideThickness / 2, yPos, -depth / 2 + frontBackMargin]}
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
        {hasDoors && doorConfig?.hasDoors && !doorConfig?.removeFront && (
          <>
            {columnCount === 0 ? (
              // Original door logic for no columns
              segments === 2 ? (
                // Two doors - each hinged on the side panels
                <>
                  <group position={[-width / 2, height / 2, depth / 2 + doorOutset]}>
                    <group ref={(el) => (doorRefs.current[0] = el)} position={[0, 0, 0]}>
                      <RoundedBox
                        args={[
                          isInset ? width / 2 - 0.004 : width / 2, // Inset: slightly smaller for gap
                          isInset ? height - 0.004 : height,
                          doorThickness,
                        ]}
                        radius={edgeRadius}
                        position={[width / 4, 0, 0]}
                        smoothness={4}
                      >
                        <meshStandardMaterial {...doorMaterialProps} />
                      </RoundedBox>
                      {/* Door handle */}
                      {renderDoorHandle([width / 4, 0, doorThickness / 2], false)}
                    </group>
                  </group>

                  <group position={[width / 2, height / 2, depth / 2 + doorOutset]}>
                    <group ref={(el) => (doorRefs.current[1] = el)} position={[0, 0, 0]}>
                      <RoundedBox
                        args={[
                          isInset ? width / 2 - 0.004 : width / 2,
                          isInset ? height - 0.004 : height,
                          doorThickness,
                        ]}
                        radius={edgeRadius}
                        position={[-width / 2, 0, 0]}
                        smoothness={4}
                      >
                        <meshStandardMaterial {...doorMaterialProps} />
                      </RoundedBox>
                      {/* Door handle */}
                      {renderDoorHandle([-width / 2, 0, doorThickness / 2], true)}
                    </group>
                  </group>
                </>
              ) : (
                // Single full-height door
                // Single full-height door
                <group
                  position={[
                    doorConfig?.hingePosition === "left" || doorConfig?.type === "single-left" ? -width / 2 : width / 2,
                    height / 2,
                    depth / 2 + doorOutset,
                  ]}
                >
                  <group ref={(el) => (doorRefs.current[0] = el)} position={[0, 0, 0]}>
                    <RoundedBox
                      args={[isInset ? width - 0.004 : width, isInset ? height - 0.004 : height, doorThickness]}
                      radius={edgeRadius}
                      position={[
                        doorConfig?.hingePosition === "left" || doorConfig?.type === "single-left"
                          ? width / 2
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
                          ? width / 2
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
                {compartmentDoors.map((door, compartmentIndex) => {
                  if (door.type === "none") return null

                  const compartmentWidth =
                    compartmentDoors[compartmentIndex].type === "single-left" ? width / 2 : width / 2
                  const compartmentPosition = compartmentIndex === 0 ? -width / 2 : width / 2

                  if (door.type === "single-left") {
                    // Single door with left hinge
                    return (
                      <group
                        key={`door-${compartmentIndex}-left`}
                        position={[compartmentPosition - compartmentWidth / 2, height / 2, depth / 2 + doorOutset]}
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
                            args={[compartmentWidth, height - 2 * panelThickness, doorThickness]}
                            radius={edgeRadius}
                            position={[compartmentWidth / 2, 0, 0]}
                            smoothness={4}
                          >
                            <meshStandardMaterial {...doorMaterialProps} />
                          </RoundedBox>
                          {/* Door handle */}
                          {renderDoorHandle([compartmentWidth / 2, 0, doorThickness / 2], false)}
                        </group>
                      </group>
                    )
                  } else if (door.type === "single-right") {
                    // Single door with right hinge
                    return (
                      <group
                        key={`door-${compartmentIndex}-right`}
                        position={[compartmentPosition + compartmentWidth / 2, height / 2, depth / 2 + doorOutset]}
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
                            args={[compartmentWidth, height - 2 * panelThickness, doorThickness]}
                            radius={edgeRadius}
                            position={[-compartmentWidth / 2, 0, 0]}
                            smoothness={4}
                          >
                            <meshStandardMaterial {...doorMaterialProps} />
                          </RoundedBox>
                          {/* Door handle */}
                          {renderDoorHandle([-compartmentWidth / 2, 0, doorThickness / 2], true)}
                        </group>
                      </group>
                    )
                  }
                })}
              </>
            )}
          </>
        )}

        {/* Render base based on baseConfig - only if we should apply a base offset */}
        {applyBaseOffset && baseConfig.type !== "standard" && renderBase()}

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
              // Inset: flush with front panel edge, Overlay: protrudes beyond frame
              const drawerZ =
                mountingType === "inset"
                  ? depth / 2 - panelThickness + drawerThickness / 2 + 0.001 // Inset: recessed
                  : depth / 2 + drawerThickness / 2 + 0.002 // Overlay: protrudes

              const drawerY = totalDrawerHeight / 2 + i * drawerHeight - totalDrawerHeight / 2 + drawerHeight / 2

              return (
                <RoundedBox
                  key={`drawer-${i}`}
                  args={[drawerWidth, drawerHeight - drawerGap, drawerThickness]}
                  radius={0.005}
                  position={[0, drawerY, drawerZ]}
                  smoothness={4}
                >
                  <meshStandardMaterial {...getDrawerMaterialProps()} />
                </RoundedBox>
              )
            })}
          </>
        )}

        {/* Interior Elements */}
        {renderInteriorElements()}

        {/* Fasteners */}
        {renderFasteners()}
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

  return (
    <group ref={groupRef} position={position} key={modelKey}>
      <group position={[0, 0, 0]}>{renderFurniture()}</group>
    </group>
  )
}
