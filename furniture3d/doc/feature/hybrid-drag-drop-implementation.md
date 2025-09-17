# Hybrid Drag-and-Drop Implementation Plan

## Overview

This document outlines our hybrid implementation approach for the furniture builder's drag-and-drop functionality, combining the strengths of our existing implementation plan with the alternative approach's specialized libraries and state management solutions.

Our hybrid approach aims to:

1. Maintain tight integration with our existing codebase
2. Introduce specialized libraries where they provide clear benefits
3. Improve state management for complex interactions
4. Ensure optimal performance for 3D manipulation
5. Provide an intuitive user experience for furniture customization

## Technology Stack

### Core Technologies (Existing)
- Next.js for application framework
- Three.js via @react-three/fiber for 3D rendering
- @react-three/drei for 3D utilities and controls
- Tailwind CSS for styling

### Additional Technologies (New)
- Zustand for targeted state management of complex features
- react-dnd for 2D UI drag-and-drop interactions (furniture library, compartment selector)

## Implementation Strategy

We'll implement the features in phases, starting with our original approach and selectively introducing new technologies where they provide clear benefits:

### Phase 1: Core 3D Drag-and-Drop Implementation

#### 1.1 Shelf and Column Dragging (Three.js Based)

We'll implement this as planned in our original approach:

