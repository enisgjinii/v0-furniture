"use client"

import React from "react"
import { useRef, useState, Component, useCallback, useEffect, useMemo } from "react"
import { useFurnitureStore } from "@/store/furniture-store"
import { Suspense } from "react"
import { cn } from "@/lib/utils"
import { Canvas, useThree } from "@react-three/fiber"
import { Line, OrbitControls, Environment, Html, useGLTF } from "@react-three/drei"
import { Hardware3DComponent } from "@/components/furniture-parts/Hardware3DComponent"
import { useMaterialTexture } from "@/utils/material-texture-loader"
import * as THREE from "three"
import type { BevelConfig } from "@/types/furniture-types"
import type { BaseConfig } from "@/components/furniture-tabs/base-tab"

// Default rotations: vertical handles (rotated 90° on X axis to point upward)
const DEFAULT_DOOR_HANDLE_ROTATION: [number, number, number] = [Math.PI / 2, Math.PI / 2, 0]
const DEFAULT_DRAWER_HANDLE_ROTATION: [number, number, number] = [Math.PI / 2, Math.PI / 2, 0]
const HANDLE_ROTATION_STEP = Math.PI / 12 // 15° increments give fine control

// Handle position ratios based on position setting
const HANDLE_POSITION_RATIOS = {
  top: 0.85,
  center: 0.5,
  bottom: 0.15,
} as const

