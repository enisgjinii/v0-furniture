"use client"

import React from "react"
import { useRef, useState, Component, useCallback, useEffect } from "react"
import { useFurnitureStore } from "@/store/furniture-store"
import { Suspense } from "react"
import { cn } from "@/lib/utils"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, Environment, Html, Edges } from "@react-three/drei"
import { useMaterialTexture } from "@/utils/material-texture-loader"
import { useWebGLContext } from "@/lib/webgl-context-manager"
import * as THREE from "three"

interface MaterialProps {
  material: string
  materialColor: string
  finish: string
}

interface FurnitureBuilderCanvasProps {
  materialProps?: MaterialProps
  dimensions?: {
    width: number
    height: number
    depth: number
  }
  furnitureType?: string
  baseConfig?: {
    type: string
    height: number
    legStyle?: string
    legColor?: string
    hasAdjustableFeet?: boolean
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
  bevelConfig?: {
    type: "none" | "left" | "right" | "back" | "front" | "multiple"
    depth: number
    material?: string
    color?: string
    angle?: number
    edges?: Array<{
      edge: "left" | "right" | "back" | "front"
      depth: number
      angle?: number
      material?: string
      color?: string
    }>
  }
  colorConfig?: {
    bodyMaterial: string
    bodyColor: string
    frontMaterial: string
    frontColor: string
    backMaterial: string
    backColor: string
    customTexture?: string
    bodyCustomTexture?: string
    frontCustomTexture?: string
    backCustomTexture?: string
  }
  customTexture?: string
  showFasteners?: boolean
  showWalls?: boolean
  customDividers?: Array<{
    id: string
    type: "horizontal" | "vertical"
    position: number
    compartmentId: string
  }>
  onSelectionChange?: (furnitureId: string | null) => void
}

class ErrorBoundary extends Component<{ children: React.ReactNode; fallback: React.ReactNode }> {
  state = { hasError: false, error: null }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error }
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("Canvas rendering error:", error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }

    return this.props.children
  }
}

function ErrorFallback({ error }: { error: Error | null }) {
  return (
    <div className="w-full h-full flex items-center justify-center bg-red-50 rounded-lg p-4">
      <div className="text-center">
        <h2 className="text-lg font-bold text-red-600 mb-2">Rendering Error</h2>
        <p className="text-sm text-red-500 mb-4">
          {error?.message || "Unknown error occurred while rendering 3D view"}
        </p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Reload Page
        </button>
      </div>
    </div>
  )
}

function CanvasLoader() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-gray-50 rounded-lg">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
        <p className="text-sm text-gray-600">Loading 3D view...</p>
      </div>
    </div>
  )
}

function WebGLErrorFallback() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-gray-50 rounded-lg">
      <div className="text-center p-6">
        <div className="text-4xl mb-4">⚠️</div>
        <h3 className="text-lg font-semibold text-gray-800 mb-2">WebGL Not Available</h3>
        <p className="text-sm text-gray-600 mb-4">
          Your browser doesn't support WebGL or it has been disabled. Please try:
        </p>
        <ul className="text-sm text-gray-600 text-left space-y-1">
          <li>• Enable WebGL in your browser settings</li>
          <li>• Update your browser to the latest version</li>
          <li>• Try using a different browser (Chrome, Firefox, Safari)</li>
          <li>• Enable hardware acceleration if available</li>
        </ul>
      </div>
    </div>
  )
}

