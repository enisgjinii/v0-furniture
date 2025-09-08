"use client"

import { useRef, useMemo, useEffect, useState } from "react"
import { useFrame } from "@react-three/fiber"
import { Box, RoundedBox, Cylinder } from "@react-three/drei"
import * as THREE from "three"
import React from "react"
import { useFurnitureStore } from "@/store/furniture-store"
import { SelectableCompartment } from "@/components/furniture-parts/SelectableCompartment"
import { DraggableShelf } from "@/components/furniture-parts/DraggableShelf"
import { DraggableColumn } from "@/components/furniture-parts/DraggableColumn"

interface FurnitureModelProps {
  type: string
  dimensions: {
    width: number
    height: number
    depth: number
  }
  material: string
  finish: string
  hasDoors: boolean
  shelfCount: number
  materialColor: string
  position?: [number, number, number]
  doorsOpen?: boolean
  segments?: number
  segmentConfig?: Array<{
    id: number
    doorDirection: string
  }>
  hasMountingStrip?: boolean
  columnCount?: number
  compartmentDoors?: Array<{
    type: string
  }>
  backPanelConfig?: {
    inset: boolean
    thickness: number
    noOffset?: boolean
  }
  thumbnailUrl?: string | null
  patternDimensions?: {
    length?: number
    width?: number
    thickness?: number
    textureRepeatX?: number
    textureRepeatY?: number
  }
  patternFinishType?: string // Changed from patternCategory to patternFinishType
  baseConfig?: {
    type: string
    height: number
    legStyle?: string
    legColor?: string
    hasAdjustableFeet?: boolean
  }
  doorConfig?: {
    hasDoors: boolean
    type: string
    material?: string
    color?: string
    handleType?: string
    handleColor?: string
    softClose?: boolean
  }
  drawerConfig?: {
    hasDrawers: boolean
    count: number
    material?: string
    color?: string
    handleType?: string
    handleColor?: string
    softClose?: boolean
    fullExtension?: boolean
  }
  bevelConfig?: {
    type: "none" | "left" | "right" | "back"
    depth: number
    material?: string
    color?: string
  }
  showFasteners?: boolean
}

