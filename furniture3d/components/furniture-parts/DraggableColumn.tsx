"use client"

import { useState, useCallback, useMemo } from "react"
import { useGesture } from "@use-gesture/react"
import { RoundedBox, Html, Text } from "@react-three/drei"
import { useFurnitureStore } from "@/store/furniture-store"
import * as THREE from "three"
import { useThree } from "@react-three/fiber"
import { ChevronLeft, ChevronRight, GripHorizontal } from "lucide-react"

interface DraggableColumnProps {
  index: number
  minX: number
  maxX: number
  dimensions: [number, number, number] // width, height, depth
  materialProps: any
  onRemove?: (index: number) => void
}

export function DraggableColumn({
  index,
  minX,
  maxX,
  dimensions,
  materialProps,
  onRemove
}: DraggableColumnProps) {
  // Get position from the global store
  const columnPosition = useFurnitureStore(
    state => state.columnPositions.find(p => p.index === index)?.position || 0
  )
  const updateColumnPosition = useFurnitureStore(state => state.updateColumnPosition)
  const removeColumn = useFurnitureStore(state => state.removeColumn)
  
  // Local states for hover, drag, and snap
  const [hovered, setHovered] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [snapGuidePosition, setSnapGuidePosition] = useState<number | null>(null)
  const [dragHandleHovered, setDragHandleHovered] = useState(false)
  const [isEditingPosition, setIsEditingPosition] = useState(false)
  const [inputPosition, setInputPosition] = useState('')
  
  // Calculate the actual 3D position
  const position = useMemo<[number, number, number]>(
    () => [columnPosition, 0, 0],
    [columnPosition]
  )
  
  // Get Three.js viewport for proper delta conversion
  const { viewport } = useThree()
  
  // Get other column positions for snapping
  const allColumnPositions = useMemo(() => 
    useFurnitureStore.getState().columnPositions
      .filter(p => p.index !== index)
      .map(p => p.position),
    [index, columnPosition] // Only recalculate when index or our position changes
  )
  
  // Enhanced snap-to-grid with magnetic snap to other columns
  const snapToGrid = useCallback((pos: number): number => {
    // Simple snapping to 10cm increments
    const gridSize = 0.1
    const snapGridPosition = Math.round(pos / gridSize) * gridSize
    
    // Check if we're close to another column for magnetic snap
    const snapThreshold = 0.05 // 5cm threshold
    
    // Check if close to another column
    for (const otherPosition of allColumnPositions) {
      if (Math.abs(pos - otherPosition) < snapThreshold) {
        // Only update visual guide if dragging
        if (isDragging) {
          setSnapGuidePosition(otherPosition)
        }
        // Return exact position of other column
        return otherPosition
      }
    }
    
    // If not close to another column, show grid snap guide
    if (isDragging) {
      setSnapGuidePosition(snapGridPosition)
    }
    return snapGridPosition
  }, [allColumnPositions, isDragging])
  
  // Handle moving column left or right
  const handleMove = useCallback((direction: 'left' | 'right') => {
    const moveStep = 0.1 // 10cm steps
    const newX = direction === 'right' 
      ? Math.min(maxX, columnPosition + moveStep)
      : Math.max(minX, columnPosition - moveStep)
    
    updateColumnPosition(index, snapToGrid(newX))
  }, [index, maxX, minX, columnPosition, snapToGrid, updateColumnPosition])
  
  // Create a gesture binding that only allows horizontal movement
  const bind = useGesture({
    onDragStart: () => {
      setIsDragging(true)
      // Change document cursor during drag
      document.body.style.cursor = 'ew-resize'
    },
    onDrag: ({ delta }) => {
      // Improved screen-to-world conversion using camera and viewport
      // This provides more stable dragging regardless of camera position
      const { camera } = useThree()
      const viewportSize = viewport.getCurrentViewport(camera, [0, 0, 0])
      
      // Calculate scaling factor based on actual viewport width
      // This is more accurate than using viewport.factor
      const scaleFactor = viewportSize.width
      
      // Apply properly scaled delta to current position (only X-axis)
      // The 2.0 divisor helps make the movement feel more natural
      const dx = (delta[0] / scaleFactor) / 2.0
      
      // Apply delta to current position with smoothing
      const newX = columnPosition + dx
      
      // Constrain to min/max bounds
      const constrainedX = Math.max(minX, Math.min(maxX, newX))
      
      // Add additional bounds check to prevent moving off visible area
      if (constrainedX >= minX && constrainedX <= maxX) {
        // Update position in store (without snapping during drag)
        updateColumnPosition(index, constrainedX)
        
        // Just update the visual guide
        if (isDragging) {
          snapToGrid(constrainedX)
        }
      }
    },
    onDragEnd: () => {
      // On drag end, apply the snap      
      const snappedX = snapToGrid(columnPosition)
      updateColumnPosition(index, snappedX)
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
      removeColumn(index)
    }
  }, [index, onRemove, removeColumn])
  
  // Format position for display in cm
  const formatPosition = useCallback((pos: number) => {
    return `${Math.round(pos * 100)}`
  }, [])
  
  // Start editing the position value
  const startEditing = useCallback(() => {
    setInputPosition(formatPosition(columnPosition));
    setIsEditingPosition(true);
  }, [columnPosition, formatPosition]);
  
  // Handle position input change
  const handlePositionChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setInputPosition(e.target.value);
  }, []);
  
  // Apply the new position
  const applyNewPosition = useCallback(() => {
    const numValue = parseFloat(inputPosition);
    if (!isNaN(numValue)) {
      // Convert from cm to meters and constrain
      const newPos = Math.max(minX, Math.min(maxX, numValue / 100));
      updateColumnPosition(index, snapToGrid(newPos));
    }
    setIsEditingPosition(false);
  }, [inputPosition, minX, maxX, updateColumnPosition, index, snapToGrid]);
  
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
        args={dimensions}
        radius={0.005}
        smoothness={4}
        {...bind()}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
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
      
      {/* Drag handle at the TOP edge - prevents interference with compartment selection */}
      <group position={[0, dimensions[1]/2 + 0.02, dimensions[2]/2 + 0.005]} visible={true}>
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
            <GripHorizontal className={`h-5 w-5 ${dragHandleHovered ? 'text-blue-600' : 'text-gray-500'}`} />
          </div>
        </Html>
      </group>
      
      {/* Dimension label with clickable input - always visible */}
      <group position={[0, dimensions[1]/2 + 0.05, dimensions[2]/2]} visible={true}>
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
              {formatPosition(columnPosition)} cm
            </div>
          )}
        </Html>
      </group>
      
      {/* Left/Right arrows for adjustment - shown on hover */}
      {hovered && (
        <>
          {/* Left arrow */}
          <group 
            position={[-dimensions[0]/2 - 0.05, 0, dimensions[2]/2]}
            onClick={() => handleMove('left')}
          >
            <Html center distanceFactor={10}>
              <button 
                className="bg-white rounded-full p-1 shadow-md border border-gray-200 cursor-pointer hover:bg-blue-50"
                onClick={(e) => { e.stopPropagation(); handleMove('left'); }}
              >
                <ChevronLeft className="h-4 w-4 text-blue-600" />
              </button>
            </Html>
          </group>
          
          {/* Right arrow */}
          <group 
            position={[dimensions[0]/2 + 0.05, 0, dimensions[2]/2]}
            onClick={() => handleMove('right')}
          >
            <Html center distanceFactor={10}>
              <button 
                className="bg-white rounded-full p-1 shadow-md border border-gray-200 cursor-pointer hover:bg-blue-50"
                onClick={(e) => { e.stopPropagation(); handleMove('right'); }}
              >
                <ChevronRight className="h-4 w-4 text-blue-600" />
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
              Dragging column...
            </div>
          </Html>
        </group>
      )}
      
      {/* Remove button */}
      {hovered && (
        <group 
          position={[0, dimensions[1] / 2 + 0.03, dimensions[2] / 2]}
          onClick={handleRemove}
        >
          <sprite scale={[0.04, 0.04, 0.04]}>
            <spriteMaterial>
              <meshBasicMaterial color="#ff3333" />
            </spriteMaterial>
          </sprite>
        </group>
      )}
      
      {/* Vertical guide line when dragging */}
      {isDragging && (
        <line>
          <bufferGeometry
            attach="geometry" 
            onUpdate={(self) => {
              self.setFromPoints([
                new THREE.Vector3(0, -10, 0),
                new THREE.Vector3(0, 10, 0)
              ])
            }}
          />
          <lineBasicMaterial attach="material" color="#ffea00" linewidth={2} />
        </line>
      )}
      
      {/* Snap guide indicator */}
      {isDragging && snapGuidePosition !== null && (
        <>
          {/* Vertical snap line */}
          <line>
            <bufferGeometry
              attach="geometry"
              onUpdate={(self) => {
                self.setFromPoints([
                  new THREE.Vector3(snapGuidePosition! - position[0], -dimensions[1], 0),
                  new THREE.Vector3(snapGuidePosition! - position[0], dimensions[1], 0)
                ])
              }}
            />
            <lineBasicMaterial attach="material" color="#22c55e" linewidth={2} />
          </line>
          
          {/* Snap position label */}
          <group position={[snapGuidePosition! - position[0], dimensions[1] + 0.1, 0]}>
            <Text
              fontSize={0.03}
              color="#22c55e"
              anchorX="center"
              anchorY="bottom"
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
