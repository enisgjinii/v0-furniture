"use client"

import { useState, useRef, useCallback, useMemo } from "react"
import { RoundedBox, Html, Text } from "@react-three/drei"
import { useFurnitureStore } from "@/store/furniture-store"
import { useThree } from "@react-three/fiber"
import * as THREE from "three"
import { useGesture } from "@use-gesture/react"
import { ChevronUp, ChevronDown, GripVertical } from "lucide-react"

// Type for OrbitControls-like objects
interface CameraControls {
  enabled: boolean;
}

interface DraggableShelfProps {
  index: number
  minHeight: number
  maxHeight: number
  dimensions: [number, number, number] // width, height, depth
  materialProps: any
  onRemove?: (index: number) => void
}

export function DraggableShelf({
  index,
  minHeight,
  maxHeight,
  dimensions,
  materialProps,
  onRemove
}: DraggableShelfProps) {
  // Get position from the global store
  const shelfPosition = useFurnitureStore(
    state => state.shelfPositions.find(p => p.index === index)?.position || 0
  )
  const updateShelfPosition = useFurnitureStore(state => state.updateShelfPosition)
  const removeShelf = useFurnitureStore(state => state.removeShelf)
  
  // Local states for hover, drag, and snap
  const [hovered, setHovered] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [snapGuidePosition, setSnapGuidePosition] = useState<number | null>(null)
  const [dragHandleHovered, setDragHandleHovered] = useState(false)
  const [isEditingPosition, setIsEditingPosition] = useState(false)
  const [inputPosition, setInputPosition] = useState('')
  
  // Calculate the actual 3D position
  const position = useMemo<[number, number, number]>(
    () => [0, shelfPosition, 0],
    [shelfPosition]
  )
  
  // Create ref for the mesh
  const shelfRef = useRef<THREE.Mesh>(null)
  
  // Get Three.js scene 
  const { viewport, camera } = useThree()
  
  // Get other shelf positions for snapping
  const allShelfPositions = useMemo(() => 
    useFurnitureStore.getState().shelfPositions
      .filter(p => p.index !== index)
      .map(p => p.position),
    [index, shelfPosition] // Only recalculate when the index or our position changes
  )
  
  // Enhanced snap-to-grid with magnetic snap to other shelves
  const snapToGrid = useCallback((position: number): number => {
    const gridSize = 0.1 // 10cm grid
    const snapGridPosition = Math.round(position / gridSize) * gridSize
    
    // Check if we're close to another shelf for magnetic snap
    const snapThreshold = 0.05 // 5cm threshold
    
    // Check if close to another shelf
    for (const otherPosition of allShelfPositions) {
      if (Math.abs(position - otherPosition) < snapThreshold) {
        // Only update visual guide if dragging
        if (isDragging) {
          setSnapGuidePosition(otherPosition)
        }
        // Return exact position of other shelf
        return otherPosition
      }
    }
    
    // If not close to another shelf, show grid snap guide
    if (isDragging) {
      setSnapGuidePosition(snapGridPosition)
    }
    return snapGridPosition
  }, [allShelfPositions, isDragging])

  // Handle moving shelf up or down
  const handleMove = useCallback((direction: 'up' | 'down') => {
    const moveStep = 0.1 // 10cm steps
    const newY = direction === 'up' 
      ? Math.min(maxHeight, shelfPosition + moveStep)
      : Math.max(minHeight, shelfPosition - moveStep)
    
    updateShelfPosition(index, snapToGrid(newY))
  }, [index, maxHeight, minHeight, shelfPosition, snapToGrid, updateShelfPosition])
  
  // Create a gesture binding for vertical (Y-axis) drag
  const bind = useGesture({
    onDragStart: () => {
      setIsDragging(true)
      // Change document cursor during drag
      document.body.style.cursor = 'ns-resize'
    },
    onDrag: ({ delta }) => {
      if (!shelfRef.current) return
      
      // Improved screen-to-world conversion using camera and viewport
      // This provides more stable dragging regardless of camera position
      const viewportSize = viewport.getCurrentViewport(camera, [0, 0, 0])
      
      // Calculate scaling factor based on actual viewport height
      // This is more accurate than using viewport.factor
      const scaleFactor = viewportSize.height
      
      // Apply properly scaled delta to current position (only Y-axis)
      // The 2.0 divisor helps make the movement feel more natural
      const dy = (delta[1] / scaleFactor) / 2.0
      
      // Apply delta to current position with smoothing
      const newY = shelfPosition + dy
      
      // Constrain movement within min/max bounds
      const constrainedY = Math.max(minHeight, Math.min(maxHeight, newY))
      
      // Add additional bounds check to prevent moving off visible area
      if (constrainedY >= minHeight && constrainedY <= maxHeight) {
        // Update the position in the store (without snapping during drag)
        updateShelfPosition(index, constrainedY)
        
        // Just update the visual guide
        if (isDragging) {
          snapToGrid(constrainedY)
        }
      }
    },
    onDragEnd: () => {
      // On drag end, apply the snap
      const snappedY = snapToGrid(shelfPosition)
      updateShelfPosition(index, snappedY)
      setIsDragging(false)
      setSnapGuidePosition(null) // Reset snap guide
      // Reset cursor
      document.body.style.cursor = 'auto'
    }
  })

  // Handle removal
  const handleRemove = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    if (onRemove) {
      onRemove(index)
    } else {
      removeShelf(index)
    }
  }, [index, onRemove, removeShelf])

  // Format position for display in cm
  const formatPosition = useCallback((pos: number) => {
    return `${Math.round(pos * 100)}`
  }, [])
  
  // Start editing the position value
  const startEditing = useCallback(() => {
    setInputPosition(formatPosition(shelfPosition));
    setIsEditingPosition(true);
  }, [shelfPosition, formatPosition]);
  
  // Handle position input change
  const handlePositionChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setInputPosition(e.target.value);
  }, []);
  
  // Apply the new position
  const applyNewPosition = useCallback(() => {
    const numValue = parseFloat(inputPosition);
    if (!isNaN(numValue)) {
      // Convert from cm to meters and constrain
      const newPos = Math.max(minHeight, Math.min(maxHeight, numValue / 100));
      updateShelfPosition(index, snapToGrid(newPos));
    }
    setIsEditingPosition(false);
  }, [inputPosition, minHeight, maxHeight, updateShelfPosition, index, snapToGrid]);
  
  // Handle key press in input field
  const handleKeyPress = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      applyNewPosition();
    } else if (e.key === 'Escape') {
      setIsEditingPosition(false);
    }
  }, [applyNewPosition]);

  return (
    <group position={position}>
      <RoundedBox
        ref={shelfRef}
        args={dimensions}
        radius={0.005}
        smoothness={4}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
        position={[0, 0, 0]}
        {...bind()}
        // Make it obvious this is draggable with cursor style
        onPointerEnter={() => {
          document.body.style.cursor = 'grab'
        }}
        onPointerLeave={() => {
          document.body.style.cursor = 'auto'
        }}
      >
        <meshStandardMaterial 
          {...materialProps} 
          color={hovered || isDragging ? "#ffea00" : materialProps.color} 
        />
      </RoundedBox>
      
      {/* Drag handle on the LEFT edge - prevents interference with compartment selection */}
      <group position={[-dimensions[0]/2 - 0.02, 0, dimensions[2]/2 + 0.005]} visible={true}>
        <Html center distanceFactor={10}>
          <div 
            className={`
              bg-white/70 border border-gray-300 rounded-md shadow-md p-1 
              transition-opacity duration-300 cursor-grab active:cursor-grabbing
              ${hovered ? 'opacity-100' : 'opacity-70 hover:opacity-100'}
            `}
            onPointerOver={() => setDragHandleHovered(true)}
            onPointerOut={() => setDragHandleHovered(false)}
            style={{ touchAction: 'none' }}
            {...bind()}
          >
            <GripVertical className={`h-5 w-5 ${dragHandleHovered ? 'text-blue-600' : 'text-gray-500'}`} />
          </div>
        </Html>
      </group>
      
      {/* Dimension label with clickable input - always shown */}
      <group position={[-dimensions[0]/2 - 0.05, 0, dimensions[2]/2]} visible={true}>
        <Html center distanceFactor={10}>
          {isEditingPosition ? (
            <div className="bg-white px-2 py-1 rounded shadow-md text-xs border border-gray-200 flex items-center">
              <input
                type="number"
                className="w-12 px-1 py-0.5 text-xs border border-blue-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                value={inputPosition}
                onChange={handlePositionChange}
                onKeyDown={handleKeyPress}
                onBlur={applyNewPosition}
                autoFocus
              />
              <span className="ml-1">cm</span>
            </div>
          ) : (
            <div 
              className="bg-white px-2 py-1 rounded shadow-md text-xs border border-gray-200 cursor-pointer hover:bg-blue-50"
              onClick={startEditing}
            >
              {formatPosition(shelfPosition)} cm
            </div>
          )}
        </Html>
      </group>
      
      {/* Up/Down arrows for adjustment - shown on hover */}
      {hovered && (
        <>
          {/* Up arrow */}
          <group 
            position={[0, dimensions[1]/2 + 0.05, dimensions[2]/2]}
            onClick={() => handleMove('up')}
          >
            <Html center distanceFactor={10}>
              <button 
                className="bg-white rounded-full p-1 shadow-md border border-gray-200 cursor-pointer hover:bg-blue-50"
                onClick={(e) => { e.stopPropagation(); handleMove('up'); }}
              >
                <ChevronUp className="h-4 w-4 text-blue-600" />
              </button>
            </Html>
          </group>
          
          {/* Down arrow */}
          <group 
            position={[0, -dimensions[1]/2 - 0.05, dimensions[2]/2]}
            onClick={() => handleMove('down')}
          >
            <Html center distanceFactor={10}>
              <button 
                className="bg-white rounded-full p-1 shadow-md border border-gray-200 cursor-pointer hover:bg-blue-50"
                onClick={(e) => { e.stopPropagation(); handleMove('down'); }}
              >
                <ChevronDown className="h-4 w-4 text-blue-600" />
              </button>
            </Html>
          </group>
        </>
      )}
      
      {/* Dragging indicator - shown when dragging */}
      {isDragging && (
        <group position={[0, 0, dimensions[2]/2]}>
          <Html center distanceFactor={10}>
            <div className="bg-blue-600 text-white px-2 py-1 rounded shadow-md text-xs animate-pulse">
              Dragging shelf...
            </div>
          </Html>
        </group>
      )}
      
      {/* Remove button */}
      {hovered && (
        <group 
          position={[dimensions[0] / 2 + 0.03, 0, dimensions[2] / 2]}
          onClick={handleRemove}
        >
          <sprite scale={[0.04, 0.04, 0.04]}>
            <spriteMaterial>
              <meshBasicMaterial color="#ff3333" />
            </spriteMaterial>
          </sprite>
        </group>
      )}
      
      {/* Horizontal drag guide line when dragging */}
      {isDragging && (
        <line>
          <bufferGeometry
            attach="geometry" 
            onUpdate={(self) => {
              self.setFromPoints([
                new THREE.Vector3(-10, 0, 0),
                new THREE.Vector3(10, 0, 0)
              ])
            }}
          />
          <lineBasicMaterial attach="material" color="#ffea00" linewidth={2} />
        </line>
      )}
      
      {/* Snap guide indicator */}
      {isDragging && snapGuidePosition !== null && (
        <>
          {/* Horizontal snap line */}
          <line>
            <bufferGeometry
              attach="geometry"
              onUpdate={(self) => {
                self.setFromPoints([
                  new THREE.Vector3(-dimensions[0], snapGuidePosition! - position[1], 0),
                  new THREE.Vector3(dimensions[0], snapGuidePosition! - position[1], 0)
                ])
              }}
            />
            <lineBasicMaterial attach="material" color="#22c55e" linewidth={2} />
          </line>
          
          {/* Snap position label */}
          <group position={[dimensions[0] + 0.1, snapGuidePosition! - position[1], 0]}>
            <Text
              fontSize={0.03}
              color="#22c55e"
              anchorX="left"
              anchorY="middle"
              outlineWidth={0.002}
              outlineColor="#ffffff"
            >
              {formatPosition(snapGuidePosition!)} cm
            </Text>
          </group>
        </>
      )}
    </group>
  )
}