// Room Walls Component
function RoomWalls({ showWalls }: { showWalls: boolean }) {
  const wallHeight = 3
  const roomSize = 5

  const [floorTexture, setFloorTexture] = React.useState<THREE.Texture | null>(null)

  React.useEffect(() => {
    if (!showWalls) return

    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin("anonymous")

    loader.load(
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/laminate_floor_02_diff_4k.jpg-UeGjCtgDBDn6ypyFWU0JGSIOopkiV6.jpeg",
      (loadedTexture) => {
        // Configure texture for realistic wood plank flooring
        loadedTexture.wrapS = THREE.RepeatWrapping
        loadedTexture.wrapT = THREE.RepeatWrapping
        loadedTexture.repeat.set(8, 8) // Scale to show multiple planks
        loadedTexture.flipY = false
        loadedTexture.needsUpdate = true
        setFloorTexture(loadedTexture)
        console.log("[v0] Loaded laminate floor texture")
      },
      undefined,
      (error) => {
        console.error("[v0] Failed to load floor texture:", error)
      },
    )
  }, [showWalls])

  if (!showWalls) return null

  return (
    <group>
      {/* Floor */}
      <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[roomSize * 1.2, roomSize * 1.2]} />
        <meshStandardMaterial
          map={floorTexture}
          color={floorTexture ? "#ffffff" : "#C4A373"}
          roughness={0.7}
          metalness={0.0}
        />
      </mesh>

      {/* Back Wall */}
      <mesh position={[0, wallHeight / 2, -roomSize]} receiveShadow>
        <planeGeometry args={[roomSize * 2, wallHeight]} />
        <meshStandardMaterial color="#e8e8e8" side={2} />
      </mesh>

      {/* Left Wall */}
      <mesh position={[-roomSize, wallHeight / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[roomSize * 2, wallHeight]} />
        <meshStandardMaterial color="#e8e8e8" side={2} />
      </mesh>

      {/* Right Wall */}
      <mesh position={[roomSize, wallHeight / 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[roomSize * 2, wallHeight]} />
        <meshStandardMaterial color="#e8e8e8" side={2} />
      </mesh>

      {/* Front Wall (partial, with opening) */}
      <mesh position={[0, wallHeight / 2, roomSize]} rotation={[0, Math.PI, 0]} receiveShadow>
        <planeGeometry args={[roomSize * 2, wallHeight]} />
        <meshStandardMaterial color="#e8e8e8" side={2} transparent opacity={0.3} />
      </mesh>
    </group>
  )
}

// Helper function to check if two dividers would overlap
function checkDividerOverlap(
  divider1: { type: string; position: number },
  divider2: { type: string; position: number },
  tolerance = 0.05,
): boolean {
  // Only check overlap for dividers of the same type
  if (divider1.type !== divider2.type) return false

  // Check if positions are too close (within tolerance)
  return Math.abs(divider1.position - divider2.position) < tolerance
}

// Helper function to filter out overlapping dividers
function filterOverlappingDividers(
  dividers: Array<{
    id: string
    type: "horizontal" | "vertical"
    position: number
    compartmentId: string
  }>,
): Array<{
  id: string
  type: "horizontal" | "vertical"
  position: number
  compartmentId: string
}> {
  const filtered: Array<{
    id: string
    type: "horizontal" | "vertical"
    position: number
    compartmentId: string
  }> = []

  dividers.forEach((divider) => {
    // Check if this divider overlaps with any already filtered divider
    const hasOverlap = filtered.some((existingDivider) =>
      checkDividerOverlap(
        { type: divider.type, position: divider.position },
        { type: existingDivider.type, position: existingDivider.position },
      ),
    )

    if (!hasOverlap) {
      filtered.push(divider)
    } else {
      console.log("🚫 Filtered out overlapping divider:", divider)
    }
  })

  return filtered
}

// Helper function to calculate compartment boundaries for 3D rendering
function calculateCompartmentBounds(
  compartmentId: string,
  dividers: Array<{ id: string; type: "horizontal" | "vertical"; position: number; compartmentId: string }>,
  furnitureWidth: number,
  furnitureHeight: number,
  furnitureDepth: number,
  panelThickness: number,
) {
  // Convert to meters for 3D calculations
  const width = furnitureWidth / 100
  const height = furnitureHeight / 100
  const depth = furnitureDepth / 100
  const thickness = panelThickness

  const interiorWidth = width - thickness * 2
  const interiorHeight = height - thickness * 2
  const interiorDepth = depth - thickness

  // Base bounds for root compartment in 3D space
  let bounds = {
    x: -width / 2 + thickness,
    y: -height / 2 + thickness,
    z: -depth / 2 + thickness,
    width: interiorWidth,
    height: interiorHeight,
    depth: interiorDepth,
    centerX: 0,
    centerY: 0,
    centerZ: 0,
  }

  if (compartmentId === "root") {
    return bounds
  }

  // Parse compartment path (e.g., "root-1", "root-1-2", etc.)
  const pathParts = compartmentId.split("-").slice(1) // Remove "root"

  // Traverse the compartment hierarchy
  let currentCompartmentId = "root"

  for (let i = 0; i < pathParts.length; i++) {
    const childIndex = Number.parseInt(pathParts[i])
    const parentDivider = dividers.find((d) => d.compartmentId === currentCompartmentId)

    if (!parentDivider) {
      console.warn(`No parent divider found for compartment: ${currentCompartmentId}`)
      break
    }

    if (parentDivider.type === "horizontal") {
      // Horizontal split in 2D becomes horizontal split in 3D
      // In 2D: position 0 = top, position 1 = bottom
      // In 3D: we need to match this with Y coordinates
      if (childIndex === 1) {
        // Top compartment (higher Y in 3D)
        const newHeight = bounds.height * parentDivider.position
        const newCenterY = bounds.y + bounds.height - newHeight / 2
        bounds = {
          ...bounds,
          height: newHeight,
          centerY: newCenterY,
          y: bounds.y + bounds.height - newHeight,
        }
      } else {
        // Bottom compartment (lower Y in 3D)
        const topHeight = bounds.height * parentDivider.position
        const newHeight = bounds.height * (1 - parentDivider.position)
        bounds = {
          ...bounds,
          height: newHeight,
          centerY: bounds.y + newHeight / 2,
        }
      }
    } else {
      // Vertical split - child 1 is left, child 2 is right
      if (childIndex === 1) {
        // Left compartment
        const newWidth = bounds.width * parentDivider.position
        bounds = {
          ...bounds,
          width: newWidth,
          centerX: bounds.x + newWidth / 2,
        }
      } else {
        // Right compartment
        const leftWidth = bounds.width * parentDivider.position
        const newWidth = bounds.width * (1 - parentDivider.position)
        bounds = {
          ...bounds,
          x: bounds.x + leftWidth,
          width: newWidth,
          centerX: bounds.x + leftWidth + newWidth / 2,
        }
      }
    }

    currentCompartmentId += `-${childIndex}`
  }

  return bounds
}

const MaterialTexture = React.memo(
  ({
    materialId,
    fallbackColor = "#D2B48C",
    customTexture,
    componentType,
  }: {
    materialId?: string
    fallbackColor?: string
    customTexture?: string
    componentType?: "body" | "front" | "back"
  }) => {
    const [texture, setTexture] = React.useState<THREE.Texture | null>(null)
    const [textureLoading, setTextureLoading] = React.useState(false)

    // Check if this is a UUID-based material ID (database materials)
    const isValidDatabaseMaterialId =
      materialId &&
      materialId.trim() !== "" &&
      materialId !== "premium-decor" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(materialId)

    console.log(`[v0] Material ID validation - ID: ${materialId}, isValidUUID: ${isValidDatabaseMaterialId}`)

    // Check if this is a static material ID (like "oak-natural", "premium-decor-white")
    const isStaticMaterialId = materialId && !isValidDatabaseMaterialId && materialId.includes("-")
    
    // Check if material ID is invalid (e.g., color value like "#FFFFFF")
    const isInvalidMaterialId = materialId && materialId.startsWith("#")

    const { materialData, loading } = useMaterialTexture(isValidDatabaseMaterialId ? materialId : undefined)

    const hasValidTexture = materialData?.textureUrl && materialData.textureUrl !== "/placeholder.svg"

    React.useEffect(() => {
      // Priority: component-specific custom texture > general custom texture > database material texture > fallback
      console.log(`[v0] MaterialTexture effect triggered - componentType:`, componentType, 'customTexture:', customTexture, 'materialId:', materialId, 'isValidDatabaseMaterialId:', isValidDatabaseMaterialId)
      if (customTexture) {
        console.log(`[v0] Loading custom texture for ${componentType}:`, customTexture)
        setTextureLoading(true)
        const loader = new THREE.TextureLoader()
        
        loader.load(
          customTexture,
          (loadedTexture) => {
            // Configure texture properties for proper rendering
            loadedTexture.wrapS = THREE.RepeatWrapping
            loadedTexture.wrapT = THREE.RepeatWrapping
            loadedTexture.repeat.set(1, 1)
            loadedTexture.flipY = false
            loadedTexture.needsUpdate = true

            setTexture(loadedTexture)
            setTextureLoading(false)
            console.log(`[v0] Applied custom texture:`, customTexture)
            console.log(`✨ Custom texture successfully loaded for ${componentType} component!`)
          },
          (progress) => {
            // Loading progress
          },
          (error) => {
            console.error(`[v0] Failed to load custom texture:`, error)
            setTexture(null)
            setTextureLoading(false)
          },
        )
      } else if (hasValidTexture && materialData?.textureUrl) {
        setTextureLoading(true)
        const loader = new THREE.TextureLoader()

        // Add CORS handling for external URLs
        loader.setCrossOrigin("anonymous")

        loader.load(
          materialData.textureUrl,
          (loadedTexture) => {
            // Configure texture properties for proper rendering
            loadedTexture.wrapS = THREE.RepeatWrapping
            loadedTexture.wrapT = THREE.RepeatWrapping
            loadedTexture.repeat.set(1, 1)
            loadedTexture.flipY = false
            loadedTexture.needsUpdate = true

            // Check if WebGL context is available
            const canvas = document.querySelector('canvas')
            if (canvas) {
              const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
              console.log(`[v0] WebGL context available:`, !!gl)
            }

            setTexture(loadedTexture)
            setTextureLoading(false)
            console.log(`[v0] Applied texture for material ${materialData?.name}:`, materialData.textureUrl, 'Texture size:', loadedTexture.image?.width, 'x', loadedTexture.image?.height)
          },
          (progress) => {
            // Loading progress
          },
          (error) => {
            console.error(`[v0] Failed to load texture for material ${materialId}:`, error)
            setTexture(null)
            setTextureLoading(false)
          },
        )
      } else {
        setTexture(null)
        setTextureLoading(false)
      }
    }, [customTexture, hasValidTexture, materialData?.textureUrl, materialId])

    // Enhanced material properties for realistic wood appearance
    const materialProps = React.useMemo(() => {
      let roughness = 0.8 // Default wood roughness
      let metalness = 0.0 // Wood is not metallic
      
      if (isInvalidMaterialId) {
        // If material ID is invalid (like a color), use default properties
        roughness = 0.5
        metalness = 0.0
      } else if (isStaticMaterialId) {
        // Determine material properties based on static material ID
        if (materialId?.includes("oak") || materialId?.includes("ash") || materialId?.includes("beech")) {
          roughness = 0.9 // Natural wood is quite rough
        } else if (materialId?.includes("walnut") || materialId?.includes("cherry")) {
          roughness = 0.7 // Harder woods can be smoother
        } else if (materialId?.includes("premium-decor") || materialId?.includes("high-gloss")) {
          roughness = 0.1 // Very smooth laminate/gloss finish
        }
      }

      return { roughness, metalness }
    }, [materialId, isStaticMaterialId, isInvalidMaterialId])

    // Always return a material, even if texture loading fails
    if (texture && !textureLoading) {
      console.log(`[v0] Rendering texture for ${componentType}:`, {
        hasTexture: !!texture,
        textureUrl: materialData?.textureUrl,
        componentType
      })
      return (
        <meshStandardMaterial
          map={texture}
          color={fallbackColor}
          roughness={materialProps.roughness}
          metalness={materialProps.metalness}
        />
      )
    }

    // Enhanced fallback for static materials - use more realistic colors and properties
    console.log(`[v0] Using fallback material: ${fallbackColor} for material ID: ${materialId} (no texture loaded)`)
    return (
      <meshStandardMaterial
        color={fallbackColor}
        roughness={materialProps.roughness}
        metalness={materialProps.metalness}
      />
    )
  },
)

function DetailedFurnitureModel({
  type,
  dimensions,
  position,
  materialColor = "#D2B48C", // Better default wood color
  colorConfig,
  baseConfig,
  bevelConfig,
  isSelected = false,
  shelfCount = 0,
  columnCount = 0,
  customDividers = [],
  customTexture,
  onPanelClick,
  onShelfClick,
  onDividerClick,
  onPanelMouseDown,
  onShelfMouseDown,
  onDividerMouseDown,
}: {
  type: string
  dimensions: { width: number; height: number; depth: number }
  position: [number, number, number]
  materialColor?: string
  colorConfig?: {
    bodyColor: string
    frontColor: string
    backColor: string
    bodyMaterial?: string
    frontMaterial?: string
    backMaterial?: string
    customTexture?: string
    bodyCustomTexture?: string
    frontCustomTexture?: string
    backCustomTexture?: string
  }
  customTexture?: string
  baseConfig?: any
  bevelConfig?: {
    type: "none" | "left" | "right" | "back" | "front" | "multiple"
    depth: number
    material?: string
    color?: string
    angle?: number
    edges?: Array<{
      edge: "left" | "right" | "back" | "front"
      depth: number
      angle?: number
      material?: string
      color?: string
    }>
  }
  isSelected?: boolean
  shelfCount?: number
  columnCount?: number
  customDividers?: Array<{
    id: string
    type: "horizontal" | "vertical"
    position: number
    compartmentId: string
  }>
  onPanelClick?: (event: any) => void
  onShelfClick?: (event: any) => void
  onDividerClick?: (event: any) => void
  onPanelMouseDown?: (event: any) => void
  onShelfMouseDown?: (event: any) => void
  onDividerMouseDown?: (event: any) => void
}) {
  // Convert cm to meters for 3D scene
  const width = dimensions.width / 100
  const height = dimensions.height / 100
  const depth = dimensions.depth / 100
  const panelThickness = 0.018 // 18mm panels

  const baseHeight = baseConfig?.height ? baseConfig.height / 100 : 0

  // Bevel configuration
  const bevelDepth = bevelConfig?.depth ? bevelConfig.depth / 100 : 0 // Convert cm to meters
  const bevelType = bevelConfig?.type || "none"

  // Helper function to check if an edge should be beveled
  const shouldBevelEdge = (edge: "left" | "right" | "back" | "front") => {
    if (!bevelConfig || bevelConfig.type === "none") return false;
    
    if (bevelConfig.type === "multiple") {
      return bevelConfig.edges?.some(e => e.edge === edge) || false;
    }
    
    return bevelConfig.type === edge;
  };

  // Helper function to get bevel depth for a specific edge
  const getBevelDepthForEdge = (edge: "left" | "right" | "back" | "front") => {
    if (!bevelConfig || bevelConfig.type === "none") return 0;
    
    if (bevelConfig.type === "multiple") {
      const edgeConfig = bevelConfig.edges?.find(e => e.edge === edge);
      return edgeConfig ? edgeConfig.depth / 100 : 0;
    }
    
    return bevelConfig.type === edge ? bevelConfig.depth / 100 : 0;
  };

  // Fix positioning - furniture should sit on ground (y=0) plus base height
  const furnitureY = baseHeight + height / 2

  // Filter out overlapping dividers
  const filteredDividers = filterOverlappingDividers(customDividers)

  console.log("🎨 DetailedFurnitureModel rendering with filtered custom dividers:", filteredDividers)

  const handleMeshInteraction = (event: any) => {
    console.log("🎯 Mesh interaction detected:", event.type)
    event.stopPropagation()

    if (event.type === "click" && onPanelClick) {
      onPanelClick(event)
    } else if (event.type === "pointerdown" && onPanelMouseDown) {
      onPanelMouseDown(event)
    }
  }

  const bodyColor = colorConfig?.bodyColor || materialColor || "#D2B48C"
  const frontColor = colorConfig?.frontColor || materialColor || "#D2B48C"
  const backColor = colorConfig?.backColor || materialColor || "#D2B48C"

  const bodyMaterialId = colorConfig?.bodyMaterial
  const frontMaterialId = colorConfig?.frontMaterial
  const backMaterialId = colorConfig?.backMaterial

  // Debug back panel custom texture
  React.useEffect(() => {
    if (colorConfig?.backCustomTexture) {
      console.log(`[v0] Back panel custom texture detected:`, colorConfig.backCustomTexture)
    }
  }, [colorConfig?.backCustomTexture])

  console.log("[v0] DetailedFurnitureModel colors:", {
    bodyColor,
    frontColor,
    backColor,
    colorConfig,
    materialColor,
  })

  console.log("[v0] Material IDs for textures:", {
    bodyMaterialId,
    frontMaterialId,
    backMaterialId,
  })

  // Debug: Check if material IDs are valid
  if (backMaterialId && backMaterialId.startsWith("#")) {
    console.warn("⚠️ Invalid backMaterial ID detected (color value instead of material ID):", backMaterialId)
  }

  console.log("[v0] Component will render with colors:", {
    bodyParts: `${bodyMaterialId} → ${bodyColor}`,
    frontParts: `${frontMaterialId} → ${frontColor}`,
    backParts: `${backMaterialId} → ${backColor}`,
  })

  // Bevel geometry helpers
  const bevelAngleDegGlobal = Math.max(0, Math.min(60, bevelConfig?.angle ?? 45))


  // Normalize edges specified in config
  type EdgeName = "left" | "right" | "back" | "front"
  const getEdgeConfig = (edge: EdgeName) => {
    if (!bevelConfig || bevelType === "none") return { depthM: 0, angleDeg: bevelAngleDegGlobal }
    if (bevelType === "multiple") {
      const entry = bevelConfig.edges?.find((e: any) => (e?.edge || e?.type) === edge)
      const angleDeg = entry?.angle ?? bevelAngleDegGlobal
      const depthCm = entry?.depth ?? 0
      return { depthM: Math.max(0, (depthCm || 0) / 100), angleDeg: Math.max(0, Math.min(60, angleDeg)) }
    }
    if (bevelType === edge) {
      return { depthM: Math.max(0, bevelDepth), angleDeg: bevelAngleDegGlobal }
    }
    return { depthM: 0, angleDeg: bevelAngleDegGlobal }
  }

  // Bases along panel surface (clamped to available span)
  const baseLeft = Math.min(getEdgeConfig("left").depthM, Math.max(0, width - 2 * panelThickness - 0.001))
  const baseRight = Math.min(getEdgeConfig("right").depthM, Math.max(0, width - 2 * panelThickness - 0.001))
  const baseBack = Math.min(getEdgeConfig("back").depthM, Math.max(0, depth - 0.001))
  const baseFront = Math.min(getEdgeConfig("front").depthM, Math.max(0, depth - 0.001))

  // Wedge heights per edge (limited to panel thickness)
  const hLeft = Math.min(panelThickness, Math.max(0, Math.tan((getEdgeConfig("left").angleDeg * Math.PI) / 180) * baseLeft))
  const hRight = Math.min(panelThickness, Math.max(0, Math.tan((getEdgeConfig("right").angleDeg * Math.PI) / 180) * baseRight))
  const hBack = Math.min(panelThickness, Math.max(0, Math.tan((getEdgeConfig("back").angleDeg * Math.PI) / 180) * baseBack))
  const hFront = Math.min(panelThickness, Math.max(0, Math.tan((getEdgeConfig("front").angleDeg * Math.PI) / 180) * baseFront))

  const anyBevel = baseLeft > 0 || baseRight > 0 || baseBack > 0 || baseFront > 0
  const maxH = Math.max(hLeft, hRight, hBack, hFront)

  // Enhanced beveled panel geometry with proper angle calculations
  const createBeveledPanelGeometry = React.useCallback((
    panelWidth: number, 
    panelHeight: number, 
    panelDepth: number,
    bevelConfig: { left?: number, right?: number, front?: number, back?: number },
    bevelAngles: { left?: number, right?: number, front?: number, back?: number } = {}
  ) => {
    const geometry = new THREE.BufferGeometry()
    
    const w = panelWidth / 2
    const h = panelHeight / 2
    const d = panelDepth / 2
    
    // Define bevel depths and angles
    const bevelLeft = bevelConfig.left || 0
    const bevelRight = bevelConfig.right || 0
    const bevelFront = bevelConfig.front || 0
    const bevelBack = bevelConfig.back || 0
    
    const angleLeft = (bevelAngles.left || 45) * Math.PI / 180
    const angleRight = (bevelAngles.right || 45) * Math.PI / 180
    const angleFront = (bevelAngles.front || 45) * Math.PI / 180
    const angleBack = (bevelAngles.back || 45) * Math.PI / 180
    
    // Calculate bevel heights based on depth and angle
    const heightLeft = bevelLeft > 0 ? Math.tan(angleLeft) * bevelLeft : 0
    const heightRight = bevelRight > 0 ? Math.tan(angleRight) * bevelRight : 0
    const heightFront = bevelFront > 0 ? Math.tan(angleFront) * bevelFront : 0
    const heightBack = bevelBack > 0 ? Math.tan(angleBack) * bevelBack : 0
    
    // Clamp heights to panel thickness
    const clampedHeightLeft = Math.min(heightLeft, panelDepth)
    const clampedHeightRight = Math.min(heightRight, panelDepth)
    const clampedHeightFront = Math.min(heightFront, panelDepth)
    const clampedHeightBack = Math.min(heightBack, panelDepth)
    
    const vertices: number[] = []
    const indices: number[] = []
    const uvs: number[] = []
    
    // Create vertices for the main panel with beveled edges
    // Front face vertices (with bevels)
    const frontVertices = [
      // Bottom-left
      -w + bevelLeft, -h, d - clampedHeightFront,
      // Bottom-right  
      w - bevelRight, -h, d - clampedHeightFront,
      // Top-right
      w - bevelRight, h, d - clampedHeightFront,
      // Top-left
      -w + bevelLeft, h, d - clampedHeightFront,
    ]
    
    // Back face vertices (with bevels)
    const backVertices = [
      // Bottom-left
      -w + bevelLeft, -h, -d + clampedHeightBack,
      // Bottom-right
      w - bevelRight, -h, -d + clampedHeightBack,
      // Top-right
      w - bevelRight, h, -d + clampedHeightBack,
      // Top-left
      -w + bevelLeft, h, -d + clampedHeightBack,
    ]
    
    // Add bevel vertices for each edge
    const bevelVertices: number[] = []
    let vertexOffset = 8 // Start after main panel vertices
    
    // Left bevel vertices
    if (bevelLeft > 0) {
      const bevelZ = d - clampedHeightFront
      const bevelZBack = -d + clampedHeightBack
      
      bevelVertices.push(
        // Front face bevel vertices
        -w, -h, d,                    // Original corner
        -w + bevelLeft, -h, bevelZ,   // Beveled corner
        -w + bevelLeft, h, bevelZ,    // Top beveled corner
        -w, h, d,                     // Original top corner
        
        // Back face bevel vertices
        -w, -h, -d,                   // Original back corner
        -w + bevelLeft, -h, bevelZBack, // Beveled back corner
        -w + bevelLeft, h, bevelZBack,  // Top beveled back corner
        -w, h, -d                     // Original top back corner
      )
    }
    
    // Right bevel vertices
    if (bevelRight > 0) {
      const bevelZ = d - clampedHeightFront
      const bevelZBack = -d + clampedHeightBack
      
      bevelVertices.push(
        // Front face bevel vertices
        w - bevelRight, -h, bevelZ,   // Beveled corner
        w, -h, d,                     // Original corner
        w, h, d,                      // Original top corner
        w - bevelRight, h, bevelZ,    // Top beveled corner
        
        // Back face bevel vertices
        w - bevelRight, -h, bevelZBack, // Beveled back corner
        w, -h, -d,                    // Original back corner
        w, h, -d,                     // Original top back corner
        w - bevelRight, h, bevelZBack   // Top beveled back corner
      )
    }
    
    // Combine all vertices
    const allVertices = [...frontVertices, ...backVertices, ...bevelVertices]
    
    // Create faces (triangles)
    let vertexIndex = 0
    
    // Front face
    indices.push(0, 1, 2, 0, 2, 3)
    vertexIndex += 4
    
    // Back face  
    indices.push(4, 6, 5, 4, 7, 6)
    vertexIndex += 4
    
    // Left face (with bevel if present)
    if (bevelLeft > 0) {
      const startIndex = vertexIndex
      // Left bevel front face
      indices.push(startIndex, startIndex + 1, startIndex + 2, startIndex, startIndex + 2, startIndex + 3)
      // Left bevel back face
      indices.push(startIndex + 4, startIndex + 6, startIndex + 5, startIndex + 4, startIndex + 7, startIndex + 6)
      // Left bevel connecting faces
      indices.push(startIndex, startIndex + 3, startIndex + 7, startIndex, startIndex + 7, startIndex + 4)
      indices.push(startIndex + 1, startIndex + 5, startIndex + 6, startIndex + 1, startIndex + 6, startIndex + 2)
      vertexIndex += 8
    } else {
      // Regular left face
      indices.push(0, 4, 7, 0, 7, 3)
    }
    
    // Right face (with bevel if present)
    if (bevelRight > 0) {
      const startIndex = vertexIndex
      // Right bevel front face
      indices.push(startIndex, startIndex + 2, startIndex + 1, startIndex, startIndex + 3, startIndex + 2)
      // Right bevel back face
      indices.push(startIndex + 4, startIndex + 5, startIndex + 6, startIndex + 4, startIndex + 6, startIndex + 7)
      // Right bevel connecting faces
      indices.push(startIndex + 1, startIndex + 5, startIndex + 4, startIndex + 1, startIndex + 4, startIndex)
      indices.push(startIndex + 2, startIndex + 3, startIndex + 7, startIndex + 2, startIndex + 7, startIndex + 6)
    } else {
      // Regular right face
      indices.push(1, 2, 6, 1, 6, 5)
    }
    
    // Top face
    indices.push(3, 2, 6, 3, 6, 7)
    
    // Bottom face
    indices.push(0, 4, 5, 0, 5, 1)
    
    // Set geometry data
    geometry.setIndex(indices)
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(allVertices, 3))
    
    // Calculate normals for better lighting
    geometry.computeVertexNormals()
    
    // Generate proper UVs for texture mapping
    const uvCount = allVertices.length / 3
    for (let i = 0; i < uvCount; i++) {
      const x = allVertices[i * 3]
      const y = allVertices[i * 3 + 1]
      const z = allVertices[i * 3 + 2]
      
      // Simple UV mapping based on position
      const u = (x + w) / panelWidth
      const v = (y + h) / panelHeight
      uvs.push(u, v)
    }
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    
    return geometry
  }, [])

  // Create beveled top panel geometry
  const topPanelGeometry = React.useMemo(() => {
    if (!anyBevel) return null
    
    return createBeveledPanelGeometry(
      width - 2 * panelThickness,
      panelThickness,
      depth,
      {
        left: baseLeft,
        right: baseRight,
        front: baseFront,
        back: baseBack
      },
      {
        left: getEdgeConfig("left").angleDeg,
        right: getEdgeConfig("right").angleDeg,
        front: getEdgeConfig("front").angleDeg,
        back: getEdgeConfig("back").angleDeg
      }
    )
  }, [width, depth, panelThickness, baseLeft, baseRight, baseFront, baseBack, anyBevel, createBeveledPanelGeometry, getEdgeConfig])

  return (
    <group position={position}>
      {/* Base/Plinth - positioned on ground */}
      {baseConfig?.type !== "standard" && baseHeight > 0 && (
        <mesh position={[0, baseHeight / 2, 0]} castShadow>
          <boxGeometry args={[width, baseHeight, depth]} />
          <meshStandardMaterial color={baseConfig.legColor || "#8B4513"} />
        </mesh>
      )}

      {/* Main furniture structure - positioned above base */}
      <group position={[0, furnitureY, 0]}>
        {/* Left side panel - unaffected by top bevel */}
        <mesh
          position={[-width / 2 + panelThickness / 2, 0, 0]}
          castShadow
          receiveShadow
          onClick={handleMeshInteraction}
          onPointerDown={handleMeshInteraction}
        >
          <boxGeometry args={[panelThickness, height, depth]} />
          <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} customTexture={colorConfig?.bodyCustomTexture} componentType="body" />
        </mesh>

        {/* Right side panel - unaffected by top bevel */}
        <mesh
          position={[width / 2 - panelThickness / 2, 0, 0]}
          castShadow
          receiveShadow
          onClick={handleMeshInteraction}
          onPointerDown={handleMeshInteraction}
        >
          <boxGeometry args={[panelThickness, height, depth]} />
          <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} customTexture={colorConfig?.bodyCustomTexture} componentType="body" />
        </mesh>

        {/* Top panel - using body material texture with bevel support */}
        {!anyBevel ? (
          <mesh
            position={[0, height / 2 - panelThickness / 2, 0]}
            castShadow
            receiveShadow
            onClick={handleMeshInteraction}
            onPointerDown={handleMeshInteraction}
          >
            <boxGeometry args={[width - 2 * panelThickness, panelThickness, depth]} />
            <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} customTexture={colorConfig?.bodyCustomTexture} componentType="body" />
          </mesh>
        ) : (
          <mesh
            position={[0, height / 2 - panelThickness / 2, 0]}
            castShadow
            receiveShadow
            onClick={handleMeshInteraction}
            onPointerDown={handleMeshInteraction}
          >
            <primitive attach="geometry" object={topPanelGeometry} />
            <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} customTexture={colorConfig?.bodyCustomTexture} componentType="body" />
          </mesh>
        )}

        {/* Bottom panel - using body material texture */}
        <mesh
          position={[0, -height / 2 + panelThickness / 2, 0]}
          castShadow
          receiveShadow
          onClick={handleMeshInteraction}
          onPointerDown={handleMeshInteraction}
        >
          <boxGeometry args={[width - 2 * panelThickness, panelThickness, depth]} />
          <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} customTexture={colorConfig?.bodyCustomTexture} componentType="body" />
        </mesh>

        {/* Back panel - using back material texture */}
        <mesh
          position={[0, 0, -depth / 2 + panelThickness / 2 + 0.001]}
          castShadow
          receiveShadow
          onClick={handleMeshInteraction}
          onPointerDown={handleMeshInteraction}
        >
          <boxGeometry args={[width - 2 * panelThickness, height - 2 * panelThickness, panelThickness]} />
          <MaterialTexture 
            materialId={backMaterialId} 
            fallbackColor={backColor} 
            customTexture={colorConfig?.backCustomTexture} 
            componentType="back" 
          />
        </mesh>
        
        {/* Back panel outline for visibility when custom texture is applied */}
        {colorConfig?.backCustomTexture && (
          <mesh position={[0, 0, -depth / 2 + panelThickness / 2]}>
            <boxGeometry args={[width - 2 * panelThickness + 0.002, height - 2 * panelThickness + 0.002, 0.001]} />
            <meshBasicMaterial color="#00ff00" transparent opacity={0.3} />
          </mesh>
        )}

        {/* Fixed horizontal shelves - using body material texture */}
        {Array.from({ length: shelfCount }, (_, i) => {
          const shelfY = -height / 2 + panelThickness + ((height - panelThickness * 2) / (shelfCount + 1)) * (i + 1)
          return (
            <mesh
              key={`shelf-${i}`}
              position={[0, shelfY, 0]}
              castShadow
              receiveShadow
              onClick={handleMeshInteraction}
              onPointerDown={handleMeshInteraction}
            >
              <boxGeometry args={[width - panelThickness * 2, panelThickness, depth - panelThickness]} />
              <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} customTexture={colorConfig?.bodyCustomTexture} componentType="body" />
            </mesh>
          )
        })}

        {/* Fixed vertical dividers - using body material texture */}
        {Array.from({ length: columnCount }, (_, i) => {
          const dividerX = -width / 2 + panelThickness + ((width - panelThickness * 2) / (columnCount + 1)) * (i + 1)
          return (
            <mesh
              key={`divider-${i}`}
              position={[dividerX, 0, 0]}
              castShadow
              receiveShadow
              onClick={handleMeshInteraction}
              onPointerDown={handleMeshInteraction}
            >
              <boxGeometry args={[panelThickness, height - panelThickness * 2, depth - panelThickness]} />
              <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} customTexture={colorConfig?.bodyCustomTexture} componentType="body" />
            </mesh>
          )
        })}

        {/* Custom dividers from 2D editor - render as proper furniture panels within compartments */}
        {filteredDividers.map((divider) => {
          console.log("🎨 Rendering custom divider:", divider)

          // Calculate the bounds of the compartment this divider belongs to
          const compartmentBounds = calculateCompartmentBounds(
            divider.compartmentId,
            filteredDividers,
            dimensions.width,
            dimensions.height,
            dimensions.depth,
            panelThickness,
          )

          if (divider.type === "horizontal") {
            // Horizontal divider within the specific compartment
            // In 2D: position 0 = top, position 1 = bottom
            // In 3D: we need to place the divider correctly within the compartment bounds
            const dividerY = compartmentBounds.y + compartmentBounds.height * (1 - divider.position)

            return (
              <mesh
                key={divider.id}
                position={[compartmentBounds.centerX, dividerY, compartmentBounds.centerZ]}
                castShadow
                receiveShadow
                onClick={handleMeshInteraction}
                onPointerDown={handleMeshInteraction}
              >
                <boxGeometry args={[compartmentBounds.width, panelThickness, compartmentBounds.depth]} />
                <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} customTexture={colorConfig?.bodyCustomTexture} componentType="body" />
              </mesh>
            )
          } else {
            // Vertical divider within the specific compartment
            const dividerX = compartmentBounds.x + compartmentBounds.width * divider.position

            return (
              <mesh
                key={divider.id}
                position={[dividerX, compartmentBounds.centerY, compartmentBounds.centerZ]}
                castShadow
                receiveShadow
                onClick={handleMeshInteraction}
                onPointerDown={handleMeshInteraction}
              >
                <boxGeometry args={[panelThickness, compartmentBounds.height, compartmentBounds.depth]} />
                <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} customTexture={colorConfig?.bodyCustomTexture} componentType="body" />
              </mesh>
            )
          }
        })}

        {/* Selection outline for better visibility (edges only, no face diagonals) */}
        {isSelected && (
          <mesh renderOrder={9999}>
            <boxGeometry args={[width + 0.01, height + 0.01, depth + 0.01]} />
            {/* Make the base material fully transparent */}
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            {/* Draw only the outer edges to avoid diagonal lines across faces */}
            <Edges color="#00ff00" />
          </mesh>
        )}
      </group>
    </group>
  )
}

