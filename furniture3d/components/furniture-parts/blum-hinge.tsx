"use client"

import { useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"

interface BlumHingeProps {
  position: [number, number, number]
  rotation?: [number, number, number]
  doorOpen: boolean
  openAngle?: number
  leftSide?: boolean
}

export function BlumHinge({
  position,
  rotation = [0, 0, 0],
  doorOpen,
  openAngle = Math.PI * 0.7,
  leftSide = false,
}: BlumHingeProps) {
  const hingeRef = useRef<THREE.Group>(null)
  const targetRotation = doorOpen ? (leftSide ? -openAngle : openAngle) : 0
  const currentRotation = useRef(0)

  // Animation for smooth door opening/closing
  useFrame(() => {
    if (!hingeRef.current) return

    // Smoothly interpolate to target rotation
    currentRotation.current = THREE.MathUtils.lerp(currentRotation.current, targetRotation, 0.1)

    // Apply rotation to the hinge
    hingeRef.current.rotation.y = currentRotation.current
  })

  return (
    <group position={position} rotation={rotation as any}>
      {/* Hinge base (attached to cabinet) */}
      <mesh>
        <boxGeometry args={[0.02, 0.08, 0.04]} />
        <meshStandardMaterial color="#888888" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Hinge arm (rotates with door) */}
      <group ref={hingeRef} position={[0, 0, 0]}>
        <mesh position={[leftSide ? -0.03 : 0.03, 0, 0]}>
          <boxGeometry args={[0.06, 0.06, 0.02]} />
          <meshStandardMaterial color="#777777" metalness={0.8} roughness={0.2} />
        </mesh>

        {/* Hinge cup (embedded in door) */}
        <mesh position={[leftSide ? -0.06 : 0.06, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.02, 16]} />
          <meshStandardMaterial color="#666666" metalness={0.9} roughness={0.1} />
        </mesh>
      </group>
    </group>
  )
}
