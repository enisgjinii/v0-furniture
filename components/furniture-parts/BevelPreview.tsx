"use client"

import React, { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Text } from '@react-three/drei'
import * as THREE from 'three'
import type { BevelConfig } from '@/store/furniture-store'

interface BevelPreviewProps {
  bevelConfig: BevelConfig
  dimensions: {
    width: number
    height: number
    depth: number
  }
  materialColor: string
}

function BevelGeometry({ bevelConfig, dimensions, materialColor }: BevelPreviewProps) {
  const meshRef = useRef<THREE.Mesh>(null)

  // Convert mm to units (assuming 1 unit = 100mm for better visualization)
  const scale = 0.01
  const width = dimensions.width * scale
  const height = dimensions.height * scale
  const depth = dimensions.depth * scale

  // Local geometry builder mirroring the production logic
  const createBeveledTopGeometry = () => {
    if (bevelConfig.type === 'none') {
      return new THREE.BoxGeometry(width, height, depth)
    }

    const toM = (mm?: number) => (mm && mm > 0 ? mm / 1000 : 0)

    const edgeDepths: Record<'left'|'right'|'front'|'back', number> = {
      left: 0,
      right: 0,
      front: 0,
      back: 0,
    }
    const edgeAngles: Record<'left'|'right'|'front'|'back', number> = {
      left: bevelConfig.angle ?? 45,
      right: bevelConfig.angle ?? 45,
      front: bevelConfig.angle ?? 45,
      back: bevelConfig.angle ?? 45,
    }

    if (bevelConfig.type === 'multiple') {
      ;(bevelConfig.edges || []).forEach((e: any) => {
        const t = e?.type as 'left'|'right'|'front'|'back' | undefined
        if (t && edgeDepths[t] !== undefined) {
          edgeDepths[t] = toM(e.depth)
          if (typeof e.angle === 'number') edgeAngles[t] = e.angle
        }
      })
    } else {
      const t = bevelConfig.type as 'left'|'right'|'front'|'back' | undefined
      if (t && edgeDepths[t] !== undefined) edgeDepths[t] = toM(bevelConfig.depth)
    }

    const any = edgeDepths.left || edgeDepths.right || edgeDepths.front || edgeDepths.back
    if (!any) return new THREE.BoxGeometry(width, height, depth)

    // Reuse builder from furniture3d-style logic
    const w = width / 2
    const h = height / 2
    const d = depth / 2

    const aL = (edgeAngles.left * Math.PI) / 180
    const aR = (edgeAngles.right * Math.PI) / 180
    const aF = (edgeAngles.front * Math.PI) / 180
    const aB = (edgeAngles.back * Math.PI) / 180

    const hL = Math.min(depth, Math.tan(aL) * edgeDepths.left)
    const hR = Math.min(depth, Math.tan(aR) * edgeDepths.right)
    const hF = Math.min(depth, Math.tan(aF) * edgeDepths.front)
    const hB = Math.min(depth, Math.tan(aB) * edgeDepths.back)

    const verts: number[] = []
    const idx: number[] = []
    const uvs: number[] = []

    const front = [
      -w + edgeDepths.left, -h, d - hF,
      w - edgeDepths.right, -h, d - hF,
      w - edgeDepths.right, h, d - hF,
      -w + edgeDepths.left, h, d - hF,
    ]
    const back = [
      -w + edgeDepths.left, -h, -d + hB,
      w - edgeDepths.right, -h, -d + hB,
      w - edgeDepths.right, h, -d + hB,
      -w + edgeDepths.left, h, -d + hB,
    ]

    const bevelVerts: number[] = []

    if (edgeDepths.left > 0) {
      const fz = d, fzi = d - hF, bz = -d, bzi = -d + hB
      bevelVerts.push(
        -w, -h, fz, -w + edgeDepths.left, -h, fzi, -w + edgeDepths.left, h, fzi, -w, h, fz,
        -w, -h, bz, -w + edgeDepths.left, -h, bzi, -w + edgeDepths.left, h, bzi, -w, h, bz,
      )
    }
    if (edgeDepths.right > 0) {
      const fz = d, fzi = d - hF, bz = -d, bzi = -d + hB
      bevelVerts.push(
        w - edgeDepths.right, -h, fzi, w, -h, fz, w, h, fz, w - edgeDepths.right, h, fzi,
        w - edgeDepths.right, -h, bzi, w, -h, bz, w, h, bz, w - edgeDepths.right, h, bzi,
      )
    }
    if (edgeDepths.front > 0) {
      const fx = -w, fl = -w + edgeDepths.left, fr = w - edgeDepths.right, tx = w
      bevelVerts.push(
        fx, -h, d, fl, -h, d - hF, fr, h, d - hF, tx, h, d,
        fx, -h, d, tx, -h, d, fr, -h, d - hF, fl, -h, d - hF,
      )
    }
    if (edgeDepths.back > 0) {
      const fx = -w, fl = -w + edgeDepths.left, fr = w - edgeDepths.right, tx = w
      bevelVerts.push(
        fl, -h, -d + hB, fx, -h, -d, tx, h, -d, fr, h, -d + hB,
        fl, -h, -d + hB, fr, -h, -d + hB, tx, -h, -d, fx, -h, -d,
      )
    }

    const all = [...front, ...back, ...bevelVerts]
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(all, 3))

    // Faces
    idx.push(0,1,2, 0,2,3)
    idx.push(4,6,5, 4,7,6)

    let vi = 8
    if (edgeDepths.left > 0) { idx.push(vi,vi+1,vi+2, vi,vi+2,vi+3, vi+4,vi+6,vi+5, vi+4,vi+7,vi+6); vi+=8 }
    else { idx.push(0,3,7, 0,7,4) }
    if (edgeDepths.right > 0) { idx.push(vi,vi+2,vi+1, vi,vi+3,vi+2, vi+4,vi+5,vi+6, vi+4,vi+6,vi+7); vi+=8 }
    else { idx.push(1,5,6, 1,6,2) }
    idx.push(3,2,6, 3,6,7)
    idx.push(0,4,5, 0,5,1)

    g.setIndex(idx)
    g.computeVertexNormals()

    // UVs
    const uvCount = all.length / 3
    for (let i = 0; i < uvCount; i++) {
      const x = all[i*3]
      const y = all[i*3+1]
      const u = (x + w) / width
      const v = (y + h) / height
      uvs.push(u, v)
    }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    return g
  }

  const geometry = createBeveledTopGeometry()

  return (
    <mesh ref={meshRef} geometry={geometry}>
      <meshStandardMaterial
        color={materialColor}
        roughness={0.3}
        metalness={0.1}
      />
    </mesh>
  )
}

