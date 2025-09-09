import { Shape } from 'three';
import { BevelConfig, BevelEdge } from '@/store/furniture-store';

export interface BevelEdgeConfig {
  type: "left" | "right" | "back" | "front"
  depth: number
  angle?: number
  material?: string
  color?: string
}

export interface FurnitureDimensions {
  width: number
  height: number
  depth: number
}

/**
 * Validate bevel configuration against furniture dimensions
 */
export function validateBevelConfig(
  bevelConfig: BevelConfig,
  dimensions: FurnitureDimensions,
  panelThickness: number = 18 // mm
): {
  isValid: boolean
  errors: string[]
  warnings: string[]
} {
  const errors: string[] = []
  const warnings: string[] = []

  if (!bevelConfig || bevelConfig.type === "none") {
    return { isValid: true, errors, warnings }
  }

  // Convert dimensions to mm if they're in meters
  const dimMM = {
    width: dimensions.width > 10 ? dimensions.width : dimensions.width * 1000,
    height: dimensions.height > 10 ? dimensions.height : dimensions.height * 1000,
    depth: dimensions.depth > 10 ? dimensions.depth : dimensions.depth * 1000,
  }

  // Validate bevel depth
  const maxBevelDepth = Math.min(dimMM.width, dimMM.depth) * 0.1 // Max 10% of smallest dimension
  const minBevelDepth = 1 // Minimum 1mm

  if (bevelConfig.type === "multiple" && bevelConfig.edges) {
    // Validate multiple bevels
    for (const edge of bevelConfig.edges) {
      if (edge.depth < minBevelDepth) {
        errors.push(`Bevel depth for ${edge.type} edge must be at least ${minBevelDepth}mm`)
      }
      
      if (edge.depth > maxBevelDepth) {
        errors.push(`Bevel depth for ${edge.type} edge cannot exceed ${maxBevelDepth}mm`)
      }

      // Check for conflicting bevels
      if ((edge.type === "left" || edge.type === "right") && edge.depth * 2 >= dimMM.width - panelThickness * 2) {
        errors.push(`Combined left/right bevel depths cannot exceed panel width`)
      }

      if ((edge.type === "back" || edge.type === "front") && edge.depth * 2 >= dimMM.depth - panelThickness * 2) {
        errors.push(`Combined back/front bevel depths cannot exceed panel depth`)
      }
    }

    // Check for overlapping bevels
    const leftBevel = bevelConfig.edges.find(e => e.type === "left")
    const rightBevel = bevelConfig.edges.find(e => e.type === "right")
    const backBevel = bevelConfig.edges.find(e => e.type === "back")
    const frontBevel = bevelConfig.edges.find(e => e.type === "front")

    if (leftBevel && rightBevel && (leftBevel.depth + rightBevel.depth) > dimMM.width * 0.5) {
      warnings.push("Left and right bevels are quite large and may affect structural integrity")
    }

    if (backBevel && frontBevel && (backBevel.depth + frontBevel.depth) > dimMM.depth * 0.5) {
      warnings.push("Back and front bevels are quite large and may affect structural integrity")
    }
  } else if (bevelConfig.depth) {
    // Validate single bevel
    if (bevelConfig.depth < minBevelDepth) {
      errors.push(`Bevel depth must be at least ${minBevelDepth}mm`)
    }
    
    if (bevelConfig.depth > maxBevelDepth) {
      errors.push(`Bevel depth cannot exceed ${maxBevelDepth}mm`)
    }
  }

  // Validate bevel angle
  const minAngle = 15
  const maxAngle = 75
  const angle = bevelConfig.angle || 45

  if (angle < minAngle || angle > maxAngle) {
    errors.push(`Bevel angle must be between ${minAngle}° and ${maxAngle}°`)
  }

  // Performance warnings for complex bevels
  if (bevelConfig.type === "multiple" && bevelConfig.edges && bevelConfig.edges.length > 2) {
    warnings.push("Multiple bevels may impact rendering performance")
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  }
}

/**
 * Calculate bevel offsets for furniture positioning
 */
