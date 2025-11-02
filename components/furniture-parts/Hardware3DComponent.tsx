"use client"

import { useRef, Suspense } from "react"
import { useFrame } from "@react-three/fiber"
import { useGLTF } from "@react-three/drei"
import * as THREE from "three"

interface Hardware3DComponentProps {
  hardwareId: string
  name: string
  modelUrl?: string
  position: [number, number, number]
  rotation?: [number, number, number]
  scale?: number
  materialOverride?: {
    color?: string
    metalness?: number
    roughness?: number
  }
  onClick?: () => void
  isSelected?: boolean
}

function Hardware3DModel({
  modelUrl,
  materialOverride,
  isSelected,
}: {
  modelUrl: string
  materialOverride?: Hardware3DComponentProps["materialOverride"]
  isSelected: boolean
}) {
  const groupRef = useRef<THREE.Group>(null)

  // Load GLTF/GLB model using drei's useGLTF hook
  const { scene } = useGLTF(modelUrl)

  // Apply material overrides
  if (materialOverride && scene) {
    scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        if (child.material instanceof THREE.Material) {
          const material = child.material as THREE.MeshStandardMaterial
          if (materialOverride.color) {
            material.color.setStyle(materialOverride.color)
          }
          if (materialOverride.metalness !== undefined) {
            material.metalness = materialOverride.metalness
          }
          if (materialOverride.roughness !== undefined) {
            material.roughness = materialOverride.roughness
          }
        }
      }
    })
  }

  // Animate selection indicator
  useFrame((state) => {
    if (isSelected && groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 2) * 0.1
    }
  })

  return (
    <group ref={groupRef}>
      <primitive object={scene.clone()} />
      {isSelected && (
        <mesh>
          <sphereGeometry args={[0.03, 16, 16]} />
          <meshBasicMaterial color="#00ff00" transparent opacity={0.3} />
        </mesh>
      )}
    </group>
  )
}

export function Hardware3DComponent({
  hardwareId,
  name,
  modelUrl,
  position,
  rotation = [0, 0, 0],
  scale = 1,
  materialOverride,
  onClick,
  isSelected = false,
}: Hardware3DComponentProps) {
  const groupRef = useRef<THREE.Group>(null)

  // Render fallback if no model URL
  if (!modelUrl) {
    return (
      <group ref={groupRef} position={position} rotation={rotation} onClick={onClick}>
        <mesh>
          <boxGeometry args={[0.02, 0.02, 0.02]} />
          <meshStandardMaterial color="#888888" />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <planeGeometry args={[0.05, 0.01]} />
          <meshBasicMaterial color="white" />
        </mesh>
      </group>
    )
  }

  return (
    <group position={position} rotation={rotation} scale={scale} onClick={onClick}>
      <Suspense
        fallback={
          <mesh>
            <sphereGeometry args={[0.01, 8, 8]} />
            <meshBasicMaterial color="#ffff00" />
          </mesh>
        }
      >
        <Hardware3DModel modelUrl={modelUrl} materialOverride={materialOverride} isSelected={isSelected} />
      </Suspense>
    </group>
  )
}