\`\`\`tsx
// Maintain our original implementation using @react-three/drei's useDrag
import { useDrag } from '@react-three/drei';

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
            </spriteMaterial>
          </sprite>
        </group>
      )}
    </group>
  );
}
\`\`\`

#### 1.2 Enhanced State Management with Zustand

For furniture configuration state that needs to be accessed across multiple components, we'll introduce Zustand:

\`\`\`tsx
// store/furniture-store.ts
import create from 'zustand';

export interface ShelfPosition {
  index: number;
  position: number;
}

interface FurnitureState {
  // Shelf and column positions
  shelfPositions: ShelfPosition[];
  columnPositions: ShelfPosition[];
  
  // Actions
  updateShelfPosition: (index: number, position: number) => void;
  updateColumnPosition: (index: number, position: number) => void;
  removeShelf: (index: number) => void;
  removeColumn: (index: number) => void;
  setShelfCount: (count: number) => void;
  setColumnCount: (count: number) => void;
}

export const useFurnitureStore = create<FurnitureState>((set) => ({
  shelfPositions: [],
  columnPositions: [],
  
  updateShelfPosition: (index, position) => 
    set((state) => {
      const updated = [...state.shelfPositions];
      const existingIndex = updated.findIndex(item => item.index === index);
      
      if (existingIndex >= 0) {
        updated[existingIndex].position = position;
      } else {
        updated.push({ index, position });
      }
      
      return { shelfPositions: updated };
    }),
    
  updateColumnPosition: (index, position) => 
    set((state) => {
      const updated = [...state.columnPositions];
      const existingIndex = updated.findIndex(item => item.index === index);
      
      if (existingIndex >= 0) {
        updated[existingIndex].position = position;
      } else {
        updated.push({ index, position });
      }
      
      return { columnPositions: updated };
    }),
    
  removeShelf: (index) =>
    set((state) => ({
      shelfPositions: state.shelfPositions.filter(item => item.index !== index)
    })),
    
  removeColumn: (index) =>
    set((state) => ({
      columnPositions: state.columnPositions.filter(item => item.index !== index)
    })),
    
  setShelfCount: (count) =>
    set((state) => {
      // Recalculate shelf positions based on count
      let positions: ShelfPosition[] = [];
      // ... calculate positions logic ...
      return { shelfPositions: positions };
    }),
    
  setColumnCount: (count) =>
    set((state) => {
      // Recalculate column positions based on count
      let positions: ShelfPosition[] = [];
      // ... calculate positions logic ...
      return { columnPositions: positions };
    }),
}));
\`\`\`

#### 1.3 Integrating Zustand with Furniture Components

\`\`\`tsx
// Update DraggableShelf to use Zustand for state management
function DraggableShelf({ 
  index,
  minHeight,
  maxHeight,
  dimensions,
  materialProps
}) {
  const position = useFurnitureStore(
    state => state.shelfPositions.find(p => p.index === index)?.position || 0
  );
  const updatePosition = useFurnitureStore(state => state.updateShelfPosition);
  
  // Rest of the implementation remains the same, but uses Zustand for state
  const bind = useDrag(
    ({ offset: [x, y, z] }) => {
      const newY = Math.max(minHeight, Math.min(maxHeight, y));
      updatePosition(index, newY);
    },
    { filterTaps: true }
  );
  
  // ...rest of component
}
\`\`\`

### Phase 2: Furniture Library and Room Layout

#### 2.1 Furniture Library with react-dnd

For the 2D furniture library interface, we'll use react-dnd to enable drag-and-drop from the library into the 3D scene:

\`\`\`tsx
// components/furniture-library.tsx
import { useDrag } from 'react-dnd';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { FURNITURE_TYPES } from '@/constants/furniture-constants';

const FurnitureItem = ({ type, details, onSelectFurniture }) => {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'furniture-item',
    item: { type },
    end: (item, monitor) => {
      const didDrop = monitor.didDrop();
      if (didDrop) {
        onSelectFurniture(type);
      }
    },
    collect: (monitor) => ({
      isDragging: !!monitor.isDragging(),
    }),
  }));

  return (
    <div 
      ref={drag}
      className={`cursor-pointer p-4 border rounded-lg ${
        isDragging ? 'opacity-50' : 'opacity-100'
      }`}
      onClick={() => onSelectFurniture(type)}
    >
      <div className="aspect-square bg-gray-100 rounded flex items-center justify-center mb-2">
        {details.icon && <details.icon className="w-12 h-12 text-gray-500" />}
      </div>
      <h3 className="font-medium">{details.name}</h3>
      <p className="text-sm text-gray-500">
        {details.width}x{details.height}x{details.depth} cm
      </p>
    </div>
  );
};

export function FurnitureLibrary({ onSelectFurniture }) {
  return (
    <DndProvider backend={HTML5Backend}>
      <div className="grid grid-cols-3 gap-4 p-4">
        {Object.entries(FURNITURE_TYPES).map(([type, details]) => (
          <FurnitureItem
            key={type}
            type={type}
            details={details}
            onSelectFurniture={onSelectFurniture}
          />
        ))}
      </div>
    </DndProvider>
  );
}
\`\`\`

#### 2.2 3D Canvas Drop Target

\`\`\`tsx
// components/furniture-builder-canvas.tsx
import { useDrop } from 'react-dnd';

export function FurnitureBuilderCanvas({ onAddFurniture }) {
  // Setup drop target for furniture items
  const [{ isOver }, drop] = useDrop(() => ({
    accept: 'furniture-item',
    drop: (item, monitor) => {
      // Get drop position relative to canvas
      const offset = monitor.getSourceClientOffset();
      
      // Add furniture at the calculated position
      onAddFurniture(item.type, {
        x: (offset.x / window.innerWidth) * 2 - 1,
        z: (offset.y / window.innerHeight) * 2 - 1
      });
    },
    collect: (monitor) => ({
      isOver: !!monitor.isOver(),
    }),
  }));

  return (
    <div 
      ref={drop} 
      className={`relative w-full h-[600px] ${
        isOver ? 'bg-blue-50' : 'bg-gray-50'
      }`}
    >
      <Canvas>
        {/* 3D scene content */}
      </Canvas>
      
      {/* Visual indicator for drop target */}
      {isOver && (
        <div className="absolute inset-0 border-2 border-blue-400 border-dashed pointer-events-none" />
      )}
    </div>
  );
}
\`\`\`

### Phase 3: Compartment Customization

#### 3.1 Use Zustand for Compartment State

\`\`\`tsx
// Extend furniture store with compartment options
interface CompartmentOption {
  id: string;
  type: 'drawer' | 'shelf' | 'empty';
  shelfCount?: number;
  drawers?: number;
}

// Add to FurnitureState interface
interface FurnitureState {
  // ...existing state
  
  compartmentOptions: CompartmentOption[];
  selectedCompartment: number | null;
  
  selectCompartment: (index: number | null) => void;
  updateCompartmentOption: (index: number, option: Partial<CompartmentOption>) => void;
}

// Add to useFurnitureStore
export const useFurnitureStore = create<FurnitureState>((set) => ({
  // ...existing state and actions
  
  compartmentOptions: [],
  selectedCompartment: null,
  
  selectCompartment: (index) => 
    set({ selectedCompartment: index }),
  
  updateCompartmentOption: (index, option) =>
    set((state) => {
      const updated = [...state.compartmentOptions];
      if (updated[index]) {
        updated[index] = { ...updated[index], ...option };
      } else {
        // Initialize with defaults if needed
        updated[index] = { 
          id: `compartment-${index}`,
          type: 'empty',
          ...option 
        };
      }
      return { compartmentOptions: updated };
    }),
}));
\`\`\`

#### 3.2 Maintain Direct Three.js Interaction for 3D Compartments

We'll continue to use our original approach for 3D compartment selection and visualization, but connect it to the Zustand store:

\`\`\`tsx
// In furniture-model.tsx - compartment selection in 3D
const renderCompartments = () => {
  const selectCompartment = useFurnitureStore(state => state.selectCompartment);
  const selectedCompartment = useFurnitureStore(state => state.selectedCompartment);
  
  return compartments.map((compartment, index) => (
    <group key={compartment.id} position={compartment.position}>
      {/* Invisible hit area for the compartment */}
      <mesh
        visible={false}
        position={[0, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          selectCompartment(index);
        }}
      >
        <boxGeometry args={[compartment.width, compartment.height, compartment.depth]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
      
      {/* Visual indicator for selected compartment */}
      {selectedCompartment === index && (
        <boxHelper 
          args={[compartment.width, compartment.height, compartment.depth]} 
          color="#3399ff" 
        />
      )}
    </group>
  ));
};
\`\`\`

### Phase 4: Magnetic Snapping and Room Configuration

For these more complex features, we'll fully implement our original approach, which provides precise control over 3D positioning and constraints:

\`\`\`tsx
// Maintain our original implementation for magnetic snapping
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
    
    // Snap logic (unchanged from original implementation)
    // ...
  }
  
  return [x, y, z];
};
\`\`\`

## Integration Points Between Approaches

### 1. UI and 3D Canvas Interaction

- **2D UI Components**: Use react-dnd for draggable UI elements (furniture library, compartment option panels)
- **3D Interactions**: Continue using @react-three/drei's useDrag for direct 3D manipulation within the Three.js scene
- **Connection**: Drop handlers from react-dnd will trigger state updates in Zustand, which the 3D scene will react to

### 2. State Management Strategy

- **Local Component State**: Maintain React useState for simple, component-specific state
- **Shared Complex State**: Use Zustand for state that needs to be accessed across multiple components:
  - Furniture configurations
  - Compartment options
  - Room layout information
  - Drag-and-drop state coordination

### 3. Performance Optimizations

- Use React Three Fiber's built-in optimizations (automatic batching, selective re-rendering)
- Leverage Zustand's efficient state updates for complex state transitions
- Implement selective rendering in the 3D scene to only update changed objects

## Testing Plan

The testing plan remains largely unchanged from our original implementation, but with additional focus on:

1. **State Management Testing**
   - Verify Zustand store updates correctly propagate to all components
   - Test complex state transitions (e.g., adding multiple furniture pieces with compartments)

2. **Drag-and-Drop Integration Testing**
   - Test drag interactions between 2D UI and 3D canvas
   - Verify react-dnd and @react-three/drei useDrag work seamlessly together

3. **Cross-browser Compatibility**
   - Ensure react-dnd works consistently across different browsers
   - Test both mouse and touch interactions for mobile compatibility

## Implementation Timeline

### Week 1: Core Structure and State Management
- Set up Zustand store for furniture configuration
- Implement basic 3D drag-and-drop with @react-three/drei
- Create basic UI structure with Tailwind CSS

### Week 2: Enhanced Drag-and-Drop
- Implement react-dnd for furniture library
- Connect 2D and 3D drag-and-drop interactions
- Add visual indicators and feedback

### Week 3: Compartment Customization and Room Layout
- Implement compartment selection and customization
- Add room layout functionality
- Integrate magnetic snapping

### Week 4: Testing and Refinement
- Perform comprehensive testing
- Optimize performance
- Fix issues and refine interactions

## Conclusion

This hybrid approach leverages the strengths of both implementations:

1. **Tight Integration with Existing Codebase**: We maintain our direct Three.js manipulation for precise 3D control
2. **Enhanced State Management**: Zustand provides efficient state sharing across components
3. **Specialized Libraries**: react-dnd enhances 2D UI interactions where appropriate
4. **Optimized Performance**: We use the most efficient approach for each type of interaction

By selectively adopting technologies and patterns from the alternative approach, we create a more robust, maintainable, and performant implementation without disrupting our existing codebase or introducing unnecessary complexity.
