"use client"

import React, { useMemo } from "react"
import * as THREE from "three"
import { RoundedBox } from "@react-three/drei"
import type { BevelConfig } from "@/store/furniture-store"

interface BeveledPanelProps {
  args: [number, number, number] // [width, height, depth] in meters; depth is thickness for top/bottom
  panelType: "top" | "bottom" | "left" | "right"
  bevelConfig: BevelConfig
  position?: [number, number, number]
  rotation?: [number, number, number]
  children?: React.ReactNode
  onClick?: (e: any) => void
}

function createBeveledPanelGeometry(
  panelWidth: number,
  panelHeight: number,
  panelDepth: number,
  bevelDepths: { left?: number; right?: number; front?: number; back?: number },
  bevelAngles: { left?: number; right?: number; front?: number; back?: number } = {}
) {
  const geometry = new THREE.BufferGeometry()

  const w = panelWidth / 2
  const h = panelHeight / 2
  const d = panelDepth / 2

  const bevelLeft = Math.max(0, bevelDepths.left || 0)
  const bevelRight = Math.max(0, bevelDepths.right || 0)
  const bevelFront = Math.max(0, bevelDepths.front || 0)
  const bevelBack = Math.max(0, bevelDepths.back || 0)

  const angleLeft = ((bevelAngles.left ?? 45) * Math.PI) / 180
  const angleRight = ((bevelAngles.right ?? 45) * Math.PI) / 180
  const angleFront = ((bevelAngles.front ?? 45) * Math.PI) / 180
  const angleBack = ((bevelAngles.back ?? 45) * Math.PI) / 180

  // Heights limited by thickness
  const clampedHeightLeft = Math.min(panelDepth, Math.tan(angleLeft) * bevelLeft)
  const clampedHeightRight = Math.min(panelDepth, Math.tan(angleRight) * bevelRight)
  const clampedHeightFront = Math.min(panelDepth, Math.tan(angleFront) * bevelFront)
  const clampedHeightBack = Math.min(panelDepth, Math.tan(angleBack) * bevelBack)

  // Main faces (shrunk by bevel)
  const frontVertices = [
    -w + bevelLeft, -h, d - clampedHeightFront,
    w - bevelRight, -h, d - clampedHeightFront,
    w - bevelRight, h, d - clampedHeightFront,
    -w + bevelLeft, h, d - clampedHeightFront,
  ]

  const backVertices = [
    -w + bevelLeft, -h, -d + clampedHeightBack,
    w - bevelRight, -h, -d + clampedHeightBack,
    w - bevelRight, h, -d + clampedHeightBack,
    -w + bevelLeft, h, -d + clampedHeightBack,
  ]

  const bevelVertices: number[] = []

  // Left bevel quad (front and back pairs)
  if (bevelLeft > 0) {
    const fz = d
    const fzInner = d - clampedHeightFront
    const bz = -d
    const bzInner = -d + clampedHeightBack
    bevelVertices.push(
      // front outer -> inner, bottom/top
      -w, -h, fz, -w + bevelLeft, -h, fzInner, -w + bevelLeft, h, fzInner, -w, h, fz,
      // back outer -> inner, bottom/top
      -w, -h, bz, -w + bevelLeft, -h, bzInner, -w + bevelLeft, h, bzInner, -w, h, bz,
    )
  }

  // Right bevel quad
  if (bevelRight > 0) {
    const fz = d
    const fzInner = d - clampedHeightFront
    const bz = -d
    const bzInner = -d + clampedHeightBack
    bevelVertices.push(
      w - bevelRight, -h, fzInner, w, -h, fz, w, h, fz, w - bevelRight, h, fzInner,
      w - bevelRight, -h, bzInner, w, -h, bz, w, h, bz, w - bevelRight, h, bzInner,
    )
  }

  // Front bevel quad
  if (bevelFront > 0) {
    const fx = -w
    const fxInnerL = -w + bevelLeft
    const fxInnerR = w - bevelRight
    const tx = w
    bevelVertices.push(
      fx, -h, d, fxInnerL, -h, d - clampedHeightFront, fxInnerR, h, d - clampedHeightFront, tx, h, d,
      fx, -h, d, tx, -h, d, fxInnerR, -h, d - clampedHeightFront, fxInnerL, -h, d - clampedHeightFront,
    )
  }

  // Back bevel quad
  if (bevelBack > 0) {
    const fx = -w
    const fxInnerL = -w + bevelLeft
    const fxInnerR = w - bevelRight
    const tx = w
    bevelVertices.push(
      fxInnerL, -h, -d + clampedHeightBack, fx, -h, -d, tx, h, -d, fxInnerR, h, -d + clampedHeightBack,
      fxInnerL, -h, -d + clampedHeightBack, fxInnerR, -h, -d + clampedHeightBack, tx, -h, -d, fx, -h, -d,
    )
  }

  const allVertices = [...frontVertices, ...backVertices, ...bevelVertices]
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(allVertices, 3))

  const indices: number[] = []

  // Front face
  indices.push(0, 1, 2, 0, 2, 3)
  // Back face
  indices.push(4, 6, 5, 4, 7, 6)

  let vertexIndex = 8
  if (bevelLeft > 0) {
    const i = vertexIndex
    // left bevel: two quads (front and back)
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
    indices.push(i + 4, i + 6, i + 5, i + 4, i + 7, i + 6)
    vertexIndex += 8
  } else {
    // regular left face
    indices.push(0, 3, 7, 0, 7, 4)
  }

  if (bevelRight > 0) {
    const i = vertexIndex
    indices.push(i, i + 2, i + 1, i, i + 3, i + 2)
    indices.push(i + 4, i + 5, i + 6, i + 4, i + 6, i + 7)
    vertexIndex += 8
  } else {
    indices.push(1, 5, 6, 1, 6, 2)
  }

  // Top and bottom caps from main faces
  indices.push(3, 2, 6, 3, 6, 7)
  indices.push(0, 4, 5, 0, 5, 1)

  geometry.setIndex(indices)
  geometry.computeVertexNormals()

  // Basic UVs (planar)
  const uvs: number[] = []
  const uvCount = allVertices.length / 3
  for (let i = 0; i < uvCount; i++) {
    const x = allVertices[i * 3]
    const y = allVertices[i * 3 + 1]
    const u = (x + w) / panelWidth
    const v = (y + h) / panelHeight
    uvs.push(u, v)
  }
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))

  return geometry
}

