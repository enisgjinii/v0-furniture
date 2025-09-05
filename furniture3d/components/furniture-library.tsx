"use client"

import { useState, useRef, useEffect } from 'react'
import { useGesture } from '@use-gesture/react'
import { FURNITURE_TYPES } from '@/constants/furniture-constants'
import { Card } from '@/components/ui/card'
import { useFurnitureStore, RoomFurnitureItem } from '@/store/furniture-store'

interface FurnitureItemProps {
  type: string
  details: any
}

// Custom drag preview that follows the cursor
const DragPreview = ({ isVisible, type, position }: { isVisible: boolean, type: string, position: { x: number, y: number } }) => {
  if (!isVisible) return null;
  
  const details = FURNITURE_TYPES[type];

  return (
    <div 
      className="fixed pointer-events-none bg-white border border-blue-400 rounded shadow-lg p-2 z-50 opacity-80"
      style={{ 
        left: position.x + 15, 
        top: position.y + 15,
        transform: 'scale(0.8)'
      }}
    >
      <div className="flex items-center gap-2">
        {details.icon && <details.icon className="w-8 h-8 text-blue-500" />}
        <div>
          <p className="font-medium">{details.name}</p>
          <p className="text-xs text-gray-500">
            {details.width}x{details.height}x{details.depth} cm
          </p>
        </div>
      </div>
    </div>
  );
};

const DraggableFurnitureItem = ({ type, details }: FurnitureItemProps) => {
  const addFurniture = useFurnitureStore(state => state.addFurniture)
  const [isDragging, setIsDragging] = useState(false)
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 })
  const itemRef = useRef<HTMLDivElement>(null)
  
  // Track mouse position for the preview
  useEffect(() => {
    if (!isDragging) return;
    
    const handleMouseMove = (e: MouseEvent) => {
      setDragPosition({ x: e.clientX, y: e.clientY });
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [isDragging]);
  
  // Setup gesture handlers
  const bind = useGesture({
    onDragStart: (state) => {
      setIsDragging(true)
      const event = state.event as PointerEvent;
      setDragPosition({ x: event.clientX, y: event.clientY });
    },
    onDragEnd: (state) => {
      setIsDragging(false)
      
      // Check if we have a valid drop target
      const event = state.event as PointerEvent
      const dropTarget = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement
      
      // Check if drop target is our canvas
      if (dropTarget && dropTarget.closest('.furniture-canvas-drop-zone')) {
        const canvasElement = dropTarget.closest('.furniture-canvas-drop-zone') as HTMLElement
        const canvasRect = canvasElement.getBoundingClientRect()
        
        // Calculate relative position within canvas
        const x = ((event.clientX - canvasRect.left) / canvasRect.width) * 2 - 1
        const z = ((event.clientY - canvasRect.top) / canvasRect.height) * 2 - 1
        
        // Scale to room size (5m x 5m)
        const roomSize = 5
        const dropPosition = {
          x: x * roomSize,
          z: z * roomSize
        }
        
        // Create a new furniture item with default configuration
        const newItem: RoomFurnitureItem = {
          id: `furniture-${Date.now()}`,
          type,
          position: [
            dropPosition.x, 
            details.height / 200, // Convert height to meters and position at half height
            dropPosition.z
          ],
          rotation: [0, 0, 0],
          dimensions: {
            width: details.width,
            height: details.height,
            depth: details.depth,
          },
          configuration: {
            material: 'premium-decor',
            materialColor: '#FFFFFF',
            finish: 'matte',
            doorConfig: ["closet", "cabinet", "sideboard"].includes(type) ? {
              hasDoors: true,
              type: "double",
              material: "premium-decor",
              color: "#FFFFFF",
              handleType: "bar",
              handleColor: "#C0C0C0",
              softClose: true
            } : {
              hasDoors: false,
              type: "none"
            },
            doorsOpen: false,
            hasDoors: ["closet", "cabinet", "sideboard"].includes(type),
            shelfCount: type === 'bookshelf' ? 3 : 0,
            columnCount: 0,
          }
        }
        
        addFurniture(newItem)
        
        // Force 3D model refresh by updating a refresh trigger
        useFurnitureStore.getState().triggerModelRefresh()
      }
    }
  })

                      return (
    <>
      <div 
        ref={itemRef}
        {...bind()}
        className={`cursor-pointer p-4 border rounded-lg ${
          isDragging ? 'opacity-50 border-blue-400' : 'opacity-100'
        }`}
      >
        <div className="aspect-square bg-gray-100 rounded flex items-center justify-center mb-2">
          {details.icon && <details.icon className="w-12 h-12 text-gray-500" />}
                          </div>
        <h3 className="font-medium">{details.name}</h3>
        <p className="text-sm text-gray-500">
          {details.width}x{details.height}x{details.depth} cm
        </p>
                        </div>
      
      {/* Drag Preview */}
      <DragPreview 
        isVisible={isDragging} 
        type={type} 
        position={dragPosition} 
      />
    </>
  )
}

export function FurnitureLibrary({ className }: { className?: string }) {
  return (
    <div className={className || "p-4"}>
      <h3 className="text-lg font-medium mb-4">Furniture Library</h3>
      <div className="grid grid-cols-2 gap-4">
        {Object.entries(FURNITURE_TYPES).map(([type, details]) => (
          <DraggableFurnitureItem
            key={type}
            type={type}
            details={details}
          />
            ))}
          </div>
    </div>
  )
}
