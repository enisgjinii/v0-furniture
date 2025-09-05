"use client"

import { Canvas } from "@react-three/fiber"
import { OrbitControls, Environment } from "@react-three/drei"
import { FurnitureModel } from "@/components/furniture-model"
import { useWebGLContext } from "@/lib/webgl-context-manager"
import { useEffect, useRef } from "react"
import type { WoodMaterial } from "@/utils/wood-materials-service"

interface MaterialsPreview3DProps {
  selected: WoodMaterial | null
  textureUrl: string | null
}

export default function MaterialsPreview3D({ selected, textureUrl }: MaterialsPreview3DProps) {
  const { registerContext, unregisterContext } = useWebGLContext()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    return () => {
      if (canvasRef.current) {
        unregisterContext(canvasRef.current)
      }
    }
  }, [unregisterContext])

  return (
    <div className="w-full h-[520px] rounded-md overflow-hidden border">
      <Canvas 
        camera={{ position: [4, 3, 4], fov: 45 }} 
        shadows
        onCreated={({ gl }) => {
          const canvas = gl.domElement
          canvasRef.current = canvas
          registerContext(canvas, gl.getContext())
          
          return () => {
            unregisterContext(canvas)
          }
        }}
      >
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 8, 3]} intensity={1} castShadow />

        {/* Ground */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
          <planeGeometry args={[20, 20]} />
          <meshStandardMaterial color="#efefef" />
        </mesh>

        {selected && (
          <FurnitureModel
            type="closet"
            dimensions={{ width: 100, height: 180, depth: 45 }}
            material={selected.material_type || "wood"}
            finish="natural"
            hasDoors={true}
            shelfCount={3}
            materialColor="#d2b48c"
            thumbnailUrl={textureUrl}
            patternFinishType={(selected as any).finish_type || selected.material_type || "wood"}
            baseConfig={{ type: "standard", height: 0, legStyle: "round", legColor: "#222222", hasAdjustableFeet: false }}
            showFasteners={false}
          />
        )}

        <OrbitControls enablePan enableRotate enableZoom />
        <Environment preset="apartment" />
      </Canvas>
    </div>
  )
}
