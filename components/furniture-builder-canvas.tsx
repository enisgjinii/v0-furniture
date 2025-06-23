"use client"

import { useRef, useState, useEffect } from "react"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, PerspectiveCamera, Environment, Plane, Grid } from "@react-three/drei"
import { useFurnitureStore } from "@/store/furniture-store"
import DraggableFurniture from "@/components/furniture-parts/DraggableFurniture"
import * as THREE from "three"

// Room environment component
function Room() {
  return (
    <group>
      {/* Floor with grid */}
      <Plane args={[10, 10]} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <meshStandardMaterial color="#f8f8f8" />
      </Plane>

      {/* Grid overlay */}
      <Grid
        args={[10, 10]}
        position={[0, 0.001, 0]}
        cellSize={0.5}
        cellThickness={0.5}
        cellColor="#e0e0e0"
        sectionSize={2}
        sectionThickness={1}
        sectionColor="#c0c0c0"
        fadeDistance={25}
        fadeStrength={1}
        infiniteGrid={false}
      />

      {/* Back wall */}
      <Plane args={[10, 5]} position={[0, 2.5, -5]} receiveShadow>
        <meshStandardMaterial color="#f0f0f0" />
      </Plane>

      {/* Side walls */}
      <Plane args={[10, 5]} rotation={[0, Math.PI / 2, 0]} position={[-5, 2.5, 0]} receiveShadow>
        <meshStandardMaterial color="#f0f0f0" />
      </Plane>
    </group>
  )
}

interface FurnitureBuilderCanvasProps {
  materialProps?: {
    material: string
    materialColor: string
    finish: string
  }
  dimensions?: {
    width: number
    height: number
    depth: number
  }
  furnitureType?: string
  baseConfig?: any
  doorsOpen?: boolean
  doorConfig?: any
  drawerConfig?: any
  showFasteners?: boolean
}

function FurnitureBuilderCanvas({
  materialProps,
  dimensions,
  furnitureType,
  baseConfig,
  doorsOpen,
  doorConfig,
  drawerConfig,
  showFasteners,
}: FurnitureBuilderCanvasProps) {
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture)
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const selectFurniture = useFurnitureStore((state) => state.selectFurniture)
  const isGridVisible = useFurnitureStore((state) => state.isGridVisible)

  const canvasRef = useRef<HTMLDivElement>(null)
  const orbitControlsRef = useRef<any>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isAltKeyPressed, setIsAltKeyPressed] = useState(false)

  // Handle keyboard events for Alt key detection
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey) {
        setIsAltKeyPressed(true)
      }
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      if (!event.altKey) {
        setIsAltKeyPressed(false)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("keyup", handleKeyUp)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("keyup", handleKeyUp)
    }
  }, [])

  // Handle drag state changes
  const handleDragStart = () => {
    setIsDragging(true)
    if (orbitControlsRef.current) {
      orbitControlsRef.current.enabled = false
    }
  }

  const handleDragEnd = () => {
    setIsDragging(false)
    if (orbitControlsRef.current) {
      orbitControlsRef.current.enabled = true
    }
  }

  // Handle canvas click to deselect furniture
  const handleCanvasClick = (event: any) => {
    // Only deselect if clicking on empty space (not on furniture) and not dragging
    if (!isDragging && event.target === event.currentTarget) {
      selectFurniture(null)
    }
  }

  return (
    <div ref={canvasRef} className="w-full h-full furniture-canvas-drop-zone" onClick={handleCanvasClick}>
      <Canvas
        shadows
        camera={{ position: [3, 3, 3], fov: 50 }}
        onCreated={({ gl }) => {
          gl.shadowMap.enabled = true
          gl.shadowMap.type = THREE.PCFSoftShadowMap
        }}
      >
        <PerspectiveCamera makeDefault position={[3, 3, 3]} fov={50} />

        {/* Lighting setup */}
        <ambientLight intensity={0.4} />
        <directionalLight
          position={[5, 5, 5]}
          intensity={0.8}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-far={50}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
        />
        <directionalLight position={[-5, 5, -5]} intensity={0.3} />

        {/* Room environment */}
        <Room />

        {/* Render all furniture pieces */}
        {roomFurniture.map((furniture) => (
          <DraggableFurniture
            key={furniture.id}
            item={furniture}
            isSelected={selectedFurnitureId === furniture.id}
            onSelect={() => selectFurniture(furniture.id)}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            materialProps={materialProps}
            doorsOpen={doorsOpen}
            doorConfig={doorConfig}
            drawerConfig={drawerConfig}
            isAltKeyPressed={isAltKeyPressed}
          />
        ))}

        {/* Camera controls - disabled during furniture dragging */}
        <OrbitControls
          ref={orbitControlsRef}
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          enabled={!isDragging}
          maxPolarAngle={Math.PI / 2}
          minDistance={2}
          maxDistance={15}
          target={[0, 1, 0]}
        />

        <Environment preset="apartment" background={false} />
      </Canvas>
    </div>
  )
}

export { FurnitureBuilderCanvas }
export default FurnitureBuilderCanvas