export default function BeveledPanel({ args, panelType, bevelConfig, position = [0, 0, 0], rotation = [0, 0, 0], children, onClick }: BeveledPanelProps) {
  const [panelW, panelH, panelD] = args

  // Only apply per-edge bevels for top/bottom panels.
  const geom = useMemo(() => {
    if (!bevelConfig || bevelConfig.type === "none") return null

    const depthMm = bevelConfig.depth ?? 0
    const globalAngleDeg = bevelConfig.angle ?? 45

    // Top/bottom: map edges from config
    if (panelType === "top" || panelType === "bottom") {
      const edges = bevelConfig.type === "multiple" ? (bevelConfig.edges || []) : []

      const toMeters = (mm?: number) => (mm && mm > 0 ? mm / 1000 : 0)

      const depths = {
        left: 0,
        right: 0,
        front: 0,
        back: 0,
      } as Record<"left" | "right" | "front" | "back", number>

      const angles = {
        left: globalAngleDeg,
        right: globalAngleDeg,
        front: globalAngleDeg,
        back: globalAngleDeg,
      } as Record<"left" | "right" | "front" | "back", number>

      if (bevelConfig.type === "multiple") {
        edges.forEach((e: any) => {
          const t = e?.type as "left" | "right" | "front" | "back" | undefined
          if (t && depths[t] !== undefined) {
            depths[t] = toMeters(e.depth)
            if (typeof e.angle === "number") angles[t] = e.angle
          }
        })
      } else {
        // Single edge selection
        const t = bevelConfig.type as "left" | "right" | "front" | "back" | undefined
        if (t && depths[t] !== undefined) depths[t] = toMeters(depthMm)
      }

      const any = depths.left || depths.right || depths.front || depths.back
      if (!any) return null
      return createBeveledPanelGeometry(panelW, panelH, panelD, depths, angles)
    }

    // Left/right panels: fallback to non-beveled (panel-level bevel not defined per-edge here)
    return null
  }, [bevelConfig, panelType, panelW, panelH, panelD])

  const edgeRadius = 0.002

  return (
    <group position={position} rotation={rotation}>
      {geom ? (
        <mesh onClick={onClick}>
          <primitive attach="geometry" object={geom} />
          {children}
        </mesh>
      ) : (
        <RoundedBox args={args} radius={edgeRadius} smoothness={4} onClick={onClick}>
          {children}
        </RoundedBox>
      )}
    </group>
  )
}