export function FurnitureModel({
  type,
  dimensions,
  material,
  finish,
  hasDoors,
  shelfCount,
  materialColor,
  position = [0, 0, 0],
  doorsOpen = false,
  segments = 2,
  segmentConfig = [
    { id: 1, doorDirection: "left" },
    { id: 2, doorDirection: "right" },
    { id: 3, doorDirection: "left" },
  ],
  hasMountingStrip = false,
  columnCount = 0,
  compartmentDoors = [],
  backPanelConfig,
  thumbnailUrl = null,
  patternDimensions = {
    length: 100,
    width: 100,
    thickness: 18,
    textureRepeatX: 1,
    textureRepeatY: 1,
  },
  patternFinishType = "solid", // Changed from patternCategory to patternFinishType
  baseConfig = {
    type: "standard",
    height: 0,
    legStyle: "round",
    legColor: "#222222",
    hasAdjustableFeet: false
  },
  doorConfig,
  drawerConfig,
  bevelConfig = {
    type: "none",
    depth: 0,
    material: material,
    color: materialColor,
  },
  showFasteners = true,
}: FurnitureModelProps) {
  // Get the grid visibility state from the store
  const isGridVisible = useFurnitureStore(state => state.isGridVisible)

  // Get compartment options from the store to check which compartments have drawers/shelves
  const compartmentOptions = useFurnitureStore(state => state.compartmentOptions)
  const selectedCompartments = useFurnitureStore(state => state.selectedCompartments)

  // Get the shelf and column positions directly from the Zustand store
  const shelfPositionsFromStore = useFurnitureStore(state => state.shelfPositions)
  const columnPositionsFromStore = useFurnitureStore(state => state.columnPositions)

  // Get actions from the store
  const setShelfCount = useFurnitureStore(state => state.setShelfCount)
  const setColumnCount = useFurnitureStore(state => state.setColumnCount)
  const selectedCompartment = useFurnitureStore(state => state.selectedCompartment)

  // Add debug logs for compartment selection
  useEffect(() => {
    console.log("FurnitureModel: selectedCompartment changed to", selectedCompartment);
  }, [selectedCompartment]);

  // Add debug logs for multi-compartment selection
  useEffect(() => {
    console.log("FurnitureModel: selectedCompartments changed to", selectedCompartments);
  }, [selectedCompartments]);

  // Convert dimensions from cm to Three.js units (meters)
  const width = dimensions.width / 100
  const height = dimensions.height / 100
  const depth = dimensions.depth / 100

  // Door thickness (2cm)
  const doorThickness = 0.02

  // Door opening angle (110 degrees in radians)
  const doorOpenAngle = (Math.PI * 110) / 180

  // Door inset when opened (2cm)
  const doorInset = 0.02

  // Door outset when closed (1cm)
  const doorOutset = 0.01

  // Create a stable texture loader reference (ensure CORS works for remote images)
  const textureLoader = useMemo(() => {
    const loader = new THREE.TextureLoader()
    try {
      loader.setCrossOrigin('anonymous')
    } catch (_) {
      // Ignore if unsupported in older three versions
    }
    return loader
  }, [])

  // Use a ref to track the current texture
  const textureRef = useRef<THREE.Texture | null>(null)

  // State to track loading status
  const [isTextureLoading, setIsTextureLoading] = useState(false)
  const [textureError, setTextureError] = useState<Error | null>(null)

  // Load texture when thumbnailUrl changes
  useEffect(() => {
    // Clean up previous texture if it exists
    if (textureRef.current) {
      textureRef.current.dispose()
      textureRef.current = null
    }

    if (!thumbnailUrl) {
      return
    }

    setIsTextureLoading(true)
    setTextureError(null)

    // Set a flag to track if the component is still mounted
    let isMounted = true

    textureLoader.load(
      thumbnailUrl,
      (loadedTexture) => {
        if (!isMounted) {
          loadedTexture.dispose()
          return
        }

        // Configure the texture
        loadedTexture.wrapS = THREE.RepeatWrapping
        loadedTexture.wrapT = THREE.RepeatWrapping
        loadedTexture.magFilter = THREE.LinearFilter
        loadedTexture.minFilter = THREE.LinearMipmapLinearFilter
        // Correct color space for image textures
        try {
          // three@>=0.152 uses colorSpace
          // @ts-ignore
          loadedTexture.colorSpace = (THREE as any).SRGBColorSpace || loadedTexture.colorSpace
        } catch (_) {}

        // Set repeat values
        const repeatX = patternDimensions.textureRepeatX || 1
        const repeatY = patternDimensions.textureRepeatY || 1
        loadedTexture.repeat.set(repeatX, repeatY)

        // Enable anisotropy for sharper textures at angles
        loadedTexture.anisotropy = 16

        // Store the texture in the ref
        textureRef.current = loadedTexture
        setIsTextureLoading(false)
      },
      undefined,
      (error) => {
        if (isMounted) {
          console.error(`Failed to load thumbnail: ${thumbnailUrl}:`, error)
          setTextureError(error instanceof Error ? error : new Error(String(error)))
          setIsTextureLoading(false)
        }
      },
    )

    // Cleanup function
    return () => {
      isMounted = false
      if (textureRef.current) {
        textureRef.current.dispose()
        textureRef.current = null
      }
    }
  }, [thumbnailUrl, patternDimensions.textureRepeatX, patternDimensions.textureRepeatY, textureLoader])

  // Get material properties based on pattern category and finish
  const getMaterialPropertiesForFinishType = (finishType: string) => {
    // Default properties
    let roughness = 0.5
    let metalness = 0.0
    let clearcoat = 0.0
    let clearcoatRoughness = 0.0
    let normalScale = 1.0
    let envMapIntensity = 1.0

    console.log(`Applying finish type: ${finishType}`)

    // Determine properties based on finishType
    switch (finishType) {
      case "glossy":
        roughness = 0.1
        metalness = 0.2
        clearcoat = 0.8
        clearcoatRoughness = 0.1
        envMapIntensity = 1.5
        break

      case "matte":
        roughness = 0.9
        metalness = 0.0
        clearcoat = 0.0
        break

      case "oiled":
        roughness = 0.5
        clearcoat = 0.2
        break

      case "brushed":
        roughness = 0.3
        metalness = 0.6
        normalScale = 0.7
        break

      case "polished":
        roughness = 0.1
        clearcoat = 0.9
        clearcoatRoughness = 0.05
        envMapIntensity = 2.0
        break

      case "natural":
        roughness = 0.7
        metalness = 0.0
        break

      case "wood":
        roughness = 0.7
        metalness = 0.0
        normalScale = 0.5
        break

      case "marble":
        roughness = 0.2
        metalness = 0.1
        clearcoat = 0.8
        clearcoatRoughness = 0.1
        envMapIntensity = 1.5
        break

      case "metal":
        roughness = 0.2
        metalness = 0.8
        envMapIntensity = 2.0
        break

      case "fabric":
        roughness = 0.9
        metalness = 0.0
        break

      case "concrete":
        roughness = 0.8
        metalness = 0.1
        break

      case "laminate":
        roughness = 0.4
        metalness = 0.0
        clearcoat = 0.3
        break

      case "veneer":
        roughness = 0.6
        metalness = 0.0
        clearcoat = 0.3
        break

      case "solid":
      default:
        roughness = 0.5
        metalness = 0.0
        break
    }

    return {
      roughness,
      metalness,
      clearcoat,
      clearcoatRoughness,
      normalScale,
      envMapIntensity,
    }
  }

  // Create bevel material properties
  const bevelMaterialProps = useMemo(() => {
    if (!bevelConfig || bevelConfig.type === "none") {
      return materialProps;
    }

    const bevelMaterial = bevelConfig.material || material;
    const bevelColor = bevelConfig.color || materialColor;
    const bevelFinishType = patternFinishType; // Use same finish as main material

    const properties = getMaterialPropertiesForFinishType(bevelFinishType);

    const baseProps = {
      color: bevelColor,
      roughness: properties.roughness,
      metalness: properties.metalness,
    };

    // Add clearcoat if needed
    if (properties.clearcoat > 0) {
      Object.assign(baseProps, {
        clearcoat: properties.clearcoat,
        clearcoatRoughness: properties.clearcoatRoughness,
      });
    }

    // Add environment map intensity if needed
    if (properties.envMapIntensity !== 1.0) {
      Object.assign(baseProps, {
        envMapIntensity: properties.envMapIntensity,
      });
    }

    return baseProps;
  }, [bevelConfig, material, materialColor, patternFinishType]);

  // Create material properties based on finish and category
  const materialProps = useMemo(() => {
    // Use pattern finishType directly
    const properties = getMaterialPropertiesForFinishType(patternFinishType)

    console.log(`Applying material: finishType=${patternFinishType}`)
    console.log(
      `Material properties: roughness=${properties.roughness}, metalness=${properties.metalness}, clearcoat=${properties.clearcoat}`,
    )

    const baseProps = {
      color: materialColor,
      roughness: properties.roughness,
      metalness: properties.metalness,
    }

    // Add clearcoat if needed
    if (properties.clearcoat > 0) {
      Object.assign(baseProps, {
        clearcoat: properties.clearcoat,
        clearcoatRoughness: properties.clearcoatRoughness,
      })
    }

    // Add environment map intensity if needed
    if (properties.envMapIntensity !== 1.0) {
      Object.assign(baseProps, {
        envMapIntensity: properties.envMapIntensity,
      })
    }

    if (textureRef.current) {
      return {
        ...baseProps,
        map: textureRef.current,
      }
    }

    return baseProps
  }, [materialColor, patternFinishType, textureRef.current])

  // Create a single consistent material for the entire furniture piece
  const furnitureMaterial = useMemo(() => {
    // Use pattern finishType directly
    const properties = getMaterialPropertiesForFinishType(patternFinishType)

    // For materials that need clearcoat, use MeshPhysicalMaterial
    if (properties.clearcoat > 0) {
      return new THREE.MeshPhysicalMaterial({
        map: textureRef.current || null,
        color: materialColor,
        roughness: properties.roughness,
        metalness: properties.metalness,
        clearcoat: properties.clearcoat,
        clearcoatRoughness: properties.clearcoatRoughness,
        envMapIntensity: properties.envMapIntensity,
      })
    }

    // For other materials, use MeshStandardMaterial
    return new THREE.MeshStandardMaterial({
      map: textureRef.current || null,
      color: materialColor,
      roughness: properties.roughness,
      metalness: properties.metalness,
      envMapIntensity: properties.envMapIntensity || 1.0,
    })
  }, [materialColor, patternFinishType, textureRef.current])

  // Create a group ref for the entire furniture piece
  const groupRef = useRef<THREE.Group>(null)

  // Create refs for the door animations
  const doorRefs = useRef<(THREE.Group | null)[]>([])

  // Create refs for door positions (for inset animation)
  const doorPositionRefs = useRef<THREE.Vector3[]>([])

  // Initialize door refs array for compartment doors
  const compartmentDoorRefs = useRef<(THREE.Group | null)[][]>([])

  // Initialize door refs
  useEffect(() => {
    // Initialize doorRefs with the correct length
    if (doorRefs.current.length !== segments) {
      doorRefs.current = Array(segments).fill(null)
    }

    // Initialize doorPositionRefs with the correct length
    if (doorPositionRefs.current.length !== segments) {
      doorPositionRefs.current = Array(segments)
        .fill(null)
        .map((_, i) => doorPositionRefs.current[i] || new THREE.Vector3(0, 0, 0))
    }
  }, [segments])

  // Initialize compartment door refs
  useEffect(() => {
    // Initialize compartmentDoorRefs with the correct structure
    if (compartmentDoorRefs.current.length !== compartmentDoors.length) {
      compartmentDoorRefs.current = Array(compartmentDoors.length)
        .fill(null)
        .map(() => [null, null])
    }
  }, [compartmentDoors.length])

  // Rotate the furniture slightly on load and animate doors
  useFrame((state, delta) => {
    if (groupRef.current && groupRef.current.rotation.y === 0) {
      groupRef.current.rotation.y = Math.PI / 6
    }

    // Animate doors opening/closing
    if (hasDoors) {
      // Animate main doors if no columns
      if (columnCount === 0) {
        if (segments === 2) {
          // Two doors - left door opens left, right door opens right
          if (doorRefs.current[0]) {
            // Left door rotation
            const targetRotation = doorsOpen ? -doorOpenAngle : 0
            doorRefs.current[0].rotation.y = THREE.MathUtils.lerp(
              doorRefs.current[0].rotation.y,
              targetRotation,
              delta * 3,
            )

            // Left door position (inset when opened)
            const targetX = doorsOpen ? doorInset : 0
            doorRefs.current[0].position.x = THREE.MathUtils.lerp(doorRefs.current[0].position.x, targetX, delta * 3)
          }

          if (doorRefs.current[1]) {
            // Right door rotation
            const targetRotation = doorsOpen ? doorOpenAngle : 0
            doorRefs.current[1].rotation.y = THREE.MathUtils.lerp(
              doorRefs.current[1].rotation.y,
              targetRotation,
              delta * 3,
            )

            // Right door position (inset when opened)
            const targetX = doorsOpen ? -doorInset : 0
            doorRefs.current[1].position.x = THREE.MathUtils.lerp(doorRefs.current[1].position.x, targetX, delta * 3)
          }
        } else {
          // Single door
          if (doorRefs.current[0]) {
            const config = segmentConfig[0] || { doorDirection: "left" }
            const direction = config.doorDirection === "left" ? -1 : 1

            // Single door rotation
            const targetRotation = doorsOpen ? doorOpenAngle * direction : 0
            doorRefs.current[0].rotation.y = THREE.MathUtils.lerp(
              doorRefs.current[0].rotation.y,
              targetRotation,
              delta * 3,
            )

            // Single door position (inset when opened)
            const targetX = doorsOpen ? doorInset * -direction : 0
            doorRefs.current[0].position.x = THREE.MathUtils.lerp(doorRefs.current[0].position.x, targetX, delta * 3)
          }
        }
      } else {
        // Animate compartment doors - check if compartment has customizations first
        compartmentDoors.forEach((door, compartmentIndex) => {
          if (door.type === "none") return

          // FIXED: Door opening is now controlled entirely by user interaction
          // Previously, doors would stay open if compartments had customizations,
          // which prevented normal open/close functionality for closets
          const shouldKeepDoorOpen = doorsOpen // Allow user to control door state

          // Simplified door animation
          if (compartmentDoorRefs.current[compartmentIndex]?.[0]) {
            const isLeft =
              door.type === "single-left" ||
              (door.type === "double" && compartmentDoorRefs.current[compartmentIndex]?.[0])
            const isRight =
              door.type === "single-right" ||
              (door.type === "double" && compartmentDoorRefs.current[compartmentIndex]?.[1])

            if (isLeft) {
              // If shouldKeepDoorOpen is true, use -doorOpenAngle (open), otherwise 0 (closed)
              const targetRotation = shouldKeepDoorOpen ? -doorOpenAngle : 0
              compartmentDoorRefs.current[compartmentIndex][0]!.rotation.y = THREE.MathUtils.lerp(
                compartmentDoorRefs.current[compartmentIndex][0]!.rotation.y,
                targetRotation,
                delta * 3,
              )
            }

            if (isRight && compartmentDoorRefs.current[compartmentIndex]?.[1]) {
              // If shouldKeepDoorOpen is true, use doorOpenAngle (open), otherwise 0 (closed)
              const targetRotation = shouldKeepDoorOpen ? doorOpenAngle : 0
              compartmentDoorRefs.current[compartmentIndex][1]!.rotation.y = THREE.MathUtils.lerp(
                compartmentDoorRefs.current[compartmentIndex][1]!.rotation.y,
                targetRotation,
                delta * 3,
              )
            }
          }
        })
      }
    }
  })

  // Calculate thickness of materials based on pattern dimensions
  const panelThickness = patternDimensions.thickness
    ? patternDimensions.thickness / 1000
    : type === "table"
      ? 0.02
      : 0.018

  // Define edge radius for all panels (1mm)
  const edgeRadius = 0.001

  // Create material properties for the doors based on doorConfig
  const getDoorMaterialProps = () => {
    // If doorConfig is provided, use its material and color
    if (doorConfig?.material && doorConfig?.color) {
      // Start with the standard material props
      const baseMaterialProps = {...materialProps};
      
      // Override with door-specific color
      console.log("Using door material:", doorConfig.material, "with color:", doorConfig.color);
      return {
        ...baseMaterialProps,
        color: doorConfig.color
      };
    }
    
    // Fall back to the furniture material if door material not specified
    console.log("Using default material for doors:", materialProps.color);
    return materialProps;
  };

  // Get door material props once to use in all door renderings
  const doorMaterialProps = getDoorMaterialProps();

  // Add a function to render different door handle types
  const renderDoorHandle = (position: [number, number, number], isRightSide: boolean = false) => {
    // Get handle type and color from doorConfig, with defaults
    const handleType = doorConfig?.handleType || "bar";
    const handleColor = doorConfig?.handleColor || "#888888";
    
    // Set default position offset for Z
    let [x, y, z] = position;
    z = z + doorThickness / 2; // Position handle on the surface of the door
    
    switch (handleType) {
      case "knob":
        // Round knob handle
        return (
          <group position={[x, y, z]}>
            <Cylinder args={[0.015, 0.015, 0.02, 16]} rotation={[Math.PI/2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            <Cylinder args={[0.02, 0.015, 0.005, 16]} position={[0, 0, 0.0125]} rotation={[Math.PI/2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
          </group>
        );
        
      case "edge":
        // Edge pull handle (recessed into door edge)
        return (
          <group 
            position={isRightSide ? [x + 0.01, y, z - doorThickness/2 - 0.005] : [x - 0.01, y, z - doorThickness/2 - 0.005]}
            rotation={[0, isRightSide ? Math.PI/2 : -Math.PI/2, 0]}
          >
            <Box args={[0.02, 0.08, 0.01]}>
              <meshStandardMaterial color="#333333" />
            </Box>
          </group>
        );
        
      case "invisible":
        // No visible handle (push-to-open mechanism)
        return null;
        
      case "bar":
      default:
        // Standard bar handle
        return (
          <group position={[x, y, z]}>
            {/* Bar handle mounts */}
            <Cylinder args={[0.005, 0.005, 0.02, 8]} position={[0, 0.02, 0]} rotation={[Math.PI/2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            <Cylinder args={[0.005, 0.005, 0.02, 8]} position={[0, -0.02, 0]} rotation={[Math.PI/2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
            
            {/* Bar handle */}
            <Cylinder args={[0.005, 0.005, 0.08, 8]} position={[0, 0, 0.01]} rotation={[0, 0, Math.PI/2]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
          </group>
        );
    }
  };

  // Create material properties for the drawers based on drawerConfig
  const getDrawerMaterialProps = () => {
    // If drawerConfig is provided, use its material and color
    if (drawerConfig?.material && drawerConfig?.color) {
      // Start with the standard material props
      const baseMaterialProps = {...materialProps};
      
      // Override with drawer-specific color
      console.log("Using drawer material:", drawerConfig.material, "with color:", drawerConfig.color);
      return {
        ...baseMaterialProps,
        color: drawerConfig.color
      };
    }
    
    // Fall back to the furniture material if drawer material not specified
    console.log("Using default material for drawers:", materialProps.color);
    return materialProps;
  };

  // Get drawer material props once to use in all drawer renderings
  const drawerMaterialProps = getDrawerMaterialProps();

  // Add a function to render different drawer handle types
  const renderDrawerHandle = (position: [number, number, number]) => {
    // Get handle type and color from drawerConfig, with defaults
    const handleType = drawerConfig?.handleType || "bar";
    const handleColor = drawerConfig?.handleColor || "#888888";
    
    // Set default position offset for Z
    let [x, y, z] = position;
    
    switch (handleType) {
      case "knob":
        // Round knob handle
        return (
          <group position={[x, y, z]}>
            <Cylinder args={[0.015, 0.015, 0.02, 16]} rotation={[Math.PI/2, 0, 0]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
          </group>
        );
        
      case "edge":
        // Edge pull handle (recessed into drawer front)
        return (
          <group position={[x, y, z - 0.01]}>
            <Box args={[0.08, 0.02, 0.01]}>
              <meshStandardMaterial color="#333333" />
            </Box>
          </group>
        );
        
      case "push":
        // No visible handle (push-to-open mechanism)
        return null;
        
      case "bar":
      default:
        // Standard bar handle
        return (
          <group position={[x, y, z]}>
            {/* Bar handle */}
            <Cylinder args={[0.005, 0.005, 0.1, 8]} position={[0, 0, 0]} rotation={[0, 0, Math.PI/2]}>
              <meshStandardMaterial color={handleColor} metalness={0.8} roughness={0.2} />
            </Cylinder>
          </group>
        );
    }
  };

  // Render shelf and column fasteners (dowels, screws)
  const renderFasteners = () => {
    if (!showFasteners) return null;
    
    return (
      <group>
        {/* Shelf fasteners */}
        {shelfPositionsFromStore.map((shelf) => (
          <group key={`shelf-fasteners-${shelf.index}`}>
            {/* Left side dowels */}
            <group position={[-width/2 + panelThickness/2, shelf.position, 0]}>
              <Cylinder 
                args={[0.005, 0.005, 0.03, 8]} 
                rotation={[0, Math.PI/2, 0]}
                position={[0, 0, depth/4]}
              >
                <meshStandardMaterial color="#8B4513" />
              </Cylinder>
              <Cylinder 
                args={[0.005, 0.005, 0.03, 8]} 
                rotation={[0, Math.PI/2, 0]}
                position={[0, 0, -depth/4]}
              >
                <meshStandardMaterial color="#8B4513" />
              </Cylinder>
            </group>
            
            {/* Right side dowels */}
            <group position={[width/2 - panelThickness/2, shelf.position, 0]}>
              <Cylinder 
                args={[0.005, 0.005, 0.03, 8]} 
                rotation={[0, Math.PI/2, 0]}
                position={[0, 0, depth/4]}
              >
                <meshStandardMaterial color="#8B4513" />
              </Cylinder>
              <Cylinder 
                args={[0.005, 0.005, 0.03, 8]} 
                rotation={[0, Math.PI/2, 0]}
                position={[0, 0, -depth/4]}
              >
                <meshStandardMaterial color="#8B4513" />
              </Cylinder>
            </group>
          </group>
        ))}
        
        {/* Column fasteners */}
        {columnPositionsFromStore.map((column) => (
          <group key={`column-fasteners-${column.index}`}>
            {/* Top dowels */}
            <group position={[column.position, height - panelThickness/2, 0]}>
              <Cylinder 
                args={[0.005, 0.005, 0.03, 8]} 
                rotation={[Math.PI/2, 0, 0]}
                position={[0, 0, depth/4]}
              >
                <meshStandardMaterial color="#8B4513" />
              </Cylinder>
              <Cylinder 
                args={[0.005, 0.005, 0.03, 8]} 
                rotation={[Math.PI/2, 0, 0]}
                position={[0, 0, -depth/4]}
              >
                <meshStandardMaterial color="#8B4513" />
              </Cylinder>
            </group>
            
            {/* Bottom dowels */}
            <group position={[column.position, panelThickness/2, 0]}>
              <Cylinder 
                args={[0.005, 0.005, 0.03, 8]} 
                rotation={[Math.PI/2, 0, 0]}
                position={[0, 0, depth/4]}
              >
                <meshStandardMaterial color="#8B4513" />
              </Cylinder>
              <Cylinder 
                args={[0.005, 0.005, 0.03, 8]} 
                rotation={[Math.PI/2, 0, 0]}
                position={[0, 0, -depth/4]}
              >
                <meshStandardMaterial color="#8B4513" />
              </Cylinder>
            </group>
          </group>
        ))}
        
        {/* Corner joints - where side panels meet top and bottom */}
        {/* Top left corner */}
        <group position={[-width/2 + panelThickness/2, height - panelThickness/2, 0]}>
          <Cylinder 
            args={[0.006, 0.006, 0.04, 8]} 
            rotation={[Math.PI/2, 0, 0]}
            position={[0, 0, depth/4]}
          >
            <meshStandardMaterial color="#696969" />
          </Cylinder>
          <Cylinder 
            args={[0.006, 0.006, 0.04, 8]} 
            rotation={[Math.PI/2, 0, 0]}
            position={[0, 0, -depth/4]}
          >
            <meshStandardMaterial color="#696969" />
          </Cylinder>
        </group>
        
        {/* Top right corner */}
        <group position={[width/2 - panelThickness/2, height - panelThickness/2, 0]}>
          <Cylinder 
            args={[0.006, 0.006, 0.04, 8]} 
            rotation={[Math.PI/2, 0, 0]}
            position={[0, 0, depth/4]}
          >
            <meshStandardMaterial color="#696969" />
          </Cylinder>
          <Cylinder 
            args={[0.006, 0.006, 0.04, 8]} 
            rotation={[Math.PI/2, 0, 0]}
            position={[0, 0, -depth/4]}
          >
            <meshStandardMaterial color="#696969" />
          </Cylinder>
        </group>
        
        {/* Bottom left corner */}
        <group position={[-width/2 + panelThickness/2, panelThickness/2, 0]}>
          <Cylinder 
            args={[0.006, 0.006, 0.04, 8]} 
            rotation={[Math.PI/2, 0, 0]}
            position={[0, 0, depth/4]}
          >
            <meshStandardMaterial color="#696969" />
          </Cylinder>
          <Cylinder 
            args={[0.006, 0.006, 0.04, 8]} 
            rotation={[Math.PI/2, 0, 0]}
            position={[0, 0, -depth/4]}
          >
            <meshStandardMaterial color="#696969" />
          </Cylinder>
        </group>
        
        {/* Bottom right corner */}
        <group position={[width/2 - panelThickness/2, panelThickness/2, 0]}>
          <Cylinder 
            args={[0.006, 0.006, 0.04, 8]} 
            rotation={[Math.PI/2, 0, 0]}
            position={[0, 0, depth/4]}
          >
            <meshStandardMaterial color="#696969" />
          </Cylinder>
          <Cylinder 
            args={[0.006, 0.006, 0.04, 8]} 
            rotation={[Math.PI/2, 0, 0]}
            position={[0, 0, -depth/4]}
          >
            <meshStandardMaterial color="#696969" />
          </Cylinder>
        </group>
      </group>
    );
  };

  // Render different furniture types
  const renderFurniture = () => {
    switch (type) {
      case "table":
        return renderTable()
      case "closet":
        // For closets, we want them directly on the floor regardless of baseConfig
        // So we use renderBookshelf but counteract any baseOffset with negative positioning
        const baseOffset = baseConfig.type !== "standard" ? baseConfig.height / 100 : 0;
        return (
          <group position={[0, -baseOffset, 0]}>
            {renderBookshelf()}
          </group>
        )
      case "cabinet":
        return renderCabinet()
      case "desk":
        return renderDesk()
      case "sideboard":
        return renderSideboard()
      default:
        return renderBookshelf()
    }
  }

  // Extract the bookshelf internals for reuse
  const renderBookshelfInternals = (applyBaseOffset = true) => {
    // Check if we have drawers from drawerConfig
    const hasDrawers = drawerConfig?.hasDrawers || false;
    const drawerCount = drawerConfig?.count || 2;
    
    // Calculate drawer height (if we have drawers)
    const totalDrawerHeight = hasDrawers ? height / 3 : 0; // Allocate 1/3 of height for drawers
    
    // Calculate panel dimensions
    const sideThickness = panelThickness

    // Adjust internal width to account for side panel thickness
    const internalWidth = width - 2 * sideThickness
    const backPanelHeight = height // Full height to overlap top and bottom panels
    const internalDepth = depth - sideThickness // Back panel thickness

    // Calculate back panel dimensions and position
    const backPanelThickness = backPanelConfig?.inset ? 0.008 : sideThickness // 8mm or default
    const backPanelInset = backPanelConfig?.inset && !backPanelConfig?.noOffset ? 0.016 : 0 // 16mm or 0
    const backPanelSideInset = backPanelConfig?.inset ? 0.006 : 0 // 6mm from sides when inset
    const backPanelSideExtension = backPanelConfig?.inset ? 0.006 : 0 // 6mm extension into side panels

    // For inset back panel, use the full internal width plus the extension into side panels
    const adjustedInternalWidth = internalWidth + backPanelSideExtension * 2

    // Calculate shelf depth based on back panel configuration
    const shelfDepth = backPanelConfig?.inset ? internalDepth - backPanelInset : internalDepth

    // Calculate the depth of top and bottom panels
    const topBottomPanelDepth = backPanelConfig?.inset
      ? depth - backPanelInset - backPanelThickness
      : depth - backPanelThickness

    const topBottomPanelWidth = internalWidth

    // Calculate position for top and bottom panels
    const panelZPosition = depth / 2 - topBottomPanelDepth / 2

    // Calculate compartment widths and positions
    const compartmentWidths: number[] = []
    const compartmentPositions: number[] = []

    if (columnCount > 0) {
      // Calculate column divider positions
      const columnDividerPositions: number[] = []
      const dividerSpacing = width / (columnCount + 1)
      
      for (let i = 1; i <= columnCount; i++) {
        columnDividerPositions.push(-width / 2 + i * dividerSpacing)
      }

      // First compartment (from left edge to first divider)
      if (columnDividerPositions.length > 0) {
        const firstWidth = columnDividerPositions[0] - (-width / 2 + panelThickness)
        compartmentWidths.push(firstWidth)
        compartmentPositions.push(-width / 2 + panelThickness + firstWidth / 2)
      }

      // Middle compartments (between dividers)
      for (let i = 0; i < columnDividerPositions.length - 1; i++) {
        const compartmentWidth = columnDividerPositions[i + 1] - columnDividerPositions[i]
        compartmentWidths.push(compartmentWidth)
        compartmentPositions.push(columnDividerPositions[i] + compartmentWidth / 2)
      }

      // Last compartment (from last divider to right edge)
      if (columnDividerPositions.length > 0) {
        const lastWidth = width / 2 - panelThickness - columnDividerPositions[columnDividerPositions.length - 1]
        compartmentWidths.push(lastWidth)
        compartmentPositions.push(columnDividerPositions[columnDividerPositions.length - 1] + lastWidth / 2)
      }
    } else {
      // If no columns, just one compartment
      compartmentWidths.push(width - 2 * panelThickness)
      compartmentPositions.push(0)
    }

    // Calculate bevel offsets based on configuration
    const getBevelOffsets = () => {
      if (!bevelConfig || bevelConfig.type === "none" || bevelConfig.depth <= 0) {
        return {
          leftOffset: 0,
          rightOffset: 0,
          backOffset: 0,
          frontOffset: 0,
        };
      }

      const depth = bevelConfig.depth / 100; // Convert mm to meters for 3D space
      const bevelType = bevelConfig.type;

      return {
        leftOffset: bevelType === "left" ? depth : 0,
        rightOffset: bevelType === "right" ? depth : 0,
        backOffset: bevelType === "back" ? depth : 0,
        frontOffset: 0, // Front bevel not implemented yet
      };
    };

    const bevelOffsets = getBevelOffsets();

    // Create bevel geometry components
    const renderBevelGeometry = () => {
      if (!bevelConfig || bevelConfig.type === "none" || bevelConfig.depth <= 0) {
        return null;
      }

      const depth = bevelConfig.depth / 100; // Convert mm to meters
      const bevelType = bevelConfig.type;

      const bevelGeometry = [];

      // Left bevel
      if (bevelType === "left") {
        bevelGeometry.push(
          <RoundedBox
            key="left-bevel"
            args={[depth, height, depth]}
            radius={edgeRadius}
            position={[-width / 2 + depth / 2, height / 2, depth / 2]}
            smoothness={4}
          >
            <meshStandardMaterial {...bevelMaterialProps} />
          </RoundedBox>
        );
      }

      // Right bevel
      if (bevelType === "right") {
        bevelGeometry.push(
          <RoundedBox
            key="right-bevel"
            args={[depth, height, depth]}
            radius={edgeRadius}
            position={[width / 2 - depth / 2, height / 2, depth / 2]}
            smoothness={4}
          >
            <meshStandardMaterial {...bevelMaterialProps} />
          </RoundedBox>
        );
      }

      // Back bevel
      if (bevelType === "back") {
        bevelGeometry.push(
          <RoundedBox
            key="back-bevel"
            args={[width - 2 * sideThickness, height, depth]}
            radius={edgeRadius}
            position={[0, height / 2, depth / 2]}
            smoothness={4}
          >
            <meshStandardMaterial {...bevelMaterialProps} />
          </RoundedBox>
        );
      }

      return bevelGeometry;
    };

    return (
      <>
        {/* Bevel geometry */}
        {renderBevelGeometry()}

        {/* Left side panel - with notch for back panel */}
        <RoundedBox
          args={[sideThickness, height, depth - bevelOffsets.leftOffset]}
          radius={edgeRadius}
          position={[-width / 2 + sideThickness / 2 + bevelOffsets.leftOffset / 2, height / 2, bevelOffsets.leftOffset / 2]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Right side panel - with notch for back panel */}
        <RoundedBox
          args={[sideThickness, height, depth - bevelOffsets.rightOffset]}
          radius={edgeRadius}
          position={[width / 2 - sideThickness / 2 - bevelOffsets.rightOffset / 2, height / 2, bevelOffsets.rightOffset / 2]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Left side panel notch fill */}
        <RoundedBox
          args={[backPanelSideExtension, height, depth - backPanelInset]}
          radius={edgeRadius}
          position={[-width / 2 + sideThickness - backPanelSideExtension / 2, height / 2, backPanelInset / 2]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Right side panel notch fill */}
        <RoundedBox
          args={[backPanelSideExtension, height, depth - backPanelInset]}
          radius={edgeRadius}
          position={[width / 2 - sideThickness + backPanelSideExtension / 2, height / 2, backPanelInset / 2]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Top panel - inset between side panels with dynamic depth, aligned to front */}
        <RoundedBox
          args={[topBottomPanelWidth - bevelOffsets.leftOffset - bevelOffsets.rightOffset, sideThickness, topBottomPanelDepth - bevelOffsets.backOffset]}
          radius={edgeRadius}
          position={[0, height - sideThickness / 2, panelZPosition + bevelOffsets.backOffset / 2]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Bottom panel - inset between side panels with dynamic depth, aligned to front */}
        <RoundedBox
          args={[topBottomPanelWidth - bevelOffsets.leftOffset - bevelOffsets.rightOffset, sideThickness, topBottomPanelDepth - bevelOffsets.backOffset]}
          radius={edgeRadius}
          position={[0, sideThickness / 2, panelZPosition + bevelOffsets.backOffset / 2]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Back panel - wider to extend into side panels */}
        <Box
          args={[adjustedInternalWidth - bevelOffsets.leftOffset - bevelOffsets.rightOffset, backPanelHeight, backPanelThickness]}
          position={[0, height / 2, -depth / 2 + backPanelThickness / 2 + backPanelInset + bevelOffsets.backOffset / 2]}
        >
          <meshStandardMaterial {...materialProps} />
        </Box>

        {/* Shelves - inset between side panels - replace with draggable shelves */}
        {shelfPositionsFromStore.map((shelf) => (
          <group key={`shelf-group-${shelf.index}`} position={[0, 0, backPanelInset / 2]}>
            <DraggableShelf
              key={`draggable-shelf-${shelf.index}`}
              index={shelf.index}
              minHeight={hasDrawers ? panelThickness + totalDrawerHeight + panelThickness : panelThickness * 2}
              maxHeight={height - panelThickness * 2}
              dimensions={[width - 2 * panelThickness, panelThickness, depth - panelThickness]}
              materialProps={materialProps}
            />
          </group>
        ))}

        {/* Column Dividers - inset between top and bottom - replace with draggable columns */}
        {columnPositionsFromStore.map((column) => (
          <group key={`column-group-${column.index}`} position={[0, height / 2, backPanelInset / 2]}>
            <DraggableColumn
              key={`draggable-column-${column.index}`}
              index={column.index}
              minX={-width / 2 + sideThickness * 2}
              maxX={width / 2 - sideThickness * 2}
              dimensions={[sideThickness, backPanelHeight - 2 * sideThickness, shelfDepth]}
              materialProps={materialProps}
            />
          </group>
          ))}

        {/* Mounting holes and dowels for adjustable shelves */}
        {hasMountingStrip && (
          <>
            {/* Simplified mounting strip rendering */}
            {(() => {
              const stripWidth = 0.01
              const stripHeight = height - 0.1 // 5cm from top and bottom

              return (
                <>
                  {/* Left side mounting strip */}
                  <Box
                    args={[stripWidth, stripHeight, depth - 0.05]}
                    position={[-width / 2 + panelThickness + stripWidth / 2, height / 2, 0]}
                  >
                    <meshStandardMaterial color="#444444" />
                  </Box>

                  {/* Right side mounting strip */}
                  <Box
                    args={[stripWidth, stripHeight, depth - 0.05]}
                    position={[width / 2 - panelThickness - stripWidth / 2, height / 2, 0]}
                  >
                    <meshStandardMaterial color="#444444" />
                  </Box>
                </>
              )
            })()}
          </>
        )}

        {/* Doors */}
        {hasDoors && (
          <>
            {columnCount === 0 ? (
              // Original door logic for no columns
              segments === 2 ? (
                // Two doors - each mounted on the side panels
                <>
                  {/* Left door - hinged on the left side */}
                  <group position={[-width / 2, height / 2, depth / 2 + doorOutset]}>
                    <group ref={(el) => (doorRefs.current[0] = el)} position={[0, 0, 0]}>
                      <RoundedBox
                        args={[width / 2, height, doorThickness]}
                        radius={edgeRadius}
                        position={[width / 4, 0, 0]}
                        smoothness={4}
                      >
                        <meshStandardMaterial {...doorMaterialProps} />
                      </RoundedBox>
                      {/* Door handle */}
                      {renderDoorHandle([width / 4, 0, doorThickness / 2], false)}
                    </group>
                  </group>

                  {/* Right door - hinged on the right side */}
                  <group position={[width / 2, height / 2, depth / 2 + doorOutset]}>
                    <group ref={(el) => (doorRefs.current[1] = el)} position={[0, 0, 0]}>
                      <RoundedBox
                        args={[width / 2, height, doorThickness]}
                        radius={edgeRadius}
                        position={[-width / 4, 0, 0]}
                        smoothness={4}
                      >
                        <meshStandardMaterial {...doorMaterialProps} />
                      </RoundedBox>
                      {/* Door handle */}
                      {renderDoorHandle([-width / 4, 0, doorThickness / 2], true)}
                    </group>
                  </group>
                </>
              ) : (
                // Single full-height door
                <group
                  position={[
                    segmentConfig[0].doorDirection === "left" ? -width / 2 : width / 2,
                    height / 2,
                    depth / 2 + doorOutset,
                  ]}
                >
                  <group ref={(el) => (doorRefs.current[0] = el)} position={[0, 0, 0]}>
                    <RoundedBox
                      args={[width, height, doorThickness]}
                      radius={edgeRadius}
                      position={[segmentConfig[0].doorDirection === "left" ? width / 2 : -width / 2, 0, 0]}
                      smoothness={4}
                    >
                      <meshStandardMaterial {...doorMaterialProps} />
                    </RoundedBox>
                    {/* Door handle */}
                    {renderDoorHandle([segmentConfig[0].doorDirection === "left" ? width / 2 : -width / 2, 0, doorThickness / 2], segmentConfig[0].doorDirection === "right")}
                  </group>
                </group>
              )
            ) : (
              // Compartment doors for when we have columns
              <>
                {compartmentDoors.map((door, compartmentIndex) => {
                  if (door.type === "none") return null

                  const compartmentWidth = compartmentWidths[compartmentIndex] as number
                  const compartmentPosition = compartmentPositions[compartmentIndex] as number

                  if (door.type === "single-left") {
                    // Single door with left hinge
                    return (
                      <group
                        key={`door-${compartmentIndex}-left`}
                        position={[compartmentPosition - compartmentWidth / 2, height / 2, depth / 2 + doorOutset]}
                      >
                        <group
                          ref={(el) => {
                            if (compartmentDoorRefs.current[compartmentIndex]) {
                              compartmentDoorRefs.current[compartmentIndex][0] = el
                            }
                          }}
                          position={[0, 0, 0]}
                        >
                          <RoundedBox
                            args={[compartmentWidth, height - 2 * panelThickness, doorThickness]}
                            radius={edgeRadius}
                            position={[compartmentWidth / 2, 0, 0]}
                            smoothness={4}
                          >
                            <meshStandardMaterial {...doorMaterialProps} />
                          </RoundedBox>
                          {/* Door handle */}
                          {renderDoorHandle([compartmentWidth / 2, 0, doorThickness / 2], false)}
                        </group>
                      </group>
                    )
                  } else if (door.type === "single-right") {
                    // Single door with right hinge
                    return (
                      <group
                        key={`door-${compartmentIndex}-right`}
                        position={[compartmentPosition + compartmentWidth / 2, height / 2, depth / 2 + doorOutset]}
                      >
                        <group
                          ref={(el) => {
                            if (compartmentDoorRefs.current[compartmentIndex]) {
                              compartmentDoorRefs.current[compartmentIndex][0] = el
                            }
                          }}
                          position={[0, 0, 0]}
                        >
                          <RoundedBox
                            args={[compartmentWidth, height - 2 * panelThickness, doorThickness]}
                            radius={edgeRadius}
                            position={[-compartmentWidth / 2, 0, 0]}
                            smoothness={4}
                          >
                            <meshStandardMaterial {...doorMaterialProps} />
                          </RoundedBox>
                          {/* Door handle */}
                          {renderDoorHandle([-compartmentWidth / 2, 0, doorThickness / 2], true)}
                        </group>
                      </group>
                    )
                  }
                })}
              </>
            )}
          </>
        )}

        {/* Render base based on baseConfig - only if we should apply a base offset */}
        {applyBaseOffset && baseConfig.type !== "standard" && renderBase()}

        {/* Drawers */}
        {hasDrawers && (
          <>
            {/* TODO: Implement drawer rendering */}
            {/* This is a placeholder for drawer implementation */}
            <group position={[0, totalDrawerHeight / 2, depth / 2 + 0.005]}>
              {/* Drawer fronts */}
              {Array.from({ length: drawerCount }).map((_, i) => {
                const drawerHeight = totalDrawerHeight / drawerCount
                const drawerPosition = i * drawerHeight
                
                return (
                  <RoundedBox
                    key={`drawer-${i}`}
                    args={[width - 0.04, drawerHeight - 0.01, 0.02]}
                    radius={0.005}
                    position={[0, drawerPosition - totalDrawerHeight / 2 + drawerHeight / 2, 0]}
                    smoothness={4}
                  >
                    <meshStandardMaterial {...getDrawerMaterialProps()} />
                  </RoundedBox>
                )
              })}
            </group>
          </>
        )}

        {/* Fasteners */}
        {renderFasteners()}
      </>
    )
  }

  // Render a basic table
  const renderTable = () => {
    const legThickness = 0.05
    // Adjust the leg height based on baseConfig
    const legHeight = baseConfig.type === "legs" ? baseConfig.height / 100 : height - panelThickness
    const topThickness = panelThickness

    // Get leg color from baseConfig
    const legColor = baseConfig.legColor || "#222222"

    return (
      <>
        {/* Table top with rounded edges */}
        <RoundedBox
          args={[width, topThickness, depth]}
          radius={edgeRadius}
          position={[0, height - topThickness / 2, 0]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Table legs - with proper style, thickness, and color */}
        {[
          [-width / 2 + legThickness / 2, legHeight / 2, -depth / 2 + legThickness / 2] as [number, number, number],
          [width / 2 - legThickness / 2, legHeight / 2, -depth / 2 + legThickness / 2] as [number, number, number],
          [-width / 2 + legThickness / 2, legHeight / 2, depth / 2 - legThickness / 2] as [number, number, number],
          [width / 2 - legThickness / 2, legHeight / 2, depth / 2 - legThickness / 2] as [number, number, number],
        ].map((position, index) => (
          <Box key={index} args={[legThickness, legHeight, legThickness]} position={position}>
            <meshStandardMaterial color={legColor} metalness={0.2} roughness={0.8} />
          </Box>
        ))}

        {/* Fasteners */}
        {renderFasteners()}
      </>
    )
  }

  // Helper to render furniture base based on baseConfig
  const renderBase = () => {
    const baseHeight = baseConfig.height / 100 // Convert from cm to meters
    
    switch(baseConfig.type) {
      case "legs":
        // Render legs
        const legThickness = baseConfig.legStyle === "round" ? 0.04 : 0.05
        const legColor = baseConfig.legColor || "#222222"
        return (
          <>
            {[
              [-width / 2 + legThickness, baseHeight / 2, -depth / 2 + legThickness] as [number, number, number],
              [width / 2 - legThickness, baseHeight / 2, -depth / 2 + legThickness] as [number, number, number],
              [-width / 2 + legThickness, baseHeight / 2, depth / 2 - legThickness] as [number, number, number],
              [width / 2 - legThickness, baseHeight / 2, depth / 2 - legThickness] as [number, number, number],
            ].map((position, index) => (
              <group key={index} position={position}>
                {baseConfig.legStyle === "round" ? (
                  <Cylinder args={[legThickness/2, legThickness/2, baseHeight, 16]} rotation={[Math.PI/2, 0, 0]}>
                    <meshStandardMaterial color={legColor} metalness={0.2} roughness={0.8} />
                  </Cylinder>
                ) : (
                  <Box args={[legThickness, baseHeight, legThickness]}>
                    <meshStandardMaterial color={legColor} metalness={0.2} roughness={0.8} />
                  </Box>
                )}
                {/* Add adjustable feet if enabled */}
                {baseConfig.hasAdjustableFeet && (
                  <Cylinder 
                    args={[0.015, 0.02, 0.01, 16]} 
                    position={[0, -baseHeight/2 - 0.005, 0]} 
                    rotation={[Math.PI/2, 0, 0]}
                  >
                    <meshStandardMaterial color="#444" metalness={0.7} roughness={0.3} />
                  </Cylinder>
                )}
              </group>
            ))}
          </>
        )
      
      case "plinth":
        // Render plinth base
        return (
          <RoundedBox
            args={[width - 0.05, baseHeight, depth - 0.05]}
            radius={edgeRadius}
            position={[0, baseHeight/2, 0]}
            smoothness={4}
          >
            <meshStandardMaterial {...materialProps} />
          </RoundedBox>
        )
      
      case "raised":
        // Render raised base (thicker plinth with recessed area)
        return (
          <>
            {/* Outer frame */}
            <RoundedBox
              args={[width, baseHeight, depth]}
              radius={edgeRadius}
              position={[0, baseHeight/2, 0]}
              smoothness={4}
            >
              <meshStandardMaterial {...materialProps} />
            </RoundedBox>
            
            {/* Recessed area */}
            <RoundedBox
              args={[width - 0.1, baseHeight - 0.02, depth - 0.1]}
              radius={edgeRadius}
              position={[0, baseHeight/2, 0]}
              smoothness={4}
            >
              <meshStandardMaterial color="#222222" />
            </RoundedBox>
          </>
        )
      
      default:
        // For standard base, we don't render anything
        return null
    }
  }

  // Render a basic bookshelf
  const renderBookshelf = () => {
    // Add the base height to the overall position if we have a base
    const baseOffset = baseConfig.type !== "standard" ? baseConfig.height / 100 : 0

    return (
      <group position={[0, baseOffset, 0]}>
        {renderBookshelfInternals()}
      </group>
    )
  }

  // Render a basic cabinet
  const renderCabinet = () => {
    // Add the base height to the overall position if we have a base
    const baseOffset = baseConfig.type !== "standard" ? baseConfig.height / 100 : 0
    
    // Calculate drawer dimensions if drawers are enabled
    const hasDrawers = drawerConfig?.hasDrawers || false;
    const drawerCount = drawerConfig?.count || 2;
    
    // Calculate the height available for drawers
    const totalDrawerHeight = hasDrawers ? height / 3 : 0; // Allocate 1/3 of height for drawers
    const drawerHeight = hasDrawers ? totalDrawerHeight / drawerCount : 0;
    const drawerThickness = panelThickness;
    
    // Calculate the position of the drawer section
    const drawerSectionY = panelThickness + totalDrawerHeight / 2;
    
    // Adjust the shelves to sit above the drawer section if drawers are enabled
    const shelvesHeight = height - panelThickness * 2 - (hasDrawers ? totalDrawerHeight : 0);
    
    return (
      <group position={[0, baseOffset, 0]}>
        {/* Basic cabinet structure */}
        <RoundedBox
          args={[width, height, panelThickness]}
          radius={edgeRadius}
          position={[0, height / 2, -depth / 2 + panelThickness / 2]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Left side panel */}
        <RoundedBox
          args={[panelThickness, height, depth]}
          radius={edgeRadius}
          position={[-width / 2 + panelThickness / 2, height / 2, 0]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Right side panel */}
        <RoundedBox
          args={[panelThickness, height, depth]}
          radius={edgeRadius}
          position={[width / 2 - panelThickness / 2, height / 2, 0]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Top panel */}
        <RoundedBox
          args={[width, panelThickness, depth]}
          radius={edgeRadius}
          position={[0, height - panelThickness / 2, 0]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Bottom panel */}
        <RoundedBox
          args={[width, panelThickness, depth]}
          radius={edgeRadius}
          position={[0, panelThickness / 2, 0]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Shelf divider between drawer section and upper section if drawers are enabled */}
        {hasDrawers && (
            <RoundedBox
              args={[width - 2 * panelThickness, panelThickness, depth - panelThickness]}
              radius={edgeRadius}
            position={[0, panelThickness + totalDrawerHeight, 0]}
              smoothness={4}
            >
              <meshStandardMaterial {...materialProps} />
            </RoundedBox>
        )}

        {/* Shelves in the upper section */}
        {shelfPositionsFromStore.map((shelf) => {
          // Only render shelves that are above the drawer section
          const shelfY = shelf.position;
          if (hasDrawers && shelfY <= panelThickness + totalDrawerHeight) {
            return null;
          }
          
          return (
            <group key={`shelf-group-${shelf.index}`} position={[0, 0, 0]}>
              <DraggableShelf
                key={`draggable-shelf-${shelf.index}`}
                index={shelf.index}
                minHeight={hasDrawers ? panelThickness + totalDrawerHeight + panelThickness : panelThickness * 2}
                maxHeight={height - panelThickness * 2}
                dimensions={[width - 2 * panelThickness, panelThickness, depth - panelThickness]}
                materialProps={materialProps}
              />
            </group>
          );
        })}

        {/* Drawers */}
        {hasDrawers && drawerCount > 0 && Array.from({ length: drawerCount }).map((_, index) => {
          const drawerY = panelThickness + (index + 0.5) * drawerHeight;
          const drawerWidth = width - 2 * panelThickness - 0.01; // Slightly smaller than the space
          const drawerDepth = depth - panelThickness - 0.01;
          
          return (
            <group key={`drawer-${index}`}>
              {/* Drawer front */}
              <RoundedBox
                args={[drawerWidth, drawerHeight - 0.01, drawerThickness]}
                radius={edgeRadius}
                position={[0, drawerY, depth / 2 - drawerThickness / 2]}
                smoothness={4}
              >
                <meshStandardMaterial {...drawerMaterialProps} />
              </RoundedBox>
              
              {/* Drawer handle */}
              {renderDrawerHandle([0, drawerY, depth / 2])}
            </group>
          );
        })}

        {/* Doors */}
        {hasDoors && (
          <group position={[0, height / 2, depth / 2 - panelThickness / 2]}>
            <group ref={(el) => (doorRefs.current[0] = el)} position={[-width / 2 + panelThickness, 0, 0]}>
              <RoundedBox
                args={[width - 2 * panelThickness, hasDrawers ? height - totalDrawerHeight - panelThickness : height - 2 * panelThickness, panelThickness]}
                radius={edgeRadius}
                position={[width / 2 - panelThickness, hasDrawers ? totalDrawerHeight / 2 : 0, 0]}
                smoothness={4}
              >
                <meshStandardMaterial {...doorMaterialProps} />
              </RoundedBox>
              {/* Add door handle */}
              {renderDoorHandle([0, hasDrawers ? totalDrawerHeight / 2 : 0, 0], false)}
            </group>
          </group>
        )}

        {/* Render the base separately */}
        {renderBase()}

        {/* Add furniture structure control buttons */}
        {/* Add shelf button */}
        <group 
          position={[width / 2 + 0.05, height / 2, 0]} 
          onClick={handleAddShelf}
        >
          <sprite scale={[0.05, 0.05, 0.05]}>
            <spriteMaterial>
              <meshBasicMaterial color="#4CAF50" />
            </spriteMaterial>
          </sprite>
          {/* Plus sign */}
          <Box args={[0.01, 0.03, 0.01]} position={[0, 0, 0.01]}>
            <meshBasicMaterial color="#FFFFFF" />
          </Box>
          <Box args={[0.03, 0.01, 0.01]} position={[0, 0, 0.01]}>
            <meshBasicMaterial color="#FFFFFF" />
          </Box>
        </group>
        
        {/* Fasteners */}
        {renderFasteners()}
      </group>
    )
  }

  // Render a basic desk
  const renderDesk = () => {
    const legThickness = 0.05
    // For desks, always use the leg base configuration
    const baseHeightInMeters = baseConfig.height / 100
    const legHeight = height - panelThickness
    const topThickness = panelThickness
    
    // Get leg color from baseConfig
    const legColor = baseConfig.legColor || "#222222"

    return (
      <>
        {/* Desk top with rounded edges */}
        <RoundedBox
          args={[width, topThickness, depth]}
          radius={edgeRadius}
          position={[0, height - topThickness / 2, 0]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Use the base rendering function for legs */}
        {renderBase()}

        {/* Fasteners */}
        {renderFasteners()}
      </>
    )
  }

  // Render a basic sideboard
  const renderSideboard = () => {
    // Add the base height to the overall position if we have a base
    const baseOffset = baseConfig.type !== "standard" ? baseConfig.height / 100 : 0
    
    // Calculate drawer dimensions if drawers are enabled
    const hasDrawers = drawerConfig?.hasDrawers || false;
    const drawerCount = drawerConfig?.count || 2;
    
    // Calculate the height available for drawers
    const totalDrawerHeight = hasDrawers ? height / 2 : 0; // Allocate 1/2 of height for drawers
    const drawerHeight = hasDrawers ? totalDrawerHeight / drawerCount : 0;
    const drawerThickness = panelThickness;
    
    // For sideboards, put drawers at the top
    const drawerSectionY = height - panelThickness - totalDrawerHeight / 2;
    
    // Door height only covers the bottom section if drawers are present
    const doorHeight = hasDrawers ? height - totalDrawerHeight - panelThickness : height - 2 * panelThickness;

    return (
      <group position={[0, baseOffset, 0]}>
        {/* Basic structure with rounded edges */}
        <RoundedBox
          args={[width, height, panelThickness]}
          radius={edgeRadius}
          position={[0, height / 2, -depth / 2 + panelThickness / 2]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Left side panel */}
        <RoundedBox
          args={[panelThickness, height, depth]}
          radius={edgeRadius}
          position={[-width / 2 + panelThickness / 2, height / 2, 0]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Right side panel */}
        <RoundedBox
          args={[panelThickness, height, depth]}
          radius={edgeRadius}
          position={[width / 2 - panelThickness / 2, height / 2, 0]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Top panel */}
        <RoundedBox
          args={[width, panelThickness, depth]}
          radius={edgeRadius}
          position={[0, height - panelThickness / 2, 0]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>

        {/* Bottom panel */}
        <RoundedBox
          args={[width, panelThickness, depth]}
          radius={edgeRadius}
          position={[0, panelThickness / 2, 0]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>
        
        {/* Shelf divider between drawer section and door section if drawers are enabled */}
        {hasDrawers && (
          <RoundedBox
            args={[width - 2 * panelThickness, panelThickness, depth - panelThickness]}
            radius={edgeRadius}
            position={[0, height - panelThickness - totalDrawerHeight, 0]}
            smoothness={4}
          >
            <meshStandardMaterial {...materialProps} />
          </RoundedBox>
        )}
        
        {/* Shelves - add draggable shelves */}
        {shelfPositionsFromStore.map((shelf) => {
          // Only render shelves that are not in the drawer section
          const shelfY = shelf.position;
          if (hasDrawers && shelfY >= height - totalDrawerHeight - panelThickness) {
            return null;
          }
          
          return (
            <group key={`shelf-group-${shelf.index}`} position={[0, 0, 0]}>
              <DraggableShelf
                key={`draggable-shelf-${shelf.index}`}
                index={shelf.index}
                minHeight={panelThickness * 2}
                maxHeight={hasDrawers ? height - totalDrawerHeight - panelThickness * 2 : height - panelThickness * 2}
                dimensions={[width - 2 * panelThickness, panelThickness, depth - panelThickness]}
                materialProps={materialProps}
              />
            </group>
          );
        })}
        
        {/* Drawers */}
        {hasDrawers && drawerCount > 0 && Array.from({ length: drawerCount }).map((_, index) => {
          const drawerY = height - totalDrawerHeight * (drawerCount - index) / drawerCount;
          const drawerWidth = width - 2 * panelThickness - 0.01; // Slightly smaller than the space
          const drawerDepth = depth - panelThickness - 0.01;
          
          return (
            <group key={`drawer-${index}`}>
              {/* Drawer front */}
              <RoundedBox
                args={[drawerWidth, drawerHeight - 0.01, drawerThickness]}
                radius={edgeRadius}
                position={[0, drawerY, depth / 2 - drawerThickness / 2]}
                smoothness={4}
              >
                <meshStandardMaterial {...drawerMaterialProps} />
              </RoundedBox>
              
              {/* Drawer handle */}
              {renderDrawerHandle([0, drawerY, depth / 2])}
            </group>
          );
        })}
        
        {/* Doors - only in lower section if drawers are present */}
        {hasDoors && (
          <group position={[0, panelThickness + doorHeight / 2, depth / 2 - panelThickness / 2]}>
            {/* Two doors for sideboard */}
            {/* Left door */}
            <group ref={(el) => (doorRefs.current[0] = el)} position={[-width / 4, 0, 0]}>
              <RoundedBox
                args={[width / 2 - panelThickness, doorHeight, panelThickness]}
                radius={edgeRadius}
                position={[0, 0, 0]}
                smoothness={4}
              >
                <meshStandardMaterial {...doorMaterialProps} />
              </RoundedBox>
              {/* Door handle */}
              {renderDoorHandle([width / 8, 0, 0], false)}
            </group>
            
            {/* Right door */}
            <group ref={(el) => (doorRefs.current[1] = el)} position={[width / 4, 0, 0]}>
              <RoundedBox
                args={[width / 2 - panelThickness, doorHeight, panelThickness]}
                radius={edgeRadius}
                position={[0, 0, 0]}
                smoothness={4}
              >
                <meshStandardMaterial {...doorMaterialProps} />
              </RoundedBox>
              {/* Door handle */}
              {renderDoorHandle([-width / 8, 0, 0], true)}
            </group>
          </group>
        )}

        {/* Render the base separately */}
        {renderBase()}
        
        {/* Add shelf button */}
        <group 
          position={[width / 2 + 0.05, panelThickness + doorHeight / 2, 0]} 
          onClick={handleAddShelf}
        >
          <sprite scale={[0.05, 0.05, 0.05]}>
            <spriteMaterial>
              <meshBasicMaterial color="#4CAF50" />
            </spriteMaterial>
          </sprite>
          {/* Plus sign */}
          <Box args={[0.01, 0.03, 0.01]} position={[0, 0, 0.01]}>
            <meshBasicMaterial color="#FFFFFF" />
          </Box>
          <Box args={[0.03, 0.01, 0.01]} position={[0, 0, 0.01]}>
            <meshBasicMaterial color="#FFFFFF" />
          </Box>
        </group>
        
        {/* Fasteners */}
        {renderFasteners()}
      </group>
    )
  }

  // Create a unique key for the group to ensure proper remounting when props change
  const modelKey = `${type}-${dimensions.width}-${dimensions.height}-${dimensions.depth}-${thumbnailUrl || "no-thumbnail"}-${patternFinishType}`

  // Add a function to handle adding a new shelf
  const handleAddShelf = () => {
    const newShelfCount = shelfPositionsFromStore.length + 1;
    setShelfCount(newShelfCount, height);
  }

  // Add a function to handle adding a new column
  const handleAddColumn = () => {
    const newColumnCount = columnPositionsFromStore.length + 1;
    setColumnCount(newColumnCount, width);
  }

  return (
    <group ref={groupRef} position={position} key={modelKey}>
      <group position={[0, 0, 0]}>{renderFurniture()}</group>

      {/* Floor grid for reference - only render when isGridVisible is true */}
      {isGridVisible && (
      <gridHelper args={[10, 10, 0x888888, 0x444444]} position={[0, -0.01, 0]} />
      )}

      {/* XYZ Axes */}
      <axesHelper args={[1]} position={[0, 0.01, 0]} />
    </group>
  )
}
