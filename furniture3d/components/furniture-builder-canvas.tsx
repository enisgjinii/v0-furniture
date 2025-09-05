"use client"

import { useRef, useState, useEffect, useMemo, Component } from "react"
import { Canvas } from "@react-three/fiber"
import { useGesture } from "@use-gesture/react"
import { OrbitControls, Grid, Environment, Stats } from "@react-three/drei"
import { useFurnitureStore, RoomFurnitureItem } from "@/store/furniture-store"
import DraggableFurniture from "./furniture-parts/DraggableFurniture"
import GridToggleButton from "./ui/GridToggleButton"
import { DoorToggleButton } from "./furniture-controls/door-toggle-button"
import { Suspense } from "react"
import { useWebGLContext } from "@/lib/webgl-context-manager"
import * as THREE from "three"

interface MaterialProps {
  material: string
  materialColor: string
  finish: string
}

interface FurnitureBuilderCanvasProps {
  materialProps?: MaterialProps
  // Optional texture/pattern inputs
  textureUrl?: string | null
  patternFinishType?: string
  patternDimensions?: {
    length?: number
    width?: number
    thickness?: number
    textureRepeatX?: number
    textureRepeatY?: number
  }
  dimensions?: {
    width: number
    height: number
    depth: number
  }
  furnitureType?: string
  baseConfig?: {
    type: string
    height: number
    legStyle?: string
    legColor?: string
    hasAdjustableFeet?: boolean
  }
  doorsOpen?: boolean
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
  showFasteners?: boolean
}

// Add a custom ErrorBoundary component
class ErrorBoundary extends Component<{children: React.ReactNode, fallback: React.ReactNode}> {
  state = { hasError: false, error: null };
  
  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error: any, errorInfo: any) {
    console.error("Canvas rendering error:", error, errorInfo);
  }
  
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    
    return this.props.children;
  }
}

// Then modify the ErrorFallback component to be standalone
function ErrorFallback({ error }: { error: Error | null }) {
  return (
    <div className="w-full h-full flex items-center justify-center bg-red-50 rounded-lg p-4">
      <div className="text-center">
        <h2 className="text-lg font-bold text-red-600 mb-2">Rendering Error</h2>
        <p className="text-sm text-red-500 mb-4">{error?.message || "Unknown error occurred while rendering 3D view"}</p>
        <button 
          onClick={() => window.location.reload()} 
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Reload Page
        </button>
      </div>
    </div>
  );
}

function CanvasLoader() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-gray-50 rounded-lg">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
        <p className="text-sm text-gray-600">Loading 3D view...</p>
      </div>
    </div>
  );
}

