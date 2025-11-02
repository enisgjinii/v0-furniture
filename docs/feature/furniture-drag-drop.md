# Furniture Drag-and-Drop and Customization Implementation Plan

## Overview

This document outlines the implementation plan for advanced furniture manipulation and compartment customization inspired by flatma.com. The implementation will allow users to:

1. Drag and drop furniture pieces (e.g., wardrobes) within a layout
2. Use magnetic snapping for intuitive alignment
3. Select empty spaces to add labeled compartments
4. Customize compartments with options like drawers, shelves, or empty spaces
5. See dynamic 3D view updates based on selections

## Integration with Existing Codebase

Our current implementation includes:
- Basic furniture builder in `components/furniture-builder.tsx`
- 3D model rendering in `components/furniture-model.tsx`
- Enhanced furniture builder with transformation controls in `components/enhanced-furniture-builder.tsx`
- State management for furniture elements

We'll extend these components to support advanced drag-and-drop and customization capabilities.

## Technical Implementation

### 1. Advanced Furniture Manipulation

#### 1.1 Setup Grid Layout System

\`\`\`tsx
// In enhanced-furniture-builder.tsx
// Add grid-based layout system
const GRID_SIZE = 10; // 10cm grid size
const ROOM_WIDTH = 500; // 5m width
const ROOM_DEPTH = 500; // 5m depth

// Create floor grid for positioning
const FloorGrid = () => {
  return (
    <gridHelper 
      args={[ROOM_WIDTH, ROOM_WIDTH / GRID_SIZE, '#444444', '#222222']} 
      position={[0, 0, 0]} 
      rotation={[Math.PI / 2, 0, 0]}
    />
  );
};

// Add state for furniture items in room layout
const [roomFurniture, setRoomFurniture] = useState<RoomFurnitureItem[]>([]);
\`\`\`

#### 1.2 Implement Draggable Furniture Components

\`\`\`tsx
// In enhanced-furniture-builder.tsx

interface RoomFurnitureItem {
  id: string;
  type: string;
  position: [number, number, number];
  rotation: [number, number, number];
  dimensions: Dimensions;
  configuration: FurnitureConfiguration;
}

// Component to render a draggable furniture item
const DraggableFurniture = ({ 
  item, 
  isSelected, 
  onSelect, 
  onDragEnd 
}: {
  item: RoomFurnitureItem;
  isSelected: boolean;
  onSelect: () => void;
  onDragEnd: (position: [number, number, number]) => void;
}) => {
  const [dragPosition, setDragPosition] = useState(item.position);
  const [hovered, setHovered] = useState(false);
  
  // Use react-three-fiber's useDrag hook for dragging
  const bind = useDrag(
    ({ offset: [x, y, z], event }) => {
      // Only allow dragging on the horizontal plane (x and z)
      const newPos: [number, number, number] = [
        x, 
        item.position[1], // Keep y-position constant
        z
      ];
      
      setDragPosition(newPos);
      
      // If drag is done, notify parent
      if (event.type === 'pointerup') {
        // Snap to grid if needed
        const snappedPos = snapPositionToGrid(newPos);
        setDragPosition(snappedPos);
        onDragEnd(snappedPos);
      }
    },
    { filterTaps: true }
  );
  
  return (
    <group 
      position={dragPosition}
      rotation={item.rotation}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      {/* Highlight when selected or hovered */}
      {(isSelected || hovered) && (
        <boxHelper args={[item.dimensions.width, item.dimensions.height, item.dimensions.depth]} color="#ffea00" />
      )}
      
      {/* Render the actual furniture model */}
      <FurnitureModel
        type={item.type}
        dimensions={item.dimensions}
        material={item.configuration.material}
        finish={item.configuration.finish}
        hasDoors={item.configuration.hasDoors}
        shelfCount={item.configuration.shelfCount}
        columnCount={item.configuration.columnCount}
        materialColor={item.configuration.materialColor}
        // Other props from configuration
        {...bind()}
      />
    </group>
  );
};
\`\`\`

#### 1.3 Add Magnetic Snapping Functionality

\`\`\`tsx
// In enhanced-furniture-builder.tsx

// Snap position to grid
const snapPositionToGrid = (position: [number, number, number]): [number, number, number] => {
  const [x, y, z] = position;
  const snappedX = Math.round(x / GRID_SIZE) * GRID_SIZE;
  const snappedZ = Math.round(z / GRID_SIZE) * GRID_SIZE;
  return [snappedX, y, snappedZ];
};

// Magnetic snapping to nearby furniture
const snapToNearbyFurniture = (
  position: [number, number, number], 
  currentItemId: string,
  dimensions: Dimensions
): [number, number, number] => {
  const SNAP_THRESHOLD = 15; // 15cm snap threshold
  let [x, y, z] = position;
  
  // Check each furniture piece for potential snapping
  for (const furniture of roomFurniture) {
    if (furniture.id === currentItemId) continue; // Skip self
    
    // Calculate bounds for both items
    const currentItemBounds = {
      minX: x - dimensions.width / 2,
      maxX: x + dimensions.width / 2,
      minZ: z - dimensions.depth / 2,
      maxZ: z + dimensions.depth / 2
    };
    
    const otherItemBounds = {
      minX: furniture.position[0] - furniture.dimensions.width / 2,
      maxX: furniture.position[0] + furniture.dimensions.width / 2,
      minZ: furniture.position[2] - furniture.dimensions.depth / 2,
      maxZ: furniture.position[2] + furniture.dimensions.depth / 2
    };
    
    // Check for snapping on X-axis (align to left or right edge)
    if (Math.abs(currentItemBounds.minX - otherItemBounds.maxX) < SNAP_THRESHOLD) {
      x = otherItemBounds.maxX + dimensions.width / 2;
    } else if (Math.abs(currentItemBounds.maxX - otherItemBounds.minX) < SNAP_THRESHOLD) {
      x = otherItemBounds.minX - dimensions.width / 2;
    }
    
    // Check for snapping on Z-axis (align to front or back edge)
    if (Math.abs(currentItemBounds.minZ - otherItemBounds.maxZ) < SNAP_THRESHOLD) {
      z = otherItemBounds.maxZ + dimensions.depth / 2;
    } else if (Math.abs(currentItemBounds.maxZ - otherItemBounds.minZ) < SNAP_THRESHOLD) {
      z = otherItemBounds.minZ - dimensions.depth / 2;
    }
  }
  
  return [x, y, z];
};
\`\`\`

#### 1.4 Implement Furniture Repositioning

\`\`\`tsx
// In enhanced-furniture-builder.tsx

// Handle furniture drag end
const handleFurnitureDragEnd = (id: string, position: [number, number, number]) => {
  // First apply grid snapping
  let snappedPosition = snapPositionToGrid(position);
  
  // Then apply magnetic snapping to nearby furniture
  const currentItem = roomFurniture.find(item => item.id === id);
  if (currentItem) {
    snappedPosition = snapToNearbyFurniture(snappedPosition, id, currentItem.dimensions);
  }
  
  // Update the item position in state
  setRoomFurniture(prev => 
    prev.map(item => 
      item.id === id ? { ...item, position: snappedPosition } : item
    )
  );
};

// Add furniture to room
const addFurnitureToRoom = (type: string, configuration: FurnitureConfiguration) => {
  const newItem: RoomFurnitureItem = {
    id: `furniture-${Date.now()}`,
    type,
    position: [0, 0, 0], // Default center position
    rotation: [0, 0, 0],
    dimensions: {
      width: FURNITURE_TYPES[type].width,
      height: FURNITURE_TYPES[type].height,
      depth: FURNITURE_TYPES[type].depth,
    },
    configuration,
  };
  
  setRoomFurniture(prev => [...prev, newItem]);
  setSelectedFurnitureId(newItem.id);
};
\`\`\`

### 2. Compartment Customization

#### 2.1 Add Compartment Selection Handler

\`\`\`tsx
// In furniture-model.tsx

// Add compartment selection handling
export function FurnitureModel({ 
  // existing props
  onCompartmentSelect 
}: FurnitureModelProps) {

  // In the renderBookshelf function:
  const renderBookshelf = () => {
    // Calculate compartment bounds based on columns
    const compartments = [];
    
    // Calculate visible 3D spaces for compartments
    for (let i = 0; i < compartmentCount; i++) {
      const compartmentWidth = compartmentWidths[i];
      const compartmentPosition = compartmentPositions[i];
      
      compartments.push({
        id: `compartment-${i}`,
        position: [compartmentPosition, height / 2, 0],
        width: compartmentWidth,
        height: height - 2 * panelThickness,
        depth: depth - backPanelInset,
      });
    }
    
    return (
      <>
        {/* Existing furniture rendering code */}
        
        {/* Add clickable areas for compartments */}
        {compartments.map((compartment, index) => (
          <group key={compartment.id} position={compartment.position}>
            {/* Invisible hit area for the compartment */}
            <mesh
              visible={false} // Invisible but interactive
              position={[0, 0, 0]}
              onClick={(e) => {
                e.stopPropagation();
                if (onCompartmentSelect) {
                  onCompartmentSelect(index);
                }
              }}
            >
              <boxGeometry args={[compartment.width, compartment.height, compartment.depth]} />
              <meshBasicMaterial transparent opacity={0} />
            </mesh>
            
            {/* Visual indicator when hovering over compartment */}
            {hoveredCompartment === index && (
              <boxHelper 
                args={[compartment.width, compartment.height, compartment.depth]} 
                color="#3399ff" 
              />
            )}
            
            {/* Compartment label */}
            <Html position={[0, 0, compartment.depth / 2]}>
              <div className="bg-white/80 p-1 rounded text-xs">
                Compartment {index + 1}
              </div>
            </Html>
          </group>
        ))}
      </>
    );
  };
}
\`\`\`

#### 2.2 Create Compartment Configuration UI

\`\`\`tsx
// Create a new component: components/furniture-tabs/compartment-tab.tsx

"use client"

import { useState } from "react"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"

export interface CompartmentOption {
  id: string;
  type: "drawer" | "shelf" | "empty";
  shelfCount?: number;
  drawers?: number;
}

interface CompartmentTabProps {
  selectedCompartment: number | null;
  compartmentOptions: CompartmentOption[];
  onUpdateCompartment: (compartmentIndex: number, options: CompartmentOption) => void;
}

export const CompartmentTab = ({
  selectedCompartment,
  compartmentOptions,
  onUpdateCompartment,
}: CompartmentTabProps) => {
  const [open, setOpen] = useState<boolean>(selectedCompartment !== null);
  
  // Keep track of temporary options while editing
  const [tempOptions, setTempOptions] = useState<CompartmentOption>({
    id: "temp",
    type: "empty"
  });
  
  // When selected compartment changes, update the temp options
  useEffect(() => {
    if (selectedCompartment !== null && compartmentOptions[selectedCompartment]) {
      setTempOptions(compartmentOptions[selectedCompartment]);
      setOpen(true);
    } else {
      setOpen(false);
    }
  }, [selectedCompartment, compartmentOptions]);
  
  const handleApply = () => {
    if (selectedCompartment !== null) {
      onUpdateCompartment(selectedCompartment, tempOptions);
      setOpen(false);
    }
  };
  
  if (selectedCompartment === null) {
    return (
      <div className="text-center p-4 text-gray-500">
        Select a compartment in the 3D view to customize it
      </div>
    );
  }
  
  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Customize Compartment {selectedCompartment + 1}</DrawerTitle>
          <DrawerDescription>
            Choose options for this compartment
          </DrawerDescription>
        </DrawerHeader>
        
        <div className="p-4 space-y-4">
          <RadioGroup 
            value={tempOptions.type} 
            onValueChange={(value) => setTempOptions({
              ...tempOptions,
              type: value as "drawer" | "shelf" | "empty"
            })}
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="empty" id="option-empty" />
              <Label htmlFor="option-empty">Empty Space</Label>
            </div>
            
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="shelf" id="option-shelf" />
              <Label htmlFor="option-shelf">Shelves</Label>
            </div>
            
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="drawer" id="option-drawer" />
              <Label htmlFor="option-drawer">Drawers</Label>
            </div>
          </RadioGroup>
          
          <Separator />
          
          {tempOptions.type === "shelf" && (
            <div>
              <Label htmlFor="shelf-count">Number of Shelves</Label>
              <Slider
                id="shelf-count"
                min={1}
                max={5}
                step={1}
                value={[tempOptions.shelfCount || 1]}
                onValueChange={([value]) => setTempOptions({
                  ...tempOptions,
                  shelfCount: value
                })}
              />
              <div className="text-right text-sm">{tempOptions.shelfCount || 1}</div>
            </div>
          )}
          
          {tempOptions.type === "drawer" && (
            <div>
              <Label htmlFor="drawer-count">Number of Drawers</Label>
              <Slider
                id="drawer-count"
                min={1}
                max={3}
                step={1}
                value={[tempOptions.drawers || 1]}
                onValueChange={([value]) => setTempOptions({
                  ...tempOptions,
                  drawers: value
                })}
              />
              <div className="text-right text-sm">{tempOptions.drawers || 1}</div>
            </div>
          )}
        </div>
        
        <DrawerFooter>
          <Button onClick={handleApply}>Apply Changes</Button>
          <DrawerClose asChild>
            <Button variant="outline">Cancel</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};
\`\`\`

#### 2.3 Implement Compartment Rendering

\`\`\`tsx
// In furniture-model.tsx - add compartment content rendering

// Add to renderBookshelf to render compartment contents
const renderCompartmentContents = (compartmentIndex: number) => {
  const option = compartmentOptions[compartmentIndex];
  if (!option) return null;
  
  const compartmentWidth = compartmentWidths[compartmentIndex];
  const compartmentPosition = compartmentPositions[compartmentIndex];
  const compartmentHeight = height - 2 * panelThickness;
  
  switch (option.type) {
    case "shelf":
      // Render adjustable shelves
      const shelfCount = option.shelfCount || 1;
      const shelfSpacing = compartmentHeight / (shelfCount + 1);
      
      return Array.from({ length: shelfCount }).map((_, idx) => (
        <RoundedBox
          key={`compartment-${compartmentIndex}-shelf-${idx}`}
          args={[compartmentWidth - 0.01, panelThickness, shelfDepth]}
          radius={edgeRadius}
          position={[
            compartmentPosition, 
            panelThickness + (idx + 1) * shelfSpacing - height / 2, 
            backPanelInset / 2
          ]}
          smoothness={4}
        >
          <meshStandardMaterial {...materialProps} />
        </RoundedBox>
      ));
      
    case "drawer":
      // Render drawers
      const drawerCount = option.drawers || 1;
      const drawerHeight = compartmentHeight / drawerCount;
      const drawerDepth = shelfDepth;
      
      return Array.from({ length: drawerCount }).map((_, idx) => {
        const drawerY = -height / 2 + panelThickness + drawerHeight / 2 + idx * drawerHeight;
        
        return (
          <group key={`compartment-${compartmentIndex}-drawer-${idx}`}>
            {/* Drawer front */}
            <RoundedBox
              args={[compartmentWidth - 0.01, drawerHeight - 0.01, 0.02]}
              radius={edgeRadius}
              position={[compartmentPosition, drawerY, depth / 2 - 0.01]}
              smoothness={4}
            >
              <meshStandardMaterial {...materialProps} />
            </RoundedBox>
            
            {/* Drawer handle */}
            <Box
              args={[0.1, 0.02, 0.01]}
              position={[compartmentPosition, drawerY, depth / 2 + 0.005]}
            >
              <meshStandardMaterial color="#888888" metalness={0.8} roughness={0.2} />
            </Box>
          </group>
        );
      });
      
    case "empty":
    default:
      return null;
  }
};

// Then call this in the compartment rendering section
{compartments.map((compartment, index) => (
  <group key={compartment.id} position={compartment.position}>
    {/* Existing compartment code */}
    
    {/* Render the compartment contents */}
    {renderCompartmentContents(index)}
  </group>
))}
\`\`\`

#### 2.4 Update FurnitureBuilder for Compartment Integration

\`\`\`tsx
// In furniture-builder.tsx - integrate compartment customization

// Add state for compartment options
const [compartmentOptions, setCompartmentOptions] = useState<CompartmentOption[]>([]);
const [selectedCompartment, setSelectedCompartment] = useState<number | null>(null);

// Initialize default compartment options when column count changes
useEffect(() => {
  // Each time compartment count changes, initialize with empty spaces
  const compartmentCount = columnCount + 1;
  setCompartmentOptions(Array.from({ length: compartmentCount }).map((_, idx) => ({
    id: `compartment-${idx}`,
    type: "empty"
  })));
}, [columnCount]);

// Handle compartment selection in the 3D view
const handleCompartmentSelect = (compartmentIndex: number) => {
  setSelectedCompartment(compartmentIndex);
};

// Update compartment options
const handleUpdateCompartment = (compartmentIndex: number, options: CompartmentOption) => {
  setCompartmentOptions(prev => {
    const updated = [...prev];
    updated[compartmentIndex] = {
      ...options,
      id: `compartment-${compartmentIndex}`
    };
    return updated;
  });
  setSelectedCompartment(null);
};

// Pass to FurnitureModel component
<FurnitureModel
  // existing props
  onCompartmentSelect={handleCompartmentSelect}
  compartmentOptions={compartmentOptions}
/>

// Add the CompartmentTab to your tab UI
<TabsContent value="compartments">
  <CompartmentTab
    selectedCompartment={selectedCompartment}
    compartmentOptions={compartmentOptions}
    onUpdateCompartment={handleUpdateCompartment}
  />
</TabsContent>
\`\`\`

### 3. Room Configuration Options

#### 3.1 Add Room Layout Interface

\`\`\`tsx
// Create a new component: components/room-layout.tsx

"use client"
import { useState } from "react"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, Grid, Environment } from "@react-three/drei"
import { Button } from "@/components/ui/button"
import { Plus, Trash2 } from "lucide-react"

import type { RoomFurnitureItem } from "@/types/furniture-types"

interface RoomLayoutProps {
  furniture: RoomFurnitureItem[];
  onAddFurniture: () => void;
  onSelectFurniture: (id: string) => void;
  onMoveFurniture: (id: string, position: [number, number, number]) => void;
  onRemoveFurniture: (id: string) => void;
  selectedFurnitureId: string | null;
}

export function RoomLayout({
  furniture,
  onAddFurniture,
  onSelectFurniture,
  onMoveFurniture,
  onRemoveFurniture,
  selectedFurnitureId
}: RoomLayoutProps) {
  return (
    <div className="relative w-full h-[calc(100vh-200px)] bg-gray-100 rounded-lg overflow-hidden">
      <Canvas shadows camera={{ position: [0, 300, 400], fov: 50 }}>
        <ambientLight intensity={0.6} />
        <directionalLight
          position={[10, 10, 10]}
          intensity={0.8}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
        />
        
        {/* Room floor */}
        <FloorGrid />
        
        {/* Room walls */}
        <RoomWalls />
        
        {/* Furniture items */}
        {furniture.map(item => (
          <DraggableFurniture
            key={item.id}
            item={item}
            isSelected={selectedFurnitureId === item.id}
            onSelect={() => onSelectFurniture(item.id)}
            onDragEnd={(pos) => onMoveFurniture(item.id, pos)}
          />
        ))}
        
        <OrbitControls 
          enablePan={true} 
          enableZoom={true} 
          minPolarAngle={0} 
          maxPolarAngle={Math.PI / 2}
        />
        <Environment preset="apartment" />
      </Canvas>
      
      {/* UI controls on top of the Canvas */}
      <div className="absolute top-4 right-4 flex flex-col gap-2">
        <Button onClick={onAddFurniture} size="sm">
          <Plus className="w-4 h-4 mr-1" /> Add Furniture
        </Button>
        
        {selectedFurnitureId && (
          <Button 
            variant="destructive" 
            size="sm"
            onClick={() => onRemoveFurniture(selectedFurnitureId)}
          >
            <Trash2 className="w-4 h-4 mr-1" /> Remove
          </Button>
        )}
      </div>
    </div>
  );
}
\`\`\`

#### 3.2 Integrate Room Layout with Furniture Builder

\`\`\`tsx
// In furniture-builder.tsx - add room layout integration

// Add room layout state
const [isRoomLayoutMode, setIsRoomLayoutMode] = useState(false);

// Toggle between furniture builder and room layout
const toggleRoomLayoutMode = () => {
  setIsRoomLayoutMode(!isRoomLayoutMode);
};

// Add to the UI
<div className="flex justify-end mb-4">
  <Button 
    variant={isRoomLayoutMode ? "default" : "outline"} 
    onClick={toggleRoomLayoutMode}
  >
    {isRoomLayoutMode ? "Edit Furniture" : "Room Layout"}
  </Button>
</div>

{isRoomLayoutMode ? (
  <RoomLayout
    furniture={roomFurniture}
    onAddFurniture={() => {
      // Show furniture selector or add current furniture
      const currentConfig = {
        material: materialCategory,
        materialOption,
        finish,
        hasDoors,
        shelfCount,
        columnCount,
        compartmentDoors,
        /* other configuration options */
      };
      
      addFurnitureToRoom(furnitureType, currentConfig);
    }}
    onSelectFurniture={setSelectedFurnitureId}
    onMoveFurniture={handleFurnitureDragEnd}
    onRemoveFurniture={(id) => {
      setRoomFurniture(prev => prev.filter(item => item.id !== id));
      if (selectedFurnitureId === id) {
        setSelectedFurnitureId(null);
      }
    }}
    selectedFurnitureId={selectedFurnitureId}
  />
) : (
  // Regular furniture builder UI
  <div className="grid grid-cols-4 gap-6">
    {/* Left sidebar with controls */}
    <div className="col-span-1">
      {/* Existing controls */}
    </div>
    
    {/* 3D view */}
    <div className="col-span-3">
      {/* Existing 3D view */}
    </div>
  </div>
)}
\`\`\`

## UI Implementation

### 1. UI for Furniture Library

\`\`\`tsx
// Create a new component: components/furniture-library.tsx

"use client"
import { useState } from "react"
import Image from "next/image"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { FURNITURE_TYPES } from "@/constants/furniture-constants"

interface FurnitureLibraryProps {
  onSelectFurniture: (type: string) => void;
}

export function FurnitureLibrary({ onSelectFurniture }: FurnitureLibraryProps) {
  const [open, setOpen] = useState(false);
  
  return (
    <>
      <Button onClick={() => setOpen(true)} className="w-full">
        Add from Library
      </Button>
      
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Furniture Library</DialogTitle>
          </DialogHeader>
          
          <ScrollArea className="h-[500px] p-4">
            <div className="grid grid-cols-3 gap-4">
              {Object.entries(FURNITURE_TYPES).map(([type, details]) => (
                <Card 
                  key={type} 
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => {
                    onSelectFurniture(type);
                    setOpen(false);
                  }}
                >
                  <CardContent className="p-4">
                    <div className="aspect-square bg-gray-100 rounded flex items-center justify-center mb-2">
                      {details.icon && <details.icon className="w-12 h-12 text-gray-500" />}
                    </div>
                    <h3 className="font-medium">{details.name}</h3>
                    <p className="text-sm text-gray-500">
                      {details.width}x{details.height}x{details.depth} cm
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  );
}
\`\`\`

### 2. Visual Indicators for Drag and Drop

\`\`\`tsx
// In components/furniture-model.tsx

// Add visual indicators for dragging
const [isDragging, setIsDragging] = useState(false);

// Update useDrag binding
const bind = useDrag(
  ({ movement: [x, y, z], dragging }) => {
    setIsDragging(dragging);
    // Rest of the drag handling
  },
  { filterTaps: true }
);

// Add visual indicators when dragging
{isDragging && (
  <>
    {/* Shadow projection on the floor */}
    <mesh
      position={[0, -height / 2, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    >
      <planeGeometry args={[width + 0.1, depth + 0.1]} />
      <shadowMaterial opacity={0.2} />
    </mesh>
    
    {/* Help lines for alignment */}
    <gridHelper 
      args={[width + 0.2, 2, "#ffea00", "#ffea00"]} 
      position={[0, -height / 2 + 0.01, 0]}
    />
  </>
)}
\`\`\`

## Testing Plan

1. **Drag and Drop Testing**
   - Test dragging furniture in the room layout
   - Verify magnetic snapping to other furniture
   - Verify grid snapping works correctly
   - Test furniture selection and highlighting

2. **Compartment Customization Testing**
   - Test selecting compartments in the 3D view
   - Verify compartment options UI works correctly
   - Test adding shelves and drawers to compartments
   - Verify 3D view updates correctly with compartment changes

3. **Room Layout Testing**
   - Test adding multiple furniture items
   - Test different room arrangements
   - Verify furniture interactions (selection, movement, removal)
   - Test the UI toggle between furniture edit and room layout modes

4. **Performance Testing**
   - Test with multiple furniture pieces in a room
   - Measure FPS during drag operations
   - Optimize if performance issues are detected

5. **Cross-Browser Testing**
   - Test in Chrome, Firefox, Safari, and Edge
   - Verify touch interactions work on mobile devices

## Implementation Timeline

1. **Week 1: Basic Drag and Drop Framework**
   - Implement basic draggable furniture
   - Add magnetic snapping functionality
   - Create room layout grid system

2. **Week 2: Compartment Customization**
   - Implement compartment selection
   - Create compartment options UI
   - Add compartment content rendering (shelves, drawers)

3. **Week 3: Room Layout and Polish**
   - Implement room layout mode
   - Build furniture library interface
   - Add visual indicators and guides
   - Optimize performance and fix issues

## Dependencies

- React Three Fiber and drei for 3D interactions
- Existing furniture model components
- Enhanced builder component for transformation controls
- UI components for configuration panels

## Conclusion

This implementation plan outlines how to add advanced furniture manipulation and compartment customization to our existing furniture builder. By integrating these features, we'll provide users with a more intuitive and powerful interface for designing furniture layouts, inspired by flatma.com. The implementation focuses on maintaining compatibility with our existing codebase while adding significant new functionality.
