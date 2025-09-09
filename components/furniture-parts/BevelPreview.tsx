"use client"

import React from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { BeveledPanel } from '@/components/furniture-parts/BeveledPanel'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Eye } from 'lucide-react'

interface BevelPreviewProps {
  bevelConfig?: {
    type: "none" | "left" | "right" | "back" | "front" | "multiple"
    depth: number
    angle?: number
    edges?: Array<{
      edge: "left" | "right" | "back" | "front"
      depth: number
      angle?: number
      material?: string
      color?: string
    }>
  }
  dimensions?: {
    width: number
    height: number
    depth: number
  }
  materialColor?: string
}

export function BevelPreview({
  bevelConfig,
  dimensions = { width: 100, height: 80, depth: 40 },
  materialColor = "#D2B48C"
}: BevelPreviewProps) {
  // Convert cm to meters for 3D display
  const modelDimensions: [number, number, number] = [
    dimensions.width / 100,
    dimensions.height / 100,
    dimensions.depth / 100
  ]

  if (!bevelConfig || bevelConfig.type === "none") {
    return (
      <Card className="w-full h-48">
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Eye className="w-4 h-4" />
            Bevel Preview
          </CardTitle>
        </CardHeader>
        <CardContent className="h-32">
          <div className="w-full h-full bg-gray-100 rounded-md flex items-center justify-center">
            <span className="text-gray-500 text-sm">No bevel selected</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full h-48">
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <Eye className="w-4 h-4" />
          Bevel Preview
        </CardTitle>
      </CardHeader>
      <CardContent className="h-32 p-2">
        <Canvas
          camera={{
            position: [2, 1.5, 2],
            fov: 50
          }}
          style={{ width: '100%', height: '100%' }}
        >
          <ambientLight intensity={0.6} />
          <directionalLight position={[5, 5, 5]} intensity={0.8} />
          <directionalLight position={[-5, -5, 5]} intensity={0.4} />
          
          <BeveledPanel
            dimensions={modelDimensions}
            position={[0, 0, 0]}
            bevelConfig={bevelConfig}
            material={<meshStandardMaterial color={materialColor} />}
            bevelMaterial={<meshStandardMaterial color={materialColor} opacity={0.8} transparent />}
          />
          
          {/* Reference ground plane */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -modelDimensions[1] / 2 - 0.01, 0]}>
            <planeGeometry args={[modelDimensions[0] * 2, modelDimensions[2] * 2]} />
            <meshStandardMaterial color="#f0f0f0" transparent opacity={0.3} />
          </mesh>
          
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            enableRotate={true}
            maxPolarAngle={Math.PI / 2}
            minPolarAngle={Math.PI / 6}
            autoRotate={true}
            autoRotateSpeed={2}
          />
        </Canvas>
      </CardContent>
    </Card>
  )
}