export function FurnitureBuilderCanvas({ 
  materialProps, 
  textureUrl,
  patternFinishType,
  patternDimensions,
  dimensions, 
  furnitureType, 
  baseConfig,
  doorsOpen = false,
  doorConfig,
  drawerConfig,
  showFasteners
}: FurnitureBuilderCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null)
  const orbitControlsRef = useRef<any>(null)
  const [isDraggingFurniture, setIsDraggingFurniture] = useState(false)
  const [isAltKeyPressed, setIsAltKeyPressed] = useState(false)
  
  // WebGL context management
  const { registerContext, unregisterContext, hasRapidContextSwitching } = useWebGLContext()
  const roomFurniture = useFurnitureStore(state => state.roomFurniture)
  const selectedFurnitureId = useFurnitureStore(state => state.selectedFurnitureId)
  const modelRefreshTrigger = useFurnitureStore(state => state.modelRefreshTrigger)
  const updateFurniturePosition = useFurnitureStore(state => state.updateFurniturePosition)
  const updateFurnitureRotation = useFurnitureStore(state => state.updateFurnitureRotation)
  const updateFurnitureConfiguration = useFurnitureStore(state => state.updateFurnitureConfiguration)
  const selectFurniture = useFurnitureStore(state => state.selectFurniture)
  const isGridVisible = useFurnitureStore(state => state.isGridVisible)
  const [isOver, setIsOver] = useState(false)
  
  // Log when 3D model refreshes
  useEffect(() => {
    console.log("🔄 3D Model refresh triggered (furniture3d):", modelRefreshTrigger)
    // Show a brief visual indicator that the model is refreshing
    if (modelRefreshTrigger > 0) {
      console.log("✨ 3D Model is refreshing - new furniture added!")
    }
  }, [modelRefreshTrigger])
  
  // Setup canvas interactions for furniture items
  const bind = useGesture({
    onDragOver: () => {
      setIsOver(true)
    },
    onDragLeave: () => {
      setIsOver(false)
    },
    onDrop: (state) => {
      setIsOver(false)
      const event = state.event as DragEvent
      
      // Get canvas dimensions
      const canvasRect = canvasRef.current?.getBoundingClientRect()
      if (!canvasRect) return
      
      // Get drop position relative to canvas
      const dropPosX = event.clientX
      const dropPosY = event.clientY
      
      // Calculate normalized position (-1 to 1)
      const x = ((dropPosX - canvasRect.left) / canvasRect.width) * 2 - 1
      const z = ((dropPosY - canvasRect.top) / canvasRect.height) * 2 - 1
      
      // Scale to room size (5m x 5m)
      const roomSize = 5
      const position = {
        x: x * roomSize,
        z: z * roomSize
      }
      
      // Here you would handle the dropped item
      console.log("Item dropped at:", position)
    }
  })
  
  // Add handler to track furniture dragging state with selective disabling
  const handleFurnitureDragStart = () => {
    setIsDraggingFurniture(true);
    // Only disable rotation, keep pan and zoom working
    if (orbitControlsRef.current) {
      orbitControlsRef.current.enableRotate = false;
    }
  };
  
  const handleFurnitureDragEnd = () => {
    setIsDraggingFurniture(false);
    // Re-enable all controls when dragging ends
    if (orbitControlsRef.current) {
      orbitControlsRef.current.enableRotate = true;
    }
  };
  
  // Add keyboard modifier support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // When Alt is pressed, re-enable camera rotation
      if (e.key === 'Alt') {
        setIsAltKeyPressed(true);
        if (orbitControlsRef.current) {
          orbitControlsRef.current.enableRotate = true;
        }
      }
    };
    
    const handleKeyUp = (e: KeyboardEvent) => {
      // When Alt is released, check if dragging and disable rotation if needed
      if (e.key === 'Alt') {
        setIsAltKeyPressed(false);
        if (isDraggingFurniture && orbitControlsRef.current) {
          orbitControlsRef.current.enableRotate = false;
        }
      }
    };
    
    // Add event listeners for Alt key
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    // Cleanup on unmount
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isDraggingFurniture]);
  
  // Add a useEffect to update the preview model
  useEffect(() => {
    if (dimensions && furnitureType) {
      console.log("Dimensions updated:", dimensions);
      // We could also update the store here if needed
    }
  }, [dimensions, furnitureType]);

  // Avoid reacting to state changes that can occur too frequently
  // by debouncing or memoizing values when necessary
  const memoizedSelectedItem = useMemo(() => {
    return roomFurniture.find(item => item.id === selectedFurnitureId);
  }, [roomFurniture, selectedFurnitureId]);

  // Keyboard navigation for selected furniture
  useEffect(() => {
    if (!selectedFurnitureId) return;
    
    const selectedItem = memoizedSelectedItem;
    if (!selectedItem) return;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      const MOVE_STEP = 0.1; // 10cm movement per key press
      const ROTATION_STEP = Math.PI / 12; // 15 degrees rotation
      
      // Only handle keys if canvas is focused
      if (!canvasRef.current?.contains(document.activeElement)) return;
      
      switch (e.key) {
        case 'ArrowLeft':
          updateFurniturePosition(selectedFurnitureId, [
            selectedItem.position[0] - MOVE_STEP,
            selectedItem.position[1],
            selectedItem.position[2]
          ]);
          e.preventDefault();
          break;
        case 'ArrowRight':
          updateFurniturePosition(selectedFurnitureId, [
            selectedItem.position[0] + MOVE_STEP,
            selectedItem.position[1],
            selectedItem.position[2]
          ]);
          e.preventDefault();
          break;
        case 'ArrowUp':
          updateFurniturePosition(selectedFurnitureId, [
            selectedItem.position[0],
            selectedItem.position[1],
            selectedItem.position[2] - MOVE_STEP
          ]);
          e.preventDefault();
          break;
        case 'ArrowDown':
          updateFurniturePosition(selectedFurnitureId, [
            selectedItem.position[0],
            selectedItem.position[1],
            selectedItem.position[2] + MOVE_STEP
          ]);
          e.preventDefault();
          break;
        case 'r':
        case 'R':
          // Rotate clockwise
          updateFurnitureRotation?.(selectedFurnitureId, [
            selectedItem.rotation[0],
            selectedItem.rotation[1] + ROTATION_STEP,
            selectedItem.rotation[2]
          ]);
          e.preventDefault();
          break;
        case 'e':
        case 'E':
          // Rotate counter-clockwise
          updateFurnitureRotation?.(selectedFurnitureId, [
            selectedItem.rotation[0],
            selectedItem.rotation[1] - ROTATION_STEP,
            selectedItem.rotation[2]
          ]);
          e.preventDefault();
          break;
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedFurnitureId, memoizedSelectedItem, updateFurniturePosition, updateFurnitureRotation]);

  // Add a custom event handler that makes sure compartment selection is not blocked
  const handleCanvasClick = (e: React.MouseEvent) => {
    // Only stop propagation if the click was directly on the canvas background
    // and not on any furniture or compartment objects
    if (e.target === e.currentTarget) {
      e.stopPropagation();
      console.log("Canvas background clicked");
    } else {
      console.log("Clicked on an object inside canvas, allowing event to propagate");
    }
  };

  // Add a function to toggle doors open/closed
  const handleToggleDoors = () => {
    if (!selectedFurnitureId) return;
    
    // Find the selected furniture item
    const selectedItem = roomFurniture.find(item => item.id === selectedFurnitureId);
    
    if (selectedItem) {
      // Toggle doors open/closed
      const newDoorsOpen = !(doorsOpen !== undefined ? doorsOpen : selectedItem.configuration?.doorsOpen);
      
      // Update furniture configuration
      updateFurnitureConfiguration(selectedFurnitureId, {
        ...selectedItem.configuration,
        doorsOpen: newDoorsOpen
      });
    }
  };

  // Determine if selected furniture has doors
  const selectedFurnitureHasDoors = useMemo(() => {
    if (!selectedFurnitureId) return false;
    
    const selectedItem = roomFurniture.find(item => item.id === selectedFurnitureId);
    
    return (
      selectedItem && (
        (doorConfig && doorConfig.hasDoors) || 
        (selectedItem.configuration?.doorConfig && selectedItem.configuration?.doorConfig.hasDoors) ||
        (selectedItem.configuration?.hasDoors)
      )
    );
  }, [selectedFurnitureId, roomFurniture, doorConfig]);

  // Check for rapid context switching which could cause issues
  if (hasRapidContextSwitching()) {
    console.warn('[furniture3d] Rapid WebGL context switching detected, showing warning')
    return (
      <div className="w-full h-full flex items-center justify-center bg-yellow-50 rounded-lg">
        <div className="text-center p-6">
          <div className="text-4xl mb-4">⚠️</div>
          <h3 className="text-lg font-semibold text-yellow-800 mb-2">Too Many 3D Views</h3>
          <p className="text-sm text-yellow-700 mb-4">
            Multiple 3D views are being opened rapidly. Please wait a moment before opening another view.
          </p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700"
          >
            Refresh Page
          </button>
        </div>
      </div>
    )
  }

  return (
    <div 
      ref={canvasRef}
      {...bind()}
      className={`relative w-full h-full furniture-canvas-drop-zone ${
        isOver ? 'bg-blue-50' : 'bg-gray-50'
      } rounded-lg overflow-hidden`}
      tabIndex={0} // Make div focusable for keyboard events
      aria-label="Furniture builder canvas. Use arrow keys to move selected furniture. Use E/R to rotate."
      onClick={handleCanvasClick}
    >
      <ErrorBoundary 
        fallback={<ErrorFallback error={null} />}
      >
        <Suspense fallback={<CanvasLoader />}>
          <Canvas 
            key={`furniture3d-canvas-${modelRefreshTrigger}`}
            shadows
            dpr={[1, 1.5]} // Reduce from [1, 2] to improve performance
            gl={{ 
              antialias: true,
              alpha: true, 
              preserveDrawingBuffer: true, // Needed for screenshots
              powerPreference: 'high-performance',
              failIfMajorPerformanceCaveat: true
            }}
            camera={{ position: [0, 3, 5], fov: 50 }}
            raycaster={{ far: 100 }} 
            frameloop="demand" // Only render when needed
            performance={{ min: 0.5 }} // Allow frame rate scaling for performance
            onCreated={({ gl }) => {
              // Set pixel ratio cap to prevent excessive resolution
              gl.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
              
              // Register with WebGL context manager
              const canvas = gl.domElement
              const success = registerContext(canvas, gl.getContext())
              
              if (!success) {
                console.warn('[furniture3d] Failed to register WebGL context - another context may be active')
              }
              
              // Return cleanup function
              return () => {
                console.log('[furniture3d] Cleaning up WebGL context')
                unregisterContext(canvas)
              }
            }}
            legacy={false}
          >
            <ambientLight intensity={0.6} />
            <directionalLight
              position={[10, 10, 10]}
              intensity={0.8}
              castShadow
              shadow-mapSize-width={1024} // Reduced from 2048 for performance
              shadow-mapSize-height={1024} // Reduced from 2048 for performance
            />
            
            {/* Room floor */}
            <mesh 
              rotation={[-Math.PI / 2, 0, 0]} 
              position={[0, 0, 0]} 
              receiveShadow
            >
              <planeGeometry args={[10, 10]} />
              <meshStandardMaterial color="#f0f0f0" />
            </mesh>
            
            {/* Room grid - Only show when isGridVisible is true */}
            {isGridVisible && (
              <Grid 
                args={[10, 10]} 
                position={[0, 0.001, 0]} 
                cellSize={0.5} 
                cellThickness={0.5} 
                cellColor="#e0e0e0" 
                sectionSize={1}
                sectionThickness={1}
                sectionColor="#a0a0a0"
                fadeDistance={10}
                fadeStrength={1}
              />
            )}
            
            {/* Furniture items - memoized to prevent unnecessary rerenders */}
            {useMemo(() => (
              <>
                {roomFurniture.map(item => (
                  <DraggableFurniture
                    key={item.id}
                    item={item}
                    isSelected={selectedFurnitureId === item.id}
                    onSelect={() => selectFurniture(item.id)}
                    materialProps={{
                      material: materialProps?.material || "premium-decor",
                      materialColor: materialProps?.materialColor || "#FFFFFF",
                      finish: materialProps?.finish || "matte",
                      baseConfig: baseConfig
                    }}
                    textureUrl={textureUrl}
                    patternFinishType={patternFinishType}
                    patternDimensions={patternDimensions}
                    doorsOpen={selectedFurnitureId === item.id ? doorsOpen : item.configuration?.doorsOpen}
                    doorConfig={selectedFurnitureId === item.id ? doorConfig : item.configuration?.doorConfig}
                    drawerConfig={selectedFurnitureId === item.id ? drawerConfig : item.configuration?.drawerConfig}
                    onDragStart={handleFurnitureDragStart}
                    onDragEnd={handleFurnitureDragEnd}
                    isAltKeyPressed={isAltKeyPressed}
                    showFasteners={showFasteners}
                  />
                ))}
              </>
            ), [roomFurniture, selectedFurnitureId, doorsOpen, doorConfig, drawerConfig, 
                materialProps, baseConfig, isAltKeyPressed, showFasteners])}
            
            <OrbitControls 
              ref={orbitControlsRef}
              enablePan={true} 
              enableZoom={true}
              enabled={true}
              minPolarAngle={0} 
              maxPolarAngle={Math.PI / 2}
              target={[0, 0, 0]}
              makeDefault // Make this the default controls
              enableDamping={true} // Add damping for smoother camera movements
              dampingFactor={0.1} // Damping factor
              rotateSpeed={0.8} // Reduce rotate speed slightly
            />
            
            {/* Optimize environment map */}
            <Environment 
              preset="apartment" 
              background={false} // Don't render background for performance
            />
            
            {/* Performance monitoring for development */}
            {process.env.NODE_ENV === 'development' && (
              <Stats />
            )}
          </Canvas>
        </Suspense>
      </ErrorBoundary>
      
      {/* Visual indicator for drop target */}
      {isOver && (
        <div className="absolute inset-0 border-2 border-blue-400 border-dashed pointer-events-none" />
      )}
      
      {/* Alt key indicator */}
      {isAltKeyPressed && (
        <div className="absolute top-4 left-4 bg-blue-600 text-white px-3 py-1 rounded-md shadow-md text-sm animate-pulse">
          Camera Rotation Mode
        </div>
      )}
      
      {/* Grid toggle button */}
      <div className="absolute bottom-16 right-2">
        <GridToggleButton />
      </div>
      
      {/* Door toggle button - only show when selected furniture has doors */}
      {selectedFurnitureHasDoors && (
        <div className="absolute bottom-28 right-2">
          <DoorToggleButton 
            isOpen={doorsOpen !== undefined ? doorsOpen : roomFurniture.find(item => item.id === selectedFurnitureId)?.configuration?.doorsOpen || false} 
            onClick={handleToggleDoors} 
          />
        </div>
      )}
      
      {/* Mode tooltip */}
      <div 
        className="absolute top-4 right-4 bg-gray-800 text-white px-3 py-1 rounded-md shadow-md text-xs opacity-70 hover:opacity-100 transition-opacity cursor-help"
        title="Use mouse to drag furniture. Hold Alt to temporarily enable camera rotation while dragging."
      >
        {isDraggingFurniture ? "Dragging Mode" : "Edit Mode"}
        <div className="text-[10px] text-gray-300">Hold Alt for camera rotation</div>
      </div>
      
      {/* Accessibility instructions with Alt key usage hint */}
      <div className="absolute bottom-2 right-2 text-xs text-gray-500 p-2 bg-white bg-opacity-70 rounded">
        <p>Press arrow keys to move selected item</p>
        <p>Press E/R to rotate</p>
        <p>Hold Alt while dragging to adjust camera view</p>
        <p>Hold Ctrl/Cmd to select multiple compartments</p>
      </div>
    </div>
  )
}
