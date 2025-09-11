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

  // Create bevel geometry based on config
  const createBevelGeometry = () => {
    if (bevelConfig.type === 'none') {
      return new THREE.BoxGeometry(width, height, depth)
    }

    const geometry = new THREE.BoxGeometry(width, height, depth)

    // Apply bevel based on type
    if (bevelConfig.type !== 'multiple' && bevelConfig.angle && bevelConfig.depth) {
      // Simple bevel - we'll modify vertices for demonstration
      const positions = geometry.attributes.position.array as Float32Array
      const bevelDepth = bevelConfig.depth * scale * 0.1 // Scale down for visual effect

      // Apply bevel to specific edges based on type
      for (let i = 0; i < positions.length; i += 3) {
        const x = positions[i]
        const y = positions[i + 1]
        const z = positions[i + 2]

        switch (bevelConfig.type) {
          case 'top':
            if (y > height / 2 - 0.01) {
              positions[i + 1] -= bevelDepth
            }
            break
          case 'bottom':
            if (y < -height / 2 + 0.01) {
              positions[i + 1] += bevelDepth
            }
            break
          case 'left':
            if (x < -width / 2 + 0.01) {
              positions[i] += bevelDepth
            }
            break
          case 'right':
            if (x > width / 2 - 0.01) {
              positions[i] -= bevelDepth
            }
            break
          case 'front':
            if (z > depth / 2 - 0.01) {
              positions[i + 2] -= bevelDepth
            }
            break
          case 'back':
            if (z < -depth / 2 + 0.01) {
              positions[i + 2] += bevelDepth
            }
            break
        }
      }

      geometry.attributes.position.needsUpdate = true
      geometry.computeVertexNormals()
    }

    return geometry
  }

  const geometry = createBevelGeometry()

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
