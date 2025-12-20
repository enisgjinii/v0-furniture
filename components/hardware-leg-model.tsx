"use client"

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
  const [loadError, setLoadError] = useState<boolean>(false)

  // Fetch leg component data
  useEffect(() => {
    const fetchLegComponent = async () => {
      try {
        const component = await getHardwareComponentById(legId)
        if (component && component.model_3d_url) {
          setLegComponent(component)
          const modelPath = component.model_3d_url
          if (modelPath.includes(" ") || !modelPath.startsWith("/models/")) {
            console.log(`[v0] Invalid model path: ${modelPath}, using fallback`)
            setLoadError(true)
          } else {
            console.log(`[v0] Loading leg model from: ${modelPath}`)
            setLoadError(false)
          }
        } else {
          setLoadError(true)
        }
      } catch (error) {
        console.error("Failed to fetch leg component:", error)
        setLoadError(true)
      }
    }

    if (legId) {
      fetchLegComponent()
    }
  }, [legId])

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.1, 16]} />
        <meshStandardMaterial color="#888888" metalness={0.5} roughness={0.5} />
      </mesh>
    </group>
  )
}
