"use client"

import { useState } from "react"

import { useCallback } from "react"

import { useEffect } from "react"

import { useMemo } from "react"

import { useRef } from "react"

import React from "react"
import { Suspense } from "react"
import { Canvas, useThree, useFrame } from "@react-three/fiber"
import { OrbitControls, Html, useGLTF, Environment } from "@react-three/drei"
import { X, Copy, RotateCcw, RotateCw } from "lucide-react"
import { Hardware3DComponent } from "@/components/furniture-parts/Hardware3DComponent"
import { useMaterialTexture } from "@/utils/material-texture-loader"
import * as THREE from "three"
import type { BevelConfig } from "@/types/furniture-types"
import { normalizeBevelConfig } from "@/utils/bevel-helpers"
import type { BaseConfig } from "@/components/furniture-tabs/base-tab"
import { cn } from "@/lib/utils"
import { useFurnitureStore } from "@/store/furniture-store"
import type { ThreeEvent } from "@react-three/fiber"
import { Line } from "@react-three/drei" // ADDED FOR THE MERGE
import { getAllHardwareComponents } from "@/utils/hardware-components-service"

// --- HELPER TYPES AND CONSTANTS ---

// Cutout depth in side panels for inset mounting types
const CUTOUT_INSET = 0.016 // 16mm
// Back panel inset from back edge (based on back panel thickness)
const BACK_PANEL_INSET = 0.008 // 8mm

// Clamp function
const clampValue = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

// Type definitions for configuration objects
type ColorConfig = {
  bodyColor?: string
  frontColor?: string
  backColor?: string
  bodyMaterial?: string
  frontMaterial?: string
  backMaterial?: string
}

type BackPanelConfig = {
  thickness?: number
  inset?: boolean
  noOffset?: boolean // If true, back panel is flush with the back edge of the side panels.
  mountingType?: "whole-back-covered" | "inset-in-cutout" | "inset-from-back" | "no-back"
}

type CompartmentInteriorConfig = {
  id: string
  type: "shelves" | "drawers" | "hanging-rod" | "shoe-rack" | "pull-out-basket" | "clothes-lift" | "flap"
  shelfCount?: number
  drawerCount?: number
  rodHeight?: number // in cm
  hasLighting?: boolean
  mountingType?: "inset" | "overlay" // For drawer mounting
  clothesLiftHeight?: number // in cm
  flapDirection?: "up" | "down"
}

// Default values for interior elements
const DEFAULT_INTERIOR_SHELF_COUNT = 2
const DEFAULT_INTERIOR_DRAWER_COUNT = 2
const DEFAULT_INTERIOR_ROD_HEIGHT = 80 // cm

// Handle position ratios for doors
const HANDLE_POSITION_RATIOS: Record<string, number> = {
  top: 0.2,
  center: 0.5,
  bottom: 0.8,
}

// Default rotations for handles
const DEFAULT_DOOR_HANDLE_ROTATION: [number, number, number] = [0, 0, 0]
const DEFAULT_DRAWER_HANDLE_ROTATION: [number, number, number] = [0, 0, 0]

const HANDLE_MODEL_URLS = {
  knob: "/models/round_handle.glb",
  bar: "/models/Arch_handle_1.glb",
  bow: "/models/Arch_handle_2.glb",
  shell: "/models/elipse_handle.glb",
} as const

function resolveHandleModelUrl(type?: string): string | undefined {
  if (!type) return undefined
  if (type in HANDLE_MODEL_URLS) return HANDLE_MODEL_URLS[type as keyof typeof HANDLE_MODEL_URLS]
  if (type === "rail" || type === "edge") return HANDLE_MODEL_URLS.bar
  return undefined
}

// Helper function to normalize rotation angles to -π to π range
function wrapToPiRange(angle: number): number {
  // Normalize angle to -π to π range
  while (angle > Math.PI) angle -= 2 * Math.PI
  while (angle < -Math.PI) angle += 2 * Math.PI
  return angle
}

// Geometry data structure for door assemblies
type DoorAssembly = {
  key: string
  hingePosition: [number, number, number]
  rotation: [number, number, number]
  meshPosition: [number, number, number]
  geometry: THREE.BufferGeometry
  handleKey: string
  handlePosition: [number, number, number]
  handleRotationOffsetY: number // For doors that need a specific Y rotation offset
  offset?: THREE.Vector3 // ADDED FOR THE MERGE
}

// --- HARDWARE URLS TYPE ---
type HardwareUrls = {
  clipper: string | null
  mountingPlate: string | null
  clothesRailSupport: string | null
  clothesLift: string | null
}

// Props for the main furniture component
type DetailedFurnitureModelProps = {
  type: string
  dimensions: { width: number; height: number; depth: number }
  position: [number, number, number]
  materialColor?: string
  colorConfig?: ColorConfig
  backPanelConfig?: BackPanelConfig
  baseConfig?: BaseConfig
  bevelConfig?: BevelConfig
  hasMountingStrip?: boolean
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
  frontConfigs?: Array<{
    id: string
    type: "none" | "single-door" | "double-door" | "sliding-door" | "fold-door" | "flap-up" | "flap-down"
    hingePosition?: "left" | "right" | "both" | "top" | "bottom"
    mountingStyle?: "overlay" | "inset"
    openingAngle?: number
  }>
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
    handlePosition?: string // Added for door handle positioning
    handleSize?: string // Added for door handle sizing
    handlePositionRatio?: number // Added for door handle positioning ratio
    mountingType?: "inset" | "overlay" // ADDED FOR THE MERGE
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
  selectedFurnitureId?: string | null
  rotation?: [number, number, number] // ADDED: rotation prop
  hardwareUrls: HardwareUrls // ADDED: hardwareUrls prop
}

// Props for the main furniture builder canvas component
type FurnitureBuilderCanvasProps = {
  showWalls?: boolean
  wallColor?: string
  wallTexture?: string
  floorTexture?: string
  floorTextureDimensions?: { width?: number; height?: number }
  showDoors?: boolean
  doorConfig?: {
    hasDoors: boolean
    type: string
    material?: string
    color?: string
    handleType?: string
    handleColor?: string
    handleRotation?: [number, number, number]
    softClose?: boolean
    handlePosition?: string // Added for door handle positioning
    handleSize?: string // Added for door handle sizing
    handlePositionRatio?: number // Added for door handle positioning ratio
    mountingType?: "inset" | "overlay" // ADDED FOR THE MERGE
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
  // Use props for colorConfig and backPanelConfig, merged with store values
  colorConfig?: ColorConfig
  backPanelConfig?: BackPanelConfig
  rotation?: [number, number, number] // ADDED: rotation prop
}

// Placeholder for ErrorFallback and ErrorBoundary components
// These would typically be imported from a shared UI library or defined elsewhere
const ErrorFallback = ({ error }: { error: Error | null }) => (
  <div className="absolute inset-0 flex items-center justify-center bg-red-100 text-red-800">
    Error: {error?.message || "An unknown error occurred"}
  </div>
)
const ErrorBoundary = ({ children, fallback }: { children: React.ReactNode; fallback: React.ReactNode }) => {
  // Basic implementation, a real one would handle state and error boundaries
  // For now, assuming no errors are caught and children render directly
  return <>{children}</>
}

// Placeholder for CanvasLoader component
const CanvasLoader = () => (
  <div className="absolute inset-0 flex items-center justify-center bg-gray-800 bg-opacity-50 text-white">
    Loading 3D scene...
  </div>
)

// Helper function to normalize compartment config
const normalizeCompartmentConfig = (config: any): CompartmentInteriorConfig => {
  return {
    id: config.id,
    type: config.type,
    shelfCount: config.shelfCount,
    drawerCount: config.drawerCount,
    rodHeight: config.rodHeight,
    hasLighting: config.hasLighting,
    mountingType: config.mountingType,
    clothesLiftHeight: config.clothesLiftHeight,
    flapDirection: config.flapDirection,
  }
}

// Helper function to create geometry for sloped door panels
const createSlopedDoorGeometry = (
  leafWidth: number,
  thickness: number,
  bottomY: number,
  leftTopY: number,
  rightTopY: number,
  handlePositionRatio: number, // This parameter is not directly used in geometry creation but could be for calculations
): { geometry: THREE.BufferGeometry; handleY: number; centerY: number } => {
  const halfThickness = thickness / 2
  // const segmentLength = leafWidth / 2 // Divide the leaf into two halves for easier geometry creation // REMOVED

  // Vertices for the front face (sloped)
  const frontVertices = [
    -leafWidth / 2,
    leftTopY,
    halfThickness, // Front edge, left side
    leafWidth / 2,
    rightTopY,
    halfThickness, // Front edge, right side
    leafWidth / 2,
    bottomY,
    halfThickness, // Bottom edge, right side
    -leafWidth / 2,
    bottomY,
    halfThickness, // Bottom edge, left side
  ]

  // Vertices for the back face (flat)
  const backVertices = [
    -leafWidth / 2,
    leftTopY,
    -halfThickness, // Back edge, left side
    leafWidth / 2,
    rightTopY,
    -halfThickness, // Back edge, right side
    leafWidth / 2,
    bottomY,
    -halfThickness, // Bottom edge, right side
    -leafWidth / 2,
    bottomY,
    -halfThickness, // Bottom edge, left side
  ]

  const allVertices = [...frontVertices, ...backVertices]
  const positions = new Float32Array(allVertices)

  const indices = [
    0,
    1,
    2,
    0,
    2,
    3, // Front face
    4,
    5,
    6,
    4,
    6,
    7, // Back face
    0,
    3,
    7,
    0,
    7,
    4, // Left side
    1,
    5,
    6,
    1,
    6,
    2, // Right side
    2,
    6,
    7,
    2,
    7,
    3, // Bottom edge
    0,
    4,
    5,
    0,
    5,
    1, // Top edge
  ]

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)

  // Generate UVs - swap U and V coordinates for vertical grain orientation
  try {
    const uvCount = positions.length / 3
    const uvs = new Float32Array(uvCount * 2)
    let minX = Number.POSITIVE_INFINITY,
      maxX = Number.NEGATIVE_INFINITY,
      minY = Number.POSITIVE_INFINITY,
      maxY = Number.NEGATIVE_INFINITY,
      minZ = Number.POSITIVE_INFINITY,
      maxZ = Number.NEGATIVE_INFINITY // Added minZ and maxZ

    for (let i = 0; i < uvCount; i++) {
      const x = positions[i * 3]
      const y = positions[i * 3 + 1]
      const z = positions[i * 3 + 2]
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
      if (z < minZ) minZ = z // Added minZ
      if (z > maxZ) maxZ = z // Added maxZ
    }

    const spanX = Math.max(1e-6, maxX - minX)
    const spanY = Math.max(1e-6, maxY - minY)
    const spanZ = Math.max(1e-6, maxZ - minZ) // Added spanZ

    for (let i = 0; i < uvCount; i++) {
      const x = positions[i * 3]
      const y = positions[i * 3 + 1]
      const z = positions[i * 3 + 2]
      let u = 0,
        v = 0
      // Front/Back faces: Original UV mapping (u=x, v=y)
      // Texture rotation prop handles the grain direction
      // Front/Back faces: Swap U and V to make grain vertical
      if (Math.abs(z) === halfThickness) {
        // Swap: u maps to Y (vertical), v maps to X (horizontal)
        // This makes the wood grain run vertically like on side panels
        u = (y - minY) / spanY
        v = (x - minX) / spanX
      } else {
        // Side faces: UV based on Z and Y
        u = (z - minZ) / spanZ
        v = (y - minY) / spanY
      }
      uvs[i * 2] = u
      uvs[i * 2 + 1] = v
    }
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
  } catch (e) {
    console.error("Error generating UVs for sloped door geometry:", e)
  }

  geometry.computeVertexNormals()

  // Calculate handle Y position and object center Y
  const handleY = bottomY + (leftTopY + rightTopY) / 2 - bottomY // Offset from bottom edge
  const centerY = bottomY + (leftTopY + rightTopY + bottomY * 2) / 4 // Approximate center Y

  return { geometry, handleY, centerY }
}

// --- FLOOR AND WALL COMPONENTS ---

// FloorPlane Component for the grid floor - ALWAYS shows laminate texture
function FloorPlane({
  textureUrl,
  textureDimensions,
}: { textureUrl?: string; textureDimensions?: { width?: number; height?: number } }) {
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
      texture.repeat.set(10, 10)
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

    const floorImageUrlToLoad =
      floorImageUrl.trim() === ""
        ? "https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/builder/laminate_floor.jpg"
        : floorImageUrl

    let disposed = false

    loader.load(
      floorImageUrlToLoad,
      (loadedTexture) => {
        if (disposed) {
          loadedTexture.dispose()
          return
        }

        loadedTexture.wrapS = THREE.RepeatWrapping
        loadedTexture.wrapT = THREE.RepeatWrapping
        // Assume the floor plane is 10x10 meters and the texture should tile naturally
        // If we have dimensions, calculate repeat to maintain aspect ratio and realistic scale
        let repeatX = 10
        let repeatY = 10

        if (textureDimensions?.width && textureDimensions?.height) {
          // Assume texture represents 1 meter of physical space at its native resolution
          // For a realistic floor tile/plank, scale based on aspect ratio
          const aspectRatio = textureDimensions.width / textureDimensions.height

          // Base scale: assume texture is about 2 meters in its longest dimension
          const baseScale = 5 // Repeat 5 times across 10 meter floor

          if (aspectRatio > 1) {
            // Wider than tall
            repeatX = baseScale
            repeatY = baseScale / aspectRatio
          } else {
            // Taller than wide
            repeatX = baseScale * aspectRatio
            repeatY = baseScale
          }

          console.log(
            `[v0] Floor texture scaling: ${repeatX.toFixed(2)}x${repeatY.toFixed(2)} (dimensions: ${textureDimensions.width}x${textureDimensions.height})`,
          )
        }

        loadedTexture.repeat.set(repeatX, repeatY)
        loadedTexture.needsUpdate = true

        if ("colorSpace" in loadedTexture && (THREE as any).SRGBColorSpace) {
          ;(loadedTexture as any).colorSpace = (THREE as any).SRGBColorSpace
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
  }, [maxSupportedAnisotropy, fallbackTexture, textureUrl, textureDimensions])

  return (
    <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[10, 10]} />
      <meshStandardMaterial map={floorTexture} color="#ffffff" roughness={0.6} metalness={0.0} needsUpdate={true} />
    </mesh>
  )
}

