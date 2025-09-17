import type { RoomFurnitureItem } from "@/store/furniture-store";
import type { Dimensions } from "@/types/furniture-types";

// Define connection points on furniture items
export interface ConnectionPoint {
  id: string;
  // Position relative to the furniture center [x, y, z]
  relativePosition: [number, number, number];
  // Which side of the furniture this connection is on
  side: 'left' | 'right' | 'top' | 'bottom' | 'front' | 'back';
  // Types of furniture this connection point can connect to
  compatibleTypes: string[];
  // Maximum allowed distance for magnetization to activate (in meters)
  magnetThreshold: number;
}

// Define magnetization rules for different furniture types
export const connectionPointsMap: Record<string, (dimensions: Dimensions) => ConnectionPoint[]> = {
  // Cabinets can connect to other cabinets on left/right sides
  cabinet: (dimensions) => [
    {
      id: 'cabinet-left',
      relativePosition: [-dimensions.width / 2, 0, 0],
      side: 'left',
      compatibleTypes: ['cabinet', 'sideboard'],
      magnetThreshold: 0.2
    },
    {
      id: 'cabinet-right',
      relativePosition: [dimensions.width / 2, 0, 0],
      side: 'right',
      compatibleTypes: ['cabinet', 'sideboard'],
      magnetThreshold: 0.2
    },
    {
      id: 'cabinet-top',
      relativePosition: [0, dimensions.height / 2, 0],
      side: 'top',
      compatibleTypes: ['cabinet'],
      magnetThreshold: 0.2
    },
    {
      id: 'cabinet-bottom',
      relativePosition: [0, -dimensions.height / 2, 0],
      side: 'bottom',
      compatibleTypes: ['cabinet'],
      magnetThreshold: 0.2
    }
  ],
  
  // Closets can connect to other closets on side
  closet: (dimensions) => [
    {
      id: 'closet-left',
      relativePosition: [-dimensions.width / 2, 0, 0],
      side: 'left',
      compatibleTypes: ['closet'],
      magnetThreshold: 0.2
    },
    {
      id: 'closet-right',
      relativePosition: [dimensions.width / 2, 0, 0],
      side: 'right',
      compatibleTypes: ['closet'],
      magnetThreshold: 0.2
    }
  ],
  
  // Sideboards can connect horizontally to other sideboards or cabinets
  sideboard: (dimensions) => [
    {
      id: 'sideboard-left',
      relativePosition: [-dimensions.width / 2, 0, 0],
      side: 'left',
      compatibleTypes: ['sideboard', 'cabinet'],
      magnetThreshold: 0.2
    },
    {
      id: 'sideboard-right',
      relativePosition: [dimensions.width / 2, 0, 0],
      side: 'right',
      compatibleTypes: ['sideboard', 'cabinet'],
      magnetThreshold: 0.2
    }
  ],
  
  // Tables
  table: (dimensions) => [],
  
  // Desks can connect to each other side by side
  desk: (dimensions) => [
    {
      id: 'desk-left',
      relativePosition: [-dimensions.width / 2, 0, 0],
      side: 'left',
      compatibleTypes: ['desk'],
      magnetThreshold: 0.2
    },
    {
      id: 'desk-right',
      relativePosition: [dimensions.width / 2, 0, 0],
      side: 'right',
      compatibleTypes: ['desk'],
      magnetThreshold: 0.2
    }
  ]
};

/**
 * Calculate the absolute position of a connection point
 */
export function getAbsoluteConnectionPointPosition(
  furniture: RoomFurnitureItem,
  connectionPoint: ConnectionPoint
): [number, number, number] {
  // Start with the furniture position
  const [fx, fy, fz] = furniture.position;
  
  // Get the relative position adjusted by rotation
  const [rx, ry, rz] = connectionPoint.relativePosition;
  
  // For simplicity, we're only handling y-axis rotation for now
  const yRotation = furniture.rotation[1]; // in radians
  
  // Apply rotation to the relative x and z coordinates
  const rotatedX = rx * Math.cos(yRotation) - rz * Math.sin(yRotation);
  const rotatedZ = rx * Math.sin(yRotation) + rz * Math.cos(yRotation);
  
  // Return the absolute position
  return [
    fx + rotatedX,
    fy + ry,
    fz + rotatedZ
  ];
}

