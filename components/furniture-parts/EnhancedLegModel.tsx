"use client"

import { useGLTF } from "@react-three/drei"
import { useMemo } from "react"
import * as THREE from "three"

interface EnhancedLegModelProps {
  position: [number, number, number]
  legStyle: "round" | "square" | "angled" | "tapered" | "hairpin" | "hairpin-modern"
  legColor: string
  height: number // in cm
  thickness?: number // in cm, defaults based on style
  hasAdjustableFeet?: boolean
  scale?: number
  rotation?: [number, number, number]
}

export function EnhancedLegModel({
  position,
  legStyle,
  legColor,
  height,
  thickness,
  hasAdjustableFeet = false,
  scale = 1,
  rotation = [0, 0, 0]
}: EnhancedLegModelProps) {
  // Safety checks
  if (!position || position.length !== 3) {
    console.warn('EnhancedLegModel: Invalid position array:', position)
    return null
  }

  if (!height || isNaN(height) || height <= 0) {
    console.warn('EnhancedLegModel: Invalid height value:', height)
    return null
  }

  // Convert cm to meters
  const heightM = height / 100
  const thicknessM = (thickness || getDefaultThickness(legStyle)) / 100

  // Create leg geometry based on style
  const legGeometry = useMemo(() => {
    try {
      switch (legStyle) {
        case "round":
          return new THREE.CylinderGeometry(thicknessM / 2, thicknessM / 2, heightM, 16)
        
        case "square":
          return new THREE.BoxGeometry(thicknessM, heightM, thicknessM)
        
        case "angled":
          // Create angled leg with slight taper
          const shape = new THREE.Shape()
          const legWidth = thicknessM
          const legDepth = thicknessM * 0.8
          
          // Create angled profile
          shape.moveTo(-legWidth / 2, 0)
          shape.lineTo(legWidth / 2, 0)
          shape.lineTo(legWidth / 2 - legWidth * 0.1, heightM)
          shape.lineTo(-legWidth / 2 + legWidth * 0.1, heightM)
          shape.lineTo(-legWidth / 2, 0)
          
          return new THREE.ExtrudeGeometry(shape, {
            depth: legDepth,
            bevelEnabled: false
          })
        
        case "tapered":
          // Create tapered leg (wider at top, narrower at bottom)
          const topRadius = thicknessM / 2
          const bottomRadius = thicknessM / 3
          return new THREE.CylinderGeometry(topRadius, bottomRadius, heightM, 16)
        
        case "hairpin":
          // Create hairpin leg (V-shaped)
          const hairpinShape = new THREE.Shape()
          const hairpinWidth = thicknessM * 2
          const hairpinDepth = thicknessM * 0.3
          
          hairpinShape.moveTo(-hairpinWidth / 2, 0)
          hairpinShape.lineTo(0, heightM)
          hairpinShape.lineTo(hairpinWidth / 2, 0)
          hairpinShape.lineTo(-hairpinWidth / 2, 0)
          
          return new THREE.ExtrudeGeometry(hairpinShape, {
            depth: hairpinDepth,
            bevelEnabled: false
          })
        
        case "hairpin-modern":
          // Create modern hairpin leg with rounded edges
          const modernHairpinShape = new THREE.Shape()
          const modernWidth = thicknessM * 1.5
          const modernDepth = thicknessM * 0.4
          
          modernHairpinShape.moveTo(-modernWidth / 2, 0)
          modernHairpinShape.quadraticCurveTo(0, heightM * 0.3, 0, heightM)
          modernHairpinShape.quadraticCurveTo(0, heightM * 0.3, modernWidth / 2, 0)
          modernHairpinShape.lineTo(-modernWidth / 2, 0)
          
          return new THREE.ExtrudeGeometry(modernHairpinShape, {
            depth: modernDepth,
            bevelEnabled: true,
            bevelThickness: 0.002,
            bevelSize: 0.002
          })
        
        default:
          return new THREE.CylinderGeometry(thicknessM / 2, thicknessM / 2, heightM, 16)
      }
    } catch (error) {
      console.error('EnhancedLegModel: Error creating geometry for style:', legStyle, error)
      // Fallback to simple cylinder
      return new THREE.CylinderGeometry(thicknessM / 2, thicknessM / 2, heightM, 16)
    }
  }, [legStyle, heightM, thicknessM])

  // Create material based on leg color and style
  const legMaterial = useMemo(() => {
    const isMetal = legColor === "#C0C0C0" || legColor === "#D4AF37" || legColor === "#222222"
    
    return new THREE.MeshStandardMaterial({
      color: legColor,
      metalness: isMetal ? 0.8 : 0.1,
      roughness: isMetal ? 0.2 : 0.8,
      envMapIntensity: isMetal ? 1.0 : 0.3
    })
  }, [legColor])

  // Create adjustable feet geometry
  const feetGeometry = useMemo(() => {
    if (!hasAdjustableFeet) return null
    
    const feetHeight = 0.01 // 1cm
    const feetRadius = thicknessM / 2 + 0.005 // Slightly larger than leg
    
    return new THREE.CylinderGeometry(feetRadius, feetRadius, feetHeight, 16)
  }, [hasAdjustableFeet, thicknessM])

  const feetMaterial = useMemo(() => {
    if (!hasAdjustableFeet) return null
    
    return new THREE.MeshStandardMaterial({
      color: "#444444",
      metalness: 0.9,
      roughness: 0.1
    })
  }, [hasAdjustableFeet])

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Main leg */}
      {legGeometry && legMaterial && (
        <mesh geometry={legGeometry} material={legMaterial} castShadow receiveShadow />
      )}
      
      {/* Adjustable feet */}
      {hasAdjustableFeet && feetGeometry && feetMaterial && (
        <mesh 
          geometry={feetGeometry} 
          material={feetMaterial}
          position={[0, -heightM / 2 - 0.005, 0]}
          castShadow 
          receiveShadow 
        />
      )}
    </group>
  )
}

// Helper function to get default thickness based on leg style
function getDefaultThickness(legStyle: string): number {
  switch (legStyle) {
    case "round":
      return 4 // 4cm diameter
    case "square":
      return 4 // 4cm square
    case "angled":
      return 5 // 5cm width
    case "tapered":
      return 4 // 4cm at top
    case "hairpin":
      return 3 // 3cm thickness
    case "hairpin-modern":
      return 3 // 3cm thickness
    default:
      return 4 // 4cm default
  }
}

// Preload common leg models (if using GLTF models)
// useGLTF.preload("/models/legs/round-leg.glb")
// useGLTF.preload("/models/legs/square-leg.glb")
// useGLTF.preload("/models/legs/hairpin-leg.glb")