export function calculateBevelOffsets(bevelConfig: BevelConfig): {
  leftOffset: number
  rightOffset: number
  backOffset: number
  frontOffset: number
} {
    if (!bevelConfig || bevelConfig.type === "none" || !bevelConfig.depth || bevelConfig.depth <= 0) {
        return {
          leftOffset: 0,
          rightOffset: 0,
          backOffset: 0,
          frontOffset: 0,
        }
      }
    
      const depth = bevelConfig.depth / 100 // Convert mm to meters for 3D space
    
      // Handle multiple bevels
      if (bevelConfig.type === "multiple" && bevelConfig.edges) {
        const offsets = {
          leftOffset: 0,
          rightOffset: 0,
          backOffset: 0,
          frontOffset: 0,
        }
    
        bevelConfig.edges.forEach(edge => {
          const edgeDepth = edge.depth / 100
          switch (edge.type) {
            case "left":
              offsets.leftOffset = edgeDepth
              break
            case "right":
              offsets.rightOffset = edgeDepth
              break
            case "back":
              offsets.backOffset = edgeDepth
              break
            case "front":
              offsets.frontOffset = edgeDepth
              break
          }
        })
    
        return offsets
      }
    
      // Handle single bevels
      return {
        leftOffset: bevelConfig.type === "left" ? depth : 0,
        rightOffset: bevelConfig.type === "right" ? depth : 0,
        backOffset: bevelConfig.type === "back" ? depth : 0,
        frontOffset: bevelConfig.type === "front" ? depth : 0,
      }
}

/**
 * Check if an edge should be beveled
 */
export function shouldBevelEdge(
  bevelConfig: BevelConfig | undefined,
  edge: "left" | "right" | "back" | "front"
): boolean {
  if (!bevelConfig || bevelConfig.type === "none") return false
  
  if (bevelConfig.type === "multiple") {
    return bevelConfig.edges?.some(e => e.type === edge) || false
  }
  
  return bevelConfig.type === edge
}

/**
 * Get bevel depth for a specific edge
 */
export function getBevelDepthForEdge(
  bevelConfig: BevelConfig | undefined,
  edge: "left" | "right" | "back" | "front"
): number {
  if (!bevelConfig || bevelConfig.type === "none" || !bevelConfig.depth) return 0
  
  if (bevelConfig.type === "multiple") {
    const edgeConfig = bevelConfig.edges?.find(e => e.type === edge)
    return edgeConfig ? edgeConfig.depth / 100 : 0
  }
  
  return bevelConfig.type === edge ? bevelConfig.depth / 100 : 0
}

/**
 * Get bevel angle for a specific edge
 */
export function getBevelAngleForEdge(
  bevelConfig: BevelConfig | undefined,
  edge: "left" | "right" | "back" | "front"
): number {
  if (!bevelConfig || bevelConfig.type === "none") return 45
  
  if (bevelConfig.type === "multiple") {
    const edgeConfig = bevelConfig.edges?.find(e => e.type === edge)
    return edgeConfig?.angle || bevelConfig.angle || 45
  }
  
  return bevelConfig.angle || 45
}

/**
 * Generate default bevel configuration
 */
export function createDefaultBevelConfig(material?: string, color?: string): BevelConfig {
  return {
    type: "none",
    depth: 0,
    angle: 45,
    material,
    color,
  }
}

/**
 * Create a bevel edge configuration
 */
export function createBevelEdgeConfig(
  type: "left" | "right" | "back" | "front",
  depth: number = 5,
  angle: number = 45,
  material?: string,
  color?: string
): BevelEdgeConfig {
  return {
    type,
    depth,
    angle,
    material,
    color,
  }
}

/**
 * Calculate the material cost adjustment for bevels
 */
export function calculateBevelCostAdjustment(
  bevelConfig: BevelConfig,
  baseCost: number
): number {
  if (!bevelConfig || bevelConfig.type === "none") return 0

  let complexityMultiplier = 1

  if (bevelConfig.type === "multiple" && bevelConfig.edges) {
    // Multiple bevels add complexity
    complexityMultiplier = 1 + (bevelConfig.edges.length * 0.1)
  } else if (bevelConfig.type !== "multiple") {
    // Single bevel adds modest complexity
    complexityMultiplier = 1.05
  }

  // Additional cost for non-standard angles
  const angle = bevelConfig.angle || 45
  if (angle !== 45) {
    complexityMultiplier *= 1.1
  }

  return baseCost * (complexityMultiplier - 1)
}