/**
 * Calculate distance between two points in 3D space
 */
export function calculateDistance(
  point1: [number, number, number],
  point2: [number, number, number]
): number {
  const [x1, y1, z1] = point1;
  const [x2, y2, z2] = point2;
  
  return Math.sqrt(
    Math.pow(x2 - x1, 2) + 
    Math.pow(y2 - y1, 2) + 
    Math.pow(z2 - z1, 2)
  );
}

/**
 * Find the best connection point match between two furniture items
 */
export function findBestConnectionMatch(
  furniture1: RoomFurnitureItem,
  furniture2: RoomFurnitureItem
): {
  point1: ConnectionPoint,
  point2: ConnectionPoint,
  distance: number
} | null {
  // Get connection points for each furniture
  const getConnectionPoints = connectionPointsMap[furniture1.type];
  const getConnectionPoints2 = connectionPointsMap[furniture2.type];
  
  // If either furniture doesn't have connection points, return null
  if (!getConnectionPoints || !getConnectionPoints2) {
    return null;
  }
  
  const connectionPoints1 = getConnectionPoints(furniture1.dimensions);
  const connectionPoints2 = getConnectionPoints2(furniture2.dimensions);
  
  let bestMatch: {
    point1: ConnectionPoint,
    point2: ConnectionPoint,
    distance: number
  } | null = null;
  
  // Check each pair of connection points
  for (const point1 of connectionPoints1) {
    for (const point2 of connectionPoints2) {
      // Only check compatible connection points with matching sides
      // (e.g., left to right, right to left)
      const isCompatible = 
        point1.compatibleTypes.includes(furniture2.type) &&
        point2.compatibleTypes.includes(furniture1.type);
      
      const isMatchingSide = 
        (point1.side === 'left' && point2.side === 'right') ||
        (point1.side === 'right' && point2.side === 'left') ||
        (point1.side === 'top' && point2.side === 'bottom') ||
        (point1.side === 'bottom' && point2.side === 'top') ||
        (point1.side === 'front' && point2.side === 'back') ||
        (point1.side === 'back' && point2.side === 'front');
      
      if (isCompatible && isMatchingSide) {
        // Calculate absolute positions
        const pos1 = getAbsoluteConnectionPointPosition(furniture1, point1);
        const pos2 = getAbsoluteConnectionPointPosition(furniture2, point2);
        
        // Calculate distance between points
        const distance = calculateDistance(pos1, pos2);
        
        // Update best match if this is closer
        if (distance < Math.min(point1.magnetThreshold, point2.magnetThreshold)) {
          if (!bestMatch || distance < bestMatch.distance) {
            bestMatch = { point1, point2, distance };
          }
        }
      }
    }
  }
  
  return bestMatch;
}

/**
 * Calculate new position for a furniture item when it connects to another
 */
export function calculateMagnetizedPosition(
  movingFurniture: RoomFurnitureItem,
  staticFurniture: RoomFurnitureItem,
  match: {
    point1: ConnectionPoint,
    point2: ConnectionPoint,
    distance: number
  }
): [number, number, number] {
  // Get absolute positions of connection points
  const staticPointPos = getAbsoluteConnectionPointPosition(staticFurniture, match.point2);
  
  // Calculate the offset from the connection point to the furniture center
  // Reverse the relative position and apply rotation
  const [rx, ry, rz] = match.point1.relativePosition;
  const yRotation = movingFurniture.rotation[1];
  
  // Apply rotation to the relative coordinates (inverse because we're going from connection point to center)
  const rotatedX = rx * Math.cos(-yRotation) - rz * Math.sin(-yRotation);
  const rotatedZ = rx * Math.sin(-yRotation) + rz * Math.cos(-yRotation);
  
  // Calculate new position
  return [
    staticPointPos[0] - rotatedX,
    staticPointPos[1] - ry,
    staticPointPos[2] - rotatedZ
  ];
}