export function FurnitureBuilderCanvas({
  materialProps,
  dimensions,
  furnitureType,
  baseConfig,
  doorsOpen = false,
  doorConfig,
  drawerConfig,
  bevelConfig,
  colorConfig,
  customTexture,
  showFasteners,
  showWalls = false,
  customDividers = [],
  onSelectionChange,
}: FurnitureBuilderCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null)
  const glRef = useRef<THREE.WebGLRenderer | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const [isDraggingFurniture, setIsDraggingFurniture] = useState(false)
  const [showGrid] = useState(true)
  const [isOver, setIsOver] = useState(false)
  const [isClient, setIsClient] = useState(false)
  const [webglSupported, setWebglSupported] = useState(true)
  
  // WebGL context management
  const { registerContext, unregisterContext, hasRapidContextSwitching } = useWebGLContext()
  const [dragState, setDragState] = useState<{
    isDragging: boolean
    furnitureId: string | null
    startPosition: [number, number, number] | null
    mouseStart: { x: number; y: number } | null
  }>({
    isDragging: false,
    furnitureId: null,
    startPosition: null,
    mouseStart: null,
  })

  const cameraRef = useRef<THREE.Camera>(null)
  const orbitControlsRef = useRef<any>(null)

  // Get furniture data from store
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const modelRefreshTrigger = useFurnitureStore((state) => state.modelRefreshTrigger)
  const updateFurniturePosition = useFurnitureStore((state) => state.updateFurniturePosition)
  const updateFurnitureRotation = useFurnitureStore((state) => state.updateFurnitureRotation)
  const selectFurniture = useFurnitureStore((state) => state.selectFurniture)
  const addFurniture = useFurnitureStore((state) => state.addFurniture)
  const cloneFurniture = useFurnitureStore((state) => state.addFurniture)
  const removeFurniture = useFurnitureStore((state) => state.removeFurniture)

  // Set client-side flag
  useEffect(() => {
    setIsClient(true)

    // Check WebGL support
    try {
      const canvas = document.createElement('canvas')
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
      if (!gl) {
        console.warn('[v0] WebGL not supported')
        setWebglSupported(false)
      } else {
        console.log('[v0] WebGL is supported')
        setWebglSupported(true)
      }
    } catch (error) {
      console.error('[v0] Error checking WebGL support:', error)
      setWebglSupported(false)
    }
  }, [])

  // Log when 3D model refreshes
  useEffect(() => {
    console.log("🔄 3D Model refresh triggered:", modelRefreshTrigger)
    // Show a brief visual indicator that the model is refreshing
    if (modelRefreshTrigger > 0) {
      console.log("✨ 3D Model is refreshing - new furniture added!")
    }
  }, [modelRefreshTrigger])

  console.log("🎨 FurnitureBuilderCanvas received custom dividers:", customDividers)

  // Cleanup WebGL resources on unmount
  useEffect(() => {
    return () => {
      if (glRef.current) {
        console.log('[v0] Cleaning up WebGL renderer')
        const canvas = glRef.current.domElement
        unregisterContext(canvas)
        glRef.current.dispose()
      }
      if (sceneRef.current) {
        console.log('[v0] Cleaning up Three.js scene')
        // Dispose of geometries and materials
        sceneRef.current.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            if (object.geometry) {
              object.geometry.dispose()
            }
            if (object.material) {
              if (Array.isArray(object.material)) {
                object.material.forEach(material => material.dispose())
              } else {
                object.material.dispose()
              }
            }
          }
        })
      }
    }
  }, [unregisterContext])

  // Handle furniture dragging state - disable camera controls during drag
  const handleFurnitureDragStart = useCallback(() => {
    console.log("🎯 Furniture drag started - locking camera controls")
    setIsDraggingFurniture(true)
  }, [])

  const handleFurnitureDragEnd = useCallback(() => {
    console.log("🎯 Furniture drag ended - unlocking camera controls")
    setIsDraggingFurniture(false)
  }, [])

  // Handle drag and drop from furniture library
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "copy"
    setIsOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    if (!canvasRef.current?.contains(e.relatedTarget as Node)) {
      setIsOver(false)
    }
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsOver(false)

      const furnitureData = e.dataTransfer?.getData("application/json")
      if (!furnitureData) return

      try {
        const furniture = JSON.parse(furnitureData)

        // Get canvas dimensions
        const canvasRect = canvasRef.current?.getBoundingClientRect()
        if (!canvasRect) return

        // Calculate normalized position (-1 to 1)
        const x = ((e.clientX - canvasRect.left) / canvasRect.width) * 2 - 1
        const z = ((e.clientY - canvasRect.top) / canvasRect.height) * 2 - 1

        // Scale to room size (5m x 5m)
        const roomSize = 2.5
        const initialPosition: [number, number, number] = [
          x * roomSize,
          0, // Place on ground level
          z * roomSize,
        ]

        const dimensions = {
          width: furniture.width,
          height: furniture.height,
          depth: furniture.depth,
        }

        const safePosition = findSafePositionForNewFurniture(initialPosition, dimensions)

        // Create new furniture item
        const newItem = {
          id: `furniture-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          type: furniture.type,
          position: safePosition,
          rotation: [0, 0, 0] as [number, number, number],
          dimensions,
          configuration: {
            material: materialProps?.material || "premium-decor",
            materialColor: materialProps?.materialColor || "#FFFFFF",
            finish: materialProps?.finish || "matte",
            doorConfig: {
              hasDoors: ["closet", "cabinet", "sideboard", "wardrobe"].includes(furniture.type),
              type: "double",
              material: "premium-decor",
              color: "#FFFFFF",
              handleType: "bar",
              handleColor: "#C0C0C0",
              softClose: true,
            },
            drawerConfig: {
              hasDrawers: furniture.id === "wardrobe-drawers" || furniture.type === "desk",
              count: 2,
              material: "premium-decor",
              color: "#FFFFFF",
              handleType: "bar",
              handleColor: "#C0C0C0",
              softClose: true,
              fullExtension: false,
            },
            baseConfig: baseConfig || {
              type: furniture.type === "table" || furniture.type === "desk" ? "legs" : "standard",
              height: 10,
              legStyle: "square",
              legColor: "#8B4513",
              hasAdjustableFeet: false,
            },
            doorsOpen: false,
            hasMountingStrip: false,
            shelfCount: furniture.type === "bookshelf" ? 4 : 0,
            columnCount: 0,
            showFasteners: showFasteners !== undefined ? showFasteners : true,
            customDividers: [],
          },
        }

        addFurniture(newItem)
        selectFurniture(newItem.id) // Auto-select the newly added furniture
        
        // Force 3D model refresh by updating a refresh trigger
        useFurnitureStore.getState().triggerModelRefresh()
        
        onSelectionChange?.(newItem.id)
        console.log("Furniture placed at safe position:", newItem)
      } catch (error) {
        console.error("Error placing furniture:", error)
      }
    },
    [roomFurniture, addFurniture, selectFurniture, onSelectionChange, materialProps, baseConfig, showFasteners],
  )

  // Handle functions
  const handleFurnitureSelect = useCallback(
    (id: string) => {
      selectFurniture(id)
      onSelectionChange?.(id)
    },
    [selectFurniture, onSelectionChange],
  )

  const handlePositionUpdate = useCallback(
    (id: string, position: [number, number, number]) => {
      updateFurniturePosition(id, position)
    },
    [updateFurniturePosition],
  )

  const handleRotationUpdate = useCallback(
    (id: string, rotation: [number, number, number]) => {
      updateFurnitureRotation(id, rotation)
    },
    [updateFurnitureRotation],
  )

  const handleCloneFurniture = useCallback(
    (furnitureId: string) => {
      const furnitureToClone = roomFurniture.find((item) => item.id === furnitureId)
      if (!furnitureToClone) return

      const findNonOverlappingPosition = (
        originalPosition: [number, number, number],
        dimensions: any,
      ): [number, number, number] => {
        const width = (dimensions?.width || 80) / 100 // Convert cm to meters
        const depth = (dimensions?.depth || 60) / 100 // Convert cm to meters
        const minGap = 0.2 // 20cm minimum gap between furniture pieces

        // Start with a large offset to the right and keep increasing until no collision
        let offsetMultiplier = 1
        const maxAttempts = 20

        for (let attempt = 0; attempt < maxAttempts; attempt++) {
          const testPosition: [number, number, number] = [
            originalPosition[0] + (width + minGap) * offsetMultiplier,
            originalPosition[1],
            originalPosition[2],
          ]

          const testFurniture = {
            position: testPosition,
            dimensions: dimensions || { width: 80, height: 180, depth: 60 },
          }

          // Check collision with ALL existing furniture
          let hasCollision = false
          for (const existingFurniture of roomFurniture) {
            if (existingFurniture.id === furnitureId) continue // Skip the original furniture

            if (
              checkFurnitureCollision(testFurniture, {
                position: existingFurniture.position,
                dimensions: existingFurniture.dimensions || { width: 80, height: 180, depth: 60 },
              })
            ) {
              hasCollision = true
              break
            }
          }

          if (!hasCollision) {
            console.log(`✅ Found collision-free position at attempt ${attempt + 1}: [${testPosition.join(", ")}]`)
            return testPosition
          }

          // Increase offset for next attempt
          offsetMultiplier += 0.5
          console.log(`❌ Attempt ${attempt + 1} failed, trying offset multiplier: ${offsetMultiplier}`)
        }

        // Final fallback - place very far to the right
        const fallbackPosition: [number, number, number] = [
          originalPosition[0] + width * 10, // Very far to the right
          originalPosition[1],
          originalPosition[2],
        ]
        console.log(`🚨 Using extreme fallback position: [${fallbackPosition.join(", ")}]`)
        return fallbackPosition
      }

      const clonedFurniture = {
        ...furnitureToClone,
        id: `furniture-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        position: findNonOverlappingPosition(furnitureToClone.position, furnitureToClone.dimensions),
        configuration: {
          ...furnitureToClone.configuration,
          customDividers: furnitureToClone.configuration?.customDividers
            ? JSON.parse(JSON.stringify(furnitureToClone.configuration.customDividers))
            : [],
        },
      }

      cloneFurniture(clonedFurniture)
      selectFurniture(clonedFurniture.id) // Auto-select the cloned furniture
      onSelectionChange?.(clonedFurniture.id)
      console.log("🔄 Cloned furniture:", clonedFurniture)
    },
    [roomFurniture, cloneFurniture, selectFurniture, onSelectionChange],
  )

  // Handle canvas click to deselect furniture
  const handleCanvasClick = useCallback(
    (e: any) => {
      if (e.eventObject && e.eventObject.name === "ground-plane") {
        selectFurniture("")
        onSelectionChange?.(null)
      }
    },
    [selectFurniture, onSelectionChange],
  )

  const handleFurnitureMouseDown = useCallback(
    (furnitureId: string, position: [number, number, number], event: any) => {
      console.log("🎯 Mouse down on furniture:", furnitureId, "Selected:", selectedFurnitureId)
      event.stopPropagation()

      if (selectedFurnitureId === furnitureId) {
        setDragState({
          isDragging: true,
          furnitureId,
          startPosition: position,
          mouseStart: { x: event.clientX || event.point?.x || 0, y: event.clientY || event.point?.y || 0 },
        })

        setIsDraggingFurniture(true)
        handleFurnitureDragStart()
        console.log("🎯 Started dragging selected furniture:", furnitureId)
      } else {
        selectFurniture(furnitureId)
        onSelectionChange?.(furnitureId)
        console.log("🎯 Selected furniture:", furnitureId)
      }
    },
    [selectedFurnitureId, selectFurniture, onSelectionChange, handleFurnitureDragStart],
  )

  const handleFurnitureClick = useCallback(
    (furnitureId: string, event: any) => {
      console.log("🎯 Click on furniture:", furnitureId)
      event.stopPropagation()

      selectFurniture(furnitureId)
      onSelectionChange?.(furnitureId)
    },
    [selectFurniture, onSelectionChange],
  )

  const handleMouseMove = useCallback(
    (event: MouseEvent) => {
      if (!dragState.isDragging || !dragState.furnitureId || !dragState.mouseStart || !dragState.startPosition) return

      const deltaX = (event.clientX - dragState.mouseStart.x) * 0.01
      const deltaY = (event.clientY - dragState.mouseStart.y) * 0.01

      const camera = cameraRef.current
      if (!camera) return

      const cameraDirection = new THREE.Vector3()
      camera.getWorldDirection(cameraDirection)

      const cameraRight = new THREE.Vector3()
      cameraRight.crossVectors(camera.up, cameraDirection).normalize()

      const cameraForward = new THREE.Vector3(-cameraDirection.x, 0, -cameraDirection.z).normalize()

      const worldMovement = new THREE.Vector3()
      worldMovement.addScaledVector(cameraRight, -deltaX)
      worldMovement.addScaledVector(cameraForward, deltaY)

      const proposedPosition: [number, number, number] = [
        dragState.startPosition[0] + worldMovement.x,
        dragState.startPosition[1],
        dragState.startPosition[2] + worldMovement.z,
      ]

      const furnitureData = roomFurniture.map((item) => ({
        id: item.id,
        position: item.position,
        dimensions: item.dimensions,
      }))

      const validatedPosition = validateFurniturePosition(dragState.furnitureId, proposedPosition, furnitureData)

      handlePositionUpdate(dragState.furnitureId, validatedPosition)
      console.log("🎯 Moving furniture to:", validatedPosition)
    },
    [dragState, handlePositionUpdate, roomFurniture, validateFurniturePosition],
  )

  const handleMouseUp = useCallback(() => {
    if (dragState.isDragging) {
      console.log("🎯 Finished dragging furniture - keeping selection")
      setDragState({
        isDragging: false,
        furnitureId: null,
        startPosition: null,
        mouseStart: null,
      })
      setIsDraggingFurniture(false)
      handleFurnitureDragEnd()
    }
  }, [dragState.isDragging, handleFurnitureDragEnd])

  useEffect(() => {
    if (dragState.isDragging) {
      document.addEventListener("mousemove", handleMouseMove)
      document.addEventListener("mouseup", handleMouseUp)

      return () => {
        document.removeEventListener("mousemove", handleMouseMove)
        document.removeEventListener("mouseup", handleMouseUp)
      }
    }
  }, [dragState.isDragging, handleMouseMove, handleMouseUp])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "d" && selectedFurnitureId) {
        event.preventDefault()
        handleCloneFurniture(selectedFurnitureId)
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [selectedFurnitureId, handleCloneFurniture])

  function checkFurnitureCollision(
    furniture1: { position: [number, number, number]; dimensions: { width: number; height: number; depth: number } },
    furniture2: { position: [number, number, number]; dimensions: { width: number; height: number; depth: number } },
    tolerance = 0.1, // Larger tolerance for better separation
  ): boolean {
    const [x1, y1, z1] = furniture1.position
    const [x2, y2, z2] = furniture2.position

    // Convert dimensions from cm to meters and get half dimensions for bounding box
    const halfWidth1 = furniture1.dimensions.width / 100 / 2
    const halfDepth1 = furniture1.dimensions.depth / 100 / 2
    const halfWidth2 = furniture2.dimensions.width / 100 / 2
    const halfDepth2 = furniture2.dimensions.depth / 100 / 2

    // Calculate bounding box edges
    const left1 = x1 - halfWidth1 - tolerance
    const right1 = x1 + halfWidth1 + tolerance
    const front1 = z1 - halfDepth1 - tolerance
    const back1 = z1 + halfDepth1 + tolerance

    const left2 = x2 - halfWidth2
    const right2 = x2 + halfWidth2
    const front2 = z2 - halfDepth2
    const back2 = z2 + halfDepth2

    // Check if bounding boxes overlap
    const xOverlap = !(right1 < left2 || right2 < left1)
    const zOverlap = !(back1 < front2 || back2 < front1)

    const hasCollision = xOverlap && zOverlap

    if (hasCollision) {
      console.log(`🔍 Collision detected:`)
      console.log(
        `   Furniture 1: [${x1.toFixed(2)}, ${z1.toFixed(2)}] size: ${(halfWidth1 * 2).toFixed(2)}x${(halfDepth1 * 2).toFixed(2)}m`,
      )
      console.log(
        `   Furniture 2: [${x2.toFixed(2)}, ${z2.toFixed(2)}] size: ${(halfWidth2 * 2).toFixed(2)}x${(halfDepth2 * 2).toFixed(2)}m`,
      )
    }

    return hasCollision
  }

  function findSnapPosition(
    movingFurniture: {
      id: string
      position: [number, number, number]
      dimensions: { width: number; height: number; depth: number }
    },
    allFurniture: Array<{
      id: string
      position: [number, number, number]
      dimensions: { width: number; height: number; depth: number }
    }>,
    snapDistance = 0.15, // Increased snap distance for easier snapping
  ): [number, number, number] {
    const [x, y, z] = movingFurniture.position
    let snapX = x
    let snapZ = z

    // Convert dimensions from cm to meters
    const movingW = movingFurniture.dimensions.width / 100 / 2 // Half width
    const movingD = movingFurniture.dimensions.depth / 100 / 2 // Half depth

    // Back wall alignment - prioritize this first
    const backWallZ = -2
    const movingBackEdge = z - movingD
    if (Math.abs(movingBackEdge - backWallZ) < snapDistance) {
      snapZ = backWallZ + movingD
      console.log("🎯 Snapped to back wall")
    }

    // Check for snapping with other furniture
    for (const furniture of allFurniture) {
      if (furniture.id === movingFurniture.id) continue

      const [fx, fy, fz] = furniture.position
      const fw = furniture.dimensions.width / 100 / 2 // Half width
      const fd = furniture.dimensions.depth / 100 / 2 // Half depth

      // Side-to-side snapping (left-right alignment)
      const rightEdge = fx + fw
      const leftEdge = fx - fw
      const movingLeft = x - movingW
      const movingRight = x + movingW

      // Snap to right side of existing furniture
      if (Math.abs(movingLeft - rightEdge) < snapDistance) {
        snapX = rightEdge + movingW
        console.log("🎯 Snapped to right side of furniture")
      }
      // Snap to left side of existing furniture
      else if (Math.abs(movingRight - leftEdge) < snapDistance) {
        snapX = leftEdge - movingW
        console.log("🎯 Snapped to left side of furniture")
      }

      // Back-to-back alignment (depth alignment)
      const frontEdge = fz + fd
      const backEdge = fz - fd
      const movingFront = z + movingD
      const movingBack = z - movingD

      // Prioritize back edge alignment
      if (Math.abs(movingBack - backEdge) < snapDistance) {
        snapZ = backEdge + movingD
        console.log("🎯 Snapped back edges together")
      }
      // Also allow front edge alignment
      else if (Math.abs(movingFront - frontEdge) < snapDistance) {
        snapZ = frontEdge - movingD
        console.log("🎯 Snapped front edges together")
      }
      // Snap moving furniture's back to existing furniture's front
      else if (Math.abs(movingBack - frontEdge) < snapDistance) {
        snapZ = frontEdge + movingD
        console.log("🎯 Snapped back to front edge")
      }
      // Snap moving furniture's front to existing furniture's back
      else if (Math.abs(movingFront - backEdge) < snapDistance) {
        snapZ = backEdge - movingD
        console.log("🎯 Snapped front to back edge")
      }
    }

    return [snapX, y, snapZ]
  }

  function validateFurniturePosition(
    furnitureId: string,
    newPosition: [number, number, number],
    allFurniture: Array<{
      id: string
      position: [number, number, number]
      dimensions: { width: number; height: number; depth: number }
    }>,
  ): [number, number, number] {
    const movingFurniture = allFurniture.find((f) => f.id === furnitureId)
    if (!movingFurniture) return newPosition

    const testFurniture = { ...movingFurniture, position: newPosition }

    for (const furniture of allFurniture) {
      if (furniture.id === furnitureId) continue

      if (checkFurnitureCollision(testFurniture, furniture)) {
        console.log("🚫 Collision detected, keeping previous position")
        return movingFurniture.position
      }
    }

    return findSnapPosition(testFurniture, allFurniture)
  }

  const findSafePositionForNewFurniture = (
    preferredPosition: [number, number, number],
    dimensions: { width: number; height: number; depth: number },
  ): [number, number, number] => {
    const width = dimensions.width / 100 // Convert cm to meters
    const depth = dimensions.depth / 100 // Convert cm to meters
    const minGap = 0.15 // 15cm minimum gap

    // Test the preferred position first
    const testFurniture = { position: preferredPosition, dimensions }
    let hasCollision = false

    for (const existingFurniture of roomFurniture) {
      if (
        checkFurnitureCollision(testFurniture, {
          position: existingFurniture.position,
          dimensions: existingFurniture.dimensions || { width: 80, height: 180, depth: 60 },
        })
      ) {
        hasCollision = true
        break
      }
    }

    if (!hasCollision) {
      console.log("✅ Preferred position is safe:", preferredPosition)
      return preferredPosition
    }

    // If preferred position has collision, try alternative positions
    const alternatives = [
      // Try positions around the preferred location
      [preferredPosition[0] + width + minGap, preferredPosition[1], preferredPosition[2]],
      [preferredPosition[0] - width - minGap, preferredPosition[1], preferredPosition[2]],
      [preferredPosition[0], preferredPosition[1], preferredPosition[2] + depth + minGap],
      [preferredPosition[0], preferredPosition[1], preferredPosition[2] - depth - minGap],
      // Try corners of the room
      [-2, 0, -2], // Back left corner
      [2, 0, -2], // Back right corner
      [-2, 0, 2], // Front left corner
      [2, 0, 2], // Front right corner
      [0, 0, 0], // Center
    ]

    for (const altPosition of alternatives) {
      const testAltFurniture = { position: altPosition as [number, number, number], dimensions }
      let altHasCollision = false

      for (const existingFurniture of roomFurniture) {
        if (
          checkFurnitureCollision(testAltFurniture, {
            position: existingFurniture.position,
            dimensions: existingFurniture.dimensions || { width: 80, height: 180, depth: 60 },
          })
        ) {
          altHasCollision = true
          break
        }
      }

      if (!altHasCollision) {
        console.log("✅ Found safe alternative position:", altPosition)
        return altPosition as [number, number, number]
      }
    }

    // Final fallback - place at edge of room
    console.log("🚨 Using fallback position at room edge")
    return [-2.2, 0, -2.2]
  }

  const validateFurnitureResize = (
    furnitureId: string,
    newDimensions: { width: number; height: number; depth: number },
  ): boolean => {
    const furniture = roomFurniture.find((f) => f.id === furnitureId)
    if (!furniture) return false

    const testFurniture = {
      position: furniture.position,
      dimensions: newDimensions,
    }

    // Check collision with all other furniture
    for (const otherFurniture of roomFurniture) {
      if (otherFurniture.id === furnitureId) continue

      if (
        checkFurnitureCollision(testFurniture, {
          position: otherFurniture.position,
          dimensions: otherFurniture.dimensions || { width: 80, height: 180, depth: 60 },
        })
      ) {
        console.log("🚫 Resize would cause collision, preventing resize")
        return false
      }
    }

    return true
  }

  // Show WebGL error if not supported
  if (!webglSupported) {
    return <WebGLErrorFallback />
  }

  // Check for rapid context switching which could cause issues
  if (hasRapidContextSwitching()) {
    console.warn('[v0] Rapid WebGL context switching detected, showing warning')
    return (
      <div className="w-full h-full flex items-center justify-center bg-yellow-50 rounded-lg">
        <div className="text-center p-6">
          <div className="text-4xl mb-4">⚠️</div>
          <h3 className="text-lg font-semibold text-yellow-800 mb-2">Too Many 3D Views</h3>
          <p className="text-sm text-yellow-700 mb-4">
            Multiple 3D views are being opened rapidly. Please wait a moment before opening another view.
          </p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700"
          >
            Refresh Page
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={canvasRef}
      className={cn(
        "absolute inset-0 w-full h-full rounded-lg overflow-hidden furniture-canvas-drop-zone",
        isOver ? "bg-blue-50 border-2 border-blue-400 border-dashed" : "bg-gray-50",
      )}
      tabIndex={0}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <ErrorBoundary fallback={<WebGLErrorFallback />}>
        <Suspense fallback={<CanvasLoader />}>
          <Canvas
            key="furniture-canvas-main"
            shadows
            camera={{ position: [5, 5, 5], fov: 50 }}
            gl={{
              antialias: true,
              alpha: false,
              powerPreference: "default",
              failIfMajorPerformanceCaveat: false,
              stencil: false,
              depth: true
            }}
            onCreated={({ camera, gl, scene }) => {
              cameraRef.current = camera

              // Store references for cleanup
              glRef.current = gl
              sceneRef.current = scene

              console.log('[v0] WebGL context created successfully')

              // Register with WebGL context manager
              const canvas = gl.domElement
              const success = registerContext(canvas, gl.getContext())
              
              if (!success) {
                console.warn('[v0] Failed to register WebGL context - another context may be active')
              }

              // Handle WebGL context loss
              const handleContextLost = (event: Event) => {
                console.warn('[v0] WebGL context lost, attempting recovery...')
                event.preventDefault()
                unregisterContext(canvas)
              }

              const handleContextRestored = () => {
                console.log('[v0] WebGL context restored')
                registerContext(canvas, gl.getContext())
              }

              canvas.addEventListener('webglcontextlost', handleContextLost)
              canvas.addEventListener('webglcontextrestored', handleContextRestored)

              // Cleanup function
              return () => {
                console.log('[v0] Cleaning up WebGL context')
                canvas.removeEventListener('webglcontextlost', handleContextLost)
                canvas.removeEventListener('webglcontextrestored', handleContextRestored)
                unregisterContext(canvas)
              }
            }}
            onError={(error) => {
              console.error('[v0] Canvas creation error:', error)
            }}
          >
            {/* Lighting */}
            <ambientLight intensity={0.6} />
            <directionalLight
              position={[10, 10, 5]}
              intensity={1.0}
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
              shadow-camera-far={50}
              shadow-camera-left={-10}
              shadow-camera-right={10}
              shadow-camera-top={10}
              shadow-camera-bottom={-10}
            />

            {/* Environment */}
            <Environment preset="apartment" />

            {/* Room Walls */}
            <RoomWalls showWalls={showWalls} />

            {/* Grid */}
            {showGrid && !showWalls && (
              <group position={[0, 0, 0]}>
                <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                  <planeGeometry args={[20, 20]} />
                  <meshStandardMaterial color="#8B4513" roughness={0.8} metalness={0.1} />
                </mesh>
              </group>
            )}

            {/* Invisible ground plane for click detection */}
            <mesh
              name="ground-plane"
              position={[0, -0.01, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              visible={false}
              onClick={handleCanvasClick}
            >
              <planeGeometry args={[20, 20]} />
              <meshBasicMaterial transparent opacity={0} />
            </mesh>

            {/* Render all furniture pieces */}
            {roomFurniture.map((item) => {
              const isSelected = selectedFurnitureId === item.id
              const itemCustomDividers = item.configuration?.customDividers || []

              console.log(`🎨 Rendering furniture ${item.id} with custom dividers:`, itemCustomDividers)
              console.log(`🎨 Custom texture for furniture ${item.id}:`, isSelected ? customTexture : item.configuration?.colorConfig?.customTexture)
              console.log(`🎨 Component textures for furniture ${item.id}:`, {
                body: isSelected ? colorConfig?.bodyCustomTexture : item.configuration?.colorConfig?.bodyCustomTexture,
                front: isSelected ? colorConfig?.frontCustomTexture : item.configuration?.colorConfig?.frontCustomTexture,
                back: isSelected ? colorConfig?.backCustomTexture : item.configuration?.colorConfig?.backCustomTexture
              })

              return (
                <group key={item.id} position={item.position} rotation={item.rotation || [0, 0, 0]}>
                  <DetailedFurnitureModel
                    type={item.type}
                    dimensions={item.dimensions || { width: 80, height: 180, depth: 30 }}
                    position={[0, 0, 0]} // Position relative to group
                    materialColor={item.configuration?.materialColor || "#FFFFFF"}
                    colorConfig={isSelected ? colorConfig : item.configuration?.colorConfig}
                    customTexture={isSelected ? customTexture : item.configuration?.colorConfig?.customTexture}
                    baseConfig={item.configuration?.baseConfig}
                    bevelConfig={isSelected ? bevelConfig : item.configuration?.bevelConfig}
                    isSelected={isSelected}
                    shelfCount={item.configuration?.shelfCount || 0}
                    columnCount={item.configuration?.columnCount || 0}
                    customDividers={itemCustomDividers}
                    onPanelClick={(event) => handleFurnitureClick(item.id, event)}
                    onShelfClick={(event) => handleFurnitureClick(item.id, event)}
                    onDividerClick={(event) => handleFurnitureClick(item.id, event)}
                    onPanelMouseDown={(event) => handleFurnitureMouseDown(item.id, item.position, event)}
                    onShelfMouseDown={(event) => handleFurnitureMouseDown(item.id, item.position, event)}
                    onDividerMouseDown={(event) => handleFurnitureMouseDown(item.id, item.position, event)}
                  />

                  {isSelected && !dragState.isDragging && (
                    <>
                      <Html
                        position={[0, (item.dimensions?.height || 180) / 100 + 0.6, 0]}
                        distanceFactor={8}
                        occlude={false}
                        zIndexRange={[100, 0]}
                      >
                        <div className="flex items-center gap-2 bg-black/20 backdrop-blur-sm rounded-full px-2 py-1">
                          {/* Duplicate Button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleCloneFurniture(item.id)
                            }}
                            className="bg-green-500 hover:bg-green-600 text-white p-1.5 rounded-full shadow-lg border border-white/50 transition-all duration-200 hover:scale-110 flex items-center justify-center"
                            style={{
                              pointerEvents: "auto",
                              zIndex: 1000,
                              position: "relative",
                            }}
                            title="Duplicate"
                          >
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                            >
                              <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                              <path d="M4 16c-1.1 0-2-.9-2 2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                            </svg>
                          </button>

                          {/* Remove Button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              removeFurniture(item.id)
                            }}
                            className="bg-red-500 hover:bg-red-600 text-white p-1.5 rounded-full shadow-lg border border-white/50 transition-all duration-200 hover:scale-110 flex items-center justify-center"
                            style={{
                              pointerEvents: "auto",
                              zIndex: 1000,
                              position: "relative",
                            }}
                            title="Remove"
                          >
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                            >
                              <path d="M18 6 6 18" />
                              <path d="m6 6 12 12" />
                            </svg>
                          </button>

                          {/* Rotate Left (Counter-clockwise) */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              const currentRotation = item.rotation || [0, 0, 0]
                              const newRotation: [number, number, number] = [
                                currentRotation[0],
                                currentRotation[1] - Math.PI / 4, // Subtract 45 degrees
                                currentRotation[2],
                              ]
                              console.log(
                                "Rotating furniture left:",
                                item.id,
                                "from",
                                currentRotation,
                                "to",
                                newRotation,
                              )
                              handleRotationUpdate(item.id, newRotation)
                            }}
                            className="bg-blue-500 hover:bg-blue-600 text-white p-1.5 rounded-full shadow-lg border border-white/50 transition-all duration-200 hover:scale-110 flex items-center justify-center"
                            style={{
                              pointerEvents: "auto",
                              zIndex: 1000,
                              position: "relative",
                            }}
                            title="Rotate Left 45°"
                          >
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              style={{ transform: "scaleX(-1)" }}
                            >
                              <path d="M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9c2.39 0 4.68.94 6.36 2.64L21 3" />
                              <path d="M21 3v6h-6" />
                            </svg>
                          </button>

                          {/* Rotate Right (Clockwise) */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              const currentRotation = item.rotation || [0, 0, 0]
                              const newRotation: [number, number, number] = [
                                currentRotation[0],
                                currentRotation[1] + Math.PI / 4, // Add 45 degrees
                                currentRotation[2],
                              ]
                              console.log(
                                "Rotating furniture right:",
                                item.id,
                                "from",
                                currentRotation,
                                "to",
                                newRotation,
                              )
                              handleRotationUpdate(item.id, newRotation)
                            }}
                            className="bg-blue-500 hover:bg-blue-600 text-white p-1.5 rounded-full shadow-lg border border-white/50 transition-all duration-200 hover:scale-110 flex items-center justify-center"
                            style={{
                              pointerEvents: "auto",
                              zIndex: 1000,
                              position: "relative",
                            }}
                            title="Rotate Right 45°"
                          >
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                            >
                              <path d="M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9c2.39 0 4.68.94 6.36 2.64L21 3" />
                              <path d="M21 3v6h-6" />
                            </svg>
                          </button>
                        </div>
                      </Html>
                    </>
                  )}
                </group>
              )
            })}

            {/* Camera Controls - Disabled during furniture dragging */}
            <OrbitControls
              ref={orbitControlsRef}
              enablePan={true}
              enableZoom={true}
              enableRotate={true}
              enabled={!isDraggingFurniture}
              minDistance={2}
              maxDistance={20}
              minPolarAngle={0}
              maxPolarAngle={Math.PI / 2}
            />
          </Canvas>
        </Suspense>
      </ErrorBoundary>

      {/* Drop zone indicator */}
      {isOver && (
        <div className="absolute inset-0 flex items-center justify-center bg-blue-100/50 backdrop-blur-sm">
          <div className="bg-white p-6 rounded-lg shadow-lg border-2 border-blue-400 border-dashed">
            <p className="text-lg font-medium text-blue-600">Drop furniture here to place it in the scene</p>
          </div>
        </div>
      )}

      {/* Debug info */}
      <div className="absolute top-4 left-4 bg-black/75 text-white px-3 py-1 rounded text-sm">
        Furniture: {roomFurniture.length} | Selected: {selectedFurnitureId || "none"}
      </div>
      
      {/* Camera control hint for back panel */}
      {selectedFurnitureId && (
        <div className="absolute top-4 right-4 bg-blue-600/90 text-white px-3 py-2 rounded text-sm">
          <div className="flex items-center gap-2">
            <span>💡</span>
            <span>Drag to rotate • Scroll to zoom • Right-click to pan</span>
          </div>
        </div>
      )}
    </div>
  )
}