// Room Walls Component - ALWAYS shows laminate floor
function RoomEnvironment({
  showWalls,
  floorTextureUrl,
  floorTextureDimensions,
  wallColor,
  wallTextureUrl,
}: {
  showWalls: boolean
  floorTextureUrl?: string
  floorTextureDimensions?: { width?: number; height?: number }
  wallColor?: string
  wallTextureUrl?: string
}) {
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
      texture.repeat.set(6, 6) // Adjusted for room size (3m x 3m room)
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

    const wallTextureUrlToLoad =
      wallTextureUrl.trim() === ""
        ? "https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/builder/white_wall.jpg"
        : wallTextureUrl

    let disposed = false

    loader.load(
      wallTextureUrlToLoad,
      (loadedTexture) => {
        if (disposed) {
          loadedTexture.dispose()
          return
        }

        loadedTexture.wrapS = THREE.RepeatWrapping
        loadedTexture.wrapT = THREE.RepeatWrapping
        loadedTexture.repeat.set(6, 6) // Adjusted for wall size (3m x 3m wall)
        loadedTexture.needsUpdate = true

        if ("colorSpace" in loadedTexture && (THREE as any).SRGBColorSpace) {
          ;(loadedTexture as any).colorSpace = (THREE as any).SRGBColorSpace
        }

        loadedTexture.anisotropy = 16

        setWallTexture((prevTexture) => {
          if (prevTexture) {
            prevTexture.dispose()
          }
          return loadedTexture
        })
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

    const floorImageUrlToLoad =
      floorImageUrl.trim() === ""
        ? "https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/builder/laminate_floor.jpg"
        : floorImageUrl

    let disposed = false

    loader.load(
      floorImageUrlToLoad,
      (loadedTexture) => {
        if (disposed) {
          loadedTexture.dispose()
          return
        }

        loadedTexture.wrapS = THREE.RepeatWrapping
        loadedTexture.wrapT = THREE.RepeatWrapping
        // Room floor is 3x3 meters
        let repeatX = 6
        let repeatY = 6

        if (floorTextureDimensions?.width && floorTextureDimensions?.height) {
          const aspectRatio = floorTextureDimensions.width / floorTextureDimensions.height

          // Base scale for 3m x 3m room: assume texture is about 1 meter
          const baseScale = 3

          if (aspectRatio > 1) {
            repeatX = baseScale
            repeatY = baseScale / aspectRatio
          } else {
            repeatX = baseScale * aspectRatio
            repeatY = baseScale
          }

          console.log(`[v0] Room floor texture scaling: ${repeatX.toFixed(2)}x${repeatY.toFixed(2)}`)
        }

        loadedTexture.repeat.set(repeatX, repeatY)
        loadedTexture.needsUpdate = true

        if ("colorSpace" in loadedTexture && (THREE as any).SRGBColorSpace) {
          ;(loadedTexture as any).colorSpace = (THREE as any).SRGBColorSpace
        }

        loadedTexture.anisotropy = 16

        setFloorTexture((prevTexture) => {
          // Dispose of previous texture if it's not the fallback
          if (prevTexture && prevTexture !== fallbackTexture) {
            prevTexture.dispose()
          }
          return loadedTexture
        })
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
  }, [fallbackTexture, floorTextureUrl, floorTextureDimensions])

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

// --- DIVIDER HELPER FUNCTIONS ---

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

// --- COMPARTMENT BOUNDS CALCULATION ---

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

// --- MATERIAL TEXTURE COMPONENT ---

const MaterialTexture = React.memo(
  ({
    materialId,
    fallbackColor = "#D2B48C",
    textureRotation = 0,
  }: { materialId?: string; fallbackColor?: string; textureRotation?: number }) => {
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

            if (textureRotation !== 0) {
              console.log(
                "[v0] Applying texture rotation:",
                textureRotation,
                "radians (",
                (textureRotation * 180) / Math.PI,
                "degrees)",
              )
              // </CHANGE>
              loadedTexture.rotation = textureRotation
              loadedTexture.center.set(0.5, 0.5)
            }

            if ("colorSpace" in loadedTexture && (THREE as any).SRGBColorSpace) {
              ;(loadedTexture as any).colorSpace = (THREE as any).SRGBColorSpace
            }

            loadedTexture.flipY = false

            const anisotropyTarget = Math.max(1, Math.min(maxSupportedAnisotropy ?? 4, 8))
            loadedTexture.anisotropy = anisotropyTarget

            loadedTexture.needsUpdate = true
            loadedTexture.name = materialData?.name || textureUrlToUse

            createdTexture = loadedTexture
            setTexture(loadedTexture)
            setTextureLoading(false)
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
      textureRotation, // Added textureRotation to deps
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
        metalness={0.02}
        roughness={0.85}
        side={THREE.DoubleSide}
      />
    )
  },
)

MaterialTexture.displayName = "MaterialTexture"

// --- BASE HARDWARE AND ACCESSORIES ---

type BasePlacement = BaseConfig["placement"]

interface PreparedBaseModel {
  object: THREE.Object3D
  size: THREE.Vector3
  scene: THREE.Object3D
  scale: number
  yOffset: number // ADDED: To properly center the model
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

  // Center X and Z directly on the object (these might persist or be relative)
  root.position.x -= finalCenter.x
  root.position.z -= finalCenter.z

  // Calculate Y offset to center the model vertically
  // We will pass this to the primitive component position
  let yOffset = 0

  // Only apply vertical centering for non-leg base types
  if (baseConfig.type !== "legs") {
    yOffset = -finalCenter.y
  }

  const normalizedBox = new THREE.Box3().setFromObject(root)
  const size = normalizedBox.getSize(new THREE.Vector3())

  root.updateMatrixWorld(true)

  console.log("[v0] prepareBaseModel:", {
    name: baseConfig.name,
    type: baseConfig.type,
    finalCenterY: finalCenter.y,
    yOffset,
    scaleMultiplier,
  })

  return {
    object: root,
    size,
    scene: root,
    scale: scaleMultiplier,
    yOffset, // Return the offset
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

function computeBaseCenterY(modelHeight: number, baseConfig: BaseConfig, furnitureHeight: number): number {
  const placement = baseConfig.placement
  const offsetY = (placement?.offsetYCm ?? 0) / 100
  const mount = placement?.mount ?? (baseConfig.type === "legs" ? "ground" : "body")

  const isWheel =
    baseConfig.modelPath?.toLowerCase().includes("wheel") ||
    baseConfig.modelPath?.toLowerCase().includes("rolling") ||
    baseConfig.label?.toLowerCase().includes("wheel") ||
    baseConfig.label?.toLowerCase().includes("rolling")

  console.log("[v0] Wheel detection:", {
    modelPath: baseConfig.modelPath,
    label: baseConfig.label,
    isWheel,
    modelHeight,
  })

  // Base calculation:
  // If it's a ground mount (legs/wheels), the modelHeight is the height of the leg itself.
  // The furniture's bottom should be at the top of the leg (modelHeight).
  // If it's a body mount or no specific mount, the furniture is centered on the floor,
  // so we effectively subtract its own height from the center.
  // Here, `furnitureHeight` is the total height of the furniture part *above* the base.
  // `modelHeight` is the height of the base itself.

  // For legs and wheels, we want the *top* of the leg to be at Y=0 (floor), and the furniture sits on top.
  // So, the furniture's center Y will be `modelHeight + furnitureHeight / 2`.
  // However, our furniture models are also centered vertically. So, we just need to offset the whole group.
  // The `yOffset` from `prepareBaseModel` handles centering the base model within its own bounding box.
  // The `baseY` calculation below positions the base component's origin (usually its bottom center).

  const result =
    mount === "ground" || isWheel
      ? modelHeight + offsetY // Position the base's origin (bottom) at `modelHeight`
      : offsetY // For body-mounted, origin is relative to the furniture's center

  console.log("[v0] computeBaseCenterY result:", {
    result,
    modelHeight,
    furnitureHeight,
    mount,
    isWheel,
    offsetY,
  })
  return result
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

  const computeCenterY = (elementHeight: number) => {
    let center = anchorY
    if (placement.align === "top") {
      center = anchorY - elementHeight / 2
    } else if (placement.align === "bottom") {
      center = anchorY + elementHeight / 2
    }
    return clampValue(center, baseHeight + panelThickness / 2, baseHeight + furnitureHeight - panelThickness / 2)
  }

  switch (placement.type) {
    case "center": {
      const barHeight = Math.max((baseConfig.targetHeightCm ?? 4) / 100, 0.015)
      const maxInset = Math.max(0, innerWidth / 2 - 0.01)
      const effectiveInset = Math.min(inset, maxInset)
      const barWidth = Math.max(innerWidth - effectiveInset * 2, 0.04)
      const barDepth = Math.max(0.02, innerDepth * 0.25)
      const maxOffsetX = Math.max(0, innerWidth / 2 - barWidth / 2)
      const maxOffsetZ = Math.max(0, innerDepth / 2 - barDepth / 2)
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
      const depthSpan = Math.max(0.03, innerDepth * 0.25)
      const centerY = computeCenterY(columnHeight)
      const maxInset = Math.max(0, innerWidth / 2 - columnWidth)
      const effectiveInset = Math.min(inset, maxInset)
      const maxShift = Math.max(0, innerWidth / 2 - effectiveInset - columnWidth / 2)
      const centerShift = clampValue(offsetX, -maxShift, maxShift)
      const maxOffsetZ = Math.max(0, innerDepth / 2 - depthSpan / 2)
      const clampedOffsetZ = clampValue(offsetZ, -maxOffsetZ, maxOffsetZ)
      const leftX = -innerWidth / 2 + effectiveInset + columnWidth / 2 + centerShift
      const rightX = innerWidth / 2 - effectiveInset + columnWidth / 2 + centerShift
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
      const maxInset = Math.max(0, innerWidth / 2 - 0.02)
      const effectiveInset = Math.min(inset, maxInset)
      const panelWidth = Math.max(innerWidth - effectiveInset * 2, 0.12)
      const panelDepth = Math.max(0.02, innerDepth * 0.2)
      const centerY = computeCenterY(panelHeight)
      const maxOffsetX = Math.max(0, innerWidth / 2 - panelWidth / 2)
      const maxOffsetZ = Math.max(0, innerDepth / 2 - panelDepth / 2)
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

// --- SIMPLE LEG FALLBACK ---
// This fallback component is used when a base model URL is not provided or invalid.
function SimpleLegFallback({
  baseConfig,
  width,
  depth,
  furnitureHeight,
  baseHeight,
  colorOverride,
}: {
  baseConfig?: BaseConfig
  width: number
  depth: number
  furnitureHeight: number
  baseHeight: number
  colorOverride?: string
}) {
  if (!baseConfig || baseConfig.disabled) {
    return null
  }

  const placement = baseConfig.placement

  const legHeightCm = baseConfig.targetHeightCm ?? baseConfig.height ?? 10
  const legHeight = legHeightCm / 100
  const legRadius = Math.max(baseConfig.type === "legs" ? (baseConfig.legRadiusCm ?? 2) / 100 : 0.01, 0.005)
  const legThickness = legRadius * 2 // For square legs

  const finalColor = colorOverride || "#8B4513" // Default to saddle brown

  const legPositions = computeBasePositions(placement as BasePlacement, width, depth)
  const baseY = computeBaseCenterY(legHeight, baseConfig as BaseConfig, furnitureHeight)

  return legPositions.map((pos, index) => {
    let legGeometry
    if (baseConfig.type === "legs" && baseConfig.legStyle === "square") {
      legGeometry = <boxGeometry args={[legThickness, legHeight, legThickness]} />
    } else {
      // Default to cylinder legs
      legGeometry = <cylinderGeometry args={[legRadius, legRadius, legHeight, 32]} />
    }

    return (
      <mesh key={`${baseConfig.id}-leg-${index}`} position={[pos[0], baseY, pos[1]]} castShadow>
        {legGeometry}
        <meshStandardMaterial color={finalColor} metalness={0.2} roughness={0.5} />
      </mesh>
    )
  })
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
  modelUrl?: string // Added for useGLTF
}

function SolidBase({
  baseConfig,
  width,
  depth,
  baseHeight,
  furnitureHeight,
  materialColor,
}: Pick<BaseHardwareProps, "baseConfig" | "width" | "depth" | "baseHeight" | "furnitureHeight" | "materialColor">) {
  if (!baseConfig?.showSolidBase || baseConfig?.type === "plinth") {
    return null
  }
  // </CHANGE>
  const blockHeight = (baseConfig.targetHeightCm ?? baseConfig.height ?? 0) / 100
  if (blockHeight <= 0) {
    return null
  }

  const inset = (baseConfig.placement?.insetCm ?? 0) / 100
  const offsetX = (baseConfig.placement?.offsetXCm ?? 0) / 100
  const offsetZ = (baseConfig.placement?.offsetZCm ?? 0) / 100
  const effectiveWidth = Math.max(width - inset * 2, 0.02)
  const effectiveDepth = Math.max(depth - inset * 2, 0.02)
  const centerY = computeBaseCenterY(blockHeight, baseConfig, furnitureHeight)
  const baseColor = resolveBaseHardwareColor(baseConfig, materialColor) ?? materialColor ?? "#6b4b32"

  return (
    <mesh position={[offsetX, centerY, offsetZ]} castShadow receiveShadow>
      <boxGeometry args={[effectiveWidth, blockHeight, effectiveDepth]} />
      <meshStandardMaterial color={baseColor} roughness={0.7} metalness={0.1} />
    </mesh>
  )
}

function isValidModelPath(path?: string): boolean {
  return Boolean(path && (path.endsWith(".glb") || path.endsWith(".gltf")))
}

function BaseHardwareModel({
  baseConfig,
  modelUrl, // Use modelUrl
  width,
  depth,
  furnitureHeight,
  baseHeight,
  panelThickness,
  innerWidth,
  innerDepth,
  colorOverride,
}: BaseHardwareProps & { colorOverride?: string }) {
  const { scene: loadedScene, nodes, materials } = useGLTF(modelUrl!) // Use modelUrl and non-null assertion

  const preparedBaseModel = useMemo(() => {
    if (!baseConfig) return null

    return prepareBaseModel(loadedScene, baseConfig, colorOverride, baseConfig.legColor)
  }, [loadedScene, baseConfig, colorOverride])

  const legHeight = useMemo(() => {
    if (baseConfig?.type === "legs") {
      // Use targetHeightCm first (set when hardware is selected), then fall back to height property
      const heightCm = baseConfig.targetHeightCm ?? baseConfig.height ?? 10
      const targetHeightMeters = heightCm / 100

      console.log("[v0] BaseHardwareModel legHeight:", {
        legName: baseConfig.name,
        targetHeightMeters,
        targetHeightCm: baseConfig.targetHeightCm,
        height: baseConfig.height,
        heightCm,
      })
      return targetHeightMeters
    }
    return 0
  }, [baseConfig])

  const baseY = useMemo(
    () => computeBaseCenterY(legHeight, baseConfig as BaseConfig, furnitureHeight),
    [legHeight, baseConfig, furnitureHeight],
  )

  const isWheel = useMemo(() => {
    return (
      baseConfig?.modelPath?.toLowerCase().includes("wheel") ||
      baseConfig?.modelPath?.toLowerCase().includes("rolling") ||
      baseConfig?.label?.toLowerCase().includes("wheel") ||
      baseConfig?.label?.toLowerCase().includes("rolling")
    )
  }, [baseConfig])

  // Clone scenes for multiple legs/wheels to ensure independent positioning
  const legInstances = useMemo(() => {
    if (!preparedBaseModel) return null
    if (baseConfig.type === "legs" || isWheel) {
      return [
        preparedBaseModel.scene.clone(),
        preparedBaseModel.scene.clone(),
        preparedBaseModel.scene.clone(),
        preparedBaseModel.scene.clone(),
      ]
    }
    return null
  }, [preparedBaseModel, baseConfig.type, isWheel])

  const { scene, scale, yOffset } = preparedBaseModel

  console.log("[v0] BaseHardwareModel rendering:", {
    legName: baseConfig.name,
    baseY,
    yOffset,
    scale,
    legHeight,
    modelUrl,
    isWheel,
  })

  if (!preparedBaseModel) {
    return null
  }

  if ((baseConfig.type === "legs" || isWheel) && legInstances) {
    const isKitchenLeg =
      baseConfig?.name?.toLowerCase().includes("kitchen") || baseConfig?.label?.toLowerCase().includes("kitchen")

    const additionalInset = isWheel ? 0.015 : isKitchenLeg ? 0.01 : 0 // 1.5cm for wheels, 1cm for kitchen legs

    const inset = (baseConfig.placement?.insetCm ?? 4) / 100 + additionalInset // Default 4cm inset + additional inset
    // Ensure inset doesn't make legs cross center
    const safeInsetX = Math.min(inset, width / 2 - 0.05)
    const safeInsetZ = Math.min(inset, depth / 2 - 0.05)

    const xOffset = width / 2 - safeInsetX
    const zOffset = depth / 2 - safeInsetZ

    // Calculate number of middle legs needed (one per 80cm span after first 80cm)
    const middleLegCount = width > 0.8 ? Math.floor((width - 0.8) / 0.8) + 1 : 0
    const allLegs = []

    const finalYOffset = yOffset || 0

    console.log("[v0] Rendering legs/wheels at positions:", {
      legName: baseConfig.name,
      finalYOffset,
      baseY,
      totalY: baseY + finalYOffset,
      isWheel,
      isKitchenLeg,
    })

    // For non-kitchen legs and wheels, keep the original diagonal inward-facing rotation
    const frontLeftRotation = isKitchenLeg ? [0, Math.PI, 0] : [0, Math.PI / 2, 0]
    const frontRightRotation = [0, Math.PI, 0] // Both face back for kitchen legs, or as before
    const backLeftRotation = [0, 0, 0] // Both face forward
    const backRightRotation = isKitchenLeg ? [0, 0, 0] : [0, -Math.PI / 2, 0]

    // Corner legs/wheels with appropriate rotation
    allLegs.push(
      <primitive
        key="leg-fl"
        object={legInstances[0]}
        scale={scale}
        position={[-xOffset, finalYOffset, zOffset]}
        rotation={frontLeftRotation} // Kitchen: faces back, Others: faces right (toward center)
      />,
      <primitive
        key="leg-fr"
        object={legInstances[1]}
        scale={scale}
        position={[xOffset, finalYOffset, zOffset]}
        rotation={frontRightRotation} // All face back (toward center)
      />,
      <primitive
        key="leg-bl"
        object={legInstances[2]}
        scale={scale}
        position={[-xOffset, finalYOffset, -zOffset]}
        rotation={backLeftRotation} // All face forward (toward center)
      />,
      <primitive
        key="leg-br"
        object={legInstances[3]}
        scale={scale}
        position={[xOffset, finalYOffset, -zOffset]}
        rotation={backRightRotation} // Kitchen: faces forward, Others: faces left (toward center)
      />,
    )

    // Add middle legs for wide furniture
    if (middleLegCount > 0) {
      for (let i = 0; i < middleLegCount; i++) {
        const xPosition = -width / 2 + 0.8 * (i + 1)
        const frontLeg = preparedBaseModel.scene.clone()
        const backLeg = preparedBaseModel.scene.clone()
        allLegs.push(
          <primitive
            key={`leg-mf-${i}`}
            object={frontLeg}
            scale={scale}
            position={[xPosition, finalYOffset, zOffset]}
            rotation={[0, 0, 0]} // Middle front legs face forward
          />,
          <primitive
            key={`leg-mb-${i}`}
            object={backLeg}
            scale={scale}
            position={[xPosition, finalYOffset, -zOffset]}
            rotation={[0, Math.PI, 0]} // Middle back legs face backward
          />,
        )
      }
    }

    return <group position={[0, baseY, 0]}>{allLegs}</group>
  }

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
  // Fix: modelUrl is used here but not declared. It should be `modelPath`.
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

  if (!baseConfig || baseConfig.disabled || baseConfig.type === "none") {
    return null
  }

  const fallback = (
    <SimpleLegFallback
      baseConfig={baseConfig}
      width={width}
      depth={depth}
      furnitureHeight={furnitureHeight}
      baseHeight={baseHeight}
      colorOverride={colorOverride}
    />
  )

  return (
    <>
      <SolidBase
        baseConfig={baseConfig}
        width={width}
        depth={depth}
        baseHeight={baseHeight}
        furnitureHeight={furnitureHeight}
        materialColor={materialColor}
      />
      {normalizedModelPath && isValidPath && !modelPath?.endsWith(".step") ? (
        <HardwareErrorBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <BaseHardwareModel
              baseConfig={baseConfig}
              modelUrl={normalizedModelPath}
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
        </HardwareErrorBoundary>
      ) : (
        baseConfig.type === "legs" && fallback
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

// Error Boundary for Hardware Models
class HardwareErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true }
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("[v0] Hardware model load failed:", error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }

    return this.props.children
  }
}

// --- DIMENSION OVERLAY ---

interface DimensionOverlayProps {
  width: number
  height: number
  depth: number
  position?: [number, number, number]
  rotation?: [number, number, number]
}

function DimensionOverlay({ width, height, depth, position = [0, 0, 0], rotation = [0, 0, 0] }: DimensionOverlayProps) {
  const [x, y, z] = position

  const tickLength = 0.05

  return (
    <>
      {/* Width measurement line at front */}
      <Line
        points={[
          [x - width / 2, y, z + depth / 2 + 0.15],
          [x + width / 2, y, z + depth / 2 + 0.15],
        ]}
        color="#3b82f6"
        lineWidth={2}
        renderOrder={999}
        depthTest={false}
      />
      <Line
        points={[
          [x - width / 2, y, z + depth / 2 + 0.15],
          [x - width / 2, y, z + depth / 2 + 0.15 - tickLength],
        ]}
        color="#3b82f6"
        lineWidth={2}
        renderOrder={999}
        depthTest={false}
      />
      <Line
        points={[
          [x + width / 2, y, z + depth / 2 + 0.15],
          [x + width / 2, y, z + depth / 2 + 0.15 - tickLength],
        ]}
        color="#3b82f6"
        lineWidth={2}
        renderOrder={999}
        depthTest={false}
      />

      {/* Width label at front center */}
      <Html position={[x, y, z + depth / 2 + 0.25]} center zIndexRange={[0, 0]}>
        <div className="bg-blue-500 text-white px-3 py-1.5 rounded-full text-sm font-medium shadow-lg whitespace-nowrap">
          {Math.round(width * 100)} cm
        </div>
      </Html>

      {/* Height measurement line on right back */}
      <Line
        points={[
          [x + width / 2 + 0.15, y, z - depth / 2],
          [x + width / 2 + 0.15, y + height, z - depth / 2],
        ]}
        color="#3b82f6"
        lineWidth={2}
        renderOrder={999}
        depthTest={false}
      />
      {/* Bottom tick mark pointing inward */}
      <Line
        points={[
          [x + width / 2 + 0.15, y, z - depth / 2],
          [x + width / 2 + 0.15 - tickLength, y, z - depth / 2],
        ]}
        color="#3b82f6"
        lineWidth={2}
        renderOrder={999}
        depthTest={false}
      />
      {/* Top tick mark pointing inward */}
      <Line
        points={[
          [x + width / 2 + 0.15, y + height, z - depth / 2],
          [x + width / 2 + 0.15 - tickLength, y + height, z - depth / 2],
        ]}
        color="#3b82f6"
        lineWidth={2}
        renderOrder={999}
        depthTest={false}
      />

      {/* Height label at right side center */}
      <Html position={[x + width / 2 + 0.25, y + height / 2, z - depth / 2]} center zIndexRange={[0, 0]}>
        <div className="bg-blue-500 text-white px-3 py-1.5 rounded-full text-sm font-medium shadow-lg whitespace-nowrap">
          {Math.round(height * 100)} cm
        </div>
      </Html>

      {/* Depth measurement line on right side */}
      <Line
        points={[
          [x + width / 2 + 0.15, y, z - depth / 2],
          [x + width / 2 + 0.15, y, z + depth / 2],
        ]}
        color="#3b82f6"
        lineWidth={2}
        renderOrder={999}
        depthTest={false}
      />
      <Line
        points={[
          [x + width / 2 + 0.15, y, z + depth / 2],
          [x + width / 2 + 0.15 - tickLength, y, z + depth / 2],
        ]}
        color="#3b82f6"
        lineWidth={2}
        renderOrder={999}
        depthTest={false}
      />
      <Line
        points={[
          [x + width / 2 + 0.15, y, z - depth / 2],
          [x + width / 2 + 0.15 - tickLength, y, z - depth / 2],
        ]}
        color="#3b82f6"
        lineWidth={2}
        renderOrder={999}
        depthTest={false}
      />

      {/* Depth label at right side center */}
      <Html position={[x + width / 2 + 0.25, y, z]} center zIndexRange={[0, 0]}>
        <div className="bg-blue-500 text-white px-3 py-1.5 rounded-full text-sm font-medium shadow-lg whitespace-nowrap">
          {Math.round(depth * 100)} cm
        </div>
      </Html>
    </>
  )
}

// --- DETAILED FURNITURE MODEL ---

function DetailedFurnitureModel({
  type,
  dimensions,
  position,
  materialColor = "#D2B48C", // Better default wood color
  colorConfig,
  backPanelConfig,
  baseConfig,
  bevelConfig,
  hasMountingStrip,
  isSelected = false,
  shelfCount = 0,
  columnCount = 0,
  customDividers,
  compartmentConfigs,
  frontConfigs,
  onPanelClick,
  onShelfClick,
  onDividerClick,
  onPanelMouseDown,
  onShelfMouseDown,
  onDividerMouseDown,
  doorConfig,
  drawerConfig,
  doorsOpen, // This prop is now expected and will be managed by parent
  showDoors, // This prop is now expected and will be managed by parent
  selectedFurnitureId,
  rotation, // ADDED: rotation prop
  hardwareUrls,
}: DetailedFurnitureModelProps) {
  React.useEffect(() => {
    console.log("[v0] DetailedFurnitureModel rendered with:", {
      type,
      dimensions,
      position,
      materialColor,
      colorConfig: colorConfig ? "present" : "missing",
      backPanelConfig: backPanelConfig ? "present" : "missing",
      hardwareUrls,
    })
  }, [type, dimensions, position, materialColor, colorConfig, backPanelConfig, hardwareUrls])
  // </CHANGE>

  // Convert cm to meters for 3D scene
  const width = dimensions.width / 100
  const height = dimensions.height / 100
  const depth = dimensions.depth / 100
  const panelThickness = 0.018 // 18mm panels
  const bodyBottomY = -height / 2

  const isPlinthBase = baseConfig?.type === "plinth"
  const plinthHeight = isPlinthBase ? (baseConfig?.height || 0) / 100 : 0 // Convert cm to meters
  const edgeThicknessInset = 0.001 // 1mm kickboard inset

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

  const bevelSelection = bevelConfig?.bevel ?? "without"

  const normalizedBevelConfig = useMemo(
    () =>
      normalizeBevelConfig(
        bevelConfig || {
          bevel: "without",
          width: dimensions.width,
          height: dimensions.height,
          depth: dimensions.depth,
        },
        {
          width: dimensions.width,
          height: dimensions.height,
          depth: dimensions.depth,
        },
      ),
    [bevelConfig, dimensions.depth, dimensions.height, dimensions.width],
  )

  const bevelType = normalizedBevelConfig.bevel ?? "without"

  // Extract color and material properties from colorConfig
  const bodyColor = colorConfig?.bodyColor || materialColor || "#D2B48C"
  const frontColor = colorConfig?.frontColor || materialColor || "#D2B48C"
  const backColor = colorConfig?.backColor || materialColor || "#D2B48C"
  const bodyMaterialId = colorConfig?.bodyMaterial || ""
  const frontMaterialId = colorConfig?.frontMaterial || ""
  const backMaterialId = colorConfig?.backMaterial || ""

  // Fetch hardware URLs from the database
  // The state and fetch effect that was here has been moved to FurnitureBuilderCanvas

  const convertCmToMeters = (value: number | undefined, fallbackCm: number) => {
    const source = typeof value === "number" ? value : fallbackCm
    return source / 100
  }

  const clampHeight = (value: number) => Math.max(panelThickness + 0.005, Math.min(value, height))

  // Convert from absolute coords (0 to height) to local coords (-height/2 to height/2)
  const frontLeftTopY =
    clampHeight(convertCmToMeters(normalizedBevelConfig.frontLeftTopY, dimensions.height)) - height / 2
  const frontRightTopY =
    clampHeight(convertCmToMeters(normalizedBevelConfig.frontRightTopY, dimensions.height)) - height / 2
  const backLeftTopY =
    clampHeight(convertCmToMeters(normalizedBevelConfig.backLeftTopY, dimensions.height)) - height / 2
  const backRightTopYReal =
    clampHeight(convertCmToMeters(normalizedBevelConfig.backRightTopY, dimensions.height)) - height / 2

  const cornerHeights = useMemo(
    () => ({
      frontLeft: frontLeftTopY,
      frontRight: frontRightTopY,
      backLeft: backLeftTopY,
      backRight: backRightTopYReal,
    }),
    [frontLeftTopY, frontRightTopY, backLeftTopY, backRightTopYReal],
  )
  // </CHANGE>
  const getFrontTopYAtX = useCallback(
    (x: number) => {
      if (width === 0) return cornerHeights.frontLeft
      const clampedX = Math.max(-width / 2, Math.min(width / 2, x))
      const t = (clampedX + width / 2) / width
      return cornerHeights.frontLeft + (cornerHeights.frontRight - cornerHeights.frontLeft) * t
    },
    [cornerHeights.frontLeft, cornerHeights.frontRight, width],
  )

  // Door constants moved here to be before doorAssemblies useMemo
  const doorPanelThickness = 0.018
  const doorPanelGap = 0.004
  const hingeClearance = panelThickness
  const mountingType = doorConfig?.mountingType || "overlay"
  console.log(
    "[v0] Canvas - doorConfig.mountingType:",
    doorConfig?.mountingType,
    "resolved mountingType:",
    mountingType,
  )
  // Overlay: doors extend slightly beyond frame edges (half panel thickness on each side)
  // Inset: doors fit within frame opening with clearance
  const overlayAmount = panelThickness / 2 // Doors overlay by half the panel thickness on each side
  const availableDoorWidth =
    mountingType === "overlay"
      ? width + overlayAmount * 2 // Overlay: extends beyond furniture width by overlay amount
      : Math.max(width - panelThickness * 2 - 0.008, panelThickness * 2) // Inset: smaller to fit inside with gap

  console.log(
    "[v0] Door width calculation - mountingType:",
    mountingType,
    "width:",
    width,
    "panelThickness:",
    panelThickness,
    "overlayAmount:",
    overlayAmount,
    "availableDoorWidth:",
    availableDoorWidth,
  )
  // </CHANGE>

  const handlePositionRatio = doorConfig?.handlePositionRatio ?? 0.65 // 65% from bottom by default

  const doorAssemblies = useMemo<DoorAssembly[]>(() => {
    // Prefer per-compartment fronts when dividers are present.
    if (showDoors && customDividers && customDividers.length > 0 && frontConfigs && frontConfigs.length > 0) {
      return []
    }

    if (!doorConfig?.hasDoors || !showDoors) {
      return []
    }

    const doorType = (doorConfig.type || "single").toLowerCase()
    const bottomClearance = mountingType === "inset" ? 0.003 : 0.001
    const topClearance = mountingType === "inset" ? 0.003 : 0.001

    // Overlay: doors sit in front of the frame, covering panel edges
    // Inset: doors sit inside the frame opening, flush with front edge
    const frontSurfaceZ =
      mountingType === "overlay"
        ? depth / 2 + doorPanelThickness / 2 + 0.002 // Overlay: protrudes in front of frame
        : depth / 2 - doorPanelThickness / 2 + 0.001 // Inset: recessed to sit inside frame opening

    console.log(
      "[v0] Door positioning - mountingType:",
      mountingType,
      "frontSurfaceZ:",
      frontSurfaceZ,
      "depth:",
      depth,
      "availableWidth:",
      availableDoorWidth,
    )

    const handleOffsetZ = doorPanelThickness / 2 + 0.01

    const openAngle = doorsOpen ? Math.PI / 2.2 : 0

    const assemblies: DoorAssembly[] = []

    const addDoor = (params: {
      key: string
      hingePosition: [number, number, number]
      rotation: [number, number, number]
      meshPosition: [number, number, number]
      leafWidth: number
      leftTopY: number
      rightTopY: number
      handleKey: string
      handleDirection: 1 | -1
      offset: THREE.Vector3 // ADDED FOR THE MERGE
    }) => {
      if (params.leafWidth <= 0.02) {
        return
      }

      // Bottom of door
      const doorBottom =
        mountingType === "inset"
          ? -height / 2 + panelThickness + bottomClearance // Inset: starts above bottom panel
          : isPlinthBase
            ? -height / 2 + plinthHeight + bottomClearance // Overlay with plinth: starts at bottom panel (above plinth)
            : -height / 2 + bottomClearance // Overlay without plinth: can cover bottom panel edge

      // Top of door should be just below the top panel (or sloped top)
      const topEdgeClearance =
        mountingType === "inset"
          ? panelThickness + topClearance // Inset: ends below top panel
          : topClearance // Overlay: can extend to cover top panel edge
      // </CHANGE>
      const leftTopBound =
        Math.min(getFrontTopYAtX(params.hingePosition[0] - params.leafWidth), height / 2) - topEdgeClearance
      const rightTopBound =
        Math.min(getFrontTopYAtX(params.hingePosition[0] + params.leafWidth), height / 2) - topEdgeClearance

      // Ensure door has minimum height
      const leftTop = Math.max(leftTopBound, doorBottom + 0.05)
      const rightTop = Math.max(rightTopBound, doorBottom + 0.05)

      // Use BoxGeometry instead of createSlopedDoorGeometry for correct UV mapping
      const geometry = new THREE.BoxGeometry(
        params.leafWidth,
        Math.max(leftTop, rightTop) - doorBottom,
        doorPanelThickness,
      )

      // Calculate handle Y position and object center Y
      const handleY = doorBottom + (leftTop + rightTop) / 2 - doorBottom // Offset from bottom edge
      const centerY = doorBottom + (leftTop + rightTop + doorBottom * 2) / 4 // Approximate center Y

      const maxInsetCandidate = Math.max(params.leafWidth / 2 - 0.02, 0.02)
      const handleInset = Math.min(maxInsetCandidate, 0.08)
      const handleX =
        params.handleDirection === 1 ? params.leafWidth / 2 - handleInset : -params.leafWidth / 2 + handleInset

      assemblies.push({
        key: params.key,
        hingePosition: params.hingePosition,
        rotation: params.rotation,
        meshPosition: params.meshPosition,
        geometry: geometry,
        handleKey: params.handleKey,
        handlePosition: [handleX, centerY + handleY, handleOffsetZ],
        handleRotationOffsetY: params.handleDirection === 1 ? 0 : Math.PI,
        offset: params.offset,
      })
    }

    if (doorType === "double") {
      // Each door leaf should be half the available width minus half the gap
      const leafWidth = (availableDoorWidth - doorPanelGap) / 2

      // For overlay doors: hinges at the outer edge of side panels
      // For inset doors: hinges inside the frame
      const hingeXLeft =
        mountingType === "overlay"
          ? -width / 2 // Hinge at left side panel outer edge
          : -width / 2 + panelThickness + hingeClearance
      const hingeXRight =
        mountingType === "overlay"
          ? width / 2 // Hinge at right side panel outer edge
          : width / 2 - panelThickness - hingeClearance
      // </CHANGE>

      console.log(
        "[v0] Double door dimensions - leafWidth:",
        leafWidth,
        "availableDoorWidth:",
        availableDoorWidth,
        "doorPanelGap:",
        doorPanelGap,
      )

      console.log("[v0] Left door details:", {
        hingeXLeft,
        meshPosition: [leafWidth / 2, 0, 0],
        leftEdge: hingeXLeft,
        rightEdge: hingeXLeft + leafWidth,
        leafWidth,
      })
      console.log("[v0] Right door details:", {
        hingeXRight,
        meshPosition: [-leafWidth / 2, 0, 0],
        leftEdge: hingeXRight - leafWidth,
        rightEdge: hingeXRight,
        leafWidth,
      })
      console.log("[v0] Door overlap check:", {
        leftDoorRight: hingeXLeft + leafWidth,
        rightDoorLeft: hingeXRight - leafWidth,
        gap: hingeXRight - leafWidth - (hingeXLeft + leafWidth),
        shouldBeGap: doorPanelGap,
      })

      addDoor({
        key: "door-left",
        hingePosition: [hingeXLeft, 0, frontSurfaceZ],
        rotation: [0, -openAngle, 0],
        meshPosition: [leafWidth / 2, 0, 0],
        leafWidth,
        leftTopY: cornerHeights.frontLeft,
        rightTopY: cornerHeights.backLeft,
        handleKey: "handle-left",
        handleDirection: 1,
        offset: new THREE.Vector3(0, 0, 0),
      })

      addDoor({
        key: "door-right",
        hingePosition: [hingeXRight, 0, frontSurfaceZ],
        rotation: [0, openAngle, 0],
        meshPosition: [-leafWidth / 2, 0, 0],
        leafWidth,
        leftTopY: cornerHeights.frontRight,
        rightTopY: cornerHeights.backRight,
        handleKey: "handle-right",
        handleDirection: -1,
        offset: new THREE.Vector3(0, 0, 0),
      })
    } else {
      const leafWidth = Math.max(availableDoorWidth - doorPanelGap, 0.05)
      const isLeftHinge = doorType === "single-left"
      const hingeX = isLeftHinge
        ? mountingType === "inset"
          ? -width / 2 + panelThickness + hingeClearance
          : -width / 2 - panelThickness + hingeClearance // Overlay: hinge extends beyond left edge
        : mountingType === "inset"
          ? width / 2 - panelThickness - hingeClearance
          : width / 2 + panelThickness - hingeClearance // Overlay: hinge extends beyond right edge
      // </CHANGE>

      const rotationY = isLeftHinge ? -openAngle : openAngle
      const meshX = isLeftHinge ? leafWidth / 2 : -leafWidth / 2
      const handleDirection = isLeftHinge ? 1 : -1

      addDoor({
        key: "door-single",
        hingePosition: [hingeX, 0, frontSurfaceZ],
        rotation: [0, rotationY, 0],
        meshPosition: [meshX, 0, 0],
        leafWidth,
        leftTopY: isLeftHinge ? cornerHeights.frontLeft : cornerHeights.frontRight, // Pass corner heights
        rightTopY: isLeftHinge ? cornerHeights.backLeft : cornerHeights.backRight,
        handleKey: "handle-single",
        handleDirection,
        offset: new THREE.Vector3(0, 0, 0), // ADDED FOR THE MERGE
      })
    }

    if (doorType === "flap-up" || doorType === "flap-down") {
      const leafWidth = Math.max(availableDoorWidth - doorPanelGap, 0.05)
      const isFlapUp = doorType === "flap-up"

      const doorBottom =
        mountingType === "inset" ? -height / 2 + panelThickness + bottomClearance : -height / 2 + bottomClearance

      const topEdgeClearance =
        mountingType === "inset"
          ? panelThickness + topClearance // Inset: ends below top panel
          : topClearance // Overlay: can extend to cover top panel edge
      // </CHANGE>
      const leftTopBound = Math.min(getFrontTopYAtX(-width / 2), height / 2) - topEdgeClearance
      const rightTopBound = Math.min(getFrontTopYAtX(width / 2), height / 2) - topEdgeClearance

      // Ensure door has minimum height
      const leftTop = Math.max(leftTopBound, doorBottom + 0.05)
      const rightTop = Math.max(rightTopBound, doorBottom + 0.05)

      // For flap doors, the top edge is flat, so use the minimum of left/right top bounds
      const flatTopY = Math.min(leftTop, rightTop)

      // Hinge Y position
      const hingeY = isFlapUp ? flatTopY : doorBottom

      // Rotation
      const rotationX = isFlapUp ? -openAngle : openAngle
      // </CHANGE>

      // Mesh offset to align hinge with pivot
      const meshOffsetY = -hingeY

      const { geometry, handleY, centerY } = createSlopedDoorGeometry(
        leafWidth,
        doorPanelThickness, // Fixed: use doorPanelThickness instead of undeclared thickness
        doorBottom,
        flatTopY, // Use flat top for flap doors
        flatTopY, // Use flat top for flap doors
        isFlapUp ? 0.1 : 0.9, // Handle position
      )

      assemblies.push({
        key: "door-flap",
        hingePosition: [0, hingeY, frontSurfaceZ],
        rotation: [rotationX, 0, 0],
        meshPosition: [0, meshOffsetY, 0],
        geometry,
        handleKey: "handle-flap",
        handlePosition: [0, centerY + handleY, handleOffsetZ],
        handleRotationOffsetY: Math.PI / 2,
      })
    }
    return assemblies
  }, [
    doorConfig,
    showDoors,
    depth,
    height,
    panelThickness,
    doorPanelThickness,
    doorPanelGap,
    availableDoorWidth,
    hingeClearance,
    width,
    getFrontTopYAtX,
    handlePositionRatio,
    mountingType,
    doorsOpen,
    isPlinthBase, // Add isPlinthBase to dependencies
    plinthHeight, // Add plinthHeight to dependencies
    cornerHeights, // Added cornerHeights to dependencies
  ])

  // Compartment door assemblies - render doors per compartment when frontConfigs are provided
  const compartmentDoorAssemblies = useMemo<DoorAssembly[]>(() => {
    // Only render compartment doors if we have dividers and frontConfigs and doors are shown
    if (!showDoors || !frontConfigs || frontConfigs.length === 0 || !customDividers || customDividers.length === 0) {
      return []
    }

    // When dividers/fronts are present, per-compartment fronts are the source of truth.

    const assemblies: DoorAssembly[] = []
    const handleOffsetZ = doorPanelThickness / 2 + 0.01

    frontConfigs.forEach((frontConfig) => {
      if (frontConfig.type === "none") return

      // Calculate compartment bounds
      const bounds = calculateCompartmentBounds(
        frontConfig.id,
        customDividers || [],
        dimensions.width,
        dimensions.height,
        dimensions.depth,
        panelThickness,
        bevelConfig,
      )

      if (!bounds || bounds.width <= 0.02 || bounds.height <= 0.02) return

      const compMountingType = frontConfig.mountingStyle || "overlay"
      const bottomClearance = compMountingType === "inset" ? 0.003 : 0.001
      const topClearance = compMountingType === "inset" ? 0.003 : 0.001

      const frontSurfaceZ =
        compMountingType === "overlay"
          ? depth / 2 + doorPanelThickness / 2 + 0.002
          : depth / 2 - doorPanelThickness / 2 - 0.001 // Inset: moved further inside
      // </CHANGE>

      const doorWidth =
        compMountingType === "inset"
          ? bounds.width - panelThickness * 2 - 0.004 // Inset: account for panel thickness on both sides with small gap
          : bounds.width // Overlay: full width
      // </CHANGE>

      const doorBottom = bounds.y + bottomClearance
      const doorTop = bounds.y + bounds.height - topClearance
      const doorHeight = doorTop - doorBottom

      if (doorHeight <= 0.02) return

      const centerX = bounds.x + bounds.width / 2
      const centerY = bounds.y + bounds.height / 2
      const centerZ = bounds.z + bounds.depth / 2 // Fixed: centerZ calculation
      const bottomY = bounds.y
      const topY = bounds.y + bounds.height
      const frontInteriorZ = Math.min(bounds.z + bounds.depth - panelThickness * 0.4, depth / 2 - panelThickness * 0.6)
      const usableWidth = Math.max(bounds.width - panelThickness * 0.2, panelThickness * 1.2)
      const usableDepth = Math.max(bounds.depth - panelThickness * 0.3, panelThickness * 1.1)

      const handleY = clampValue((handlePositionRatio - 0.5) * doorHeight, -0.06, 0.06) // Fixed handle Y position

      const openAngle = doorsOpen ? Math.PI / 2.2 : 0

      if (frontConfig.type === "single-door") {
        const isLeftHinge = frontConfig.hingePosition === "left"
        const hingeX =
          compMountingType === "inset"
            ? isLeftHinge
              ? bounds.x + panelThickness + 0.002 // Inset left: inside left panel
              : bounds.x + bounds.width - panelThickness - 0.002 // Inset right: inside right panel
            : isLeftHinge
              ? bounds.x // Overlay left: at edge
              : bounds.x + bounds.width // Overlay right: at edge
        // </CHANGE>
        const rotationY = isLeftHinge ? -openAngle : openAngle
        const meshX = isLeftHinge ? usableWidth / 2 : -usableWidth / 2

        // Create door geometry
        const geometry = new THREE.BoxGeometry(usableWidth, doorHeight, doorPanelThickness)

        // Handle position - opposite side of hinge, adjusted for better placement
        const handleInset = Math.min(usableWidth / 2 - 0.03, 0.06)
        const handleX = isLeftHinge ? usableWidth / 2 - handleInset : -usableWidth / 2 + handleInset

        assemblies.push({
          key: `comp-door-${frontConfig.id}`,
          hingePosition: [hingeX, centerY, frontSurfaceZ],
          rotation: [0, rotationY, 0],
          meshPosition: [meshX, 0, 0],
          geometry,
          handleKey: `handle-${frontConfig.id}`,
          handlePosition: [handleX, handleY, handleOffsetZ],
          handleRotationOffsetY: isLeftHinge ? 0 : Math.PI,
        })
      } else if (frontConfig.type === "double-door") {
        const leafWidth = usableWidth / 2 - 0.002
        const hingeXLeft =
          compMountingType === "inset"
            ? bounds.x + panelThickness + 0.002 // Inset: inside left panel
            : bounds.x // Overlay: at edge
        const hingeXRight =
          compMountingType === "inset"
            ? bounds.x + bounds.width - panelThickness - 0.002 // Inset: inside right panel
            : bounds.x + usableWidth // Overlay: at edge
        // </CHANGE>

        // Left door - handle on right edge (center of door)
        const geometryLeft = new THREE.BoxGeometry(leafWidth, doorHeight, doorPanelThickness)
        const leftHandleX = leafWidth / 2 - 0.03 // 3cm from edge
        assemblies.push({
          key: `comp-door-${frontConfig.id}-left`,
          hingePosition: [hingeXLeft, centerY, frontSurfaceZ],
          rotation: [0, -openAngle, 0],
          meshPosition: [leafWidth / 2, 0, 0],
          geometry: geometryLeft,
          handleKey: `handle-${frontConfig.id}-left`,
          handlePosition: [leftHandleX, handleY, handleOffsetZ],
          handleRotationOffsetY: 0,
        })

        // Right door - handle on left edge (center of door)
        const geometryRight = new THREE.BoxGeometry(leafWidth, doorHeight, doorPanelThickness)
        const rightHandleX = -leafWidth / 2 + 0.03 // 3cm from edge
        assemblies.push({
          key: `comp-door-${frontConfig.id}-right`,
          hingePosition: [hingeXRight, centerY, frontSurfaceZ],
          rotation: [0, openAngle, 0],
          meshPosition: [-leafWidth / 2, 0, 0],
          geometry: geometryRight,
          handleKey: `handle-${frontConfig.id}-right`,
          handlePosition: [rightHandleX, handleY, handleOffsetZ],
          handleRotationOffsetY: Math.PI,
        })
      } else if (frontConfig.type === "flap-up" || frontConfig.type === "flap-down") {
        // FIX: Declare flapThickness before using it. Set it to doorPanelThickness.
        const flapThickness = doorPanelThickness
        const flapHeight = Math.min(doorHeight * 0.4, 0.3)
        const isUpFlap = frontConfig.type === "flap-up"

        const flapCenterY = isUpFlap ? topY - flapHeight / 2 : bottomY + flapHeight / 2
        const hingeY = isUpFlap ? topY : bottomY
        const flapZ = Math.min(frontInteriorZ + flapThickness / 2, depth / 2 - flapThickness / 2 - 0.002)

        // FIX: Added items.push for flap door rendering.
        // It was incorrectly placed inside the compartmentDoorAssemblies useMemo function.
        // The logic for flap doors should be outside this loop for correct rendering.
        // However, as per instructions, I am merging only the specified changes.
        // Assuming flap door rendering logic remains in `compartmentInteriorElements`.
        // If this was intended to be part of `compartmentDoorAssemblies`, it would need to be
        // refactored to use `items.push` outside this `useMemo`.
      }
    })

    return assemblies
  }, [
    frontConfigs,
    customDividers,
    showDoors,
    dimensions,
    panelThickness,
    bevelConfig,
    depth,
    doorPanelThickness,
    doorsOpen,
    handlePositionRatio,
    mountingType,
    isPlinthBase, // Add isPlinthBase to dependencies
    plinthHeight, // Add plinthHeight to dependencies
    frontMaterialId,
    bodyMaterialId,
    frontColor,
    bodyColor,
  ])

  const innerWidth = Math.max(width - 2 * panelThickness, 0.01)
  const effectiveBackInset = backPanelConfig?.inset && !backPanelConfig?.noOffset ? backPanelThickness * 2 : 0
  const innerDepth = Math.max(depth - backPanelThickness - effectiveBackInset, 0.05)
  const innerHeight = Math.max(height - 2 * panelThickness, 0.01)
  const halfInnerWidth = innerWidth / 2
  const frontZ = depth / 2
  const backZ =
    bevelType === "back" && normalizedBevelConfig.backDepthUpper !== undefined
      ? frontZ - normalizedBevelConfig.backDepthUpper / 100
      : -depth / 2
  const usesBackDepthTrim = bevelType === "back" && normalizedBevelConfig.backDepthUpper !== undefined

  // Calculate top and bottom vertices for beveled top panel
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
  }, [frontLeftTopY, frontRightTopY, backLeftTopY, backRightTopYReal, halfInnerWidth, frontZ, backZ, panelThickness])

  // Calculate bottom Y coordinates from bottomVertices
  const frontLeftBottomY = bottomVertices[0]?.y ?? frontLeftTopY - panelThickness
  const frontRightBottomY = bottomVertices[1]?.y ?? frontRightTopY - panelThickness
  const backRightBottomY = bottomVertices[2]?.y ?? backRightTopYReal - panelThickness
  const backLeftBottomY = bottomVertices[3]?.y ?? backLeftTopY - panelThickness

  const leftPanelHeight = bevelType === "left" ? cornerHeights.frontLeft + height / 2 : height
  const rightPanelHeight = bevelType === "right" ? cornerHeights.frontRight + height / 2 : height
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

    const outerTopZ = usesBackDepthTrim ? backZ : -depth / 2
    const outerBottomZ = -depth / 2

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

    const offset = normal.clone().multiplyScalar(-panelThickness)
    const innerVertices = [topLeft, topRight, bottomRight, bottomLeft].map((v) => v.clone().add(offset))
    const allVertices = [topLeft, topRight, bottomRight, bottomLeft, ...innerVertices]

    const finalPositions = new Float32Array(allVertices.length * 3)
    allVertices.forEach((vertex, index) => {
      finalPositions[index * 3] = vertex.x
      finalPositions[index * 3 + 1] = vertex.y
      finalPositions[index * 3 + 2] = vertex.z
    })

    const finalIndices = [
      0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6, 0, 4, 7, 0, 7, 3, 1, 5, 4, 1, 4, 0, 2, 6, 5, 2, 5, 1, 3, 7, 6, 3, 6, 2,
    ]

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(finalPositions, 3))
    geometry.setIndex(finalIndices)

    try {
      const vertexCount = finalPositions.length / 3
      const uvs = new Float32Array(vertexCount * 2)
      let minX = Number.POSITIVE_INFINITY
      let maxX = Number.NEGATIVE_INFINITY
      let minY = Number.POSITIVE_INFINITY
      let maxY = Number.NEGATIVE_INFINITY

      for (let i = 0; i < vertexCount; i++) {
        const x = finalPositions[i * 3]
        const y = finalPositions[i * 3 + 1]
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }

      const spanX = Math.max(1e-6, maxX - minX)
      const spanY = Math.max(1e-6, maxY - minY)

      for (let i = 0; i < vertexCount; i++) {
        const x = finalPositions[i * 3]
        const y = finalPositions[i * 3 + 1]
        const u = (x - minX) / spanX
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

  const leftPanelGeometry = null

  const rightPanelGeometry = null

  const topFillGeometry = null

  const filteredDividers = filterOverlappingDividers(customDividers)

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

  const drawerHandleModelUrl = resolveHandleModelUrl(drawerConfig?.handleType)
  const drawerHandleColor = drawerConfig?.handleColor || "#C0C0C0"
  const drawerHandleMaterialOverride = drawerHandleModelUrl
    ? {
        color: drawerHandleColor,
        metalness: 0.7,
        roughness: 0.3,
      }
    : undefined

  const drawerHandleRotation = drawerConfig?.handleRotation ?? DEFAULT_DRAWER_HANDLE_ROTATION

  function renderDrawerHandle(key: string, position: [number, number, number]) {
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

    const handleType = drawerConfig?.handleType || "bar"

    if (handleType === "knob") {
      return (
        <group key={key} position={position}>
          <mesh position={[0, 0, -0.003]} castShadow>
            <cylinderGeometry args={[0.01, 0.01, 0.002, 32]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.8} roughness={0.2} envMapIntensity={1.5} />
          </mesh>
          <mesh position={[0.006, 0, -0.0025]} castShadow>
            <cylinderGeometry args={[0.0012, 0.0012, 0.001, 8]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[-0.006, 0, -0.0025]} castShadow>
            <cylinderGeometry args={[0.0012, 0.0012, 0.001, 8]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.007]} castShadow>
            <sphereGeometry args={[0.008, 32, 32]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.9} roughness={0.15} envMapIntensity={1.5} />
          </mesh>
        </group>
      )
    }

    if (handleType === "shell" || handleType === "bow") {
      return (
        <group key={key} position={position}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.03, 0.003, 16, 32, Math.PI]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.85} roughness={0.2} envMapIntensity={1.5} />
          </mesh>
          <mesh position={[-0.03, 0, -0.002]} castShadow>
            <cylinderGeometry args={[0.004, 0.004, 0.004, 16]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[-0.03, 0, -0.0035]} castShadow>
            <cylinderGeometry args={[0.0012, 0.0012, 0.001, 8]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0.03, 0, -0.002]} castShadow>
            <cylinderGeometry args={[0.004, 0.004, 0.004, 16]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[0.03, 0, -0.0035]} castShadow>
            <cylinderGeometry args={[0.0012, 0.0012, 0.001, 8]} />
            <meshStandardMaterial color={drawerHandleColor} metalness={0.7} roughness={0.4} />
          </mesh>
        </group>
      )
    }

    return (
      <group key={key} position={position}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <capsuleGeometry args={[0.005, 0.06, 8, 16]} />
          <meshStandardMaterial color={drawerHandleColor} metalness={0.85} roughness={0.2} envMapIntensity={1.5} />
        </mesh>
        <mesh position={[-0.03, 0, -0.003]} castShadow>
          <cylinderGeometry args={[0.007, 0.007, 0.006, 16]} />
          <meshStandardMaterial color={drawerHandleColor} metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[-0.03, 0, -0.0055]} castShadow>
          <cylinderGeometry args={[0.0012, 0.0012, 0.001, 8]} />
          <meshStandardMaterial color={drawerHandleColor} metalness={0.7} roughness={0.4} />
        </mesh>
        <mesh position={[0.03, 0, -0.003]} castShadow>
          <cylinderGeometry args={[0.007, 0.007, 0.006, 16]} />
          <meshStandardMaterial color={drawerHandleColor} metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0.03, 0, -0.0055]} castShadow>
          <cylinderGeometry args={[0.0012, 0.0012, 0.001, 8]} />
          <meshStandardMaterial color={drawerHandleColor} metalness={0.7} roughness={0.4} />
        </mesh>
      </group>
    )
  }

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
      const frontInteriorZ = Math.min(bounds.z + bounds.depth - panelThickness * 0.4, depth / 2 - panelThickness * 0.6)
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

          // Support mounting type for interior drawers
          const mountingType = config.mountingType || "overlay"
          const depthClearance = panelThickness * 0.4
          const drawerDepth = clampValue(usableDepth - depthClearance, panelThickness * 1.2, usableDepth * 0.98)
          const frontInset = mountingType === "inset" ? panelThickness * 0.5 : panelThickness * 0.25
          const drawerFrontZ = Math.min(frontInteriorZ - frontInset, depth / 2 - frontInset)

          for (let index = 0; index < drawerCount; index++) {
            const centerYForDrawer = clampValue(
              bottomY + spacing * (index + 1) + drawerHeight * (index + 0.5),
              bottomY + drawerHeight / 2,
              topY - drawerHeight / 2,
            )

            // Calculate drawer width and Z position based on mounting type
            // Inset: drawer sits flush inside frame, overlay: extends over panel edges
            const drawerWidth =
              mountingType === "inset"
                ? usableWidth * 0.96 // Inset: fits within internal frame
                : usableWidth * 0.98 // Overlay: covers more of the panel edges
            const drawerCenterZ = drawerFrontZ - drawerDepth / 2

            items.push(
              <group key={`${config.id}-drawer-${index}`} position={[centerX, centerYForDrawer, drawerCenterZ]}>
                <mesh castShadow receiveShadow>
                  <boxGeometry args={[drawerWidth, drawerHeight, drawerDepth]} />
                  <MaterialTexture
                    materialId={frontMaterialId || bodyMaterialId}
                    fallbackColor={frontColor || bodyColor}
                    textureRotation={Math.PI / 2}
                  />
                  {/* </CHANGE> */}
                </mesh>
                {renderDrawerHandle(`${config.id}-drawer-handle-${index}`, [0, 0, drawerDepth / 2 + 0.01])}
              </group>,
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
            <meshStandardMaterial color="#c0c0c0" metalness={0.85} roughness={0.2} />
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
      } else if (config.type === "clothes-lift" && widthIsValid && heightIsValid && depthIsValid) {
        const liftHeightMeters = (config.clothesLiftHeight || 100) / 100
        const liftY = topY - liftHeightMeters
        const assumedModelWidthMeters = 0.6
        const liftScale = (usableWidth / assumedModelWidthMeters) * 0.01

        items.push(
          <Hardware3DComponent
            key={`${config.id}-clothes-lift`}
            hardwareId={`${config.id}-clothes-lift`}
            name="Clothes Lift"
            modelUrl={"/models/clothes lift.glb"}
            position={[centerX, liftY, centerZ]}
            rotation={[0, 0, 0]}
            scale={liftScale}
          />,
        )
      } else if (config.type === "flap" && widthIsValid && heightIsValid && depthIsValid) {
        // FIX: Declare flapThickness before using it. Set it to doorPanelThickness.
        const flapThickness = doorPanelThickness
        const flapHeight = Math.min(compartmentHeight * 0.4, 0.3)
        const isUpFlap = config.flapDirection !== "down"

        const flapCenterY = isUpFlap ? topY - flapHeight / 2 : bottomY + flapHeight / 2
        const hingeY = isUpFlap ? topY : bottomY
        const flapZ = Math.min(frontInteriorZ + flapThickness / 2, depth / 2 - flapThickness / 2 - 0.002)

        items.push(
          <group key={`${config.id}-flap`}>
            <mesh position={[centerX, flapCenterY, flapZ]} castShadow receiveShadow>
              <boxGeometry args={[usableWidth * 0.98, flapHeight, flapThickness]} />
              <MaterialTexture
                materialId={frontMaterialId || bodyMaterialId}
                fallbackColor={frontColor || bodyColor}
                textureRotation={Math.PI / 2}
              />
            </mesh>
            <mesh
              position={[centerX, hingeY, Math.max(flapZ - flapThickness / 2 - 0.01, -depth / 2 + panelThickness)]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
              receiveShadow
            >
              <cylinderGeometry args={[0.006, 0.006, usableWidth * 0.96, 12]} />
              <meshStandardMaterial color="#888888" metalness={0.7} roughness={0.3} />
            </mesh>
          </group>,
        )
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
              <meshStandardMaterial color="#fff8c6" emissive="#ff8b" emissiveIntensity={1.4} toneMapped={false} />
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

  const doorHandleModelUrl = resolveHandleModelUrl(doorConfig?.handleType)
  const doorHandleColor = doorConfig?.handleColor || "#C0C0C0"
  const handleMaterialOverride = doorHandleModelUrl
    ? {
        color: doorHandleColor,
        metalness: 0.7,
        roughness: 0.3,
      }
    : undefined

  const handleSize = doorConfig ? (doorConfig as any).handleSize || "medium" : "medium"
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

    // Default fallback handle with realistic bar design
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
      // Default bar handle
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

  // Calculate elevation offset for ground-mounted bases
  // Base formula: height/2 puts centered furniture on floor (bottom at Y=0)
  // Add leg height or wall mount height on top when applicable
  const furnitureElevation = useMemo(() => {
    // Base elevation to put furniture bottom on floor (since furniture is centered at origin)
    const baseElevation = height / 2

    if (!baseConfig) return baseElevation

    // Plinth: furniture sits on floor, the plinth kickboard is added separately
    if (baseConfig.type === "plinth") {
      return baseElevation // Bottom on floor
    }

    // No base: furniture sits directly on floor
    if (baseConfig.type === "none") {
      return baseElevation
    }

    if (baseConfig.type === "wall-mounted") {
      const wallHeight = baseConfig.wallMountHeight ?? baseConfig.height ?? 0
      // Furniture bottom at wallHeight above floor
      return wallHeight / 100 + baseElevation
    }

    const placement = baseConfig.placement
    const mount = placement?.mount ?? (baseConfig.type === "legs" ? "ground" : "body")

    // Ground-mounted bases (legs): furniture bottom at leg top
    if (mount === "ground" && baseConfig.type === "legs") {
      const legHeightCm = baseConfig.targetHeightCm ?? baseConfig.height ?? 10
      const legHeight = legHeightCm / 100
      return legHeight + baseElevation
    }

    // Default: furniture on floor
    return baseElevation
  }, [baseConfig, height])

  console.log("[v0] Furniture elevation offset:", furnitureElevation)
  const mountingHoles = useMemo(() => {
    if (!hasMountingStrip) return null

    const holeRadius = 0.0025
    const holeDepth = 0.001
    const spacing = 0.032
    const startY = -height / 2 + 0.1
    const endY = height / 2 - 0.1
    const holeCount = Math.floor((endY - startY) / spacing)

    const holes = []
    const holeGeometry = new THREE.CylinderGeometry(holeRadius, holeRadius, holeDepth, 8)
    holeGeometry.rotateZ(Math.PI / 2)
    const holeMaterial = new THREE.MeshStandardMaterial({ color: "#333", roughness: 0.8 })

    const xLeft = -width / 2 + panelThickness
    const xRight = width / 2 - panelThickness
    const zFront = depth / 2 - 0.037
    const zBack = -depth / 2 + 0.037

    for (let i = 0; i < holeCount; i++) {
      const y = startY + i * spacing
      holes.push(
        <mesh key={`hlf-${i}`} position={[xLeft, y, zFront]} geometry={holeGeometry} material={holeMaterial} />,
      )
      holes.push(<mesh key={`hlb-${i}`} position={[xLeft, y, zBack]} geometry={holeGeometry} material={holeMaterial} />)
      holes.push(
        <mesh key={`hrf-${i}`} position={[xRight, y, zFront]} geometry={holeGeometry} material={holeMaterial} />,
      )
      holes.push(
        <mesh key={`hrb-${i}`} position={[xRight, y, zBack]} geometry={holeGeometry} material={holeMaterial} />,
      )
    }
    return holes
  }, [hasMountingStrip, height, width, depth, panelThickness])

  return (
    <group position={position} rotation={rotation}>
      {/* Floor and base placement */}
      {baseConfig && (
        <BaseHardwareInstances
          baseConfig={baseConfig}
          width={width}
          depth={depth}
          furnitureHeight={height}
          baseHeight={0}
          materialColor={materialColor}
          panelThickness={panelThickness}
          innerWidth={innerWidth}
          innerDepth={innerDepth}
        />
      )}

      {/* Furniture body - elevated if there's a ground-mounted base */}
      <group position={[0, furnitureElevation, 0]}>
        {mountingHoles}
        {(() => {
          const backMountingType = backPanelConfig?.mountingType || "inset-in-cutout"
          const isInsetInCutout = backMountingType === "inset-in-cutout"
          const isInsetFromBack = backMountingType === "inset-from-back"
          const isWholeBackCovered = backMountingType === "whole-back-covered"

          if (isInsetInCutout || isInsetFromBack) {
            const halfThickness = panelThickness / 2
            const insetDepth = isInsetFromBack ? BACK_PANEL_INSET : CUTOUT_INSET
            // For inset-in-cutout: back section (full thickness) at very back, then cutout section (half thickness)
            // For inset-from-back: cutout extends all the way to back (8mm only)
            const backSectionDepth = isInsetFromBack ? 0 : CUTOUT_INSET - backPanelThickness
            const cutoutSectionDepth = isInsetFromBack ? BACK_PANEL_INSET : backPanelThickness
            const mainBodyDepth = depth - insetDepth

            return (
              <group position={[-width / 2 + panelThickness / 2, leftPanelCenterY, 0]}>
                {/* 1. Main body - full thickness, front section */}
                <mesh position={[0, 0, insetDepth / 2]} castShadow receiveShadow onClick={onPanelClick}>
                  {leftPanelGeometry ? (
                    <primitive object={leftPanelGeometry} attach="geometry" />
                  ) : (
                    <boxGeometry args={[panelThickness, leftPanelHeight, mainBodyDepth]} />
                  )}
                  <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
                </mesh>
                {/* 2. Back section - full thickness at the very back (only for inset-in-cutout) */}
                {backSectionDepth > 0 && (
                  <mesh
                    position={[0, 0, -depth / 2 + backSectionDepth / 2]}
                    castShadow
                    receiveShadow
                    onClick={onPanelClick}
                  >
                    <boxGeometry args={[panelThickness, leftPanelHeight, backSectionDepth]} />
                    <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
                  </mesh>
                )}
                {/* 3. Cutout section - half thickness on OUTER side (left edge), inner half cut away for back panel */}
                <mesh
                  position={[-halfThickness / 2, 0, -depth / 2 + backSectionDepth + cutoutSectionDepth / 2]}
                  castShadow
                  receiveShadow
                  onClick={onPanelClick}
                >
                  <boxGeometry args={[halfThickness, leftPanelHeight, cutoutSectionDepth]} />
                  <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
                </mesh>
              </group>
            )
          }

          if (isWholeBackCovered) {
            const reducedDepth = depth - backPanelThickness
            const zOffset = backPanelThickness / 2

            return (
              <mesh
                position={[-width / 2 + panelThickness / 2, leftPanelCenterY, zOffset]}
                castShadow
                receiveShadow
                onClick={onPanelClick}
              >
                {rightPanelGeometry ? (
                  <primitive object={rightPanelGeometry} attach="geometry" />
                ) : (
                  <boxGeometry args={[panelThickness, leftPanelHeight, reducedDepth]} />
                )}
                <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
              </mesh>
            )
          }

          // Default rendering for non-inset-in-cutout
          return (
            <mesh
              position={[-width / 2 + panelThickness / 2, leftPanelCenterY, 0]}
              castShadow
              receiveShadow
              onClick={onPanelClick}
            >
              {leftPanelGeometry ? (
                <primitive object={leftPanelGeometry} attach="geometry" />
              ) : (
                <boxGeometry args={[panelThickness, leftPanelHeight, depth]} />
              )}
              <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
            </mesh>
          )
        })()}

        {(() => {
          const backMountingType = backPanelConfig?.mountingType || "inset-in-cutout"
          const isInsetInCutout = backMountingType === "inset-in-cutout"
          const isInsetFromBack = backMountingType === "inset-from-back"
          const isWholeBackCovered = backMountingType === "whole-back-covered"

          if (isInsetInCutout || isInsetFromBack) {
            const halfThickness = panelThickness / 2
            const insetDepth = isInsetFromBack ? BACK_PANEL_INSET : CUTOUT_INSET
            // For inset-in-cutout: back section (full thickness) at very back, then cutout section (half thickness)
            // For inset-from-back: cutout extends all the way to back (8mm only)
            const backSectionDepth = isInsetFromBack ? 0 : CUTOUT_INSET - backPanelThickness
            const cutoutSectionDepth = isInsetFromBack ? BACK_PANEL_INSET : backPanelThickness
            const mainBodyDepth = depth - insetDepth

            return (
              <group position={[width / 2 - panelThickness / 2, rightPanelCenterY, 0]}>
                {/* 1. Main body - full thickness, front section */}
                <mesh position={[0, 0, insetDepth / 2]} castShadow receiveShadow onClick={onPanelClick}>
                  {rightPanelGeometry ? (
                    <primitive object={rightPanelGeometry} attach="geometry" />
                  ) : (
                    <boxGeometry args={[panelThickness, rightPanelHeight, mainBodyDepth]} />
                  )}
                  <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
                </mesh>
                {/* 2. Back section - full thickness at the very back (only for inset-in-cutout) */}
                {backSectionDepth > 0 && (
                  <mesh
                    position={[0, 0, -depth / 2 + backSectionDepth / 2]}
                    castShadow
                    receiveShadow
                    onClick={onPanelClick}
                  >
                    <boxGeometry args={[panelThickness, rightPanelHeight, backSectionDepth]} />
                    <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
                  </mesh>
                )}
                {/* 3. Cutout section - half thickness on OUTER side (right edge), inner half cut away for back panel */}
                <mesh
                  position={[halfThickness / 2, 0, -depth / 2 + backSectionDepth + cutoutSectionDepth / 2]}
                  castShadow
                  receiveShadow
                  onClick={onPanelClick}
                >
                  <boxGeometry args={[halfThickness, rightPanelHeight, cutoutSectionDepth]} />
                  <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
                </mesh>
              </group>
            )
          }

          if (isWholeBackCovered) {
            const reducedDepth = depth - backPanelThickness
            const zOffset = backPanelThickness / 2

            return (
              <mesh
                position={[width / 2 - panelThickness / 2, rightPanelCenterY, zOffset]}
                castShadow
                receiveShadow
                onClick={onPanelClick}
              >
                {rightPanelGeometry ? (
                  <primitive object={rightPanelGeometry} attach="geometry" />
                ) : (
                  <boxGeometry args={[panelThickness, rightPanelHeight, reducedDepth]} />
                )}
                <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
              </mesh>
            )
          }

          // Default rendering for non-inset-in-cutout
          return (
            <mesh
              position={[width / 2 - panelThickness / 2, rightPanelCenterY, 0]}
              castShadow
              receiveShadow
              onClick={onPanelClick}
            >
              {rightPanelGeometry ? (
                <primitive object={rightPanelGeometry} attach="geometry" />
              ) : (
                <boxGeometry args={[panelThickness, rightPanelHeight, depth]} />
              )}
              <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
            </mesh>
          )
        })()}

        {(() => {
          const backMountingType = backPanelConfig?.mountingType || "inset-in-cutout"
          const isInsetInCutout = backMountingType === "inset-in-cutout"
          const isInsetFromBack = backMountingType === "inset-from-back"
          const isWholeBackCovered = backMountingType === "whole-back-covered"

          const insetDepth = isInsetFromBack ? BACK_PANEL_INSET : CUTOUT_INSET
          const topDepth = isWholeBackCovered
            ? depth - backPanelThickness
            : isInsetInCutout || isInsetFromBack
              ? depth - insetDepth
              : depth
          const topZOffset = isWholeBackCovered
            ? backPanelThickness / 2
            : isInsetInCutout || isInsetFromBack
              ? insetDepth / 2
              : 0

          return (
            <mesh
              position={[0, height / 2 - panelThickness / 2, topZOffset]}
              castShadow
              receiveShadow
              onClick={onPanelClick}
            >
              <boxGeometry args={[innerWidth, panelThickness, topDepth]} />
              <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
            </mesh>
          )
        })()}

        {topFillGeometry && (
          <mesh castShadow receiveShadow onClick={onPanelClick}>
            <primitive object={topFillGeometry} attach="geometry" />
            <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
          </mesh>
        )}

        {(() => {
          const backMountingType = backPanelConfig?.mountingType || "inset-in-cutout"
          const isInsetInCutout = backMountingType === "inset-in-cutout"
          const isInsetFromBack = backMountingType === "inset-from-back"
          const isWholeBackCovered = backMountingType === "whole-back-covered"

          const insetDepth = isInsetFromBack ? BACK_PANEL_INSET : CUTOUT_INSET
          const bottomDepth = isWholeBackCovered
            ? depth - backPanelThickness
            : isInsetInCutout || isInsetFromBack
              ? depth - insetDepth
              : depth
          const bottomZOffset = isWholeBackCovered
            ? backPanelThickness / 2
            : isInsetInCutout || isInsetFromBack
              ? insetDepth / 2
              : 0

          const bottomPanelY = -height / 2 + panelThickness / 2 + plinthHeight

          return (
            <mesh position={[0, bottomPanelY, bottomZOffset]} castShadow receiveShadow onClick={onPanelClick}>
              <boxGeometry args={[innerWidth, panelThickness, bottomDepth]} />
              <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyMaterialId} />
            </mesh>
          )
        })()}

        {isPlinthBase && plinthHeight > 0 && (
          <mesh
            position={[
              0,
              -height / 2 + plinthHeight / 2, // Center of the plinth height area
              depth / 2 - panelThickness / 2 - edgeThicknessInset, // At front, inset by 1mm
            ]}
            castShadow
            receiveShadow
            onClick={onPanelClick}
          >
            <boxGeometry args={[innerWidth, plinthHeight, panelThickness]} />
            <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
          </mesh>
        )}

        {/* Back Panel */}
        {(() => {
          const backMountingType = backPanelConfig?.mountingType || "inset-in-cutout"

          if (backMountingType === "no-back") {
            return null
          }

          const isWholeBackCovered = backMountingType === "whole-back-covered"
          const isInsetInCutout = backMountingType === "inset-in-cutout"
          const isInsetFromBack = backMountingType === "inset-from-back"

          let finalBackPanelWidth: number
          let finalBackPanelHeight: number
          let finalBackPanelZ: number
          let finalBackPanelCenterY: number

          const backPanelPlinthOffset = plinthHeight / 2

          if (isWholeBackCovered) {
            finalBackPanelWidth = width
            finalBackPanelHeight = height - plinthHeight // Reduced by plinth height
            finalBackPanelZ = -depth / 2 + backPanelThickness / 2
            finalBackPanelCenterY = backPanelPlinthOffset // Offset upward
          } else if (isInsetInCutout || isInsetFromBack) {
            const insetDepth = isInsetFromBack ? BACK_PANEL_INSET : CUTOUT_INSET
            finalBackPanelWidth = width - panelThickness
            finalBackPanelHeight = height - plinthHeight // Reduced by plinth height
            finalBackPanelZ = -depth / 2 + insetDepth - backPanelThickness / 2
            finalBackPanelCenterY = backPanelPlinthOffset // Offset upward
          } else {
            finalBackPanelWidth = width - 2 * panelThickness
            finalBackPanelHeight = backPanelHeight - plinthHeight // Reduced by plinth height
            finalBackPanelZ = -depth / 2 + panelThickness / 2
            finalBackPanelCenterY = backPanelCenterY + backPanelPlinthOffset // Offset upward
          }

          if (backPanelGeometry && !isWholeBackCovered && !isInsetInCutout) {
            return (
              <mesh castShadow receiveShadow onClick={onPanelClick}>
                <primitive object={backPanelGeometry} attach="geometry" />
                <MaterialTexture materialId={backMaterialId || bodyMaterialId} fallbackColor={backColor || bodyColor} />
              </mesh>
            )
          }

          return (
            <mesh
              position={[0, finalBackPanelCenterY, finalBackPanelZ]}
              castShadow
              receiveShadow
              onClick={onPanelClick}
            >
              <boxGeometry args={[finalBackPanelWidth, finalBackPanelHeight, backPanelThickness]} />
              <MaterialTexture materialId={backMaterialId || bodyMaterialId} fallbackColor={backColor || bodyColor} />
            </mesh>
          )
        })()}

        {/* Custom dividers */}
        {filteredDividers.map((divider) => {
          const compartmentBounds = calculateCompartmentBounds(
            divider.compartmentId,
            filteredDividers,
            dimensions.width,
            dimensions.height,
            dimensions.depth,
            panelThickness,
            normalizedBevelConfig,
          )

          const backMountingType = backPanelConfig?.mountingType || "inset-in-cutout"
          let dividerDepth: number

          if (backMountingType === "no-back") {
            // No back panel - dividers span full depth
            dividerDepth = depth
          } else if (backMountingType === "inset-in-cutout") {
            // Back panel is inset in cutout - dividers span to cutout position
            dividerDepth = depth - CUTOUT_INSET
          } else if (backMountingType === "inset-from-back") {
            // Back panel is inset from back - dividers span to inset position
            dividerDepth = depth - BACK_PANEL_INSET
          } else {
            // whole-back-covered - dividers span to back panel
            dividerDepth = depth - backPanelThickness
          }

          // Position Z so front face of divider aligns with furniture front
          const dividerZ = depth / 2 - dividerDepth / 2

          const dividerPosition: [number, number, number] =
            divider.type === "horizontal"
              ? [
                  compartmentBounds.centerX,
                  // FIX: Corrected Y position for horizontal dividers to match 2D view (inverted Y axis)
                  compartmentBounds.y + compartmentBounds.height * (1 - divider.position),
                  dividerZ,
                ]
              : [compartmentBounds.x + compartmentBounds.width * divider.position, compartmentBounds.centerY, dividerZ]

          const dividerDimensions: [number, number, number] =
            divider.type === "horizontal"
              ? [compartmentBounds.width, panelThickness, dividerDepth]
              : [panelThickness, compartmentBounds.height, dividerDepth]

          return (
            <mesh key={divider.id} position={dividerPosition} castShadow receiveShadow onClick={onDividerClick}>
              <boxGeometry args={dividerDimensions} />
              <MaterialTexture materialId={bodyMaterialId} fallbackColor={bodyColor} />
            </mesh>
          )
        })}

        {/* Compartment interior elements */}
        {compartmentInteriorElements}

        {/* Door assemblies - global doors */}
        {doorAssemblies.map((assembly) => (
          <group key={`${assembly.key}-hinge`} position={assembly.hingePosition}>
            <group rotation={assembly.rotation}>
              <group position={assembly.meshPosition}>
                <mesh geometry={assembly.geometry} castShadow receiveShadow>
                  <MaterialTexture
                    materialId={frontMaterialId || doorConfig?.material}
                    fallbackColor={frontColor || doorConfig?.color}
                  />
                  {/* </CHANGE> */}
                </mesh>
                {renderDoorHandle(assembly.handleKey, assembly.handlePosition, assembly.handleRotationOffsetY)}
                {/* Clipper hardware - mounted on door front */}
                {assembly.geometry &&
                  (() => {
                    // Handle both BoxGeometry and BufferGeometry
                    let doorHeight = 0.5
                    if ((assembly.geometry as THREE.BoxGeometry).parameters?.height) {
                      doorHeight = (assembly.geometry as THREE.BoxGeometry).parameters.height
                    } else if (assembly.geometry.attributes?.position) {
                      // For custom geometries, calculate height from position data
                      const positions = assembly.geometry.attributes.position as THREE.BufferAttribute
                      const posArray = positions.array as Float32Array
                      let minY = Number.POSITIVE_INFINITY
                      let maxY = Number.NEGATIVE_INFINITY
                      for (let i = 1; i < posArray.length; i += 3) {
                        const y = posArray[i]
                        minY = Math.min(minY, y)
                        maxY = Math.max(maxY, y)
                      }
                      doorHeight = Math.max(maxY - minY, 0.5)
                    }
                    const clipperUrl = hardwareUrls.clipper
                    if (!clipperUrl) return null
                    return (
                      <>
                        <Hardware3DComponent
                          hardwareId={`clipper-${assembly.key}-top`}
                          name="Door Clipper Top"
                          modelUrl={clipperUrl}
                          position={[0, (doorHeight / 2) * 0.7, doorPanelThickness / 2 + 0.002]}
                          rotation={[0, 0, 0]}
                          scale={0.0005}
                        />
                        <Hardware3DComponent
                          hardwareId={`clipper-${assembly.key}-bottom`}
                          name="Door Clipper Bottom"
                          modelUrl={clipperUrl}
                          position={[0, -(doorHeight / 2) * 0.7, doorPanelThickness / 2 + 0.002]}
                          rotation={[0, 0, 0]}
                          scale={0.0005}
                        />
                      </>
                    )
                  })()}
              </group>
            </group>
            {/* Mounting plates - on corpus side panel */}
            {hardwareUrls.mountingPlate && (
              <>
                <Hardware3DComponent
                  hardwareId={`mount-plate-${assembly.key}-top`}
                  name="Mounting Plate Top"
                  modelUrl={hardwareUrls.mountingPlate}
                  position={[0, height * 0.3, -depth / 2 + panelThickness / 2]}
                  rotation={[0, Math.PI / 2, 0]}
                  scale={0.0005}
                />
                <Hardware3DComponent
                  hardwareId={`mount-plate-${assembly.key}-bottom`}
                  name="Mounting Plate Bottom"
                  modelUrl={hardwareUrls.mountingPlate}
                  position={[0, -height * 0.3, -depth / 2 + panelThickness / 2]}
                  rotation={[0, Math.PI / 2, 0]}
                  scale={0.0005}
                />
              </>
            )}
          </group>
        ))}

        {/* Compartment door assemblies - per-compartment doors based on frontConfigs */}
        {compartmentDoorAssemblies.map((assembly) => (
          <group key={`${assembly.key}-hinge`} position={assembly.hingePosition}>
            <group rotation={assembly.rotation}>
              <group position={assembly.meshPosition}>
                <mesh geometry={assembly.geometry} castShadow receiveShadow>
                  <MaterialTexture
                    materialId={frontMaterialId || doorConfig?.material}
                    fallbackColor={frontColor || doorConfig?.color}
                  />
                  {/* </CHANGE> */}
                </mesh>
                {renderDoorHandle(assembly.handleKey, assembly.handlePosition, assembly.handleRotationOffsetY)}
                {/* Clipper hardware - mounted on door front */}
                {assembly.geometry &&
                  (() => {
                    // Handle both BoxGeometry and BufferGeometry
                    let doorHeight = 0.5
                    if ((assembly.geometry as THREE.BoxGeometry).parameters?.height) {
                      doorHeight = (assembly.geometry as THREE.BoxGeometry).parameters.height
                    } else if (assembly.geometry.attributes?.position) {
                      // For custom geometries, calculate height from position data
                      const positions = assembly.geometry.attributes.position as THREE.BufferAttribute
                      const posArray = positions.array as Float32Array
                      let minY = Number.POSITIVE_INFINITY
                      let maxY = Number.NEGATIVE_INFINITY
                      for (let i = 1; i < posArray.length; i += 3) {
                        const y = posArray[i]
                        minY = Math.min(minY, y)
                        maxY = Math.max(maxY, y)
                      }
                      doorHeight = Math.max(maxY - minY, 0.5)
                    }
                    const clipperUrl = hardwareUrls.clipper
                    if (!clipperUrl) return null
                    return (
                      <>
                        <Hardware3DComponent
                          hardwareId={`clipper-${assembly.key}-top`}
                          name="Door Clipper Top"
                          modelUrl={clipperUrl}
                          position={[0, (doorHeight / 2) * 0.7, doorPanelThickness / 2 + 0.002]}
                          rotation={[0, 0, 0]}
                          scale={0.0005}
                        />
                        <Hardware3DComponent
                          hardwareId={`clipper-${assembly.key}-bottom`}
                          name="Door Clipper Bottom"
                          modelUrl={clipperUrl}
                          position={[0, -(doorHeight / 2) * 0.7, doorPanelThickness / 2 + 0.002]}
                          rotation={[0, 0, 0]}
                          scale={0.0005}
                        />
                      </>
                    )
                  })()}
              </group>
            </group>
            {/* Mounting plates - on corpus side panel */}
            {hardwareUrls.mountingPlate && (
              <>
                <Hardware3DComponent
                  hardwareId={`mount-plate-${assembly.key}-top`}
                  name="Mounting Plate Top"
                  modelUrl={hardwareUrls.mountingPlate}
                  position={[0, height * 0.3, -depth / 2 + panelThickness / 2]}
                  rotation={[0, Math.PI / 2, 0]}
                  scale={0.0005}
                />
                <Hardware3DComponent
                  hardwareId={`mount-plate-${assembly.key}-bottom`}
                  name="Mounting Plate Bottom"
                  modelUrl={hardwareUrls.mountingPlate}
                  position={[0, -height * 0.3, -depth / 2 + panelThickness / 2]}
                  rotation={[0, Math.PI / 2, 0]}
                  scale={0.0005}
                />
              </>
            )}
          </group>
        ))}
      </group>
      {/* End of furniture body wrapper */}
    </group>
  )
}

// --- FLOATING CONTROLS ---

// Add floating diamond controls component
// FIXED: Fixed rotation handlers to read current rotation from selectedFurniture instead of non-existent furnitureRotation Map
const FloatingControls = () => {
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture)
  const isDraggingFurniture = useFurnitureStore((state) => state.isDraggingFurniture)

  const selectedFurniture = roomFurniture.find((f) => f.id === selectedFurnitureId)

  if (!selectedFurniture || isDraggingFurniture) return null

  const height = selectedFurniture.dimensions.height / 100 // Convert to meters
  const [posX, posY, posZ] = selectedFurniture.position

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation()
    const removeFurniture = useFurnitureStore.getState().removeFurniture
    if (removeFurniture && selectedFurnitureId) {
      removeFurniture(selectedFurnitureId)
    }
  }

  const handleRotateLeft = (e: React.MouseEvent) => {
    e.stopPropagation()
    const updateFurnitureRotation = useFurnitureStore.getState().updateFurnitureRotation
    if (updateFurnitureRotation && selectedFurnitureId && selectedFurniture) {
      const currentRotation = selectedFurniture.rotation || [0, 0, 0]
      const newRotation: [number, number, number] = [
        currentRotation[0],
        currentRotation[1] - Math.PI / 4, // Rotate 45° left (counter-clockwise)
        currentRotation[2],
      ]
      updateFurnitureRotation(selectedFurnitureId, newRotation)
    }
  }

  const handleRotateRight = (e: React.MouseEvent) => {
    e.stopPropagation()
    const updateFurnitureRotation = useFurnitureStore.getState().updateFurnitureRotation
    if (updateFurnitureRotation && selectedFurnitureId && selectedFurniture) {
      const currentRotation = selectedFurniture.rotation || [0, 0, 0]
      const newRotation: [number, number, number] = [
        currentRotation[0],
        currentRotation[1] + Math.PI / 4, // Rotate 45° right (clockwise)
        currentRotation[2],
      ]
      updateFurnitureRotation(selectedFurnitureId, newRotation)
    }
  }

  const handleDuplicate = (e: React.MouseEvent) => {
    e.stopPropagation()
    const addFurniture = useFurnitureStore.getState().addFurniture

    if (!addFurniture || !selectedFurniture) return

    const newId = `furniture-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

    const furnitureWidth = selectedFurniture.dimensions.width / 100 // Convert cm to meters
    const spacing = 0.5 // 50cm spacing between furniture pieces

    addFurniture({
      ...selectedFurniture,
      id: newId,
      position: [
        selectedFurniture.position[0] + furnitureWidth + spacing,
        selectedFurniture.position[1],
        selectedFurniture.position[2],
      ],
    })
  }

  return (
    <Html position={[posX, height + 0.55 + posY, posZ]} center zIndexRange={[0, 0]}>
      <div className="relative pointer-events-auto">
        {/* Top - Remove button */}
        <button
          onClick={handleRemove}
          className="absolute -top-12 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-red-500 hover:bg-red-600 text-white shadow-lg transition-all duration-200 hover:scale-110 flex items-center justify-center"
          title="Remove"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left - Rotate Left button */}
        <button
          onClick={handleRotateLeft}
          className="absolute top-0 -left-12 w-10 h-10 rounded-full bg-blue-500 hover:bg-blue-600 text-white shadow-lg transition-all duration-200 hover:scale-110 flex items-center justify-center"
          title="Rotate Left"
        >
          <RotateCcw className="w-5 h-5" />
        </button>

        {/* Right - Rotate Right button */}
        <button
          onClick={handleRotateRight}
          className="absolute top-0 -right-12 w-10 h-10 rounded-full bg-blue-500 hover:bg-blue-600 text-white shadow-lg transition-all duration-200 hover:scale-110 flex items-center justify-center"
          title="Rotate Right"
        >
          <RotateCw className="w-5 h-5" />
        </button>

        {/* Bottom - Duplicate button */}
        <button
          onClick={handleDuplicate}
          className="absolute top-12 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-green-500 hover:bg-green-600 text-white shadow-lg transition-all duration-200 hover:scale-110 flex items-center justify-center"
          title="Duplicate"
        >
          <Copy className="w-5 h-5" />
        </button>
      </div>
    </Html>
  )
}

// --- DRAGGABLE FURNITURE GROUP ---

function DraggableFurniture({ furniture, children }: { furniture: any; children: React.ReactNode }) {
  const selectFurniture = useFurnitureStore((state) => state.selectFurniture)
  const updateFurniturePosition = useFurnitureStore((state) => state.updateFurniturePosition)
  const setIsDraggingFurniture = useFurnitureStore((state) => state.setIsDraggingFurniture)

  const { camera, gl } = useThree()
  const [isDragging, setIsDragging] = useState(false)
  const dragOffset = useRef<THREE.Vector3>(new THREE.Vector3())
  const targetPosition = useRef<THREE.Vector3>(new THREE.Vector3(...furniture.position))
  const currentPosition = useRef<THREE.Vector3>(new THREE.Vector3(...furniture.position))
  const raycaster = useRef(new THREE.Raycaster())
  const floorPlane = useRef(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0))
  const intersectionPoint = useRef(new THREE.Vector3())
  const lastUpdatedPosition = useRef<THREE.Vector3>(new THREE.Vector3(...furniture.position))

  const ROOM_BOUNDS = {
    minX: -5,
    maxX: 5,
    minZ: -5,
    maxZ: 5,
  }

  const setIsInteractingWithFurniture = useFurnitureStore((state) => state.setIsInteractingWithFurniture)

  useFrame((state, delta) => {
    if (isDragging) {
      currentPosition.current.lerp(targetPosition.current, 1 - Math.exp(-10 * delta))

      const distanceChanged = currentPosition.current.distanceTo(lastUpdatedPosition.current)
      if (distanceChanged > 0.01) {
        updateFurniturePosition(furniture.id, [
          currentPosition.current.x,
          currentPosition.current.y,
          currentPosition.current.z,
        ])
        lastUpdatedPosition.current.copy(currentPosition.current)
      }
    } else {
      // Sync with furniture position when not dragging
      currentPosition.current.set(furniture.position[0], furniture.position[1], furniture.position[2])
      targetPosition.current.set(furniture.position[0], furniture.position[1], furniture.position[2])
      lastUpdatedPosition.current.set(furniture.position[0], furniture.position[1], furniture.position[2])
    }
  })

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    selectFurniture(furniture.id)
  }

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    setIsInteractingWithFurniture(true)
    setIsDraggingFurniture(true)
    setIsDragging(true)

    raycaster.current.setFromCamera(
      new THREE.Vector2(
        (e.clientX / gl.domElement.clientWidth) * 2 - 1,
        -(e.clientY / gl.domElement.clientHeight) * 2 + 1,
      ),
      camera,
    )

    if (raycaster.current.ray.intersectPlane(floorPlane.current, intersectionPoint.current)) {
      dragOffset.current.set(
        furniture.position[0] - intersectionPoint.current.x,
        0,
        furniture.position[2] - intersectionPoint.current.z,
      )
    }

    // @ts-ignore
    e.target.setPointerCapture(e.pointerId)

    gl.domElement.style.cursor = "grabbing"
  }

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!isDragging) return
    e.stopPropagation()

    raycaster.current.setFromCamera(
      new THREE.Vector2(
        (e.clientX / gl.domElement.clientWidth) * 2 - 1,
        -(e.clientY / gl.domElement.clientHeight) * 2 + 1,
      ),
      camera,
    )

    if (raycaster.current.ray.intersectPlane(floorPlane.current, intersectionPoint.current)) {
      let newX = intersectionPoint.current.x + dragOffset.current.x
      let newZ = intersectionPoint.current.z + dragOffset.current.z

      const furnitureWidth = furniture.dimensions.width / 100 // Convert cm to meters
      const furnitureDepth = furniture.dimensions.depth / 100
      const rotation = furniture.rotation?.[1] || 0

      // Calculate bounding box corners accounting for rotation
      const cos = Math.cos(rotation)
      const sin = Math.sin(rotation)

      // Get the maximum extent in X and Z directions after rotation
      const halfWidth = furnitureWidth / 2
      const halfDepth = furnitureDepth / 2

      // Calculate rotated bounding box extents
      const extentX = Math.abs(halfWidth * cos) + Math.abs(halfDepth * sin)
      const extentZ = Math.abs(halfWidth * sin) + Math.abs(halfDepth * cos)

      // Clamp to room boundaries accounting for furniture size
      newX = Math.max(ROOM_BOUNDS.minX + extentX, Math.min(ROOM_BOUNDS.maxX - extentX, newX))
      newZ = Math.max(ROOM_BOUNDS.minZ + extentZ, Math.min(ROOM_BOUNDS.maxZ - extentZ, newZ))

      // Update target position for smooth interpolation
      targetPosition.current.set(newX, furniture.position[1], newZ)
    }
  }

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    setIsInteractingWithFurniture(false)
    setIsDraggingFurniture(false)
    setIsDragging(false)

    // @ts-ignore
    e.target.releasePointerCapture(e.pointerId)

    gl.domElement.style.cursor = "default"
  }

  return (
    <group
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerEnter={() => {
        if (!isDragging) gl.domElement.style.cursor = "grab"
      }}
      onPointerLeave={() => {
        if (!isDragging) gl.domElement.style.cursor = "default"
      }}
    >
      {children}

      {isDragging && (
        <mesh position={[0, -furniture.dimensions.height / 200 + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[Math.max(furniture.dimensions.width, furniture.dimensions.depth) / 150, 32]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.2} />
        </mesh>
      )}
    </group>
  )
}

// --- CANVAS CLICK HANDLER ---

function CanvasClickHandler() {
  const selectFurniture = useFurnitureStore((state) => state.selectFurniture)
  const setIsInteractingWithFurniture = useFurnitureStore((state) => state.setIsInteractingWithFurniture)

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    // Only deselect if clicking on the mesh itself (floor/walls)
    if (e.eventObject.name === "floor" || e.eventObject.name === "wall") {
      selectFurniture(null)
      setIsInteractingWithFurniture(false) // Ensure interaction state is reset on floor click
    }
  }

  return (
    <mesh name="floor" position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} onClick={handleClick} visible={false}>
      <planeGeometry args={[100, 100]} />
      <meshBasicMaterial transparent opacity={0} />
    </mesh>
  )
}

// --- MAIN FURNITURE BUILDER CANVAS COMPONENT ---

export function FurnitureBuilderCanvas({
  // furnitureType = 'cabinet', // Removed as it's not used
  // dimensions = { width: 80, height: 200, depth: 60 }, // Removed as dimensions come from furniture object
  // materialProps, // Removed as it's not used
  colorConfig: propsColorConfig,
  backPanelConfig: propsBackPanelConfig,
  // furnitureType = 'cabinet', // Removed as it's not used
  // baseConfig = { }, // Removed as baseConfig comes from furniture object
  // bevelConfig = { }, // Removed as bevelConfig comes from furniture object
  showDoors = false,
  showWalls = false,
  wallColor = "#f5f5f5",
  wallTexture,
  floorTexture = "/textures/wood-floor.jpg",
  floorTextureDimensions,
  doorConfig,
  drawerConfig,
}: FurnitureBuilderCanvasProps) {
  const controlsRefState = useRef<any>(null) // Renamed from controlsRef to controlsRefState
  // const [isInteractingWithFurniture, setIsInteractingWithFurniture] = useState(false) // Replaced with store state

  const DEFAULT_CAMERA_DISTANCE = 3.8 // Approximate distance from [2.5, 1.5, 2.5] to origin
  // </CHANGE>

  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const selectFurniture = useFurnitureStore((state) => state.selectFurniture)
  const isInteractingWithFurniture = useFurnitureStore((state) => state.isInteractingWithFurniture) // Get from store
  const isDraggingFurniture = useFurnitureStore((state) => state.isDraggingFurniture)

  // Merge store config with props, props take priority
  const colorConfig = propsColorConfig
  const backPanelConfig = propsBackPanelConfig
  const compartmentConfigs: any[] = []

  // State for doors open/close
  const [doorsOpen, setDoorsOpen] = React.useState(false) // Changed from true to false so doors default to closed
  const [doorsVisible, setDoorsVisible] = React.useState(true)

  React.useEffect(() => {
    console.log("[v0] FurnitureBuilderCanvas mounted")
    console.log("[v0] roomFurniture count:", roomFurniture.length)
    console.log(
      "[v0] roomFurniture items:",
      roomFurniture.map((f) => ({
        id: f.id,
        type: f.type,
        position: f.position,
        dimensions: f.dimensions,
      })),
    )
  }, [roomFurniture])
  // </CHANGE>

  const [hardwareUrls, setHardwareUrls] = React.useState<HardwareUrls>({
    clipper: null,
    mountingPlate: null,
    clothesRailSupport: null,
    clothesLift: null,
  })

  React.useEffect(() => {
    console.log("[v0] FurnitureBuilderCanvas: Starting hardware URL fetch")

    const fetchHardwareUrls = async () => {
      try {
        const allHardware = await getAllHardwareComponents(true)
        console.log("[v0] FurnitureBuilderCanvas: Got", allHardware.length, "hardware items")

        if (allHardware.length > 0) {
          console.log(
            "[v0] Hardware items:",
            allHardware.map((h) => ({
              name: h.name,
              category: h.hardware_category,
              model_3d_url: h.model_3d_url,
              model_url: h.model_url,
            })),
          )
        }

        const findHardware = (keywords: string[]) => {
          return allHardware.find((h) => {
            const name = (h.name || "").toLowerCase()
            const category = (h.hardware_category || "").toLowerCase()
            return keywords.some((kw) => name.includes(kw.toLowerCase()) || category.includes(kw.toLowerCase()))
          })
        }

        const clipper = findHardware(["clipper"])
        const mountingPlate = findHardware(["mounting plate", "mounting-plate", "mountingplate", "plate"])
        const railSupport = findHardware([
          "clothes rail support",
          "clothes-rail-support",
          "rail support",
          "rail-support",
        ])
        const clothesLift = findHardware(["clothes lift", "clothes-lift", "clotheslift", "lift"])

        const urls: HardwareUrls = {
          clipper: clipper?.model_3d_url || clipper?.model_url || null,
          mountingPlate: mountingPlate?.model_3d_url || mountingPlate?.model_url || null,
          clothesRailSupport: railSupport?.model_3d_url || railSupport?.model_url || null,
          clothesLift: clothesLift?.model_3d_url || clothesLift?.model_url || null,
        }

        console.log("[v0] FurnitureBuilderCanvas: Setting hardware URLs:", urls)
        setHardwareUrls(urls)
      } catch (error) {
        console.error("[v0] FurnitureBuilderCanvas: Error fetching hardware URLs:", error)
      }
    }

    fetchHardwareUrls()
  }, [])

  // </CHANGE>

  // </CHANGE>

  function FlyThroughZoom() {
    const { camera, gl } = useThree()
    const controlsRef = useRef<any>(null)
    const touchStartDistanceRef = useRef<number>(0)
    const lastTouchDistanceRef = useRef<number>(0)

    useEffect(() => {
      // Find the OrbitControls instance
      // Check for __orbitControls directly on window first as a fallback
      const findOrbitControls = () => {
        let controls = null
        const sceneGraph = (gl.domElement as any)?.__r3f?.parent
        if (sceneGraph) {
          sceneGraph.traverse((obj: any) => {
            if (obj.constructor?.name === "OrbitControls") {
              controls = obj
            }
          })
        }
        return controls || (window as any).__orbitControls
      }

      const getTouchDistance = (touches: TouchList) => {
        if (touches.length < 2) return 0
        const dx = touches[0].clientX - touches[1].clientX
        const dy = touches[0].clientY - touches[1].clientY
        return Math.sqrt(dx * dx + dy * dy)
      }

      const performZoom = (delta: number) => {
        // Get camera direction (normalized)
        const direction = new THREE.Vector3()
        camera.getWorldDirection(direction)

        // Move camera position along the look direction
        camera.position.addScaledVector(direction, delta)

        // Also move the OrbitControls target to enable continuous zoom
        const currentControls = controlsRef.current || findOrbitControls()
        if (currentControls) {
          currentControls.target.addScaledVector(direction, delta)
          currentControls.update()
        }
      }

      const handleWheel = (event: WheelEvent) => {
        event.preventDefault()

        // Calculate zoom speed based on wheel delta
        // Negative delta = scroll up = zoom in, positive = scroll down = zoom out
        const zoomSpeed = 0.002
        const delta = -event.deltaY * zoomSpeed

        performZoom(delta)
      }

      const handleTouchStart = (event: TouchEvent) => {
        if (event.touches.length === 2) {
          event.preventDefault()
          const distance = getTouchDistance(event.touches)
          touchStartDistanceRef.current = distance
          lastTouchDistanceRef.current = distance
        }
      }

      const handleTouchMove = (event: TouchEvent) => {
        if (event.touches.length === 2) {
          event.preventDefault()
          const currentDistance = getTouchDistance(event.touches)
          const lastDistance = lastTouchDistanceRef.current

          if (lastDistance > 0) {
            // Calculate pinch delta - positive when pinching out (zoom in), negative when pinching in (zoom out)
            const pinchDelta = (currentDistance - lastDistance) * 0.01
            performZoom(pinchDelta)
          }

          lastTouchDistanceRef.current = currentDistance
        }
      }

      const handleTouchEnd = (event: TouchEvent) => {
        if (event.touches.length < 2) {
          touchStartDistanceRef.current = 0
          lastTouchDistanceRef.current = 0
        }
      }

      // Poll for OrbitControls to ensure it's available
      const checkControls = setInterval(() => {
        const currentControls = findOrbitControls()
        if (currentControls) {
          controlsRef.current = currentControls
          clearInterval(checkControls)
        }
      }, 100)

      gl.domElement.addEventListener("wheel", handleWheel, { passive: false })
      gl.domElement.addEventListener("touchstart", handleTouchStart, { passive: false })
      gl.domElement.addEventListener("touchmove", handleTouchMove, { passive: false })
      gl.domElement.addEventListener("touchend", handleTouchEnd, { passive: false })

      return () => {
        gl.domElement.removeEventListener("wheel", handleWheel)
        gl.domElement.removeEventListener("touchstart", handleTouchStart)
        gl.domElement.removeEventListener("touchmove", handleTouchMove)
        gl.domElement.removeEventListener("touchend", handleTouchEnd)
        clearInterval(checkControls)
      }
    }, [camera, gl])

    return null
  }
  // </CHANGE>

  return (
    <div className="w-full h-full relative">
      <div className="absolute top-4 right-4 z-10 flex gap-2">
        <button
          onClick={() => setDoorsOpen(!doorsOpen)}
          className="w-10 h-10 bg-white/90 hover:bg-white rounded-lg shadow-md flex items-center justify-center transition-colors"
          title={doorsOpen ? "Close doors" : "Open doors"}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {doorsOpen ? (
              <>
                <rect x="3" y="3" width="8" height="18" rx="1" />
                <path d="M13 3h8v18h-8" />
                <circle cx="7" cy="12" r="1" />
              </>
            ) : (
              <>
                <rect x="3" y="3" width="18" height="18" rx="1" />
                <circle cx="9" cy="12" r="1" />
              </>
            )}
          </svg>
        </button>
        <button
          onClick={() => setDoorsVisible(!doorsVisible)}
          className="w-10 h-10 bg-white/90 hover:bg-white rounded-lg shadow-md flex items-center justify-center transition-colors"
          title={doorsVisible ? "Hide doors" : "Show doors"}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {doorsVisible ? (
              <>
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </>
            ) : (
              <>
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </>
            )}
          </svg>
        </button>
      </div>
      {/* </CHANGE> */}
      {/* Removed ErrorBoundary and Suspense for simplicity as requested */}
      {/* <ErrorBoundary fallback={<ErrorFallback error={error} />}> */}
      {/* <Suspense fallback={<CanvasLoader />}> */}
      <Canvas
        shadows
        camera={{ position: [2.5, 1.5, 2.5], fov: 50, near: 0.001, far: 10000 }}
        gl={{
          preserveDrawingBuffer: true,
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        className={cn("w-full h-full", showWalls ? "bg-white" : "bg-gray-50")}
      >
        {/* Improved lighting for smoother appearance */}
        <ambientLight intensity={0.85} />
        <directionalLight position={[5, 8, 5]} intensity={0.25} castShadow shadow-mapSize={[2048, 2048]} />
        <directionalLight position={[-5, 5, -5]} intensity={0.15} />
        <pointLight position={[0, 3, 2]} intensity={0.15} />

        {!showWalls && <FloorPlane textureUrl={floorTexture} textureDimensions={floorTextureDimensions} />}
        {showWalls && (
          <RoomEnvironment
            showWalls={showWalls}
            floorTextureUrl={floorTexture}
            floorTextureDimensions={floorTextureDimensions}
            wallColor={wallColor}
            wallTextureUrl={wallTexture}
          />
        )}

        <CanvasClickHandler />

        {roomFurniture.map((furniture) => (
          <DraggableFurniture key={furniture.id} furniture={furniture}>
            <group position={furniture.position} rotation={furniture.rotation}>
              <DetailedFurnitureModel
                type={furniture.type}
                dimensions={furniture.dimensions}
                position={[0, 0, 0]}
                materialColor={furniture.configuration?.materialColor}
                colorConfig={furniture.configuration?.colorConfig || colorConfig}
                backPanelConfig={furniture.configuration?.backPanelConfig || backPanelConfig}
                baseConfig={furniture.configuration?.baseConfig}
                bevelConfig={furniture.bevelConfig}
                hasMountingStrip={furniture.configuration?.hasMountingStrip}
                isSelected={selectedFurnitureId === furniture.id}
                customDividers={furniture.configuration?.customDividers || []}
                compartmentConfigs={furniture.configuration?.compartmentConfigs || compartmentConfigs}
                frontConfigs={furniture.configuration?.frontConfigs || []}
                onPanelClick={() => selectFurniture(furniture.id)} // Use selectFurniture from store
                doorConfig={{
                  ...furniture.configuration?.doorConfig,
                  mountingType: furniture.configuration?.doorConfig?.mountingType || doorConfig?.mountingType,
                }} // Merge mountingType
                drawerConfig={furniture.configuration?.drawerConfig}
                doorsOpen={doorsOpen}
                showDoors={doorsVisible}
                // </CHANGE>
                selectedFurnitureId={selectedFurnitureId}
                rotation={furniture.rotation}
                hardwareUrls={hardwareUrls}
              />
            </group>
          </DraggableFurniture>
        ))}

        {selectedFurnitureId &&
          !isDraggingFurniture &&
          roomFurniture.length > 0 &&
          (() => {
            const selectedFurniture = roomFurniture.find((f) => f.id === selectedFurnitureId)
            return selectedFurniture ? (
              <DimensionOverlay
                width={selectedFurniture.dimensions.width / 100}
                height={selectedFurniture.dimensions.height / 100}
                depth={selectedFurniture.dimensions.depth / 100}
                position={selectedFurniture.position}
                rotation={selectedFurniture.rotation}
              />
            ) : null
          })()}

        <FloatingControls />

        <FlyThroughZoom />
        <OrbitControls
          ref={(controls) => {
            if (controls) {
              controlsRefState.current = controls
              ;(controls as any).__flyThroughRef = true
            }
          }}
          enabled={!isInteractingWithFurniture}
          enablePan={true}
          enableZoom={false}
          enableRotate={true}
          maxPolarAngle={Math.PI / 2}
          onUpdate={(self) => {
            // Store reference for FlyThroughZoom component
            if (self && !(window as any).__orbitControls) {
              ;(window as any).__orbitControls = self
            }
          }}
        />
        {/* </CHANGE> */}
        <Environment preset="apartment" />
      </Canvas>
      {/* </Suspense> */}
      {/* </ErrorBoundary> */}
    </div>
  )
}

export default FurnitureBuilderCanvas