export function BevelPreview({ bevelConfig, dimensions, materialColor }: BevelPreviewProps) {
  if (bevelConfig.type === 'none') {
    return (
      <div className="p-4 bg-gray-50 rounded-lg text-center">
        <p className="text-sm text-gray-600">No bevel applied</p>
      </div>
    )
  }

  return (
    <div className="w-full h-64 bg-gray-100 rounded-lg overflow-hidden">
      <Canvas camera={{ position: [2, 2, 2], fov: 50 }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[10, 10, 5]} intensity={0.8} />
        <directionalLight position={[-10, -10, -5]} intensity={0.4} />

        <BevelGeometry
          bevelConfig={bevelConfig}
          dimensions={dimensions}
          materialColor={materialColor}
        />

        <OrbitControls
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          minDistance={1}
          maxDistance={5}
        />

        {/* Dimension labels */}
        <Text
          position={[0, dimensions.height * 0.01 + 0.2, 0]}
          fontSize={0.1}
          color="black"
          anchorX="center"
          anchorY="middle"
        >
          {dimensions.height}mm
        </Text>

        <Text
          position={[dimensions.width * 0.01 + 0.2, 0, 0]}
          fontSize={0.1}
          color="black"
          anchorX="center"
          anchorY="middle"
        >
          {dimensions.width}mm
        </Text>

        <Text
          position={[0, 0, dimensions.depth * 0.01 + 0.2]}
          fontSize={0.1}
          color="black"
          anchorX="center"
          anchorY="middle"
        >
          {dimensions.depth}mm
        </Text>
      </Canvas>
    </div>
  )
}