const wrapToPiRange = (angle: number) => {
  const twoPi = Math.PI * 2
  return ((((angle + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI
}

const radiansToDegrees = (value: number) => value * (180 / Math.PI)

function createSlopedDoorGeometry(
  leafWidth: number,
  doorThickness: number,
  bottomY: number,
  topLeftY: number,
  topRightY: number,
  handlePositionRatio = 0.5,
) {
  const geometry = new THREE.BufferGeometry()

  const minY = Math.min(bottomY, topLeftY, topRightY)
  const maxY = Math.max(bottomY, topLeftY, topRightY)
  const centerY = (minY + maxY) / 2

  const bottom = bottomY - centerY
  const topLeft = topLeftY - centerY
  const topRight = topRightY - centerY

  const positions = new Float32Array([
    -leafWidth / 2,
    topLeft,
    doorThickness / 2,
    leafWidth / 2,
    topRight,
    doorThickness / 2,
    leafWidth / 2,
    bottom,
    doorThickness / 2,
    -leafWidth / 2,
    bottom,
    doorThickness / 2,
    -leafWidth / 2,
    topLeft,
    -doorThickness / 2,
    leafWidth / 2,
    topRight,
    -doorThickness / 2,
    leafWidth / 2,
    bottom,
    -doorThickness / 2,
    -leafWidth / 2,
    bottom,
    -doorThickness / 2,
  ])

  const indices = [
    0,
    1,
    2,
    0,
    2,
    3, // front face
    4,
    6,
    5,
    4,
    7,
    6, // back face
    4,
    5,
    1,
    4,
    1,
    0, // top face
    3,
    2,
    6,
    3,
    6,
    7, // bottom face
    4,
    0,
    3,
    4,
    3,
    7, // left face
    1,
    5,
    6,
    1,
    6,
    2, // right face
  ]

  const uvs = new Float32Array([0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0])

  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()

  const handleReferenceTop = Math.max(topLeftY, topRightY)
  const handleWorldY = bottomY + (handleReferenceTop - bottomY) * handlePositionRatio
  const handleY = handleWorldY - centerY

  return { geometry, handleY, centerY }
}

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
  baseConfig?: BaseConfig
  bevelConfig?: BevelConfig
  doorsOpen?: boolean
  doorConfig?: {
    hasDoors: boolean
    type: string
    material?: string
    color?: string
    handleType?: string
    handleColor?: string
    handleRotation?: [number, number, number]
    softClose?: boolean
  }
  drawerConfig?: {
    hasDrawers: boolean
    count: number
    material?: string
    color?: string
    handleType?: string
    handleColor?: string
    handleRotation?: [number, number, number]
    softClose?: boolean
    fullExtension?: boolean
  }
  showFasteners?: boolean
  showWalls?: boolean
  showDoors?: boolean
  customDividers?: Array<{
    id: string
    type: "horizontal" | "vertical"
    position: number
    compartmentId: string
  }>
  floorTexture?: string
  wallColor?: string
  wallTexture?: string
  onSelectionChange?: (furnitureId: string | null) => void
  onToggleDoors?: () => void
}

interface CompartmentInteriorConfig {
  id: string
  type: "empty" | "shelves" | "drawers" | "hanging-rod" | "shoe-rack" | "pull-out-basket"
  shelfCount?: number
  drawerCount?: number
  rodHeight?: number
  hasLighting?: boolean
}

const DEFAULT_INTERIOR_SHELF_COUNT = 2
const DEFAULT_INTERIOR_DRAWER_COUNT = 3
const DEFAULT_INTERIOR_ROD_HEIGHT = 170

const clampValue = (value: number, min: number, max: number) => {
  return Math.min(Math.max(value, min), max)
}

const normalizeCompartmentConfig = (config: CompartmentInteriorConfig): CompartmentInteriorConfig => {
  const normalizedType = config?.type ?? "empty"
  const base: CompartmentInteriorConfig = {
    id: config.id,
    type: normalizedType,
    hasLighting: Boolean(config.hasLighting),
  }

  if (normalizedType === "shelves") {
    base.shelfCount = clampValue(
      Number.isFinite(config.shelfCount) ? Math.round(config.shelfCount as number) : DEFAULT_INTERIOR_SHELF_COUNT,
      1,
      6,
    )
  } else if (normalizedType === "drawers") {
    base.drawerCount = clampValue(
      Number.isFinite(config.drawerCount) ? Math.round(config.drawerCount as number) : DEFAULT_INTERIOR_DRAWER_COUNT,
      1,
      8,
    )
  } else if (normalizedType === "hanging-rod") {
    base.rodHeight = clampValue(
      Number.isFinite(config.rodHeight) ? Math.round(config.rodHeight as number) : DEFAULT_INTERIOR_ROD_HEIGHT,
      100,
      200,
    )
  }

  return base
}

interface DoorAssembly {
  key: string
  hingePosition: [number, number, number]
  rotation: [number, number, number]
  meshPosition: [number, number, number]
  geometry: THREE.BufferGeometry
  handleKey: string
  handlePosition: [number, number, number]
  handleRotationOffsetY: number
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

// FloorPlane Component for the grid floor - ALWAYS shows laminate texture
function FloorPlane({ textureUrl }: { textureUrl?: string }) {
  const { gl } = useThree()

  // Create fallback texture immediately (synchronously)
  const fallbackTexture = React.useMemo(() => {
    const canvas = document.createElement("canvas")
    canvas.width = 1024
    canvas.height = 1024
    const ctx = canvas.getContext("2d")

    if (ctx) {
      // Create realistic wood laminate pattern
      ctx.fillStyle = "#D4B896" // Warm wood color
      ctx.fillRect(0, 0, 1024, 1024)

      // Add wood grain lines (horizontal planks)
      ctx.strokeStyle = "#C4A876"
      ctx.lineWidth = 2
      for (let i = 0; i < 1024; i += 128) {
        ctx.beginPath()
        ctx.moveTo(0, i)
        ctx.lineTo(1024, i)
        ctx.stroke()
      }

      // Add vertical wood grain
      ctx.strokeStyle = "#B89866"
      ctx.lineWidth = 1
      for (let i = 0; i < 20; i++) {
        const x = Math.random() * 1024
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x + Math.random() * 30 - 15, 1024)
        ctx.stroke()
      }

      // Add plank separations
      ctx.strokeStyle = "#A88856"
      ctx.lineWidth = 3
      for (let i = 0; i < 1024; i += 256) {
        ctx.beginPath()
        ctx.moveTo(i, 0)
        ctx.lineTo(i, 1024)
        ctx.stroke()
      }

      const texture = new THREE.CanvasTexture(canvas)
      texture.wrapS = THREE.RepeatWrapping
      texture.wrapT = THREE.RepeatWrapping
      texture.repeat.set(20, 20)
      texture.needsUpdate = true
      return texture
    }
    return null
  }, [])

  const [floorTexture, setFloorTexture] = React.useState<THREE.Texture | null>(fallbackTexture)

  const maxSupportedAnisotropy = React.useMemo(() => {
    try {
      if (gl?.capabilities && typeof gl.capabilities.getMaxAnisotropy === "function") {
        return gl.capabilities.getMaxAnisotropy()
      }
    } catch (error) {
      console.warn("[v0] Unable to determine anisotropy support:", error)
    }
    return 16
  }, [gl])

  React.useEffect(() => {
    // Try to load the image texture (will replace fallback if successful)
    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin("anonymous")

    const floorImageUrl =
      textureUrl && textureUrl.trim() !== ""
        ? textureUrl
        : "https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/builder/laminate_floor.jpg"

    console.log("[v0] 🎨 Laminate floor: Loading texture:", floorImageUrl)

    let disposed = false

    loader.load(
      floorImageUrl,
      (loadedTexture) => {
        if (disposed) {
          loadedTexture.dispose()
          return
        }

        loadedTexture.wrapS = THREE.RepeatWrapping
        loadedTexture.wrapT = THREE.RepeatWrapping
        loadedTexture.repeat.set(20, 20)
        loadedTexture.needsUpdate = true

        if ("colorSpace" in loadedTexture && (THREE as any).SRGBColorSpace) {
          ; (loadedTexture as any).colorSpace = (THREE as any).SRGBColorSpace
        }

        const anisotropyTarget = Math.max(1, Math.min(maxSupportedAnisotropy ?? 16, 16))
        loadedTexture.anisotropy = anisotropyTarget

        setFloorTexture((prevTexture) => {
          // Dispose of previous texture if it's not the fallback
          if (prevTexture && prevTexture !== fallbackTexture) {
            prevTexture.dispose()
          }
          return loadedTexture
        })
        console.log("[v0] ✅ Laminate floor: Image texture loaded successfully!")
      },
      undefined,
      (error) => {
        console.warn("[v0] ⚠️ Laminate floor: Image failed to load, using fallback texture:", error)
        if (!disposed) {
          setFloorTexture(fallbackTexture)
        }
      },
    )

    return () => {
      disposed = true
    }
  }, [maxSupportedAnisotropy, fallbackTexture, textureUrl])

  return (
    <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[20, 20]} />
      <meshStandardMaterial map={floorTexture} color="#ffffff" roughness={0.6} metalness={0.0} needsUpdate={true} />
    </mesh>
  )
}

// Room Walls Component - ALWAYS shows laminate floor
function RoomWalls({
  showWalls,
  floorTextureUrl,
  wallColor,
  wallTextureUrl,
}: { showWalls: boolean; floorTextureUrl?: string; wallColor?: string; wallTextureUrl?: string }) {
  const wallHeight = 3
  const roomSize = 5

  // Create fallback texture immediately (synchronously)
  const fallbackTexture = React.useMemo(() => {
    const canvas = document.createElement("canvas")
    canvas.width = 1024
    canvas.height = 1024
    const ctx = canvas.getContext("2d")

    if (ctx) {
      // Create realistic wood laminate pattern
      ctx.fillStyle = "#D4B896"
      ctx.fillRect(0, 0, 1024, 1024)

      // Add wood grain lines
      ctx.strokeStyle = "#C4A876"
      ctx.lineWidth = 2
      for (let i = 0; i < 1024; i += 128) {
        ctx.beginPath()
        ctx.moveTo(0, i)
        ctx.lineTo(1024, i)
        ctx.stroke()
      }

      // Add vertical wood grain
      ctx.strokeStyle = "#B89866"
      ctx.lineWidth = 1
      for (let i = 0; i < 20; i++) {
        const x = Math.random() * 1024
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x + Math.random() * 30 - 15, 1024)
        ctx.stroke()
      }

      // Add plank separations
      ctx.strokeStyle = "#A88856"
      ctx.lineWidth = 3
      for (let i = 0; i < 1024; i += 256) {
        ctx.beginPath()
        ctx.moveTo(i, 0)
        ctx.lineTo(i, 1024)
        ctx.stroke()
      }

      const texture = new THREE.CanvasTexture(canvas)
      texture.wrapS = THREE.RepeatWrapping
      texture.wrapT = THREE.RepeatWrapping
      texture.repeat.set(10, 10) // Adjusted for room size (10m x 10m room)
      texture.needsUpdate = true
      return texture
    }
    return null
  }, [])

  const [floorTexture, setFloorTexture] = React.useState<THREE.Texture | null>(fallbackTexture)
  const [wallTexture, setWallTexture] = React.useState<THREE.Texture | null>(null)

  // Load wall texture if provided
  React.useEffect(() => {
    if (!wallTextureUrl || wallTextureUrl.trim() === "") {
      setWallTexture((prevTexture) => {
        if (prevTexture) {
          prevTexture.dispose()
        }
        return null
      })
      return
    }

    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin("anonymous")

    console.log("[v0] 🎨 Loading wall texture:", wallTextureUrl)

    let disposed = false

    loader.load(
      wallTextureUrl,
      (loadedTexture) => {
        if (disposed) {
          loadedTexture.dispose()
          return
        }

        loadedTexture.wrapS = THREE.RepeatWrapping
        loadedTexture.wrapT = THREE.RepeatWrapping
        loadedTexture.repeat.set(4, 2) // Adjusted for wall size
        loadedTexture.needsUpdate = true

        if ("colorSpace" in loadedTexture && (THREE as any).SRGBColorSpace) {
          ; (loadedTexture as any).colorSpace = (THREE as any).SRGBColorSpace
        }

        loadedTexture.anisotropy = 16

        setWallTexture((prevTexture) => {
          if (prevTexture) {
            prevTexture.dispose()
          }
          return loadedTexture
        })
        console.log("[v0] ✅ Wall texture loaded successfully!")
      },
      undefined,
      (error) => {
        console.warn("[v0] ⚠️ Wall texture failed to load:", error)
        if (!disposed) {
          setWallTexture((prevTexture) => {
            if (prevTexture) {
              prevTexture.dispose()
            }
            return null
          })
        }
      },
    )

    return () => {
      disposed = true
    }
  }, [wallTextureUrl])

  React.useEffect(() => {
    // Try to load the image texture (will replace fallback if successful)
    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin("anonymous")

    const floorImageUrl =
      floorTextureUrl && floorTextureUrl.trim() !== ""
        ? floorTextureUrl
        : "https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/builder/laminate_floor.jpg"

    console.log("[v0] 🎨 Room floor: Loading texture:", floorImageUrl)

    let disposed = false

    loader.load(
      floorImageUrl,
      (loadedTexture) => {
        if (disposed) {
          loadedTexture.dispose()
          return
        }

        loadedTexture.wrapS = THREE.RepeatWrapping
        loadedTexture.wrapT = THREE.RepeatWrapping
        loadedTexture.repeat.set(10, 10) // Adjusted for room size (10m x 10m room)
        loadedTexture.needsUpdate = true

        if ("colorSpace" in loadedTexture && (THREE as any).SRGBColorSpace) {
          ; (loadedTexture as any).colorSpace = (THREE as any).SRGBColorSpace
        }

        loadedTexture.anisotropy = 16

        setFloorTexture((prevTexture) => {
          // Dispose of previous texture if it's not the fallback
          if (prevTexture && prevTexture !== fallbackTexture) {
            prevTexture.dispose()
          }
          return loadedTexture
        })
        console.log("[v0] ✅ Room floor: Image texture loaded successfully!")
      },
      undefined,
      (error) => {
        console.warn("[v0] ⚠️ Room floor: Image failed to load, using fallback texture:", error)
        if (!disposed) {
          setFloorTexture(fallbackTexture)
        }
      },
    )

    return () => {
      disposed = true
    }
  }, [fallbackTexture, floorTextureUrl])

  if (!showWalls) return null

  return (
    <group>
      {/* Floor with laminate texture */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[roomSize * 2, roomSize * 2]} />
        <meshStandardMaterial map={floorTexture} color="#ffffff" roughness={0.6} metalness={0.0} needsUpdate={true} />
      </mesh>

      {/* Back Wall */}
      <mesh position={[0, wallHeight / 2, -roomSize]} receiveShadow>
        <planeGeometry args={[roomSize * 2, wallHeight]} />
        <meshStandardMaterial map={wallTexture} color={wallTexture ? "#ffffff" : wallColor || "#e8e8e8"} side={2} />
      </mesh>

      {/* Left Wall */}
      <mesh position={[-roomSize, wallHeight / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[roomSize * 2, wallHeight]} />
        <meshStandardMaterial map={wallTexture} color={wallTexture ? "#ffffff" : wallColor || "#e8e8e8"} side={2} />
      </mesh>

      {/* Right Wall */}
      <mesh position={[roomSize, wallHeight / 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[roomSize * 2, wallHeight]} />
        <meshStandardMaterial map={wallTexture} color={wallTexture ? "#ffffff" : wallColor || "#e8e8e8"} side={2} />
      </mesh>

      {/* Front Wall (partial, with opening) */}
      <mesh position={[0, wallHeight / 2, roomSize]} rotation={[0, Math.PI, 0]} receiveShadow>
        <planeGeometry args={[roomSize * 2, wallHeight]} />
        <meshStandardMaterial
          map={wallTexture}
          color={wallTexture ? "#ffffff" : wallColor || "#e8e8e8"}
          side={2}
          transparent
          opacity={0.3}
        />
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
  bevelConfig?: BevelConfig,
) {
  // Convert to meters for 3D calculations
  const width = furnitureWidth / 100
  const height = furnitureHeight / 100
  const depth = furnitureDepth / 100
  const thickness = panelThickness

  const interiorWidth = width - thickness * 2
  const interiorHeight = height - thickness * 2
  const interiorDepth = depth - thickness

  // Calculate bevel constraints
  const getBevelConstraints = () => {
    if (!bevelConfig || bevelConfig.bevel === "without") {
      return null
    }

    const leftHeight = (bevelConfig.leftSideHeight || furnitureHeight) / 100
    const rightHeight = (bevelConfig.rightSideHeight || furnitureHeight) / 100
    const backHeight = (bevelConfig.backHeight || furnitureHeight) / 100

    if (bevelConfig.bevel === "left") {
      return {
        type: "left" as const,
        bevelStartY: -height / 2 + leftHeight,
        bevelWidth: width * 0.15,
      }
    } else if (bevelConfig.bevel === "right") {
      return {
        type: "right" as const,
        bevelStartY: -height / 2 + rightHeight,
        bevelStartX: width / 2 - width * 0.15,
      }
    } else if (bevelConfig.bevel === "back") {
      return {
        type: "back" as const,
        bevelStartY: -height / 2 + backHeight,
        bevelDepth: width * 0.1,
      }
    }

    return null
  }

  const bevelConstraints = getBevelConstraints()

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

  // Apply bevel constraints to final bounds
  if (bevelConstraints) {
    if (bevelConstraints.type === "left") {
      const { bevelStartY, bevelWidth } = bevelConstraints
      const bevelLeft = -width / 2 + thickness
      const bevelRight = bevelLeft + bevelWidth

      // Check if compartment intersects with bevel area
      if (bounds.x < bevelRight && bounds.y < bevelStartY) {
        // Compartment overlaps with bevel area
        if (bounds.x + bounds.width <= bevelRight) {
          // Fully in bevel zone horizontally - adjust vertically
          const overlapHeight = bevelStartY - bounds.y
          bounds.y = bevelStartY
          bounds.height = Math.max(0, bounds.height - overlapHeight)
          bounds.centerY = bounds.y + bounds.height / 2
        } else if (bounds.x < bevelRight) {
          // Partially overlaps - adjust horizontally
          const overlapWidth = bevelRight - bounds.x
          bounds.x = bevelRight
          bounds.width = Math.max(0, bounds.width - overlapWidth)
          bounds.centerX = bounds.x + bounds.width / 2
        }
      }
    } else if (bevelConstraints.type === "right") {
      const { bevelStartY, bevelStartX } = bevelConstraints
      const bevelRight = width / 2 - thickness

      // Check if compartment intersects with bevel area
      if (bounds.x + bounds.width > bevelStartX && bounds.y < bevelStartY) {
        if (bounds.x >= bevelStartX) {
          // Fully in bevel zone - adjust vertically
          const overlapHeight = bevelStartY - bounds.y
          bounds.y = bevelStartY
          bounds.height = Math.max(0, bounds.height - overlapHeight)
          bounds.centerY = bounds.y + bounds.height / 2
        } else {
          // Partially overlaps - adjust horizontally
          const overlapWidth = bounds.x + bounds.width - bevelStartX
          bounds.width = Math.max(0, bounds.width - overlapWidth)
          bounds.centerX = bounds.x + bounds.width / 2
        }
      }
    } else if (bevelConstraints.type === "back") {
      const { bevelStartY, bevelDepth } = bevelConstraints
      const bevelStartX = width / 2 - thickness - bevelDepth

      // Check if compartment intersects with back bevel area
      if (bounds.x + bounds.width > bevelStartX && bounds.y < bevelStartY) {
        if (bounds.x >= bevelStartX) {
          // Fully in bevel zone - adjust vertically
          const overlapHeight = bevelStartY - bounds.y
          bounds.y = bevelStartY
          bounds.height = Math.max(0, bounds.height - overlapHeight)
          bounds.centerY = bounds.y + bounds.height / 2
        } else {
          // Partially overlaps - adjust horizontally
          const overlapWidth = bounds.x + bounds.width - bevelStartX
          bounds.width = Math.max(0, bounds.width - overlapWidth)
          bounds.centerX = bounds.x + bounds.width / 2
        }
      }
    }
  }

  return bounds
}

const MaterialTexture = React.memo(
  ({
    materialId,
    fallbackColor = "#D2B48C",
  }: {
    materialId?: string
    fallbackColor?: string
  }) => {
    const materialRef = React.useRef<THREE.MeshStandardMaterial | null>(null)
    const { gl } = useThree()

    const maxSupportedAnisotropy = React.useMemo(() => {
      try {
        if (gl?.capabilities && typeof gl.capabilities.getMaxAnisotropy === "function") {
          return gl.capabilities.getMaxAnisotropy()
        }
      } catch (error) {
        console.warn("[v0] Unable to determine anisotropy support:", error)
      }
      return 4
    }, [gl])

    const [texture, setTexture] = React.useState<THREE.Texture | null>(null)
    const [textureLoading, setTextureLoading] = React.useState(false)

    const trimmedMaterialId = materialId?.trim() || undefined
    const isColorValue = Boolean(trimmedMaterialId && /^#|^rgb/i.test(trimmedMaterialId))
    const isPlaceholderValue =
      !trimmedMaterialId || ["premium-decor", "default", "standard", "material"].includes(trimmedMaterialId)

    const shouldLoadMaterial = Boolean(trimmedMaterialId && !isColorValue && !isPlaceholderValue)

    const { materialData, loading } = useMaterialTexture(shouldLoadMaterial ? trimmedMaterialId : undefined)

    const preferredTextureUrl =
      materialData?.textureUrl && materialData.textureUrl !== "/placeholder.svg" ? materialData.textureUrl : undefined
    const fallbackTextureUrl =
      materialData?.thumbnailUrl && materialData.thumbnailUrl !== "/placeholder.svg"
        ? materialData.thumbnailUrl
        : undefined
    const textureUrlToUse = shouldLoadMaterial ? (preferredTextureUrl ?? fallbackTextureUrl) : undefined
    const textureKey = textureUrlToUse ?? trimmedMaterialId ?? "material"

    React.useEffect(() => {
      let mounted = true
      let createdTexture: THREE.Texture | null = null

      async function load() {
        console.log(`[v0] MaterialTexture debug`, {
          materialId: trimmedMaterialId,
          materialName: materialData?.name,
          preferredTextureUrl,
          fallbackTextureUrl,
          textureUrlToUse,
          shouldLoadMaterial,
          isColorValue,
        })

        if (!shouldLoadMaterial || !textureUrlToUse) {
          if (mounted) {
            setTexture(null)
            setTextureLoading(false)
          }
          return
        }

        setTextureLoading(true)
        setTexture(null)

        const loader = new THREE.TextureLoader()
        loader.setCrossOrigin("anonymous")

        loader.load(
          textureUrlToUse,
          (loadedTexture) => {
            if (!mounted) return

            loadedTexture.wrapS = THREE.RepeatWrapping
            loadedTexture.wrapT = THREE.RepeatWrapping

            const repeatX = (materialData as any)?.scaleX || 1
            const repeatY = (materialData as any)?.scaleY || 1
            loadedTexture.repeat.set(repeatX, repeatY)

            if ("colorSpace" in loadedTexture && (THREE as any).SRGBColorSpace) {
              ; (loadedTexture as any).colorSpace = (THREE as any).SRGBColorSpace
            }

            loadedTexture.flipY = false

            const anisotropyTarget = Math.max(1, Math.min(maxSupportedAnisotropy ?? 4, 8))
            loadedTexture.anisotropy = anisotropyTarget

            loadedTexture.needsUpdate = true
            loadedTexture.name = materialData?.name || textureUrlToUse

            createdTexture = loadedTexture
            setTexture(loadedTexture)
            setTextureLoading(false)

            console.log(
              `[v0] Applied texture for material ${materialData?.name || trimmedMaterialId}:`,
              textureUrlToUse,
            )
          },
          undefined,
          (error) => {
            console.error(`[v0] Failed to load texture for material ${trimmedMaterialId}:`, error)
            if (mounted) {
              setTexture(null)
              setTextureLoading(false)
            }
          },
        )
      }

      load()

      return () => {
        mounted = false
        if (createdTexture) {
          try {
            createdTexture.dispose()
          } catch {
            // ignore disposal errors
          }
        }
      }
    }, [
      fallbackTextureUrl,
      preferredTextureUrl,
      shouldLoadMaterial,
      textureUrlToUse,
      trimmedMaterialId,
      materialData,
      isColorValue,
      maxSupportedAnisotropy,
    ])

    React.useEffect(() => {
      if (!materialRef.current) {
        return
      }

      materialRef.current.needsUpdate = true
    }, [texture, textureLoading, shouldLoadMaterial])

    if (isColorValue || !shouldLoadMaterial) {
      const finalColor = isColorValue ? trimmedMaterialId : fallbackColor
      return (
        <meshStandardMaterial
          key={`${textureKey}-solid`}
          ref={materialRef}
          attach="material"
          color={finalColor}
          roughness={0.6}
          metalness={0.03}
          side={THREE.DoubleSide}
        />
      )
    }

    const materialTint = materialData?.color || fallbackColor
    const isTextureReady = Boolean(texture && !textureLoading && textureUrlToUse)

    if (!isTextureReady || textureLoading || loading) {
      return (
        <meshStandardMaterial
          key={`${textureKey}-loading`}
          ref={materialRef}
          attach="material"
          color={materialTint}
          roughness={0.6}
          metalness={0.03}
          side={THREE.DoubleSide}
        />
      )
    }

    return (
      <meshStandardMaterial
        key={`${textureKey}-textured`}
        ref={materialRef}
        attach="material"
        map={texture ?? undefined}
        color="#ffffff"
        metalness={0.05}
        roughness={0.7}
        side={THREE.DoubleSide}
      />
    )
  },
)

MaterialTexture.displayName = "MaterialTexture"

type BasePlacement = BaseConfig["placement"]

interface PreparedBaseModel {
  object: THREE.Object3D
  size: THREE.Vector3
  scene: THREE.Object3D
  scale: number
}

const LEG_COLOR_MAP: Record<string, string> = {
  black: "#1f1f1f",
  white: "#f3f3f3",
  gray: "#8a8a8a",
  chrome: "#d7d7d7",
  anthracite: "#2f3033",
  oak: "#c49a6c",
}

function resolveBaseHardwareColor(baseConfig?: BaseConfig, fallbackColor?: string): string | undefined {
  if (!baseConfig) {
    return fallbackColor
  }

  const legColor = baseConfig.legColor?.trim()
  if (legColor) {
    if (legColor.startsWith("#")) {
      return legColor
    }

    const normalized = legColor.toLowerCase()
    if (LEG_COLOR_MAP[normalized]) {
      return LEG_COLOR_MAP[normalized]
    }

    return fallbackColor
  }

  if (baseConfig.type === "legs" || baseConfig.category === "foundations") {
    return fallbackColor
  }

  return undefined
}

function prepareBaseModel(
  scene: THREE.Object3D,
  baseConfig: BaseConfig,
  colorOverride?: string,
  legColorHint?: string,
): PreparedBaseModel {
  const root = scene.clone(true)

  const baseColor = colorOverride ? new THREE.Color(colorOverride) : null
  const chromeSelected = legColorHint?.toLowerCase() === "chrome"

  root.traverse((child: any) => {
    if (child.isMesh || child.isSkinnedMesh) {
      child.castShadow = true
      child.receiveShadow = true

      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material = child.material.map((mat: any) => (typeof mat?.clone === "function" ? mat.clone() : mat))
        } else if (typeof child.material.clone === "function") {
          child.material = child.material.clone()
        }
      }

      const materials = child.material ? (Array.isArray(child.material) ? child.material : [child.material]) : []

      materials.forEach((material: any) => {
        if (material && "side" in material) {
          material.side = THREE.DoubleSide
        }

        if (
          baseColor &&
          material &&
          "color" in material &&
          material.color &&
          typeof material.color.set === "function"
        ) {
          material.color.set(baseColor)
          if (chromeSelected) {
            if ("metalness" in material) {
              material.metalness = 0.85
            }
            if ("roughness" in material) {
              material.roughness = Math.min(material.roughness ?? 0.25, 0.25)
            }
          }
          material.needsUpdate = true
        }
      })
    }
  })

  const initialBox = new THREE.Box3().setFromObject(root)
  const initialCenter = initialBox.getCenter(new THREE.Vector3())
  root.position.sub(initialCenter)

  const targetHeightMeters = baseConfig.targetHeightCm
    ? baseConfig.targetHeightCm / 100
    : baseConfig.height > 0
      ? baseConfig.height / 100
      : undefined

  const baseSize = initialBox.getSize(new THREE.Vector3())
  let scaleMultiplier = baseConfig.scaleMultiplier ?? 1

  if (targetHeightMeters && baseSize.y > 0) {
    scaleMultiplier *= targetHeightMeters / baseSize.y
  }

  root.scale.setScalar(scaleMultiplier)

  if (baseConfig.rotation) {
    const [x, y, z] = baseConfig.rotation.map((deg) => THREE.MathUtils.degToRad(deg)) as [number, number, number]
    root.rotation.set(x, y, z)
  }

  const finalBox = new THREE.Box3().setFromObject(root)
  const finalCenter = finalBox.getCenter(new THREE.Vector3())
  root.position.sub(finalCenter)
  const normalizedBox = new THREE.Box3().setFromObject(root)
  const size = normalizedBox.getSize(new THREE.Vector3())

  root.updateMatrixWorld(true)

  return {
    object: root,
    size,
    scene: root,
    scale: scaleMultiplier,
  }
}

function computeBasePositions(placement: BasePlacement, width: number, depth: number): Array<[number, number]> {
  if (!placement || placement.type === "none") {
    return []
  }

  const inset = (placement.insetCm ?? 3) / 100
  const offsetX = (placement.offsetXCm ?? 0) / 100
  const offsetZ = (placement.offsetZCm ?? 0) / 100

  switch (placement.type) {
    case "corners":
      return [
        [-width / 2 + inset + offsetX, -depth / 2 + inset + offsetZ],
        [width / 2 - inset + offsetX, -depth / 2 + inset + offsetZ],
        [-width / 2 + inset + offsetX, depth / 2 - inset + offsetZ],
        [width / 2 - inset + offsetX, depth / 2 - inset + offsetZ],
      ]
    case "front-back":
      return [
        [offsetX, depth / 2 - inset + offsetZ],
        [offsetX, -depth / 2 + inset + offsetZ],
      ]
    case "left-right":
      return [
        [-width / 2 + inset + offsetX, offsetZ],
        [width / 2 - inset + offsetX, offsetZ],
      ]
    case "center":
    default:
      return [[offsetX, offsetZ]]
  }
}

function computeBaseY(
  modelHeight: number,
  baseConfig: BaseConfig,
  baseHeight: number,
  furnitureHeight: number,
): number {
  const placement = baseConfig.placement
  const offsetY = (placement?.offsetYCm ?? 0) / 100
  const mount = placement?.mount ?? (baseConfig.type === "legs" ? "ground" : "body")

  console.log("[v0] computeBaseY called:", {
    modelHeight,
    baseConfigType: baseConfig.type,
    baseHeight,
    mount,
    offsetY,
  })

  if (mount === "body") {
    const ratio = placement?.heightRatio ?? 0.5
    const anchor = baseHeight + furnitureHeight * ratio
    switch (placement?.align) {
      case "top":
        return anchor - modelHeight / 2 + offsetY
      case "bottom":
        return anchor + modelHeight / 2 + offsetY
      default:
        return anchor + offsetY
    }
  }

  // Since cylinder geometry is centered at origin, we need to raise the group by half the leg height
  // This way: leg bottom = yPosition - legHeight/2 = legHeight/2 - legHeight/2 = 0 (on floor)
  const ratio = placement?.heightRatio ?? 0
  const topTarget = baseHeight + ratio
  const calculatedY = topTarget + modelHeight / 2 + offsetY

  console.log("[v0] Ground-mounted leg calculation:", {
    ratio,
    topTarget,
    modelHeight,
    offsetY,
    calculatedY,
  })

  return calculatedY
}

interface AccessoryHelperProps {
  baseConfig: BaseConfig
  width: number
  innerWidth: number
  innerDepth: number
  depth: number
  furnitureHeight: number
  baseHeight: number
  panelThickness: number
}

function AccessoryHelper({
  baseConfig,
  width,
  innerWidth,
  innerDepth,
  depth,
  furnitureHeight,
  baseHeight,
  panelThickness,
}: AccessoryHelperProps) {
  const placement = baseConfig.placement

  if (!placement || !baseConfig.category || baseConfig.category === "foundations") {
    return null
  }

  const inset = (placement.insetCm ?? 0) / 100
  const offsetX = (placement.offsetXCm ?? 0) / 100
  const offsetZ = (placement.offsetZCm ?? 0) / 100
  const ratio = placement.heightRatio ?? 0.5
  const anchorY = baseHeight + furnitureHeight * ratio + (placement.offsetYCm ?? 0) / 100

  const helperColor = baseConfig.category === "supports" ? 0x7c3aed : 0x3b82f6
  const opacity = baseConfig.category === "supports" ? 0.35 : 0.45

  const clampValue = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

  const safeInnerWidth = Math.max(innerWidth, 0.05)
  const safeInnerDepth = Math.max(innerDepth, 0.05)

  const minY = baseHeight + panelThickness / 2
  const maxY = baseHeight + furnitureHeight - panelThickness / 2

  const computeCenterY = (elementHeight: number) => {
    let center = anchorY
    if (placement.align === "top") {
      center = anchorY - elementHeight / 2
    } else if (placement.align === "bottom") {
      center = anchorY + elementHeight / 2
    }
    return clampValue(center, minY, maxY)
  }

  switch (placement.type) {
    case "center": {
      const barHeight = Math.max((baseConfig.targetHeightCm ?? 4) / 100, 0.015)
      const maxInset = Math.max(0, safeInnerWidth / 2 - 0.01)
      const effectiveInset = Math.min(inset, maxInset)
      const barWidth = Math.max(safeInnerWidth - effectiveInset * 2, 0.04)
      const barDepth = Math.max(0.02, safeInnerDepth * 0.25)
      const maxOffsetX = Math.max(0, safeInnerWidth / 2 - barWidth / 2)
      const maxOffsetZ = Math.max(0, safeInnerDepth / 2 - barDepth / 2)
      const centerY = computeCenterY(barHeight)
      const clampedOffsetX = clampValue(offsetX, -maxOffsetX, maxOffsetX)
      const clampedOffsetZ = clampValue(offsetZ, -maxOffsetZ, maxOffsetZ)
      return (
        <mesh position={[clampedOffsetX, centerY, clampedOffsetZ]}>
          <boxGeometry args={[barWidth, barHeight, barDepth]} />
          <meshStandardMaterial color={helperColor} transparent opacity={opacity} />
        </mesh>
      )
    }
    case "left-right": {
      const columnWidth = Math.max((baseConfig.targetHeightCm ?? 6) / 200, 0.035)
      const columnHeight = Math.max(furnitureHeight * 0.3, 0.18)
      const depthSpan = Math.max(0.03, safeInnerDepth * 0.25)
      const centerY = computeCenterY(columnHeight)
      const maxInset = Math.max(0, safeInnerWidth / 2 - columnWidth)
      const effectiveInset = Math.min(inset, maxInset)
      const maxShift = Math.max(0, safeInnerWidth / 2 - effectiveInset - columnWidth / 2)
      const centerShift = clampValue(offsetX, -maxShift, maxShift)
      const maxOffsetZ = Math.max(0, safeInnerDepth / 2 - depthSpan / 2)
      const clampedOffsetZ = clampValue(offsetZ, -maxOffsetZ, maxOffsetZ)
      const leftX = -safeInnerWidth / 2 + effectiveInset + columnWidth / 2 + centerShift
      const rightX = safeInnerWidth / 2 - effectiveInset - columnWidth / 2 + centerShift
      return (
        <group>
          <mesh position={[leftX, centerY, clampedOffsetZ]}>
            <boxGeometry args={[columnWidth, columnHeight, depthSpan]} />
            <meshStandardMaterial color={helperColor} transparent opacity={opacity} />
          </mesh>
          <mesh position={[rightX, centerY, clampedOffsetZ]}>
            <boxGeometry args={[columnWidth, columnHeight, depthSpan]} />
            <meshStandardMaterial color={helperColor} transparent opacity={opacity} />
          </mesh>
        </group>
      )
    }
    case "front-back": {
      const panelHeight = Math.max((baseConfig.targetHeightCm ?? 8) / 100, 0.045)
      const maxInset = Math.max(0, safeInnerWidth / 2 - 0.02)
      const effectiveInset = Math.min(inset, maxInset)
      const panelWidth = Math.max(safeInnerWidth - effectiveInset * 2, 0.12)
      const panelDepth = Math.max(0.02, safeInnerDepth * 0.2)
      const centerY = computeCenterY(panelHeight)
      const maxOffsetX = Math.max(0, safeInnerWidth / 2 - panelWidth / 2)
      const maxOffsetZ = Math.max(0, safeInnerDepth / 2 - panelDepth / 2)
      const clampedOffsetX = clampValue(offsetX, -maxOffsetX, maxOffsetX)
      const clampedOffsetZ = clampValue(offsetZ, -maxOffsetZ, maxOffsetZ)
      return (
        <mesh position={[clampedOffsetX, centerY, clampedOffsetZ]}>
          <boxGeometry args={[panelWidth, panelHeight, panelDepth]} />
          <meshStandardMaterial color={helperColor} transparent opacity={opacity} />
        </mesh>
      )
    }
    default:
      return null
  }
}

// START: BaseHardware related types and functions
type BaseHardwareProps = {
  baseConfig?: BaseConfig
  width: number
  depth: number
  furnitureHeight: number
  baseHeight: number
  materialColor?: string
  panelThickness: number
  innerWidth: number
  innerDepth: number
}

function isValidModelPath(path?: string): boolean {
  return Boolean(path && (path.endsWith(".glb") || path.endsWith(".gltf")))
}

function BaseHardwareModel({
  baseConfig,
  modelPath,
  width,
  depth,
  furnitureHeight,
  baseHeight,
  panelThickness,
  innerWidth,
  innerDepth,
  colorOverride,
}: BaseHardwareProps & { modelPath: string; colorOverride?: string }) {
  const { scene: loadedScene, nodes, materials } = useGLTF(modelPath)

  const preparedBaseModel = useMemo(() => {
    if (!baseConfig) return null

    return prepareBaseModel(loadedScene, baseConfig, colorOverride, baseConfig.legColor)
  }, [loadedScene, baseConfig, colorOverride])

  const legHeight = useMemo(() => {
    if (baseConfig?.type === "legs") {
      const targetHeightMeters = baseConfig.targetHeightCm
        ? baseConfig.targetHeightCm / 100
        : baseConfig.height > 0
          ? baseConfig.height / 100
          : 0.1
      return targetHeightMeters
    }
    return 0
  }, [baseConfig])

  const baseY = useMemo(
    () => computeBaseY(legHeight, baseConfig as BaseConfig, baseHeight, furnitureHeight),
    [legHeight, baseConfig, baseHeight, furnitureHeight],
  )

  if (!preparedBaseModel) {
    return null
  }

  const { scene, size, scale } = preparedBaseModel

  return (
    <group position={[0, baseY, 0]}>
      <primitive object={scene} scale={scale} />
    </group>
  )
}

// END: BaseHardware related types and functions

const BaseHardwareInstances: React.FC<BaseHardwareProps> = ({
  baseConfig,
  width,
  depth,
  furnitureHeight,
  baseHeight,
  materialColor,
  panelThickness,
  innerWidth,
  innerDepth,
}) => {
  const modelPath = baseConfig?.modelPath
  const isValidPath = useMemo(() => isValidModelPath(modelPath), [modelPath])
  const normalizedModelPath = useMemo(
    () => (modelPath && isValidPath ? encodeURI(modelPath) : null),
    [modelPath, isValidPath],
  )
  const colorOverride = useMemo(() => resolveBaseHardwareColor(baseConfig, materialColor), [baseConfig, materialColor])

  useEffect(() => {
    if (normalizedModelPath && modelPath?.endsWith(".glb") && isValidPath) {
      useGLTF.preload(normalizedModelPath)
    }
  }, [normalizedModelPath, modelPath, isValidPath])

  if (!baseConfig || baseConfig.disabled) {
    return null
  }

  return (
    <>
      {normalizedModelPath && isValidPath && !modelPath?.endsWith(".step") && (
        <Suspense fallback={null}>
          <BaseHardwareModel
            baseConfig={baseConfig}
            modelPath={normalizedModelPath}
            width={width}
            depth={depth}
            furnitureHeight={furnitureHeight}
            baseHeight={baseHeight}
            panelThickness={panelThickness}
            innerWidth={innerWidth}
            innerDepth={innerDepth}
            colorOverride={colorOverride}
          />
        </Suspense>
      )}
      {(!normalizedModelPath || !isValidPath) && baseConfig.type === "legs" && (
        <SimpleLegFallback
          baseConfig={baseConfig}
          width={width}
          depth={depth}
          furnitureHeight={furnitureHeight}
          baseHeight={baseHeight}
          colorOverride={colorOverride}
        />
      )}
      {baseConfig.category && baseConfig.category !== "foundations" && (
        <AccessoryHelper
          baseConfig={baseConfig}
          width={width}
          innerWidth={innerWidth}
          innerDepth={innerDepth}
          depth={depth}
          furnitureHeight={furnitureHeight}
          baseHeight={baseHeight}
          panelThickness={panelThickness}
        />
      )}
    </>
  )
}

function SimpleLegFallback({
  baseConfig,
  width,
  depth,
  furnitureHeight,
  baseHeight,
  colorOverride,
}: {
  baseConfig: BaseConfig
  width: number
  depth: number
  furnitureHeight: number
  baseHeight: number
  colorOverride?: string
}) {
  const positions = useMemo(
    () => computeBasePositions(baseConfig.placement, width, depth),
    [baseConfig.placement, width, depth],
  )

  const legHeight = useMemo(() => {
    const targetHeightMeters = baseConfig.targetHeightCm
      ? baseConfig.targetHeightCm / 100
      : baseConfig.height > 0
        ? baseConfig.height / 100
        : 0.1
    console.log("[v0] Leg height calculated:", {
      targetHeightCm: baseConfig.targetHeightCm,
      configHeight: baseConfig.height,
      calculatedHeight: targetHeightMeters,
    })
    return targetHeightMeters
  }, [baseConfig])

  const yPosition = useMemo(
    () => computeBaseY(legHeight, baseConfig, baseHeight, furnitureHeight),
    [legHeight, baseConfig, baseHeight, furnitureHeight],
  )

  useEffect(() => {
    console.log("[v0] ✅ SimpleLegFallback rendering with:", {
      legHeight,
      baseHeight,
      furnitureHeight,
      yPosition,
      baseConfigType: baseConfig.type,
      mount: baseConfig.placement?.mount,
      expectedLegBottom: yPosition - legHeight / 2,
      expectedLegTop: yPosition + legHeight / 2,
    })
  }, [legHeight, baseHeight, furnitureHeight, yPosition, baseConfig])

  const legColor = colorOverride || "#888888"

  if (!positions.length) {
    console.log("[v0] ⚠️ No leg positions calculated")
    return null
  }

  console.log("[v0] Rendering", positions.length, "legs at Y position:", yPosition)

  return (
    <>
      {positions.map(([x, z], index) => (
        <group key={`leg-fallback-${index}`} position={[x, yPosition, z]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.015, 0.015, legHeight, 16]} />
            <meshStandardMaterial color={legColor} metalness={0.3} roughness={0.7} />
          </mesh>
        </group>
      ))}
    </>
  )
}

interface DimensionOverlayProps {
  width: number
  height: number
  depth: number
}

const DimensionOverlay: React.FC<DimensionOverlayProps> = ({ width, height, depth }) => {
  const safeWidth = Math.max(width, 1e-3)
  const safeHeight = Math.max(height, 1e-3)
  const safeDepth = Math.max(depth, 1e-3)

  const overlayConfig = useMemo(() => {
    const halfWidth = safeWidth / 2
    const halfHeight = safeHeight / 2
    const halfDepth = safeDepth / 2
    const baseOffset = Math.max(Math.max(safeWidth, safeDepth, safeHeight) * 0.04, 0.02)

    const toCm = (value: number) => `${Math.round(value * 100)} cm`

    return [
      {
        key: "width",
        points: [
          [-halfWidth, -halfHeight - baseOffset, halfDepth + baseOffset],
          [halfWidth, -halfHeight - baseOffset, halfDepth + baseOffset],
        ] as Array<[number, number, number]>,
        labelPosition: [0, -halfHeight - baseOffset * 1.7, halfDepth + baseOffset] as [number, number, number],
        label: toCm(safeWidth),
      },
      {
        key: "depth",
        points: [
          [halfWidth + baseOffset, -halfHeight - baseOffset, -halfDepth],
          [halfWidth + baseOffset, -halfHeight - baseOffset, halfDepth],
        ] as Array<[number, number, number]>,
        labelPosition: [halfWidth + baseOffset, -halfHeight - baseOffset * 1.7, 0] as [number, number, number],
        label: toCm(safeDepth),
      },
      {
        key: "height",
        points: [
          [halfWidth + baseOffset, -halfHeight, halfDepth + baseOffset],
          [halfWidth + baseOffset, halfHeight, halfDepth + baseOffset],
        ] as Array<[number, number, number]>,
        labelPosition: [halfWidth + baseOffset * 1.2, 0, halfDepth + baseOffset] as [number, number, number],
        label: toCm(safeHeight),
      },
    ]
  }, [safeWidth, safeHeight, safeDepth])

  return (
    <group renderOrder={10}>
      {overlayConfig.map(({ key, points, labelPosition, label }) => (
        <group key={key}>
          <Line
            points={points}
            color="#2563eb"
            lineWidth={1.2}
            dashed
            dashSize={0.06}
            gapSize={0.04}
            depthTest={false}
            depthWrite={false}
            opacity={0.9}
          />
          {points.map((point, index) => (
            <mesh key={`${key}-dot-${index}`} position={point} renderOrder={11}>
              <sphereGeometry args={[0.01, 12, 12]} />
              <meshBasicMaterial
                color="#2563eb"
                depthTest={false}
                depthWrite={false}
                transparent
                opacity={0.95}
              />
            </mesh>
          ))}
          <Html
            position={labelPosition}
            distanceFactor={10}
            occlude={false}
            style={{ pointerEvents: "none" }}
          >
            <div className="select-none rounded-full bg-blue-600/90 px-2 py-1 text-[10px] font-semibold text-white shadow-md">
              {label}
            </div>
          </Html>
        </group>
      ))}
    </group>
  )
}

function DetailedFurnitureModel({
  type,
  dimensions,
  position,
  materialColor = "#D2B48C", // Better default wood color
  colorConfig,
  backPanelConfig,
  baseConfig,
  bevelConfig,
  isSelected = false,
  shelfCount = 0,
  columnCount = 0,
  customDividers = [],
  compartmentConfigs = [],
  onPanelClick,
  onShelfClick,
  onDividerClick,
  onPanelMouseDown,
  onShelfMouseDown,
  onDividerMouseDown,
  doorConfig,
  drawerConfig,
  doorsOpen = false,
  showDoors = true,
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
  }
  backPanelConfig?: {
    inset: boolean
    thickness: number
    noOffset?: boolean
    material?: string
    color?: string
  }
  baseConfig?: BaseConfig
  bevelConfig?: BevelConfig
  isSelected?: boolean
  shelfCount?: number
  columnCount?: number
  customDividers?: Array<{
    id: string
    type: "horizontal" | "vertical"
    position: number
    compartmentId: string
  }>
  compartmentConfigs?: CompartmentInteriorConfig[]
  onPanelClick?: (event: any) => void
  onShelfClick?: (event: any) => void
  onDividerClick?: (event: any) => void
  onPanelMouseDown?: (event: any) => void
  onShelfMouseDown?: (event: any) => void
  onDividerMouseDown?: (event: any) => void
  doorConfig?: {
    hasDoors: boolean
    type: string
    material?: string
    color?: string
    handleType?: string
    handleColor?: string
    handleRotation?: [number, number, number]
    softClose?: boolean
  }
  drawerConfig?: {
    hasDrawers: boolean
    count: number
    material?: string
    color?: string
    handleType?: string
    handleColor?: string
    handleRotation?: [number, number, number]
    softClose?: boolean
    fullExtension?: boolean
  }
  doorsOpen?: boolean
  showDoors?: boolean
}) {
  // Convert cm to meters for 3D scene
  const width = dimensions.width / 100
  const height = dimensions.height / 100
  const depth = dimensions.depth / 100
  const panelThickness = 0.018 // 18mm panels

  const resolveBackPanelThickness = () => {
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
  }

  const backPanelThickness = resolveBackPanelThickness()
  const backPanelInset = backPanelConfig?.inset && !backPanelConfig?.noOffset ? backPanelThickness * 2 : 0
  const backPanelSideExtension = backPanelConfig?.inset ? Math.min(backPanelThickness * 0.75, panelThickness) : 0

  const bevelType = bevelConfig?.bevel ?? "without"

  // Extract color and material properties from colorConfig
  const bodyColor = colorConfig?.bodyColor || materialColor || "#D2B48C"
  const frontColor = colorConfig?.frontColor || materialColor || "#D2B48C"
  const backColor = colorConfig?.backColor || materialColor || "#D2B48C"
  const bodyMaterialId = colorConfig?.bodyMaterial || undefined
  const frontMaterialId = colorConfig?.frontMaterial || undefined
  const backMaterialId = colorConfig?.backMaterial || undefined

  const convertCmToMeters = (value: number | undefined, fallbackCm: number) => {
    const source = typeof value === "number" ? value : fallbackCm
    return source / 100
  }

  const clampHeight = (value: number) => Math.max(panelThickness + 0.005, Math.min(value, height))

  const topHeight = clampHeight(convertCmToMeters(bevelConfig?.topHeight, dimensions.height))
  const leftSideHeight = clampHeight(convertCmToMeters(bevelConfig?.leftSideHeight, dimensions.height))
  const rightSideHeight = clampHeight(convertCmToMeters(bevelConfig?.rightSideHeight, dimensions.height))
  const backSideHeight = clampHeight(convertCmToMeters(bevelConfig?.backHeight, dimensions.height))
  const backDepthUpperValue = Math.min(
    depth,
    typeof bevelConfig?.backDepthUpper === "number" ? bevelConfig.backDepthUpper / 100 : depth,
  )

  // Corner heights define the height at each corner of the furniture
  // These are used to create slanted/beveled tops
  const cornerHeights = {
    frontLeft: topHeight,
    frontRight: topHeight,
    backLeft: topHeight,
    backRight: topHeight,
  }

  // Apply bevel-specific corner height adjustments
  // Left bevel: Left side shorter, slopes up to right (diagonal from left to right)
  // Right bevel: Right side shorter, slopes up to left (diagonal from right to left)
  // Back bevel: Back edge lower on both back corners
  if (bevelType === "left") {
    // Left bevel: left side is shorter, creating a diagonal top from left to right
    cornerHeights.frontLeft = leftSideHeight
    cornerHeights.backLeft = leftSideHeight
    cornerHeights.frontRight = topHeight
    cornerHeights.backRight = topHeight
  } else if (bevelType === "right") {
    // Right bevel: right side is shorter, creating a diagonal top from right to left
    cornerHeights.frontLeft = topHeight
    cornerHeights.backLeft = topHeight
    cornerHeights.frontRight = rightSideHeight
    cornerHeights.backRight = rightSideHeight
  } else if (bevelType === "back") {
    cornerHeights.backLeft = cornerHeights.backRight = backSideHeight
  }

  const frontLeftTopY = -height / 2 + cornerHeights.frontLeft
  const frontRightTopY = -height / 2 + cornerHeights.frontRight
  const backLeftTopY = -height / 2 + cornerHeights.backLeft
  const backRightTopYReal = -height / 2 + cornerHeights.backRight

  const innerWidth = Math.max(width - 2 * panelThickness, 0.01)
  const effectiveBackInset = backPanelConfig?.inset && !backPanelConfig?.noOffset ? backPanelInset : 0
  const innerDepth = Math.max(depth - backPanelThickness - effectiveBackInset, 0.05)
  const halfInnerWidth = innerWidth / 2
  const frontZ = depth / 2
  const backZ = bevelType === "back" && backDepthUpperValue < depth - 1e-4 ? frontZ - backDepthUpperValue : -depth / 2
  const usesBackDepthTrim = bevelType === "back" && backDepthUpperValue < depth - 1e-4

  const doorPanelThickness = 0.018
  const doorPanelGap = 0.004
  const hingeClearance = panelThickness
  const availableDoorWidth = Math.max(width - panelThickness * 2, panelThickness * 2)
  const doorBottomY = -height / 2 + panelThickness

  const getFrontTopYAtX = useCallback(
    (x: number) => {
      if (width === 0) return frontLeftTopY
      const clampedX = Math.max(-width / 2, Math.min(width / 2, x))
      const t = (clampedX + width / 2) / width
      return frontLeftTopY + (frontRightTopY - frontLeftTopY) * t
    },
    [frontLeftTopY, frontRightTopY, width],
  )

  const doorAssemblies = useMemo<DoorAssembly[]>(() => {
    if (!doorConfig?.hasDoors || !showDoors) {
      return []
    }

    const doorType = (doorConfig.type || "single").toLowerCase()
    const frontSurfaceZ = depth / 2 - doorPanelThickness / 2 + 0.001
    const openAngle = doorsOpen ? Math.PI / 2.2 : 0
    const handleOffsetZ = doorPanelThickness / 2 + 0.002
    const topClearance = 0.002
    const minTopSeparation = 0.004

    // Get handle position from config (default to center if not specified)
    const handlePosition = (doorConfig as any).handlePosition || "center"
    const handlePositionRatio = HANDLE_POSITION_RATIOS[handlePosition as keyof typeof HANDLE_POSITION_RATIOS] || 0.5

    const assemblies: DoorAssembly[] = []

    const addDoor = (params: {
      key: string
      hingeX: number
      rotationY: number
      meshX: number
      leafWidth: number
      leftEdgeX: number
      rightEdgeX: number
      handleKey: string
      handleDirection: 1 | -1
    }) => {
      if (params.leafWidth <= 0.02) {
        return
      }

      const leftTop = Math.max(getFrontTopYAtX(params.leftEdgeX) - topClearance, doorBottomY + minTopSeparation)
      const rightTop = Math.max(getFrontTopYAtX(params.rightEdgeX) - topClearance, doorBottomY + minTopSeparation)

      const { geometry, handleY, centerY } = createSlopedDoorGeometry(
        params.leafWidth,
        doorPanelThickness,
        doorBottomY,
        leftTop,
        rightTop,
        handlePositionRatio,
      )

      const maxInsetCandidate = Math.max(params.leafWidth / 2 - 0.02, 0.02)
      const handleInset = Math.min(maxInsetCandidate, 0.08)
      const handleX =
        params.handleDirection === 1 ? params.leafWidth / 2 - handleInset : -params.leafWidth / 2 + handleInset

      assemblies.push({
        key: params.key,
        hingePosition: [params.hingeX, 0, frontSurfaceZ],
        rotation: [0, params.rotationY, 0],
        meshPosition: [params.meshX, centerY, 0],
        geometry,
        handleKey: params.handleKey,
        handlePosition: [handleX, centerY + handleY, handleOffsetZ],
        handleRotationOffsetY: params.handleDirection === 1 ? 0 : Math.PI,
      })
    }

    if (doorType === "double") {
      const leafWidth = Math.max(availableDoorWidth / 2 - doorPanelGap / 2, 0.05)
      const hingeXLeft = -width / 2 + hingeClearance
      const hingeXRight = width / 2 - hingeClearance

      addDoor({
        key: "door-left",
        hingeX: hingeXLeft,
        rotationY: -openAngle,
        meshX: leafWidth / 2,
        leafWidth,
        leftEdgeX: hingeXLeft,
        rightEdgeX: hingeXLeft + leafWidth,
        handleKey: "handle-left",
        handleDirection: 1,
      })

      addDoor({
        key: "door-right",
        hingeX: hingeXRight,
        rotationY: openAngle,
        meshX: -leafWidth / 2,
        leafWidth,
        leftEdgeX: hingeXRight - leafWidth,
        rightEdgeX: hingeXRight,
        handleKey: "handle-right",
        handleDirection: -1,
      })
    } else {
      const leafWidth = Math.max(availableDoorWidth - doorPanelGap, 0.05)
      const hingeX = width / 2 - hingeClearance

      addDoor({
        key: "door-single",
        hingeX,
        rotationY: openAngle,
        meshX: -leafWidth / 2,
        leafWidth,
        leftEdgeX: hingeX - leafWidth,
        rightEdgeX: hingeX,
        handleKey: "handle-single",
        handleDirection: -1,
      })
    }

    return assemblies
  }, [
    doorConfig,
    showDoors,
    depth,
    doorPanelThickness,
    doorsOpen,
    doorBottomY,
    doorPanelGap,
    availableDoorWidth,
    hingeClearance,
    width,
    getFrontTopYAtX,
  ])

  const { topVertices, bottomVertices } = useMemo(() => {
    const tv = [
      new THREE.Vector3(-halfInnerWidth, frontLeftTopY, frontZ),
      new THREE.Vector3(halfInnerWidth, frontRightTopY, frontZ),
      new THREE.Vector3(halfInnerWidth, backRightTopYReal, backZ),
      new THREE.Vector3(-halfInnerWidth, backLeftTopY, backZ),
    ]

    const edge1 = new THREE.Vector3().subVectors(tv[1], tv[0])
    const edge2 = new THREE.Vector3().subVectors(tv[3], tv[0])
    const normal = new THREE.Vector3().crossVectors(edge1, edge2)

    if (normal.lengthSq() < 1e-8) {
      normal.set(0, 1, 0)
    } else {
      normal.normalize()
    }

    if (normal.y < 0) {
      normal.multiplyScalar(-1)
    }

    const planeConstant = normal.dot(tv[0])
    const bottomPlaneConstant = planeConstant - panelThickness

    const bv = tv.map((vertex) => {
      if (Math.abs(normal.y) < 1e-6) {
        return new THREE.Vector3(vertex.x, vertex.y - panelThickness, vertex.z)
      }

      const y = (bottomPlaneConstant - normal.x * vertex.x - normal.z * vertex.z) / normal.y
      return new THREE.Vector3(vertex.x, y, vertex.z)
    })

    return { topVertices: tv, bottomVertices: bv }
  }, [backLeftTopY, backRightTopYReal, backZ, frontLeftTopY, frontRightTopY, frontZ, halfInnerWidth, panelThickness])

  const frontLeftBottomY = bottomVertices[0]?.y ?? frontLeftTopY - panelThickness
  const frontRightBottomY = bottomVertices[1]?.y ?? frontRightTopY - panelThickness
  const backRightBottomY = bottomVertices[2]?.y ?? backRightTopYReal - panelThickness
  const backLeftBottomY = bottomVertices[3]?.y ?? backLeftTopY - panelThickness

  const leftPanelHeight = bevelType === "back" ? height : bevelType === "left" ? leftSideHeight : height
  const rightPanelHeight = bevelType === "back" ? height : bevelType === "right" ? rightSideHeight : height
  const leftPanelCenterY = -height / 2 + leftPanelHeight / 2
  const rightPanelCenterY = -height / 2 + rightPanelHeight / 2
  const backPanelBottomY = -height / 2 + panelThickness
  const defaultBackPanelTopY = height / 2 - panelThickness

  const clampBackPanelTop = (value: number) => Math.min(height / 2 - 0.002, Math.max(backPanelBottomY + 0.005, value))

  const backPanelTopLeftCandidate =
    bevelType === "back"
      ? Math.min(backLeftBottomY, backRightBottomY)
      : bevelType === "left" || bevelType === "right"
        ? backLeftBottomY
        : defaultBackPanelTopY

  const backPanelTopRightCandidate =
    bevelType === "back"
      ? Math.min(backLeftBottomY, backRightBottomY)
      : bevelType === "left" || bevelType === "right"
        ? backRightBottomY
        : defaultBackPanelTopY

  const backPanelTopLeftY = clampBackPanelTop(
    Number.isFinite(backPanelTopLeftCandidate) ? backPanelTopLeftCandidate : defaultBackPanelTopY,
  )
  const backPanelTopRightY = clampBackPanelTop(
    Number.isFinite(backPanelTopRightCandidate) ? backPanelTopRightCandidate : defaultBackPanelTopY,
  )

  const minBackPanelTopY = Math.min(backPanelTopLeftY, backPanelTopRightY)
  const backPanelHeight = Math.max(minBackPanelTopY - backPanelBottomY, 0.01)
  const backPanelCenterY = backPanelBottomY + backPanelHeight / 2
  const needsBackPanelGeometry = Math.abs(backPanelTopLeftY - backPanelTopRightY) > 1e-4 || usesBackDepthTrim

  const backPanelGeometry = useMemo(() => {
    if (!needsBackPanelGeometry) {
      return null
    }

    const outerTopZ = (usesBackDepthTrim ? backZ : -depth / 2) + effectiveBackInset
    const outerBottomZ = -depth / 2 + effectiveBackInset

    const topLeft = new THREE.Vector3(-halfInnerWidth, backPanelTopLeftY, outerTopZ)
    const topRight = new THREE.Vector3(halfInnerWidth, backPanelTopRightY, outerTopZ)
    const bottomRight = new THREE.Vector3(halfInnerWidth, backPanelBottomY, outerBottomZ)
    const bottomLeft = new THREE.Vector3(-halfInnerWidth, backPanelBottomY, outerBottomZ)

    const edge1 = new THREE.Vector3().subVectors(topRight, topLeft)
    const edge2 = new THREE.Vector3().subVectors(bottomLeft, topLeft)
    const normal = new THREE.Vector3().crossVectors(edge1, edge2)

    if (normal.lengthSq() < 1e-8) {
      normal.set(0, 0, -1)
    } else {
      normal.normalize()
    }

    if (normal.z > 0) {
      normal.negate()
    }

    const offset = normal.clone().multiplyScalar(-backPanelThickness)
    const innerCorners = [topLeft, topRight, bottomRight, bottomLeft].map((corner) => corner.clone().add(offset))

    const vertices = [topLeft, topRight, bottomRight, bottomLeft, ...innerCorners]
    const positions = new Float32Array(vertices.length * 3)

    vertices.forEach((vertex, index) => {
      positions[index * 3] = vertex.x
      positions[index * 3 + 1] = vertex.y
      positions[index * 3 + 2] = vertex.z
    })

    const indices = [
      0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 3, 2, 6, 3, 6, 7, 1, 5, 6, 1, 6, 2, 0, 3, 7, 0, 7, 4,
    ]

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
    geometry.setIndex(indices)
    // Generate planar UVs based on X/Y extents so textures can map
    try {
      const vertexCount = positions.length / 3
      const uvs = new Float32Array(vertexCount * 2)
      let minX = Number.POSITIVE_INFINITY
      let maxX = Number.NEGATIVE_INFINITY
      let minY = Number.POSITIVE_INFINITY
      let maxY = Number.NEGATIVE_INFINITY

      for (let i = 0; i < vertexCount; i++) {
        const x = positions[i * 3]
        const y = positions[i * 3 + 1]
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }

      const spanX = Math.max(1e-6, maxX - minX)
      const spanY = Math.max(1e-6, maxY - minY)

      for (let i = 0; i < vertexCount; i++) {
        const x = positions[i * 3]
        const y = positions[i * 3 + 1]
        const u = (x - minX) / spanX
        const v = (y - minY) / spanY
        uvs[i * 2] = u
        uvs[i * 2 + 1] = v
      }

      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
    } catch (e) {
      // fallback: do nothing
    }
    geometry.computeVertexNormals()
    return geometry
  }, [
    backPanelBottomY,
    backPanelTopLeftY,
    backPanelTopRightY,
    backZ,
    depth,
    halfInnerWidth,
    needsBackPanelGeometry,
    panelThickness,
    usesBackDepthTrim,
  ])

  const leftPanelGeometry = useMemo(() => {
    if (bevelType !== "back" && bevelType !== "left") {
      return null
    }

    const halfThickness = panelThickness / 2
    const frontLocalTopY = frontLeftTopY - leftPanelCenterY
    const backLocalTopY = backLeftTopY - leftPanelCenterY
    const bottomLocalY = -height / 2 - leftPanelCenterY
    const backLocalTopZ = usesBackDepthTrim ? backZ : -depth / 2

    const positions = new Float32Array([
      -halfThickness,
      frontLocalTopY,
      depth / 2,
      halfThickness,
      frontLocalTopY,
      depth / 2,
      halfThickness,
      backLocalTopY,
      backLocalTopZ,
      -halfThickness,
      backLocalTopY,
      backLocalTopZ,
      -halfThickness,
      bottomLocalY,
      depth / 2,
      halfThickness,
      bottomLocalY,
      depth / 2,
      halfThickness,
      bottomLocalY,
      -depth / 2,
      -halfThickness,
      bottomLocalY,
      -depth / 2,
    ])

    const indices = [
      0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 3, 2, 6, 3, 6, 7, 1, 5, 6, 1, 6, 2, 0, 3, 7, 0, 7, 4,
    ]

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
    geometry.setIndex(indices)
    // Generate planar UVs (X,Z or X,Y depending on shape) so textures can show
    try {
      const vertexCount = positions.length / 3
      const uvs = new Float32Array(vertexCount * 2)
      let minX = Number.POSITIVE_INFINITY
      let maxX = Number.NEGATIVE_INFINITY
      let minZ = Number.POSITIVE_INFINITY
      let maxZ = Number.NEGATIVE_INFINITY

      for (let i = 0; i < vertexCount; i++) {
        const x = positions[i * 3]
        const z = positions[i * 3 + 2]
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (z < minZ) minZ = z
        if (z > maxZ) maxZ = z
      }

      const spanX = Math.max(1e-6, maxX - minX)
      const spanZ = Math.max(1e-6, maxZ - minZ)

      for (let i = 0; i < vertexCount; i++) {
        const x = positions[i * 3]
        const z = positions[i * 3 + 2]
        const u = (x - minX) / spanX
        const v = (z - minZ) / spanZ
        uvs[i * 2] = u
        uvs[i * 2 + 1] = v
      }

      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
    } catch (e) {
      // ignore
    }
    geometry.computeVertexNormals()
    return geometry
  }, [backZ, bevelType, depth, frontLeftTopY, height, leftPanelCenterY, panelThickness, usesBackDepthTrim])

  const rightPanelGeometry = useMemo(() => {
    if (bevelType !== "back" && bevelType !== "right") {
      return null
    }

    const halfThickness = panelThickness / 2
    const frontLocalTopY = frontRightTopY - rightPanelCenterY
    const backLocalTopY = backRightTopYReal - rightPanelCenterY
    const bottomLocalY = -height / 2 - rightPanelCenterY
    const backLocalTopZ = usesBackDepthTrim ? backZ : -depth / 2

    const positions = new Float32Array([
      -halfThickness,
      frontLocalTopY,
      depth / 2,
      halfThickness,
      frontLocalTopY,
      depth / 2,
      halfThickness,
      backLocalTopY,
      backLocalTopZ,
      -halfThickness,
      backLocalTopY,
      backLocalTopZ,
      -halfThickness,
      bottomLocalY,
      depth / 2,
      halfThickness,
      bottomLocalY,
      depth / 2,
      halfThickness,
      bottomLocalY,
      -depth / 2,
      -halfThickness,
      bottomLocalY,
      -depth / 2,
    ])

    const indices = [
      0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 3, 2, 6, 3, 6, 7, 1, 5, 6, 1, 6, 2, 0, 3, 7, 0, 7, 4,
    ]

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
    geometry.setIndex(indices)
    try {
      const vertexCount = positions.length / 3
      const uvs = new Float32Array(vertexCount * 2)
      let minY = Number.POSITIVE_INFINITY
      let maxY = Number.NEGATIVE_INFINITY
      let minZ = Number.POSITIVE_INFINITY
      let maxZ = Number.NEGATIVE_INFINITY

      for (let i = 0; i < vertexCount; i++) {
        const y = positions[i * 3 + 1]
        const z = positions[i * 3 + 2]
        if (y < minY) minY = y
        if (y > maxY) maxY = y
        if (z < minZ) minZ = z
        if (z > maxZ) maxZ = z
      }

      const spanY = Math.max(1e-6, maxY - minY)
      const spanZ = Math.max(1e-6, maxZ - minZ)

      for (let i = 0; i < vertexCount; i++) {
        const y = positions[i * 3 + 1]
        const z = positions[i * 3 + 2]
        const u = (z - minZ) / spanZ
        const v = (y - minY) / spanY
        uvs[i * 2] = u
        uvs[i * 2 + 1] = v
      }

      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
    } catch (e) {
      // ignore
    }
    geometry.computeVertexNormals()
    return geometry
  }, [
    backRightTopYReal,
    backZ,
    bevelType,
    depth,
    frontRightTopY,
    height,
    panelThickness,
    rightPanelCenterY,
    usesBackDepthTrim,
  ])

  // Filter out overlapping dividers
  const filteredDividers = filterOverlappingDividers(customDividers)

  console.log("🎨 DetailedFurnitureModel rendering with filtered custom dividers:", filteredDividers)

  const normalizedCompartmentConfigs = useMemo(() => {
    if (!compartmentConfigs || compartmentConfigs.length === 0) {
      return [] as CompartmentInteriorConfig[]
    }

    const map = new Map<string, CompartmentInteriorConfig>()

    compartmentConfigs.forEach((entry) => {
      if (!entry?.id) {
        return
      }
      map.set(entry.id, normalizeCompartmentConfig(entry))
    })

    return Array.from(map.values())
  }, [compartmentConfigs])

  const compartmentInteriorElements = useMemo(() => {
    if (normalizedCompartmentConfigs.length === 0) {
      return [] as React.ReactNode[]
    }

    const items: React.ReactNode[] = []

    normalizedCompartmentConfigs.forEach((config) => {
      const bounds = calculateCompartmentBounds(
        config.id,
        filteredDividers,
        dimensions.width,
        dimensions.height,
        dimensions.depth,
        panelThickness,
        bevelConfig,
      )

      if (!bounds) {
        return
      }

      const compartmentWidth = bounds.width
      const compartmentHeight = bounds.height
      const compartmentDepth = bounds.depth
      const widthIsValid = compartmentWidth > panelThickness * 1.1
      const heightIsValid = compartmentHeight > panelThickness * 1.1
      const depthIsValid = compartmentDepth > panelThickness * 0.8

      const centerX = Number.isFinite(bounds.centerX) ? (bounds.centerX as number) : bounds.x + compartmentWidth / 2
      const centerY = Number.isFinite(bounds.centerY) ? (bounds.centerY as number) : bounds.y + compartmentHeight / 2
      const centerZ = Number.isFinite(bounds.centerZ) ? (bounds.centerZ as number) : bounds.z + compartmentDepth / 2
      const bottomY = bounds.y
      const topY = bounds.y + compartmentHeight
      const frontInteriorZ = Math.min(
        bounds.z + compartmentDepth - panelThickness * 0.4,
        depth / 2 - panelThickness * 0.6,
      )
      const usableWidth = Math.max(compartmentWidth - panelThickness * 0.2, panelThickness * 1.2)
      const usableDepth = Math.max(compartmentDepth - panelThickness * 0.3, panelThickness * 1.1)

      if (config.type === "shelves" && widthIsValid && heightIsValid && depthIsValid) {
        const shelfCount = config.shelfCount ?? DEFAULT_INTERIOR_SHELF_COUNT
        if (shelfCount > 0) {
          const spacing = compartmentHeight / (shelfCount + 1)
          for (let index = 0; index < shelfCount; index++) {
            const y = clampValue(
              bottomY + spacing * (index + 1),
              bottomY + panelThickness * 0.6,
              topY - panelThickness * 0.6,
            )

            items.push(
              <mesh key={`${config.id}-shelf-${index}`} position={[centerX, y, centerZ]} castShadow receiveShadow>
                <boxGeometry args={[usableWidth, panelThickness * 0.9, usableDepth]} />
                <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
              </mesh>,
            )
          }
        }
      } else if (config.type === "drawers" && widthIsValid && heightIsValid && depthIsValid) {
        const drawerCount = config.drawerCount ?? DEFAULT_INTERIOR_DRAWER_COUNT
        if (drawerCount > 0) {
          const spacing = Math.min(compartmentHeight * 0.04, 0.03)
          const availableHeight = Math.max(
            compartmentHeight - spacing * (drawerCount + 1),
            panelThickness * drawerCount * 1.1,
          )
          const drawerHeight = availableHeight / drawerCount

          for (let index = 0; index < drawerCount; index++) {
            const centerYForDrawer = clampValue(
              bottomY + spacing * (index + 1) + drawerHeight * (index + 0.5),
              bottomY + drawerHeight / 2,
              topY - drawerHeight / 2,
            )

            items.push(
              <mesh
                key={`${config.id}-drawer-${index}`}
                position={[centerX, centerYForDrawer, centerZ]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[usableWidth * 0.96, drawerHeight, usableDepth * 0.85]} />
                <MaterialTexture
                  materialId={frontMaterialId || bodyMaterialId}
                  fallbackColor={frontColor || bodyColor}
                />
              </mesh>,
            )
          }
        }
      } else if (config.type === "hanging-rod" && widthIsValid && depthIsValid) {
        const rodHeightCm = config.rodHeight ?? DEFAULT_INTERIOR_ROD_HEIGHT
        const interiorBottom = -height / 2 + panelThickness
        const rodYGlobal = interiorBottom + rodHeightCm / 100
        const rodY = clampValue(rodYGlobal, bottomY + panelThickness * 0.8, topY - panelThickness * 0.8)

        items.push(
          <mesh
            key={`${config.id}-rod`}
            position={[centerX, rodY, centerZ]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[0.008, 0.008, usableWidth * 0.94, 18]} />
            <meshStandardMaterial color="#c0c0c0" metalness={0.85} roughness={0.25} />
          </mesh>,
        )
      } else if (config.type === "shoe-rack" && widthIsValid && depthIsValid) {
        const rungCount = 4
        const spacing = compartmentHeight / (rungCount + 2)

        for (let index = 0; index < rungCount; index++) {
          const y = clampValue(bottomY + spacing * (index + 1), bottomY + panelThickness, topY - panelThickness)

          items.push(
            <mesh
              key={`${config.id}-shoe-${index}`}
              position={[centerX, y, centerZ]}
              rotation={[-Math.PI / 10, 0, 0]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[usableWidth * 0.95, panelThickness * 0.6, usableDepth * 0.7]} />
              <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
            </mesh>,
          )
        }
      } else if (config.type === "pull-out-basket" && widthIsValid && heightIsValid && depthIsValid) {
        const basketHeight = Math.min(compartmentHeight * 0.45, 0.28)
        const basketCenterY = clampValue(
          bottomY + panelThickness + basketHeight / 2,
          bottomY + basketHeight / 2,
          topY - basketHeight / 2,
        )

        items.push(
          <mesh key={`${config.id}-basket`} position={[centerX, basketCenterY, centerZ]} castShadow>
            <boxGeometry args={[usableWidth * 0.92, basketHeight, usableDepth * 0.85]} />
            <meshStandardMaterial color="#bcc8d6" opacity={0.35} transparent wireframe />
          </mesh>,
        )
      }

      if (config.hasLighting && widthIsValid && heightIsValid) {
        const lightingY = Math.min(topY - panelThickness * 0.4, topY - panelThickness * 0.2)
        const lightZ = Math.max(centerZ, frontInteriorZ - panelThickness * 0.4)

        items.push(
          <group key={`${config.id}-lighting`}>
            <mesh position={[centerX, lightingY, lightZ]} castShadow>
              <boxGeometry args={[usableWidth * 0.9, panelThickness * 0.3, panelThickness * 0.6]} />
              <meshStandardMaterial color="#fff8c6" emissive="#ffec8b" emissiveIntensity={1.4} toneMapped={false} />
            </mesh>
            <pointLight
              position={[centerX, lightingY - panelThickness * 0.2, lightZ - panelThickness * 0.3]}
              intensity={0.6}
              distance={Math.max(usableDepth * 1.6, 0.8)}
              color="#ffe8a3"
            />
          </group>,
        )
      }
    })

    return items
  }, [
    normalizedCompartmentConfigs,
    filteredDividers,
    dimensions.width,
    dimensions.height,
    dimensions.depth,
    panelThickness,
    bevelConfig,
    bodyMaterialId,
    bodyColor,
    frontMaterialId,
    frontColor,
    height,
    depth,
  ])

  const handleModelUrls = useMemo(
    () =>
      ({
        knob: "/models/round_handle.glb",
        bar: "/models/Arch_handle_1.glb",
        bow: "/models/Arch_handle_2.glb",
        shell: "/models/elipse_handle.glb",
      }) as const,
    [],
  )

  const getHandleModelUrl = useCallback(
    (type?: string) => {
      if (!type) return undefined
      if (type in handleModelUrls) return handleModelUrls[type as keyof typeof handleModelUrls]
      if (type === "rail" || type === "edge") return handleModelUrls.bar
      return undefined
    },
    [handleModelUrls],
  )

  const doorHandleModelUrl = getHandleModelUrl(doorConfig?.handleType)
  const doorHandleColor = doorConfig?.handleColor || "#C0C0C0"
  const handleMaterialOverride = doorHandleModelUrl
    ? {
      color: doorHandleColor,
      metalness: 0.7,
      roughness: 0.3,
    }
    : undefined

  // Get handle size from config (default to medium if not specified)
  const handleSize = (doorConfig as any).handleSize || "medium"
  const handleSizeScales = {
    small: 0.6,
    medium: 0.8,
    large: 1.0,
  }
  const handleScale = handleSizeScales[handleSize as keyof typeof handleSizeScales] || 0.8

  // Rotate Y-value here or override through doorConfig.handleRotation when testing orientations
  const doorHandleRotation = doorConfig?.handleRotation ?? DEFAULT_DOOR_HANDLE_ROTATION

  const renderDoorHandle = (key: string, position: [number, number, number], rotationOffsetY = 0) => {
    const finalRotation: [number, number, number] = [
      doorHandleRotation[0],
      wrapToPiRange(doorHandleRotation[1] + rotationOffsetY),
      doorHandleRotation[2],
    ]

    if (doorHandleModelUrl) {
      return (
        <Hardware3DComponent
          key={key}
          hardwareId={`${key}-${doorConfig?.handleType || "handle"}`}
          name={`Handle ${doorConfig?.handleType || "handle"}`}
          modelUrl={doorHandleModelUrl}
          position={position}
          rotation={finalRotation}
          scale={handleScale}
          materialOverride={handleMaterialOverride}
        />
      )
    }

    // Advanced fallback handle with realistic bar design
    const handleType = doorConfig?.handleType || "bar"

    if (handleType === "knob") {
      // Round knob handle
      return (
        <group key={key} position={position} rotation={finalRotation}>
          {/* Base plate */}
          <mesh position={[0, 0, -0.003]} castShadow>
            <cylinderGeometry args={[0.012, 0.012, 0.002, 32]} />
            <meshStandardMaterial color={doorHandleColor} metalness={0.8} roughness={0.2} envMapIntensity={1.5} />
          </mesh>
          {/* Mounting screws detail */}
          <mesh position={[0.008, 0, -0.0025]} castShadow>
            <cylinderGeometry args={[0.0015, 0.0015, 0.001, 8]} />
            <meshStandardMaterial color={doorHandleColor} metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[-0.008, 0, -0.0025]} castShadow>
            <cylinderGeometry args={[0.0015, 0.0015, 0.001, 8]} />
            <meshStandardMaterial color={doorHandleColor} metalness={0.7} roughness={0.4} />
          </mesh>
          {/* Knob sphere */}
          <mesh position={[0, 0, 0.008]} castShadow>
            <sphereGeometry args={[0.01, 32, 32]} />
            <meshStandardMaterial color={doorHandleColor} metalness={0.9} roughness={0.15} envMapIntensity={1.5} />
          </mesh>
        </group>
      )
    } else if (handleType === "shell" || handleType === "bow") {
      // Cup/shell handle
      return (
        <group key={key} position={position} rotation={finalRotation}>
          {/* Handle body - curved shell */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.04, 0.004, 16, 32, Math.PI]} />
            <meshStandardMaterial color={doorHandleColor} metalness={0.85} roughness={0.2} envMapIntensity={1.5} />
          </mesh>
          {/* Left mount */}
          <mesh position={[-0.04, 0, -0.002]} castShadow>
            <cylinderGeometry args={[0.005, 0.005, 0.004, 16]} />
            <meshStandardMaterial color={doorHandleColor} metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Left screw detail */}
          <mesh position={[-0.04, 0, -0.0035]} castShadow>
            <cylinderGeometry args={[0.0015, 0.0015, 0.001, 8]} />
            <meshStandardMaterial color={doorHandleColor} metalness={0.7} roughness={0.4} />
          </mesh>
          {/* Right mount */}
          <mesh position={[0.04, 0, -0.002]} castShadow>
            <cylinderGeometry args={[0.005, 0.005, 0.004, 16]} />
            <meshStandardMaterial color={doorHandleColor} metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Right screw detail */}
          <mesh position={[0.04, 0, -0.0035]} castShadow>
            <cylinderGeometry args={[0.0015, 0.0015, 0.001, 8]} />
            <meshStandardMaterial color={doorHandleColor} metalness={0.7} roughness={0.4} />
          </mesh>
        </group>
      )
    } else {
      // Default bar handle with detailed geometry
      return (
        <group key={key} position={position} rotation={finalRotation}>
          {/* Main bar */}
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <capsuleGeometry args={[0.006, 0.08, 8, 16]} />
            <meshStandardMaterial color={doorHandleColor} metalness={0.85} roughness={0.2} envMapIntensity={1.5} />
          </mesh>
          {/* Left end cap/mount */}
          <mesh position={[-0.045, 0, -0.003]} castShadow>
            <cylinderGeometry args={[0.008, 0.008, 0.006, 16]} />
            <meshStandardMaterial color={doorHandleColor} metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Left screw detail */}
          <mesh position={[-0.045, 0, -0.0055]} castShadow>
            <cylinderGeometry args={[0.002, 0.002, 0.001, 8]} />
            <meshStandardMaterial color={doorHandleColor} metalness={0.7} roughness={0.4} />
          </mesh>
          {/* Right end cap/mount */}
          <mesh position={[0.045, 0, -0.003]} castShadow>
            <cylinderGeometry args={[0.008, 0.008, 0.006, 16]} />
            <meshStandardMaterial color={doorHandleColor} metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Right screw detail */}
          <mesh position={[0.045, 0, -0.0055]} castShadow>
            <cylinderGeometry args={[0.002, 0.002, 0.001, 8]} />
            <meshStandardMaterial color={doorHandleColor} metalness={0.7} roughness={0.4} />
          </mesh>
        </group>
      )
    }
  }

  const drawerHandleModelUrl = getHandleModelUrl(drawerConfig?.handleType)
  const drawerHandleColor = drawerConfig?.handleColor || "#C0C0C0"
  const drawerHandleMaterialOverride = drawerHandleModelUrl
    ? {
      color: drawerHandleColor,
      metalness: 0.7,
      roughness: 0.3,
    }
    : undefined

  // Same override hook for drawer handles
  const drawerHandleRotation = drawerConfig?.handleRotation ?? DEFAULT_DRAWER_HANDLE_ROTATION

  const renderDrawerHandle = (key: string, position: [number, number, number]) => {
    if (drawerHandleModelUrl) {
      return (
        <Hardware3DComponent
          key={key}
          hardwareId={`${key}-${drawerConfig?.handleType || "handle"}`}
          name={`Handle ${drawerConfig?.handleType || "handle"}`}
          modelUrl={drawerHandleModelUrl}
          position={position}
          rotation={drawerHandleRotation}
          scale={0.7}
          materialOverride={drawerHandleMaterialOverride}
        />
      )
    }

    // Advanced fallback handle for drawers
    const handleType = drawerConfig?.handleType || "bar"

    if (handleType === "knob") {
      // Round knob handle for drawers
      return (
        <group key={key} position={position}>
          {/* Base plate */}
          <mesh position={[0, 0, -0.003]} castShadow>
            <cylinderGeometry args={[0.01, 0.01, 0.002, 32]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.8} roughness={0.2} envMapIntensity={1.5} />
          </mesh>
          {/* Mounting screws detail */}
          <mesh position={[0.006, 0, -0.0025]} castShadow>
            <cylinderGeometry args={[0.0012, 0.0012, 0.001, 8]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[-0.006, 0, -0.0025]} castShadow>
            <cylinderGeometry args={[0.0012, 0.0012, 0.001, 8]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.7} roughness={0.4} />
          </mesh>
          {/* Knob sphere */}
          <mesh position={[0, 0, 0.007]} castShadow>
            <sphereGeometry args={[0.008, 32, 32]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.9} roughness={0.15} envMapIntensity={1.5} />
          </mesh>
        </group>
      )
    } else if (handleType === "shell" || handleType === "bow") {
      // Cup/shell handle for drawers
      return (
        <group key={key} position={position}>
          {/* Handle body - curved shell */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.03, 0.003, 16, 32, Math.PI]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.85} roughness={0.2} envMapIntensity={1.5} />
          </mesh>
          {/* Left mount */}
          <mesh position={[-0.03, 0, -0.002]} castShadow>
            <cylinderGeometry args={[0.004, 0.004, 0.004, 16]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Left screw detail */}
          <mesh position={[-0.03, 0, -0.0035]} castShadow>
            <cylinderGeometry args={[0.0012, 0.0012, 0.001, 8]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.7} roughness={0.4} />
          </mesh>
          {/* Right mount */}
          <mesh position={[0.03, 0, -0.002]} castShadow>
            <cylinderGeometry args={[0.004, 0.004, 0.004, 16]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Right screw detail */}
          <mesh position={[0.03, 0, -0.0035]} castShadow>
            <cylinderGeometry args={[0.0012, 0.0012, 0.001, 8]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.7} roughness={0.4} />
          </mesh>
        </group>
      )
    } else {
      // Default bar handle for drawers - slightly smaller than door handles
      return (
        <group key={key} position={position}>
          {/* Main bar */}
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <capsuleGeometry args={[0.005, 0.06, 8, 16]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.85} roughness={0.2} envMapIntensity={1.5} />
          </mesh>
          {/* Left end cap/mount */}
          <mesh position={[-0.035, 0, -0.003]} castShadow>
            <cylinderGeometry args={[0.007, 0.007, 0.006, 16]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Left screw detail */}
          <mesh position={[-0.035, 0, -0.0055]} castShadow>
            <cylinderGeometry args={[0.0015, 0.0015, 0.001, 8]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.7} roughness={0.4} />
          </mesh>
          {/* Right end cap/mount */}
          <mesh position={[0.035, 0, -0.003]} castShadow>
            <cylinderGeometry args={[0.007, 0.007, 0.006, 16]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Right screw detail */}
          <mesh position={[0.035, 0, -0.0055]} castShadow>
            <cylinderGeometry args={[0.0015, 0.0015, 0.001, 8]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.7} roughness={0.4} />
          </mesh>
        </group>
      )
    }
  }

  const beveledTopGeometry = useMemo(() => {
    if (bevelType === "without") {
      return null
    }

    const halfThickness = panelThickness / 2
    const frontLeftLocalTopY = frontLeftTopY - height / 2
    const frontRightLocalTopY = frontRightTopY - height / 2
    const backLeftLocalTopY = backLeftTopY - height / 2
    const backRightLocalTopY = backRightTopYReal - height / 2
    const backLeftLocalBottomY = backLeftBottomY - height / 2
    const backRightLocalBottomY = backRightBottomY - height / 2

    const geometry = new THREE.BufferGeometry()
    const vertices: THREE.Vector3[] = []
    const indices: number[] = []

    // Add vertices for the top surface
    vertices.push(
      new THREE.Vector3(-halfInnerWidth, frontLeftLocalTopY, frontZ),
      new THREE.Vector3(halfInnerWidth, frontRightLocalTopY, frontZ),
      new THREE.Vector3(halfInnerWidth, backRightLocalTopY, backZ),
      new THREE.Vector3(-halfInnerWidth, backLeftLocalTopY, backZ),
    )

    // Add vertices for the bottom surface (adjusted for thickness)
    const bottomZ = usesBackDepthTrim ? backZ : -depth / 2
    const bottomOffset = panelThickness
    vertices.push(
      new THREE.Vector3(-halfInnerWidth, frontLeftLocalTopY - bottomOffset, frontZ),
      new THREE.Vector3(halfInnerWidth, frontRightLocalTopY - bottomOffset, frontZ),
      new THREE.Vector3(halfInnerWidth, backRightLocalTopY - bottomOffset, bottomZ),
      new THREE.Vector3(-halfInnerWidth, backLeftLocalTopY - bottomOffset, bottomZ),
    )

    // Define indices for faces
    indices.push(
      0,
      1,
      2,
      0,
      2,
      3, // Top face
      4,
      6,
      5,
      4,
      7,
      6, // Bottom face (shifted by 4 indices)
    )

    // Add side faces
    if (bevelType === "left" || bevelType === "right") {
      // Left bevel side panel
      indices.push(0, 4, 5, 0, 5, 1)
      // Right bevel side panel
      indices.push(1, 5, 6, 1, 6, 2)
    } else if (bevelType === "back") {
      // Back bevel side panel
      indices.push(2, 6, 7, 2, 7, 3)
    }

    // Add front and side panel connections
    indices.push(0, 3, 7, 0, 7, 4) // Left side panel
    indices.push(1, 2, 6, 1, 6, 5) // Right side panel
    // Add indices for faces connecting top and bottom edges
    indices.push(0, 1, 5, 0, 5, 4) // Front panel left edge
    indices.push(1, 2, 6, 1, 6, 5) // Front panel right edge (if not beveled left/right)
    indices.push(2, 3, 7, 2, 7, 6) // Back panel right edge (if not beveled back)
    indices.push(3, 0, 4, 3, 4, 7) // Back panel left edge (if not beveled back)

    // Adjust side face indices based on bevel type for a cleaner geometry
    if (bevelType === "left") {
      // Left side panel
      indices.push(0, 4, 5, 0, 5, 1)
      // Right side panel
      indices.push(1, 5, 6, 1, 6, 2)
    } else if (bevelType === "right") {
      // Left side panel
      indices.push(0, 4, 5, 0, 5, 1)
      // Right side panel
      indices.push(1, 5, 6, 1, 6, 2)
    } else if (bevelType === "back") {
      // Left side panel
      indices.push(0, 4, 5, 0, 5, 1)
      // Right side panel
      indices.push(1, 5, 6, 1, 6, 2)
      // Back panel
      indices.push(2, 6, 7, 2, 7, 3)
    }

    const positions = new Float32Array(vertices.length * 3)
    vertices.forEach((vertex, index) => {
      positions[index * 3] = vertex.x
      positions[index * 3 + 1] = vertex.y
      positions[index * 3 + 2] = vertex.z
    })

    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    return geometry
  }, [
    bevelType,
    panelThickness,
    halfInnerWidth,
    frontZ,
    backZ,
    frontLeftTopY,
    frontRightTopY,
    backLeftTopY,
    backRightTopYReal,
    backLeftBottomY,
    backRightBottomY,
    usesBackDepthTrim,
    depth,
    height,
  ])

  const shouldRenderBasePlate =
    baseConfig &&
    baseConfig.category !== "foundations" &&
    baseConfig.category !== "supports" &&
    baseConfig.type !== "legs" &&
    !baseConfig.disabled

  // Base hardware and accessories rendering
  const legHeight =
    baseConfig?.type === "legs" ? (baseConfig.targetHeightCm ? baseConfig.targetHeightCm / 100 : 0.1) : 0
  const baseHeight = shouldRenderBasePlate ? (baseConfig?.height ?? 0.1) : 0

  // When legs are present, raise furniture by leg height so bottom connects to leg tops
  const furnitureY = baseHeight + legHeight + height / 2

  return (
    <group position={position}>
      <BaseHardwareInstances
        baseConfig={baseConfig}
        width={width}
        depth={depth}
        furnitureHeight={height}
        baseHeight={baseHeight}
        materialColor={bodyColor}
        panelThickness={panelThickness}
        innerWidth={innerWidth}
        innerDepth={innerDepth}
      />
      {/* Base/Plinth - positioned on ground, uses body material texture */}
      {shouldRenderBasePlate && (
        <mesh position={[0, baseHeight / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[width, baseHeight, depth]} />
          <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
        </mesh>
      )}

      {/* Main furniture structure - positioned above base */}
      <group position={[0, furnitureY, 0]}>
        {/* Left side panel - using body material texture */}
        <mesh
          position={[-width / 2 + panelThickness / 2, leftPanelCenterY, 0]}
          castShadow
          receiveShadow
          onClick={onPanelClick}
          onPointerDown={onPanelMouseDown}
        >
          {leftPanelGeometry ? (
            <primitive object={leftPanelGeometry} attach="geometry" />
          ) : (
            <boxGeometry args={[panelThickness, leftPanelHeight, depth]} />
          )}
          <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
        </mesh>

        {/* Right side panel - using body material texture */}
        <mesh
          position={[width / 2 - panelThickness / 2, rightPanelCenterY, 0]}
          castShadow
          receiveShadow
          onClick={onPanelClick}
          onPointerDown={onPanelMouseDown}
        >
          {rightPanelGeometry ? (
            <primitive object={rightPanelGeometry} attach="geometry" />
          ) : (
            <boxGeometry args={[panelThickness, rightPanelHeight, depth]} />
          )}
          <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
        </mesh>

        {/* Top panel - using body material texture */}
        {beveledTopGeometry ? (
          <mesh castShadow receiveShadow onClick={onPanelClick} onPointerDown={onPanelMouseDown}>
            <primitive object={beveledTopGeometry} attach="geometry" />
            <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
          </mesh>
        ) : (
          <mesh
            position={[0, height / 2 - panelThickness / 2, 0]}
            castShadow
            receiveShadow
            onClick={onPanelClick}
            onPointerDown={onPanelMouseDown}
          >
            <boxGeometry args={[width - 2 * panelThickness, panelThickness, depth]} />
            <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
          </mesh>
        )}

        {/* Bottom panel - using body material texture */}
        <mesh
          position={[0, -height / 2 + panelThickness / 2, 0]}
          castShadow
          receiveShadow
          onClick={onPanelClick}
          onPointerDown={onPanelMouseDown}
        >
          <boxGeometry args={[width - 2 * panelThickness, panelThickness, depth]} />
          <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
        </mesh>

        {/* Back panel - using back material texture */}
        {backPanelGeometry ? (
          <mesh castShadow receiveShadow onClick={onPanelClick} onPointerDown={onPanelMouseDown}>
            <primitive object={backPanelGeometry} attach="geometry" />
            <MaterialTexture materialId={backMaterialId} fallbackColor={backColor} />
          </mesh>
        ) : (
          <mesh
            position={[0, backPanelCenterY, -depth / 2 + backPanelThickness / 2 + effectiveBackInset]}
            castShadow
            receiveShadow
            onClick={onPanelClick}
            onPointerDown={onPanelMouseDown}
          >
            <boxGeometry
              args={[width - 2 * panelThickness + backPanelSideExtension * 2, backPanelHeight, backPanelThickness]}
            />
            <MaterialTexture materialId={backMaterialId} fallbackColor={backColor} />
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
              onClick={onShelfClick}
              onPointerDown={onShelfMouseDown}
            >
              <boxGeometry args={[width - panelThickness * 2, panelThickness, depth - panelThickness]} />
              <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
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
              onClick={onDividerClick}
              onPointerDown={onDividerMouseDown}
            >
              <boxGeometry args={[panelThickness, height - panelThickness * 2, depth - panelThickness]} />
              <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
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
            bevelConfig,
          )

          // Skip rendering if compartment is too small (likely clipped by bevel)
          if (compartmentBounds.width < panelThickness * 2 || compartmentBounds.height < panelThickness * 2) {
            console.log("🚫 Skipping divider in clipped compartment:", divider.id)
            return null
          }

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
                onClick={onDividerClick}
                onPointerDown={onDividerMouseDown}
              >
                <boxGeometry args={[compartmentBounds.width, panelThickness, compartmentBounds.depth]} />
                <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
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
                onClick={onDividerClick}
                onPointerDown={onDividerMouseDown}
              >
                <boxGeometry args={[panelThickness, compartmentBounds.height, compartmentBounds.depth]} />
                <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
              </mesh>
            )
          }
        })}

        {/* Interior fixtures driven by compartment configurations */}
        {compartmentInteriorElements}

        {/* Door assemblies with handles */}
        {doorAssemblies.length > 0 &&
          doorAssemblies.map((door) => (
            <group key={door.key} position={door.hingePosition} rotation={door.rotation}>
              <mesh position={door.meshPosition} castShadow receiveShadow>
                <primitive object={door.geometry} attach="geometry" />
                <MaterialTexture materialId={frontMaterialId} fallbackColor={frontColor} />
              </mesh>
              {renderDoorHandle(door.handleKey, door.handlePosition, door.handleRotationOffsetY)}
            </group>
          ))}

        {/* Drawer fronts with handles */}
        {drawerConfig?.hasDrawers &&
          drawerConfig.count > 0 &&
          (() => {
            const count = Math.max(1, Math.floor(drawerConfig.count))
            const frontThickness = 0.018
            const gap = 0.004
            const frontSurfaceZ = depth / 2 - frontThickness / 2 + 0.001
            const usableHeight = height - panelThickness * 2
            const eachFrontHeight = Math.max((usableHeight - gap * (count + 1)) / count, 0.05)
            const frontWidth = Math.max(width - panelThickness * 2, panelThickness * 2)
            const handleOffsetZ = frontThickness / 2 + 0.002

            const items: React.ReactNode[] = []
            for (let i = 0; i < count; i++) {
              const centerY = -height / 2 + panelThickness + gap * (i + 1) + eachFrontHeight * (i + 0.5)
              const key = `drawer-front-${i}`
              items.push(
                <group key={key} position={[0, centerY, frontSurfaceZ]}>
                  <mesh castShadow receiveShadow>
                    <boxGeometry args={[frontWidth, eachFrontHeight, frontThickness]} />
                    <MaterialTexture materialId={frontMaterialId} fallbackColor={frontColor} />
                  </mesh>
                  {renderDrawerHandle(`drawer-handle-${i}`, [0, 0, handleOffsetZ])}
                </group>,
              )
            }
            return items
          })()}

        {/* Selection outline for better visibility */}
        {isSelected && (
          <>
            <mesh>
              <boxGeometry args={[width + 0.01, height + 0.01, depth + 0.01]} />
              <meshBasicMaterial color="#00ff00" wireframe transparent opacity={0.3} />
            </mesh>
            <DimensionOverlay width={width} height={height} depth={depth} />
          </>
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
  bevelConfig,
  doorsOpen = false,
  doorConfig,
  drawerConfig,
  showFasteners,
  showWalls = false,
  showDoors = true,
  customDividers = [],
  compartmentConfigs = [],
  floorTexture,
  wallColor,
  wallTexture,
  onSelectionChange,
  onToggleDoors, // Added from updates
}: FurnitureBuilderCanvasProps & { compartmentConfigs?: CompartmentInteriorConfig[] }) {
  const canvasRef = useRef<HTMLDivElement>(null)
  const [isDraggingFurniture, setIsDraggingFurniture] = useState(false)
  const [showGrid] = useState(true)
  const [isOver, setIsOver] = useState(false)
  const [isClient, setIsClient] = useState(false)
  const [hideDoors, setHideDoors] = useState(true)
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

  const cameraRef = useRef<THREE.Camera | null>(null)
  const orbitControlsRef = useRef<any>(null)

  // Get furniture data from store
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const updateFurniturePosition = useFurnitureStore((state) => state.updateFurniturePosition)
  const updateFurnitureRotation = useFurnitureStore((state) => state.updateFurnitureRotation)
  const updateFurnitureConfiguration = useFurnitureStore((state) => state.updateFurnitureConfiguration)
  const selectFurniture = useFurnitureStore((state) => state.selectFurniture)
  const addFurniture = useFurnitureStore((state) => state.addFurniture)
  const cloneFurniture = useFurnitureStore((state) => state.addFurniture)
  const removeFurniture = useFurnitureStore((state) => state.removeFurniture)

  // Set client-side flag
  useEffect(() => {
    setIsClient(true)
  }, [])

  console.log("🎨 FurnitureBuilderCanvas received custom dividers:", customDividers)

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
            backPanelConfig: {
              inset: false,
              thickness: 8,
              noOffset: false,
              material: materialProps?.material || "premium-decor",
              color: materialProps?.materialColor || "#FFFFFF",
            },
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
        onSelectionChange?.(newItem.id)
        console.log("Furniture placed at safe position:", newItem)
      } catch (error) {
        console.error("Error placing furniture:", error)
      }
    },
    [roomFurniture, addFurniture, selectFurniture, onSelectionChange, materialProps, baseConfig, showFasteners],
  )

  // Handle furniture click to select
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

  const setDoorHandleRotation = useCallback(
    (id: string, rotation: [number, number, number]) => {
      const furniture = roomFurniture.find((item) => item.id === id)
      if (!furniture?.configuration?.doorConfig?.hasDoors) return

      updateFurnitureConfiguration(id, {
        ...furniture.configuration,
        doorConfig: {
          ...furniture.configuration.doorConfig,
          handleRotation: rotation,
        },
      })
    },
    [roomFurniture, updateFurnitureConfiguration],
  )

  const adjustDoorHandleRotation = useCallback(
    (id: string, deltaY: number) => {
      const furniture = roomFurniture.find((item) => item.id === id)
      if (!furniture?.configuration?.doorConfig?.hasDoors) return

      const current = furniture.configuration.doorConfig.handleRotation ?? DEFAULT_DOOR_HANDLE_ROTATION
      const next: [number, number, number] = [current[0], wrapToPiRange(current[1] + deltaY), current[2]]
      setDoorHandleRotation(id, next)
    },
    [roomFurniture, setDoorHandleRotation],
  )

  // New: rotate door handle by specific axis (x|y|z)
  const adjustDoorHandleRotationAxis = useCallback(
    (id: string, axis: "x" | "y" | "z", delta: number) => {
      const furniture = roomFurniture.find((item) => item.id === id)
      if (!furniture?.configuration?.doorConfig?.hasDoors) return

      const current = furniture.configuration.doorConfig.handleRotation ?? DEFAULT_DOOR_HANDLE_ROTATION
      const next: [number, number, number] = [current[0], current[1], current[2]]
      const idx = axis === "x" ? 0 : axis === "y" ? 1 : 2
      next[idx] = wrapToPiRange(next[idx] + delta)
      setDoorHandleRotation(id, next)
    },
    [roomFurniture, setDoorHandleRotation],
  )

  const resetDoorHandleRotation = useCallback(
    (id: string) => {
      setDoorHandleRotation(id, DEFAULT_DOOR_HANDLE_ROTATION)
    },
    [setDoorHandleRotation],
  )

  const setDrawerHandleRotation = useCallback(
    (id: string, rotation: [number, number, number]) => {
      const furniture = roomFurniture.find((item) => item.id === id)
      if (!furniture?.configuration?.drawerConfig?.hasDrawers) return

      updateFurnitureConfiguration(id, {
        ...furniture.configuration,
        drawerConfig: {
          ...furniture.configuration.drawerConfig,
          handleRotation: rotation,
        },
      })
    },
    [roomFurniture, updateFurnitureConfiguration],
  )

  const adjustDrawerHandleRotation = useCallback(
    (id: string, deltaY: number) => {
      const furniture = roomFurniture.find((item) => item.id === id)
      if (!furniture?.configuration?.drawerConfig?.hasDrawers) return

      const current = furniture.configuration.drawerConfig.handleRotation ?? DEFAULT_DRAWER_HANDLE_ROTATION
      const next: [number, number, number] = [current[0], wrapToPiRange(current[1] + deltaY), current[2]]
      setDrawerHandleRotation(id, next)
    },
    [roomFurniture, setDrawerHandleRotation],
  )

  // New: rotate drawer handle by specific axis (x|y|z)
  const adjustDrawerHandleRotationAxis = useCallback(
    (id: string, axis: "x" | "y" | "z", delta: number) => {
      const furniture = roomFurniture.find((item) => item.id === id)
      if (!furniture?.configuration?.drawerConfig?.hasDrawers) return

      const current = furniture.configuration.drawerConfig.handleRotation ?? DEFAULT_DRAWER_HANDLE_ROTATION
      const next: [number, number, number] = [current[0], current[1], current[2]]
      const idx = axis === "x" ? 0 : axis === "y" ? 1 : 2
      next[idx] = wrapToPiRange(next[idx] + delta)
      setDrawerHandleRotation(id, next)
    },
    [roomFurniture, setDrawerHandleRotation],
  )

  const resetDrawerHandleRotation = useCallback(
    (id: string) => {
      setDrawerHandleRotation(id, DEFAULT_DRAWER_HANDLE_ROTATION)
    },
    [setDrawerHandleRotation],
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

  // Handle furniture click to select
  const handleFurnitureClick = useCallback(
    (furnitureId: string, event: any) => {
      console.log("🎨 Handling furniture click for ID:", furnitureId)
      event.stopPropagation() // Prevent click from propagating to the canvas
      selectFurniture(furnitureId)
      onSelectionChange?.(furnitureId)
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

    // Convert dimensions from cm to meters and get half dimensions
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

      if (
        checkFurnitureCollision(testFurniture, {
          position: furniture.position,
          dimensions: furniture.dimensions || { width: 80, height: 180, depth: 60 },
        })
      ) {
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
      <ErrorBoundary fallback={<ErrorFallback error={null} />}>
        <Suspense fallback={<CanvasLoader />}>
          <Canvas
            shadows
            camera={{ position: [5, 5, 5], fov: 50 }}
            gl={{ antialias: true, alpha: false }}
            onCreated={({ camera }) => {
              cameraRef.current = camera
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
            <RoomWalls
              showWalls={showWalls}
              floorTextureUrl={floorTexture}
              wallColor={wallColor}
              wallTextureUrl={wallTexture}
            />

            {/* Grid */}
            {showGrid && (
              <group position={[0, 0, 0]}>
                <FloorPlane textureUrl={floorTexture} />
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
              const doorHandleRotationValue =
                item.configuration?.doorConfig?.handleRotation ?? DEFAULT_DOOR_HANDLE_ROTATION
              const drawerHandleRotationValue =
                item.configuration?.drawerConfig?.handleRotation ?? DEFAULT_DRAWER_HANDLE_ROTATION
              const doorRotTextX = `${radiansToDegrees(doorHandleRotationValue[0]).toFixed(0)}°`
              const doorRotTextY = `${radiansToDegrees(doorHandleRotationValue[1]).toFixed(0)}°`
              const doorRotTextZ = `${radiansToDegrees(doorHandleRotationValue[2]).toFixed(0)}°`
              const drawerRotTextX = `${radiansToDegrees(drawerHandleRotationValue[0]).toFixed(0)}°`
              const drawerRotTextY = `${radiansToDegrees(drawerHandleRotationValue[1]).toFixed(0)}°`
              const drawerRotTextZ = `${radiansToDegrees(drawerHandleRotationValue[2]).toFixed(0)}°`

              console.log(`🎨 Rendering furniture ${item.id} with custom dividers:`, itemCustomDividers)

              return (
                <group key={item.id} position={item.position} rotation={item.rotation || [0, 0, 0]}>
                  <DetailedFurnitureModel
                    type={item.type}
                    dimensions={item.dimensions || { width: 80, height: 180, depth: 30 }}
                    position={[0, 0, 0]} // Position relative to group
                    materialColor={item.configuration?.materialColor || "#FFFFFF"}
                    colorConfig={item.configuration?.colorConfig}
                    baseConfig={item.configuration?.baseConfig}
                    bevelConfig={item.bevelConfig}
                    isSelected={isSelected}
                    shelfCount={item.configuration?.shelfCount || 0}
                    columnCount={item.configuration?.columnCount || 0}
                    customDividers={itemCustomDividers}
                    compartmentConfigs={item.configuration?.compartmentConfigs || []}
                    doorConfig={item.configuration?.doorConfig}
                    drawerConfig={item.configuration?.drawerConfig}
                    onPanelClick={(event) => handleFurnitureClick(item.id, event)}
                    onShelfClick={(event) => handleFurnitureClick(item.id, event)}
                    onDividerClick={(event) => handleFurnitureClick(item.id, event)}
                    onPanelMouseDown={(event) => handleFurnitureMouseDown(item.id, item.position, event)}
                    onShelfMouseDown={(event) => handleFurnitureMouseDown(item.id, item.position, event)}
                    onDividerMouseDown={(event) => handleFurnitureMouseDown(item.id, item.position, event)}
                    doorsOpen={item.id === selectedFurnitureId ? doorsOpen : item.configuration?.doorsOpen || false}
                    showDoors={!hideDoors}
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

      {/* Show/Hide Doors Button */}
      {selectedFurnitureId &&
        roomFurniture.find((f) => f.id === selectedFurnitureId)?.configuration?.doorConfig?.hasDoors && (
          <button
            onClick={() => setHideDoors(!hideDoors)}
            className="absolute top-16 left-4 bg-white hover:bg-gray-100 text-gray-800 px-3 py-2 rounded-lg shadow-lg border border-gray-300 transition-all duration-200 flex items-center gap-2 text-sm font-medium z-10"
            title={hideDoors ? "Show Doors" : "Hide Doors"}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {hideDoors ? (
                <>
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </>
              ) : (
                <>
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </>
              )}
            </svg>
            {hideDoors ? "Show Doors" : "Hide Doors"}
          </button>
        )}

      {selectedFurnitureId &&
        roomFurniture.find((f) => f.id === selectedFurnitureId)?.configuration?.doorConfig?.hasDoors &&
        !hideDoors &&
        onToggleDoors && (
          <button
            onClick={onToggleDoors}
            className="absolute top-16 left-44 bg-white hover:bg-gray-100 text-gray-800 px-3 py-2 rounded-lg shadow-lg border border-gray-300 transition-all duration-200 flex items-center gap-2 text-sm font-medium z-10"
            title={doorsOpen ? "Close Doors" : "Open Doors"}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {doorsOpen ? (
                <>
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="M9 3v18" />
                </>
              ) : (
                <>
                  <path d="M13 3H4a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h9" />
                  <path d="M13 3h7a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-7" />
                  <path d="M13 12h8" />
                </>
              )}
            </svg>
            {doorsOpen ? "Close Doors" : "Open Doors"}
          </button>
        )}
    </div>
  )
}
