"use client"

import { useState, useRef, useEffect } from "react"
import { Box, Text } from "@react-three/drei"
import { useFurnitureStore } from "@/store/furniture-store"
import * as THREE from "three"
import { useFrame, useThree } from "@react-three/fiber"

interface SelectableCompartmentProps {
  index: number
  position: [number, number, number]
  size: [number, number, number]
  parentRotation: [number, number, number]
}

export function SelectableCompartment({
  index,
  position,
  size,
  parentRotation
}: SelectableCompartmentProps) {
  const [hovered, setHovered] = useState(false)
  const selectedCompartment = useFurnitureStore(state => state.selectedCompartment)
  const selectedCompartments = useFurnitureStore(state => state.selectedCompartments)
  const selectCompartment = useFurnitureStore(state => state.selectCompartment)
  const toggleCompartmentSelection = useFurnitureStore(state => state.toggleCompartmentSelection)
  const compartmentOptions = useFurnitureStore(state => state.compartmentOptions)
  const updateCompartmentOption = useFurnitureStore(state => state.updateCompartmentOption)
  
  // Check if this compartment is currently selected (either as primary or multi-selected)
  const isSelected = selectedCompartment === index
  const isMultiSelected = selectedCompartments.includes(index)
  
  // Track the previous selection state to detect changes
  const prevSelectedRef = useRef(isSelected)
  const prevMultiSelectedRef = useRef(isMultiSelected)
  
  // Get the configuration for this compartment if it exists
  const compartmentConfig = compartmentOptions.find(comp => comp.id === `compartment-${index}`)
  
  // Detect when this compartment becomes selected
  useEffect(() => {
    // Check if primary selection changed
    if (isSelected && !prevSelectedRef.current) {
      console.log(`Compartment ${index} is now selected`);
      // Make sure compartment exists in options when selected
      if (!compartmentConfig) {
        // Initialize with empty type if it doesn't exist yet
        updateCompartmentOption(index, { type: 'empty' });
      }
    }
    
    // Check if multi-selection changed
    if (isMultiSelected && !prevMultiSelectedRef.current) {
      console.log(`Compartment ${index} is now multi-selected`);
      // Make sure compartment exists in options when multi-selected
      if (!compartmentConfig) {
        // Initialize with empty type if it doesn't exist yet
        updateCompartmentOption(index, { type: 'empty' });
      }
    }
    
    prevSelectedRef.current = isSelected;
    prevMultiSelectedRef.current = isMultiSelected;
  }, [isSelected, isMultiSelected, index, compartmentConfig, updateCompartmentOption]);
  
  // Get the type for specific styling
  const compartmentType = compartmentConfig?.type || 'empty'
  
  // Define colors based on compartment type
  const getTypeColor = () => {
    if (compartmentType === 'drawer') return "#2563EB"
    if (compartmentType === 'shelf') return "#4ADE80"
    return "#9CA3AF" // empty
  }
  
  // Calculate visibility opacity based on state
  const getOpacity = () => {
    if (isSelected) return 0.7  // Primary selection
    if (isMultiSelected) return 0.6  // Multi-selection slightly lighter
    if (hovered) return 0.5
    if (compartmentType !== 'empty') return 0.25
    return 0.15
  }

  // Get the raycaster for priority handling
  const { raycaster } = useThree()
  
  // Create a ref for the mesh
  const meshRef = useRef<THREE.Mesh>(null)
  
  // Add effect to log selection state changes for debugging
  useEffect(() => {
    console.log(`Compartment ${index} selection state changed:`, { 
      isSelected, 
      isMultiSelected,
      position,
      size 
    })
  }, [isSelected, isMultiSelected, index, position, size])
  
  // Add effect to increase raycast priority for this object
  useEffect(() => {
    // Set higher priority for compartment raycasting
    if (meshRef.current) {
      // This ensures this object gets raycast events before others
      console.log(`Setting raycast priority for compartment ${index}`)
      
      // Store the original raycast method
      const originalRaycast = meshRef.current.raycast;
      
      // Assign a properly typed raycast method
      meshRef.current.raycast = function(
        raycaster: THREE.Raycaster, 
        intersects: THREE.Intersection[]
      ) {
        // Call the original raycast method
        originalRaycast.call(this, raycaster, intersects);
        
        // If we have intersections with this object, prioritize them
        if (intersects.length > 0) {
          // Find our intersections
          const ourIntersections = intersects.filter(
            hit => hit.object === meshRef.current
          );
          
          if (ourIntersections.length > 0) {
            // Remove our intersections from the array
            const filteredIntersects = intersects.filter(
              hit => hit.object !== meshRef.current
            );
            
            // Decrease the distance slightly to prioritize them
            ourIntersections.forEach(hit => {
              hit.distance *= 0.9;
            });
            
            // Clear the array and add our prioritized intersections first
            intersects.length = 0;
            ourIntersections.forEach(hit => intersects.push(hit));
            
            // Add back the other intersections
            filteredIntersects.forEach(hit => intersects.push(hit));
          }
        }
      };
    }
  }, [index]);

  // Enhanced click handler with better debugging
  const handleClick = (e: any) => {
    console.log(`CLICK EVENT on compartment ${index}:`, e)
    
    // Stop event propagation to prevent other objects from being affected
    e.stopPropagation()
    if (e.nativeEvent) {
      e.nativeEvent.stopPropagation?.()
    }
    
    try {
      // Explicitly select this compartment even if event has issues
      console.log(`Selecting compartment ${index} manually`)
      if (e.ctrlKey || e.metaKey) {
        toggleCompartmentSelection(index)
      } else {
        selectCompartment(index)
      }
      
      // Force the Three.js scene to update
      setTimeout(() => {
        const state = useFurnitureStore.getState()
        console.log(`After selection, state:`, {
          selectedCompartment: state.selectedCompartment,
          selectedCompartments: state.selectedCompartments
        })
      }, 0)
    } catch (err) {
      console.error("Error in compartment selection:", err)
    }
  }
  
  // Calculate label position - centered but slightly in front of the compartment
  const labelPosition: [number, number, number] = [
    position[0],
    position[1],
    position[2] + size[2]/2 + 0.01
  ]
  
  // Add state for selection animation
  const [pulseValue, setPulseValue] = useState(0)
  
  // Create animation for selection pulse effect
  useFrame((state) => {
    if (isSelected || isMultiSelected) {
      // Animate pulse value between 0 and 1
      setPulseValue((prev) => (prev + 0.05) % 1)
    }
  })
  
  // Calculate pulse scale based on animation value
  const getPulseScale = () => {
    // Scale between 1.02 and 1.05
    return 1.02 + Math.sin(pulseValue * Math.PI * 2) * 0.015
  }

  // Format dimension measurements to display in cm
  const formatDimension = (value: number) => {
    return `${Math.round(value * 100)} cm`
  }
  
  // Calculate width, height, and depth in a readable format
  const dimensions = {
    width: formatDimension(size[0]),
    height: formatDimension(size[1]),
    depth: formatDimension(size[2])
  }
  
  // Calculate positions for dimension labels
  const dimensionLabelPositions = {
    // Width label (horizontal, center)
    width: [position[0], position[1] - size[1]/2 + 0.05, position[2]],
    // Height label (vertical, right side)
    height: [position[0] + size[0]/2 - 0.05, position[1], position[2]],
    // Depth label (center, but visible on hover)
    depth: [position[0], position[1], position[2] + size[2]/4]
  }
  
  // Determine when to show dimension labels
  const shouldShowDimensions = isSelected || isMultiSelected || hovered
  
  return (
    <>
      {/* Use a transparent box with ref for better event handling */}
      <mesh
        ref={meshRef}
        position={position}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
          document.body.style.cursor = 'pointer'
          console.log(`Hover on compartment ${index}`)
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          setHovered(false)
          document.body.style.cursor = 'auto'
          console.log(`Hover out compartment ${index}`)
        }}
      >
        <boxGeometry args={[size[0] + 0.02, size[1] + 0.02, size[2] + 0.02]} />
        <meshBasicMaterial 
          transparent 
          opacity={0.001} // Almost invisible, but still captures events
        />
      </mesh>
      
      {/* Visible box for the compartment */}
      <Box
        args={[size[0], size[1], size[2]]}
        position={position}
      >
        <meshBasicMaterial 
          color={getTypeColor()}
          transparent
          opacity={getOpacity()}
          depthTest={false}
          side={THREE.DoubleSide}
        />
      </Box>
      
      {/* Add a highlighted outline when hovered for better visibility */}
      {hovered && (
        <Box
          args={[size[0] + 0.02, size[1] + 0.02, size[2] + 0.02]}
          position={position}
        >
          <meshBasicMaterial
            color="#FFCC00"
            transparent
            opacity={0.2}
            wireframe
            depthTest={false}
          />
        </Box>
      )}
      
      {/* Add stronger visual indicator for selected compartment */}
      {isSelected && (
        <Box
          args={[size[0] + 0.02, size[1] + 0.02, size[2] + 0.02]}
          position={position}
        >
          <meshBasicMaterial
            color="#0066FF"
            transparent
            opacity={0.3}
            wireframe
            depthTest={false}
            wireframeLinewidth={2}
          />
        </Box>
      )}
      
      {/* Add visual indicator for multi-selected compartments */}
      {!isSelected && isMultiSelected && (
        <Box
          args={[size[0] + 0.02, size[1] + 0.02, size[2] + 0.02]}
          position={position}
        >
          <meshBasicMaterial
            color="#3399FF"
            transparent
            opacity={0.2}
            wireframe
            depthTest={false}
          />
        </Box>
      )}
      
      {/* Animated pulse effect for selected compartments */}
      {(isSelected || isMultiSelected) && (
        <Box
          args={[
            size[0] * getPulseScale(), 
            size[1] * getPulseScale(), 
            size[2] * getPulseScale()
          ]}
          position={position}
        >
          <meshBasicMaterial
            color={isSelected ? "#0066FF" : "#3399FF"}
            transparent
            opacity={0.15}
            depthTest={false}
          />
        </Box>
      )}
      
      {/* Compartment label - Name/Type */}
      {(isSelected || isMultiSelected || hovered || compartmentType !== 'empty') && (
        <Text
          position={labelPosition}
          rotation={parentRotation}
          fontSize={0.05}
          color={isSelected ? "#0000FF" : isMultiSelected ? "#0066CC" : (hovered ? "#000000" : "#333333")}
          anchorX="center"
          anchorY="middle"
          fontWeight={800}
          material-depthTest={false}
          outlineWidth={0.004}
          outlineColor={isSelected ? "#CCDFFF" : isMultiSelected ? "#E6F0FF" : "#FFFFFF"}
        >
          {(isSelected || isMultiSelected) ? 
            `✓ ${index + 1}: ${compartmentType}` : 
            compartmentType !== 'empty' ? 
              `${index + 1}: ${compartmentType}` : 
              `Compartment ${index + 1}`}
        </Text>
      )}

      {/* Width dimension label */}
      {shouldShowDimensions && (
        <Text
          position={dimensionLabelPositions.width as [number, number, number]}
          rotation={parentRotation}
          fontSize={0.04}
          color="#333333"
          anchorX="center"
          anchorY="middle"
          fontWeight={600}
          material-depthTest={false}
          outlineWidth={0.003}
          outlineColor="#FFFFFF"
        >
          {`width: ${dimensions.width}`}
        </Text>
      )}

      {/* Height dimension label */}
      {shouldShowDimensions && (
        <Text
          position={dimensionLabelPositions.height as [number, number, number]}
          rotation={[...parentRotation]}
          fontSize={0.04}
          color="#333333"
          anchorX="center"
          anchorY="middle"
          fontWeight={600}
          material-depthTest={false}
          outlineWidth={0.003}
          outlineColor="#FFFFFF"
        >
          {`height: ${dimensions.height}`}
        </Text>
      )}

      {/* Depth dimension label - only visible when hovered or selected */}
      {shouldShowDimensions && (
        <Text
          position={dimensionLabelPositions.depth as [number, number, number]}
          rotation={parentRotation}
          fontSize={0.04}
          color="#333333"
          anchorX="center"
          anchorY="middle"
          fontWeight={600}
          material-depthTest={false}
          outlineWidth={0.003}
          outlineColor="#FFFFFF"
        >
          {`depth: ${dimensions.depth}`}
        </Text>
      )}
      
      {/* Show visual indicator based on compartment type */}
      {compartmentType !== 'empty' && (
        <group position={position}>
          {compartmentType === 'shelf' && (
            <>
              {/* Simplified shelf visualization */}
              {Array.from({ length: compartmentConfig?.shelfCount || 1 }).map((_, i) => {
                const shelfCount = compartmentConfig?.shelfCount || 1
                const shelfHeight = size[1] / (shelfCount + 1)
                return (
                  <Box
                    key={`shelf-${i}`}
                    args={[size[0] - 0.01, 0.005, size[2] - 0.01]}
                    position={[0, -size[1]/2 + (i+1) * shelfHeight, 0]}
                  >
                    <meshBasicMaterial color="#4ADE80" transparent opacity={0.8} />
                  </Box>
                )
              })}
            </>
          )}
          
          {compartmentType === 'drawer' && (
            <>
              {/* Simplified drawer visualization */}
              {Array.from({ length: compartmentConfig?.drawers || 1 }).map((_, i) => {
                const drawerCount = compartmentConfig?.drawers || 1
                const drawerHeight = size[1] / drawerCount
                return (
                  <Box
                    key={`drawer-${i}`}
                    args={[size[0] - 0.01, drawerHeight - 0.01, 0.01]}
                    position={[0, -size[1]/2 + (i+0.5) * drawerHeight, size[2]/2 - 0.01]}
                  >
                    <meshBasicMaterial color="#2563EB" transparent opacity={0.8} />
                  </Box>
                )
              })}
            </>
          )}
        </group>
      )}
    </>
  )
}
