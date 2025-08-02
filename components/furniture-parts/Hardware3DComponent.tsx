"use client"

import { useRef, useEffect, useState } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { hardware3DLoader, type Hardware3DModel } from "@/utils/hardware-3d-loader"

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
  const [model, setModel] = useState<Hardware3DModel | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load the 3D model
  useEffect(() => {
    if (!modelUrl) return

    const loadModel = async () => {
      setLoading(true)
      setError(null)

      try {
        const loadedModel = await hardware3DLoader.loadModel(modelUrl, hardwareId, name)
        if (loadedModel) {
          setModel(loadedModel)
        } else {
          setError("Failed to load 3D model")
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error")
      } finally {
        setLoading(false)
      }
    }

    loadModel()
  }, [modelUrl, hardwareId, name])

  // Apply material overrides
  useEffect(() => {
    if (!model || !materialOverride) return

    model.model.traverse((child) => {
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
  }, [model, materialOverride])

  // Animate selection indicator
  useFrame((state) => {
    if (isSelected && groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 2) * 0.1
    }
  })

  // Render fallback if no model URL or loading/error states
  if (!modelUrl) {
    return (
      <group ref={groupRef} position={position} rotation={rotation} onClick={onClick}>
        {/* Fallback geometric representation */}
        <mesh>
          <boxGeometry args={[0.02, 0.02, 0.02]} />
          <meshStandardMaterial color="#888888" />
        </mesh>
        {/* Label */}
        <mesh position={[0, 0.03, 0]}>
          <planeGeometry args={[0.05, 0.01]} />
          <meshBasicMaterial color="white" />
        </mesh>
      </group>
    )
  }

  if (loading) {
    return (
      <group ref={groupRef} position={position} rotation={rotation}>
        {/* Loading indicator */}
        <mesh>
          <sphereGeometry args={[0.01, 8, 8]} />
          <meshBasicMaterial color="#ffff00" />
        </mesh>
      </group>
    )
  }

  if (error || !model) {
    return (
      <group ref={groupRef} position={position} rotation={rotation} onClick={onClick}>
        {/* Error indicator */}
        <mesh>
          <boxGeometry args={[0.02, 0.02, 0.02]} />
          <meshStandardMaterial color="#ff0000" />
        </mesh>
      </group>
    )
  }

  const finalScale = scale * model.scale

  return (
    <group ref={groupRef} position={position} rotation={rotation} scale={finalScale} onClick={onClick}>
      {/* Render the loaded 3D model */}
      <primitive object={model.model.clone()} />

      {/* Selection indicator */}
      {isSelected && (
        <mesh>
          <sphereGeometry args={[0.03, 16, 16]} />
          <meshBasicMaterial color="#00ff00" transparent opacity={0.3} />
        </mesh>
      )}
    </group>
  )
}
