import type { BevelConfig } from '@/store/furniture-store'

export interface BevelValidationResult {
  isValid: boolean
  errors: string[]
  warnings: string[]
}

export function validateBevelConfig(
  bevelConfig: BevelConfig & { depth: number },
  dimensions: { width: number; height: number; depth: number },
  minThickness: number = 18
): BevelValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  // Check if bevel is enabled
  if (bevelConfig.type === 'none') {
    return { isValid: true, errors: [], warnings: [] }
  }

  // Validate depth
  if (!bevelConfig.depth || bevelConfig.depth <= 0) {
    errors.push('Bevel depth must be greater than 0')
  } else if (bevelConfig.depth > minThickness) {
    errors.push(`Bevel depth (${bevelConfig.depth}mm) cannot exceed minimum material thickness (${minThickness}mm)`)
  } else if (bevelConfig.depth > minThickness * 0.8) {
    warnings.push(`Bevel depth (${bevelConfig.depth}mm) is very close to material thickness limit (${minThickness}mm)`)
  }

  // Validate angle
  if (bevelConfig.angle !== undefined) {
    if (bevelConfig.angle < 0 || bevelConfig.angle > 90) {
      errors.push('Bevel angle must be between 0° and 90°')
    } else if (bevelConfig.angle < 15) {
      warnings.push('Very shallow bevel angle may not be visually noticeable')
    } else if (bevelConfig.angle > 75) {
      warnings.push('Very steep bevel angle may affect structural integrity')
    }
  }

  // Validate dimensions for bevel feasibility
  const minDimension = Math.min(dimensions.width, dimensions.height, dimensions.depth)

  if (bevelConfig.depth && bevelConfig.depth * 2 > minDimension) {
    errors.push(`Bevel depth (${bevelConfig.depth}mm) is too large for the smallest dimension (${minDimension}mm)`)
  }

  // Validate multiple edges configuration
  if (bevelConfig.type === 'multiple' && bevelConfig.edges) {
    if (bevelConfig.edges.length === 0) {
      errors.push('Multiple bevel type requires at least one edge to be selected')
    }

    // Check for conflicting edges (opposite faces)
    const hasLeft = bevelConfig.edges.some(e => e.type === 'left')
    const hasRight = bevelConfig.edges.some(e => e.type === 'right')
    const hasFront = bevelConfig.edges.some(e => e.type === 'front')
    const hasBack = bevelConfig.edges.some(e => e.type === 'back')
    const hasTop = bevelConfig.edges.some(e => e.type === 'top')
    const hasBottom = bevelConfig.edges.some(e => e.type === 'bottom')

    if (hasLeft && hasRight) {
      warnings.push('Applying bevel to both left and right edges may create structural weakness')
    }
    if (hasFront && hasBack) {
      warnings.push('Applying bevel to both front and back edges may create structural weakness')
    }
    if (hasTop && hasBottom) {
      warnings.push('Applying bevel to both top and bottom edges may create structural weakness')
    }

    // Validate individual edge configurations
    bevelConfig.edges.forEach((edge, index) => {
      if (!edge.angle || edge.angle < 0 || edge.angle > 90) {
        errors.push(`Edge ${edge.type} angle must be between 0° and 90°`)
      }
      if (!edge.depth || edge.depth <= 0) {
        errors.push(`Edge ${edge.type} depth must be greater than 0`)
      } else if (edge.depth > minThickness) {
        errors.push(`Edge ${edge.type} depth (${edge.depth}mm) cannot exceed material thickness (${minThickness}mm)`)
      }
    })
  }

  // Material compatibility warnings
  if (bevelConfig.material) {
    // Add material-specific validation if needed
    if (bevelConfig.material === 'glass' && bevelConfig.depth && bevelConfig.depth > 5) {
      warnings.push('Deep bevels on glass may require specialized equipment')
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  }
}