export function createBeveledShape(
    width: number,
    height: number,
    bevelConfig: BevelConfig,
    panelType: 'top' | 'bottom' | 'left' | 'right' | 'back'
  ): Shape {
    const shape = new Shape();
  
    const getBevelForEdge = (edge: 'left' | 'right' | 'top' | 'bottom'): { depth: number; angle: number } => {
      let relevantBevelEdge: BevelEdge | undefined;
  
      if (bevelConfig.type === 'multiple' && bevelConfig.edges) {
        relevantBevelEdge = bevelConfig.edges.find(e => {
          if (panelType === 'top' || panelType === 'bottom') {
            if (edge === 'left') return e.type === 'left';
            if (edge === 'right') return e.type === 'right';
            if (edge === 'top') return e.type === 'back';
            if (edge === 'bottom') return e.type === 'front';
          }
          if (panelType === 'left' || panelType === 'right') {
            if (edge === 'left') return e.type === 'back';
            if (edge === 'right') return e.type === 'front';
            // Top and bottom of side panels are not beveled in this model
          }
          // Back panel is not beveled
          return false;
        });
      } else if (bevelConfig.type !== 'none' && bevelConfig.type !== 'multiple' && bevelConfig.depth) {
          const configEdge = bevelConfig.type;
          if (panelType === 'top' || panelType === 'bottom') {
              if (edge === 'left' && configEdge === 'left') relevantBevelEdge = { type: 'left', depth: bevelConfig.depth, angle: bevelConfig.angle || 45 };
              if (edge === 'right' && configEdge === 'right') relevantBevelEdge = { type: 'right', depth: bevelConfig.depth, angle: bevelConfig.angle || 45 };
              if (edge === 'top' && configEdge === 'back') relevantBevelEdge = { type: 'back', depth: bevelConfig.depth, angle: bevelConfig.angle || 45 };
              if (edge === 'bottom' && configEdge === 'front') relevantBevelEdge = { type: 'front', depth: bevelConfig.depth, angle: bevelConfig.angle || 45 };
          }
           if (panelType === 'left' || panelType === 'right') {
              if (edge === 'left' && configEdge === 'back') relevantBevelEdge = { type: 'back', depth: bevelConfig.depth, angle: bevelConfig.angle || 45 };
              if (edge === 'right' && configEdge === 'front') relevantBevelEdge = { type: 'front', depth: bevelConfig.depth, angle: bevelConfig.angle || 45 };
          }
      }
  
      if (relevantBevelEdge && relevantBevelEdge.depth > 0) {
        // Convert depth from mm to meters
        return { depth: relevantBevelEdge.depth / 1000, angle: relevantBevelEdge.angle || 45 };
      }
  
      return { depth: 0, angle: 45 };
    };
  
    const bevels = {
        topLeft: getBevelForEdge('top'),
        topRight: getBevelForEdge('top'),
        bottomLeft: getBevelForEdge('bottom'),
        bottomRight: getBevelForEdge('bottom'),
        leftTop: getBevelForEdge('left'),
        leftBottom: getBevelForEdge('left'),
        rightTop: getBevelForEdge('right'),
        rightBottom: getBevelForEdge('right'),
    };
    
    const w = width;
    const h = height;
  
    const tl_d = bevels.leftTop.depth;
    const tr_d = bevels.rightTop.depth;
    const bl_d = bevels.leftBottom.depth;
    const br_d = bevels.rightBottom.depth;
    
    const tt_d = bevels.topLeft.depth;
    const tb_d = bevels.bottomLeft.depth;
  
  
    shape.moveTo(bl_d, tb_d);
    shape.lineTo(w - br_d, tb_d);
    shape.lineTo(w, tb_d + br_d);
    shape.lineTo(w, h - tr_d - tt_d);
    shape.lineTo(w - tr_d, h - tt_d);
    shape.lineTo(tl_d, h - tt_d);
    shape.lineTo(0, h - tt_d - tl_d);
    shape.lineTo(0, tb_d + bl_d);
    shape.lineTo(bl_d, tb_d);
  
    return shape;
  }
