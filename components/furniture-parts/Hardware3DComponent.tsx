"use client"

import { useMemo, useRef, Suspense } from "react"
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

  // Clone the scene per instance so material overrides don't mutate the cached GLTF.
  const instanceScene = useMemo(() => {
    const cloned = scene.clone(true)

    if (materialOverride) {
      cloned.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return

        const mesh = child as THREE.Mesh
        const baseMaterial = mesh.material

        if (Array.isArray(baseMaterial)) {
          mesh.material = baseMaterial.map((m) => {
            const material = (m as THREE.MeshStandardMaterial).clone()
            if (materialOverride.color) material.color.setStyle(materialOverride.color)
            if (materialOverride.metalness !== undefined) material.metalness = materialOverride.metalness
            if (materialOverride.roughness !== undefined) material.roughness = materialOverride.roughness
            return material
          })
          return
        }

        if (baseMaterial instanceof THREE.Material) {
          const material = (baseMaterial as THREE.MeshStandardMaterial).clone()
          if (materialOverride.color) material.color.setStyle(materialOverride.color)
          if (materialOverride.metalness !== undefined) material.metalness = materialOverride.metalness
          if (materialOverride.roughness !== undefined) material.roughness = materialOverride.roughness
          mesh.material = material
        }
      })
    }

    return cloned
  }, [scene, materialOverride])

  // Animate selection indicator
  useFrame((state) => {
    if (isSelected && groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 2) * 0.1
    }
  })

  return (
    <group ref={groupRef}>
      <primitive object={instanceScene} />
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

  // Keep props referenced for linting without affecting runtime.
  void hardwareId
  void name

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
