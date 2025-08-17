"use client"

import { useGLTF } from "@react-three/drei"
import { useEffect, useState } from "react"
import { getHardwareComponentById } from "@/utils/hardware-components-service"

interface HardwareLegModelProps {
  position: [number, number, number]
  legId: string
  scale?: number
  rotation?: [number, number, number]
}

export function HardwareLegModel({ position, legId, scale = 1, rotation = [0, 0, 0] }: HardwareLegModelProps) {
  const [legComponent, setLegComponent] = useState<any>(null)
  const [modelUrl, setModelUrl] = useState<string | null>(null)

  // Fetch leg component data
  useEffect(() => {
    const fetchLegComponent = async () => {
      try {
        const component = await getHardwareComponentById(legId)
        if (component) {
          setLegComponent(component)
          setModelUrl(component.model_3d_url || "/models/hardware/leg.glb")
        }
      } catch (error) {
        console.error("Failed to fetch leg component:", error)
        // Fallback to default leg model
        setModelUrl("/models/hardware/leg.glb")
      }
    }

    if (legId) {
      fetchLegComponent()
    }
  }, [legId])

  // Load the 3D model
  const { scene } = useGLTF(modelUrl || "/models/hardware/leg.glb")

  if (!modelUrl) {
    // Render a simple fallback leg while loading
    return (
      <group position={position} rotation={rotation} scale={scale}>
        <mesh>
          <cylinderGeometry args={[0.02, 0.02, 0.1, 16]} />
          <meshStandardMaterial color="#888888" />
        </mesh>
      </group>
    )
  }

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <primitive object={scene.clone()} />
    </group>
  )
}

// Preload the default leg model
useGLTF.preload("/models/hardware/leg.glb")
