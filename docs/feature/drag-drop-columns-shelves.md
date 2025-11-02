# Drag-and-Drop Columns and Shelves Implementation Plan

## Overview

This document outlines the implementation plan for adding drag-and-drop functionality for columns and shelves within the 3D furniture layout, as specified in the high-priority feature list inspired by tosize.be. This feature will allow users to:

1. Vertically drag shelves to reposition them within the furniture
2. Drag columns to adjust their horizontal positioning
3. Remove components via panel/button clicks
4. See intuitive visual indicators for draggable components

## Integration with Existing Codebase

Our current implementation already includes:
- Basic shelf and column creation via sliders in `components/furniture-tabs/structure-tab.tsx`
- 3D model rendering in `components/furniture-model.tsx`
- State management for shelf and column counts in `components/furniture-builder.tsx`
- Transformation controls in `components/enhanced-furniture-builder.tsx`

We'll leverage these existing components and add drag-and-drop functionality without introducing extraneous features.

## Technical Implementation

### 1. Component References & Event Handling

#### 1.1 Create References for Shelf and Column Components

\`\`\`tsx
// In furniture-model.tsx
const shelfRefs = useRef<(THREE.Group | null)[]>([]);
const columnRefs = useRef<(THREE.Group | null)[]>([]);

// Initialize refs in useEffect
useEffect(() => {
  shelfRefs.current = shelfRefs.current.slice(0, shelfCount);
  while (shelfRefs.current.length < shelfCount) {
    shelfRefs.current.push(null);
  }
  
  columnRefs.current = columnRefs.current.slice(0, columnCount);
  while (columnRefs.current.length < columnCount) {
    columnRefs.current.push(null);
  }
}, [shelfCount, columnCount]);
\`\`\`

#### 1.2 Implement Draggable Components in Three.js

We'll use React Three Fiber's `useDrag` hook to add drag functionality:

\`\`\`tsx
import { useDrag } from '@react-three/drei';

// For shelves - apply vertical-only dragging
{shelfPositions.map((pos, index) => (
  <group 
    key={`shelf-${index}`}
    ref={el => shelfRefs.current[index] = el}
  >
    <DraggableShelf 
      position={[0, pos, backPanelInset / 2]}
      dimensions={[internalWidth, sideThickness, shelfDepth]}
      materialProps={materialProps}
      onDrag={handleShelfDrag}
      index={index}
      minHeight={panelThickness}
      maxHeight={height - panelThickness}
    />
  </group>
))}

// For columns - apply horizontal-only dragging
{columnDividerPositions.map((xPos, index) => (
  <group
    key={`divider-${index}`}
    ref={el => columnRefs.current[index] = el}
  >
    <DraggableColumn
      position={[xPos, height / 2, backPanelInset / 2]}
      dimensions={[sideThickness, backPanelHeight - 2 * sideThickness, shelfDepth]}
      materialProps={materialProps}
      onDrag={handleColumnDrag}
      index={index}
      minX={-width / 2 + panelThickness}
      maxX={width / 2 - panelThickness}
    />
  </group>
))}
\`\`\`

### 2. Draggable Component Implementation

#### 2.1 DraggableShelf Component

\`\`\`tsx
function DraggableShelf({ 
  position, 
  dimensions, 
  materialProps, 
  onDrag, 
  index,
  minHeight,
  maxHeight 
}) {
  const [dragPos, setDragPos] = useState([position[0], position[1], position[2]]);
  const [hovered, setHovered] = useState(false);
  
  // Create a drag binding that only allows vertical movement
  const bind = useDrag(
    ({ offset: [x, y, z] }) => {
      // Constrain to vertical movement only
      const newY = Math.max(minHeight, Math.min(maxHeight, y));
      setDragPos([position[0], newY, position[2]]);
      onDrag(index, newY);
    },
    { filterTaps: true }
  );

  return (
    <group position={dragPos}>
      <RoundedBox
        args={[dimensions[0], dimensions[1], dimensions[2]]}
        radius={0.005}
        smoothness={4}
        {...bind()}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <meshStandardMaterial 
          {...materialProps} 
          color={hovered ? "#ffea00" : materialProps.color} 
        />
      </RoundedBox>
      
      {/* Visual indicator for draggable component */}
      {hovered && (
        <group position={[0, dimensions[1] / 2 + 0.015, dimensions[2] / 2]}>
          <sprite scale={[0.04, 0.04, 0.04]}>
            <spriteMaterial attach="material">
              <meshBasicMaterial color="#ffea00" />
              {/* Icon for drag handle */}
            </spriteMaterial>
          </sprite>
        </group>
      )}
    </group>
  );
}
\`\`\`

#### 2.2 DraggableColumn Component

\`\`\`tsx
function DraggableColumn({
  position,
  dimensions,
  materialProps,
  onDrag,
  index,
  minX,
  maxX
}) {
  const [dragPos, setDragPos] = useState([position[0], position[1], position[2]]);
  const [hovered, setHovered] = useState(false);
  
  // Create a drag binding that only allows horizontal movement
  const bind = useDrag(
    ({ offset: [x, y, z] }) => {
      // Constrain to horizontal movement only
      const newX = Math.max(minX, Math.min(maxX, x));
      setDragPos([newX, position[1], position[2]]);
      onDrag(index, newX);
    },
    { filterTaps: true }
  );

  return (
    <group position={dragPos}>
      <RoundedBox
        args={[dimensions[0], dimensions[1], dimensions[2]]}
        radius={0.005}
        smoothness={4}
        {...bind()}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <meshStandardMaterial 
          {...materialProps} 
          color={hovered ? "#ffea00" : materialProps.color} 
        />
      </RoundedBox>
      
      {/* Visual indicator for draggable component */}
      {hovered && (
        <group position={[dimensions[0] / 2 + 0.015, 0, dimensions[2] / 2]}>
          <sprite scale={[0.04, 0.04, 0.04]}>
            <spriteMaterial attach="material">
              <meshBasicMaterial color="#ffea00" />
              {/* Icon for drag handle */}
            </spriteMaterial>
          </sprite>
        </group>
      )}
    </group>
  );
}
\`\`\`

### 3. State Management & Handlers

#### 3.1 Update FurnitureBuilder Component

\`\`\`tsx
// In furniture-builder.tsx
// Add state for shelf and column positions
const [shelfPositions, setShelfPositions] = useState<number[]>([]);
const [columnPositions, setColumnPositions] = useState<number[]>([]);

// Calculate initial positions when counts change
useEffect(() => {
  // Calculate shelf positions
  if (shelfCount > 0) {
    const positions = [];
    const shelfSpacing = (dimensions.height - 2 * 0.018) / (shelfCount + 1);
    for (let i = 1; i <= shelfCount; i++) {
      positions.push(i * shelfSpacing);
    }
    setShelfPositions(positions);
  } else {
    setShelfPositions([]);
  }
  
  // Calculate column positions
  if (columnCount > 0) {
    const positions = [];
    const dividerSpacing = dimensions.width / (columnCount + 1);
    for (let i = 1; i <= columnCount; i++) {
      positions.push(-dimensions.width / 2 + i * dividerSpacing);
    }
    setColumnPositions(positions);
  } else {
    setColumnPositions([]);
  }
}, [shelfCount, columnCount, dimensions.width, dimensions.height]);

// Handle shelf drag events
const handleShelfDrag = (index: number, newPosition: number) => {
  setShelfPositions(prev => {
    const updated = [...prev];
    updated[index] = newPosition;
    return updated;
  });
};

// Handle column drag events
const handleColumnDrag = (index: number, newPosition: number) => {
  setColumnPositions(prev => {
    const updated = [...prev];
    updated[index] = newPosition;
    return updated;
  });
};

// Pass these handlers and positions to the FurnitureModel component
<FurnitureModel
  // existing props
  shelfPositions={shelfPositions}
  columnPositions={columnPositions}
  onShelfDrag={handleShelfDrag}
  onColumnDrag={handleColumnDrag}
/>
\`\`\`

#### 3.2 Update FurnitureModel Props and Implementation

\`\`\`tsx
// In types/furniture-types.ts
export interface FurnitureModelProps {
  // existing props
  shelfPositions?: number[];
  columnPositions?: number[];
  onShelfDrag?: (index: number, newPosition: number) => void;
  onColumnDrag?: (index: number, newPosition: number) => void;
}

// In furniture-model.tsx
// Update renderBookshelf function to use custom positions
const renderBookshelf = () => {
  // Use provided positions or calculate defaults if not provided
  const shelfPositions = props.shelfPositions || [];
  const columnDividerPositions = props.columnPositions || [];
  
  // Rest of the existing code
  // ...
}
\`\`\`

### 4. Component Removal Functionality

#### 4.1 Add Removal UI Elements

\`\`\`tsx
// In furniture-model.tsx - add remove buttons to draggable components

// For shelves
{hovered && (
  <group position={[dimensions[0] / 2 + 0.03, 0, dimensions[2] / 2]}>
    <sprite scale={[0.04, 0.04, 0.04]} onClick={() => onRemove(index)}>
      <spriteMaterial>
        <meshBasicMaterial color="#ff3333" />
        {/* Remove icon */}
      </spriteMaterial>
    </sprite>
  </group>
)}

// In furniture-builder.tsx - add removal handlers
const handleRemoveShelf = (index: number) => {
  // Remove the shelf at the given index
  setShelfPositions(prev => prev.filter((_, i) => i !== index));
  setShelfCount(prev => prev - 1);
};

const handleRemoveColumn = (index: number) => {
  // Remove the column at the given index
  setColumnPositions(prev => prev.filter((_, i) => i !== index));
  setColumnCount(prev => prev - 1);
};
\`\`\`

#### 4.2 Add Removal via Panel Controls

\`\`\`tsx
// In structure-tab.tsx - add remove buttons for each shelf/column
<div className="flex justify-between items-center mb-2">
  <Label htmlFor="shelf-count">Shelves</Label>
  <div className="flex items-center gap-2">
    <span className="text-sm text-gray-500">{shelfCount}</span>
    {shelfCount > 0 && (
      <Button 
        variant="ghost" 
        size="sm" 
        className="h-6 w-6 p-0" 
        onClick={() => setShelfCount(shelfCount - 1)}
      >
        <Minus className="h-3 w-3" />
      </Button>
    )}
    <Button 
      variant="ghost" 
      size="sm" 
      className="h-6 w-6 p-0" 
      onClick={() => setShelfCount(shelfCount + 1)}
    >
      <Plus className="h-3 w-3" />
    </Button>
  </div>
</div>
\`\`\`

### 5. Snap-to-Grid Functionality

\`\`\`tsx
// In furniture-model.tsx
// Add snapping to logical grid positions

const snapToGrid = (position: number, min: number, max: number, count: number): number => {
  // Calculate evenly spaced grid positions
  const gridPositions = [];
  const spacing = (max - min) / (count + 1);
  
  for (let i = 0; i <= count + 1; i++) {
    gridPositions.push(min + i * spacing);
  }
  
  // Find closest grid position
  let closestPos = gridPositions[0];
  let minDist = Math.abs(position - closestPos);
  
  for (let i = 1; i < gridPositions.length; i++) {
    const dist = Math.abs(position - gridPositions[i]);
    if (dist < minDist) {
      minDist = dist;
      closestPos = gridPositions[i];
    }
  }
  
  // If close enough to grid position, snap to it
  const snapThreshold = 0.02; // 2cm in model units
  return minDist < snapThreshold ? closestPos : position;
};

// Apply in drag handlers with a threshold
const bind = useDrag(
  ({ offset: [x, y, z], dragging }) => {
    // Regular dragging updates position
    const newY = Math.max(minHeight, Math.min(maxHeight, y));
    
    // On drag end, snap to nearest grid position
    if (!dragging) {
      const snappedY = snapToGrid(newY, minHeight, maxHeight, shelfCount);
      setDragPos([position[0], snappedY, position[2]]);
      onDrag(index, snappedY);
    } else {
      setDragPos([position[0], newY, position[2]]);
      onDrag(index, newY);
    }
  },
  { filterTaps: true }
);
\`\`\`

### 6. Visual Indicators and Feedback

#### 6.1 Hover States

\`\`\`tsx
// Already implemented in the DraggableShelf and DraggableColumn components
// - Color change on hover
// - Visual drag handles
\`\`\`

#### 6.2 Add Placement Guides

\`\`\`tsx
// In furniture-model.tsx - add visual guides during dragging

// For shelves - show horizontal guide line
{isDragging && (
  <line
    start={[-width / 2, dragPos[1], 0]}
    end={[width / 2, dragPos[1], 0]}
    color="#ffea00"
    lineWidth={1}
  />
)}

// For columns - show vertical guide line
{isDragging && (
  <line
    start={[dragPos[0], 0, 0]}
    end={[dragPos[0], height, 0]}
    color="#ffea00"
    lineWidth={1}
  />
)}
\`\`\`

#### 6.3 Add Collision Prevention

\`\`\`tsx
// In furniture-builder.tsx

// Function to check if new position would cause overlapping
const checkShelfCollision = (index: number, newPosition: number): boolean => {
  const minDistance = 0.02; // Minimum 2cm between shelves
  
  for (let i = 0; i < shelfPositions.length; i++) {
    if (i !== index && Math.abs(shelfPositions[i] - newPosition) < minDistance) {
      return true;
    }
  }
  
  return false;
};

// Update handleShelfDrag to use collision detection
const handleShelfDrag = (index: number, newPosition: number) => {
  if (!checkShelfCollision(index, newPosition)) {
    setShelfPositions(prev => {
      const updated = [...prev];
      updated[index] = newPosition;
      return updated;
    });
  }
};

// Similar implementation for columns
\`\`\`

## UI Implementation

### 1. Enhanced UI Controls

\`\`\`tsx
// In structure-tab.tsx

// Add tooltip information about drag functionality
<div className="text-xs text-gray-500 mt-1">
  <InfoIcon className="inline h-3 w-3 mr-1" />
  Drag shelves and columns directly in the 3D view to reposition them
</div>

// Add UI indication of current shelf positions
<div className="relative h-32 w-full bg-gray-100 rounded my-2">
  {shelfPositions.map((pos, idx) => {
    // Normalize position to our UI height
    const normalizedPos = (pos / dimensions.height) * 128;
    return (
      <div 
        key={idx}
        className="absolute w-full h-1 bg-blue-400"
        style={{ top: `${normalizedPos}px` }}
      />
    );
  })}
</div>
\`\`\`

### 2. Context Menu for Component Options

\`\`\`tsx
// In furniture-model.tsx

// Add context menu for right-click on shelves/columns
const [contextMenuPosition, setContextMenuPosition] = useState<[number, number] | null>(null);
const [selectedComponent, setSelectedComponent] = useState<{type: 'shelf' | 'column', index: number} | null>(null);

// In draggable component
<RoundedBox
  // ...existing props
  onContextMenu={(e) => {
    e.preventDefault();
    setContextMenuPosition([e.clientX, e.clientY]);
    setSelectedComponent({ type: 'shelf', index: index });
  }}
/>

// Context menu component
{contextMenuPosition && selectedComponent && (
  <div 
    className="absolute bg-white shadow-md rounded-md p-2 z-50"
    style={{ 
      left: contextMenuPosition[0], 
      top: contextMenuPosition[1],
      position: 'fixed'
    }}
  >
    <button 
      className="w-full text-left px-2 py-1 hover:bg-gray-100 text-sm"
      onClick={() => {
        if (selectedComponent.type === 'shelf') {
          handleRemoveShelf(selectedComponent.index);
        } else {
          handleRemoveColumn(selectedComponent.index);
        }
        setContextMenuPosition(null);
        setSelectedComponent(null);
      }}
    >
      Remove {selectedComponent.type}
    </button>
    {/* Additional options as needed */}
  </div>
)}
\`\`\`

## Testing Plan

1. **User Interaction Testing**
   - Test direct dragging of shelves vertically
   - Test direct dragging of columns horizontally
   - Verify constraints (can't drag outside furniture bounds)
   - Verify visual feedback during dragging

2. **Component Removal Testing**
   - Test removal via 3D view buttons
   - Test removal via sidebar controls
   - Verify state updates properly after removal

3. **Snap-to-Grid Testing**
   - Verify shelves snap to logical positions when close
   - Test various furniture dimensions to ensure grid scaling works

4. **Cross-Browser Testing**
   - Test in Chrome, Firefox, Safari, and Edge
   - Verify touch interactions work on mobile devices

5. **Performance Testing**
   - Measure FPS during drag operations
   - Optimize if performance issues are detected

## Implementation Timeline

1. **Week 1: Core Drag Functionality**
   - Set up component references
   - Implement basic dragging in Three.js 
   - Add state management for component positions

2. **Week 2: Visual Indicators and Removal**
   - Add visual indicators for draggable components
   - Implement component removal functionality
   - Add snap-to-grid functionality

3. **Week 3: UI Enhancements and Testing**
   - Enhance UI controls
   - Add context menu functionality
   - Conduct testing and fix issues
   - Optimize performance

## Dependencies

- React Three Fiber and drei for 3D interactions
- Existing furniture model components
- State management from furniture builder components

## Conclusion

The drag-and-drop functionality for columns and shelves will significantly enhance the user experience by providing intuitive direct manipulation of furniture components. By integrating tightly with our existing codebase, we'll maintain a consistent user experience while adding powerful new capabilities. This implementation focuses on the highest priority features without introducing scope creep.
