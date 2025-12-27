"use client"

import type React from "react"
import { useState, useRef, useCallback, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { RotateCcw } from "lucide-react"
import type { BaseConfig } from "@/components/furniture-tabs/base-tab"

interface Divider {
  id: string
  type: "horizontal" | "vertical"
  position: number // relative position within compartment (0-1)
  compartmentId: string
}

interface Compartment {
  id: string
  x: number
  y: number
  width: number
  height: number
  parentId?: string
  children: string[]
  dividers: Divider[]
  level: number
}

interface Furniture2DStructureVisualizerProps {
  dimensions: {
    width: number
    height: number
    depth: number
  }
  shelfCount: number
  columnCount: number
  divisions: any[]
  onDivisionAdd: (type: "horizontal" | "vertical") => void
  onDivisionMove: (id: string, position: number) => void
  onDivisionRemove: (id: string) => void
  onDividersChange?: (
    dividers: Array<{
      id: string
      type: "horizontal" | "vertical"
      position: number
      compartmentId: string
    }>,
  ) => void
  baseConfig?: BaseConfig
  existingDividers?: Array<{
    id: string
    type: "horizontal" | "vertical"
    position: number
    compartmentId: string
  }>
  bevelConfig?: {
    bevel: "without" | "left" | "right" | "back"
    leftSideHeight?: number
    rightSideHeight?: number
    topHeight?: number
    backDepthUpper?: number
    backHeight?: number
  }
  resetTrigger?: number
  showStats?: boolean
  showInstructions?: boolean
  containerSize?: { width: number; height: number }
}

// Helper function to clip a rectangle with a line
function clipRectangleWithLine(
  rect: { x: number; y: number; width: number; height: number },
  line: { start: { x: number; y: number }; end: { x: number; y: number } },
): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.width, y: rect.y },
    { x: rect.x + rect.width, y: rect.y + rect.height },
    { x: rect.x, y: rect.y + rect.height },
  ]

  const clippedPoints: { x: number; y: number }[] = []

  for (let i = 0; i < points.length; i++) {
    const p1 = points[i]
    const p2 = points[(i + 1) % points.length]

    const line1 = { start: p1, end: p2 }
    const intersection = getLineIntersection(line, line1)

    if (intersection) {
      clippedPoints.push(intersection)
    }

    // Check if the segment crosses the line and add the second point if it does
    const isP1Above = isPointAboveLine(p1, line)
    const isP2Above = isPointAboveLine(p2, line)

    if (isP1Above !== isP2Above) {
      if (isP1Above) {
        clippedPoints.push(p2)
      } else {
        clippedPoints.push(p1)
      }
    } else if (isP1Above) {
      clippedPoints.push(p1)
    }
  }

  // Remove duplicates
  const uniqueClippedPoints = Array.from(new Set(clippedPoints.map((p) => `${p.x},${p.y}`))).map((str) => {
    const [x, y] = str.split(",").map(Number)
    return { x, y }
  })

  return uniqueClippedPoints
}

// Helper function to get the intersection of two line segments
function getLineIntersection(
  line1: { start: { x: number; y: number }; end: { x: number; y: number } },
  line2: { start: { x: number; y: number }; end: { x: number; y: number } },
): { x: number; y: number } | null {
  const dx1 = line1.end.x - line1.start.x
  const dy1 = line1.end.y - line1.start.y
  const dx2 = line2.end.x - line2.start.x
  const dy2 = line2.end.y - line2.start.y

  const determinant = dx1 * dy2 - dx2 * dy1

  if (Math.abs(determinant) < 1e-6) {
    // Lines are parallel
    return null
  }

  const t = ((line2.start.x - line1.start.x) * dy2 - (line2.start.y - line1.start.y) * dx2) / determinant
  const u = -((line1.start.x - line2.start.x) * dy1 - (line1.start.y - line2.start.y) * dx1) / determinant

  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
    return {
      x: line1.start.x + t * dx1,
      y: line1.start.y + t * dy1,
    }
  }

  return null
}

// Helper function to determine if a point is above a line
function isPointAboveLine(
  point: { x: number; y: number },
  line: { start: { x: number; y: number }; end: { x: number; y: number } },
): boolean {
  return (
    (line.end.x - line.start.x) * (point.y - line.start.y) - (line.end.y - line.start.y) * (point.x - line.start.x) > 0
  )
}

// Helper function to generate clip-path for a compartment based on bevel
function getCompartmentClipPath(compartment: Compartment, bevelParams: any): string | undefined {
  if (!bevelParams || bevelParams.type === "back") {
    return undefined
  }

  const compartmentRect = { x: compartment.x, y: compartment.y, width: compartment.width, height: compartment.height }
  const clipped = clipRectangleWithLine(compartmentRect, bevelParams.line)

  if (clipped.length < 3) {
    return undefined
  }

  // FIX: Declare rect variable before using it
  const rect = compartmentRect

  const originalCorners = [
    { x: compartmentRect.x, y: compartmentRect.y },
    { x: compartment.x + compartment.width, y: rect.y },
    { x: compartment.x + compartment.width, y: rect.y + compartment.height },
    { x: compartment.x, y: rect.y + compartment.height },
  ]

  const approximatelyEquals = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const epsilon = 0.01
    return Math.abs(a.x - b.x) < epsilon && Math.abs(a.y - b.y) < epsilon
  }

  const isSameAsOriginal = originalCorners.every((corner) =>
    clipped.some((point) => approximatelyEquals(point, corner)),
  )

  if (isSameAsOriginal) {
    return undefined
  }

  const relativePoints = clipped.map((p) => ({
    x: ((p.x - compartment.x) / compartment.width) * 100,
    y: ((p.y - compartment.y) / compartment.height) * 100,
  }))

  const centroidX = relativePoints.reduce((sum, p) => sum + p.x, 0) / relativePoints.length
  const centroidY = relativePoints.reduce((sum, p) => sum + p.y, 0) / relativePoints.length

  relativePoints.sort((a, b) => {
    const angleA = Math.atan2(a.y - centroidY, a.x - centroidX)
    const angleB = Math.atan2(b.y - centroidY, b.x - centroidX)
    return angleA - angleB
  })

  return `polygon(${relativePoints.map((p) => `${p.x}% ${p.y}%`).join(", ")})`
}

export function Furniture2DStructureVisualizer({
  dimensions,
  shelfCount,
  columnCount,
  divisions,
  onDivisionAdd,
  onDivisionMove,
  onDivisionRemove,
  onDividersChange,
  baseConfig,
  existingDividers = [],
  bevelConfig,
  resetTrigger = 0,
  showStats = true,
  showInstructions = true,
  containerSize,
}: Furniture2DStructureVisualizerProps) {
  // Initialize compartments with proper structure
  const [compartments, setCompartments] = useState<Record<string, Compartment>>(() => {
    return {
      root: {
        id: "root",
        x: 0,
        y: 0,
        width: dimensions.width,
        height: dimensions.height,
        children: [],
        dividers: [],
        level: 0,
      },
    }
  })

  const [selectedCompartment, setSelectedCompartment] = useState<string | null>(null)
  const [selectedDivider, setSelectedDivider] = useState<string | null>(null)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [draggedDivider, setDraggedDivider] = useState<string | null>(null)
  const [hoveredElement, setHoveredElement] = useState<string | null>(null)
  const [clickPosition, setClickPosition] = useState<{ x: number; y: number } | null>(null)
  const [inputPosition, setInputPosition] = useState<string>("")
  const [isDragging, setIsDragging] = useState(false)
  const [dragMeasurements, setDragMeasurements] = useState<{
    side1: { value: number; x: number; y: number }
    side2: { value: number; x: number; y: number }
    type: "horizontal" | "vertical"
  } | null>(null)

  const containerRef = useRef<HTMLDivElement>(null)
  const dragStateRef = useRef<{
    isDragging: boolean
    dividerId: string | null
    compartmentId: string | null
    startPosition: number
  }>({
    isDragging: false,
    dividerId: null,
    compartmentId: null,
    startPosition: 0,
  })

  // Use a ref to track if we need to notify parent of changes
  const pendingNotificationRef = useRef<boolean>(false)

  // Scale for display (fit in responsive width, accounting for base height)
  const baseHeight = baseConfig && baseConfig.type !== "standard" ? baseConfig.height : 0
  const totalHeight = dimensions.height + baseHeight
  const maxWidth = containerSize ? containerSize.width : 280
  const maxHeight = containerSize ? containerSize.height : undefined

  let scale: number
  let displayWidth: number
  let displayHeight: number

  if (containerSize) {
    // When containerSize is provided, fit within the fixed container
    const scaleByWidth = containerSize.width / dimensions.width
    const scaleByHeight = containerSize.height / totalHeight
    scale = Math.min(scaleByWidth, scaleByHeight)
    displayWidth = dimensions.width * scale
    displayHeight = dimensions.height * scale
  } else {
    // Default behavior - scale to maxWidth
    scale = maxWidth / Math.max(dimensions.width, totalHeight)
    displayWidth = dimensions.width * scale
    displayHeight = dimensions.height * scale
  }

  const displayBaseHeight = baseHeight * scale

  // Get all leaf compartments (compartments without children)
  const getLeafCompartments = useCallback(() => {
    return Object.values(compartments).filter((comp) => comp.children.length === 0)
  }, [compartments])

  const clampHeightToFurniture = useCallback(
    (value: number | undefined) =>
      Math.max(0, Math.min(dimensions.height, typeof value === "number" ? value : dimensions.height)),
    [dimensions.height],
  )

  const clampDepthToFurniture = useCallback(
    (value: number | undefined) =>
      Math.max(0, Math.min(dimensions.depth, typeof value === "number" ? value : dimensions.depth)),
    [dimensions.depth],
  )

  const computeLineYAtX = useCallback(
    (line: { start: { x: number; y: number }; end: { x: number; y: number } }, x: number) => {
      const dx = line.end.x - line.start.x
      if (Math.abs(dx) < 1e-6) {
        return Math.min(line.start.y, line.end.y)
      }
      const t = (x - line.start.x) / dx
      return line.start.y + (line.end.y - line.start.y) * t
    },
    [],
  )

  const getDividerAbsolutePosition = useCallback((divider: Divider, compartment: Compartment): number => {
    if (divider.type === "horizontal") {
      return compartment.y + compartment.height * divider.position
    } else {
      return compartment.x + compartment.width * divider.position
    }
  }, [])

  const getRelativePositionFromAbsolute = useCallback(
    (absolutePos: number, dividerType: "horizontal" | "vertical", compartment: Compartment): number => {
      if (dividerType === "horizontal") {
        const relative = (absolutePos - compartment.y) / compartment.height
        return Math.max(0.1, Math.min(0.9, relative))
      } else {
        const relative = (absolutePos - compartment.x) / compartment.width
        return Math.max(0.1, Math.min(0.9, relative))
      }
    },
    [],
  )

  const bevelParams = useMemo(() => {
    if (!bevelConfig || bevelConfig.bevel === "without") {
      return null
    }

    if (bevelConfig.bevel === "left") {
      const leftHeight = clampHeightToFurniture(bevelConfig.leftSideHeight)
      const topHeight = clampHeightToFurniture(bevelConfig.topHeight)
      return {
        type: "left" as const,
        line: {
          start: { x: 0, y: dimensions.height - leftHeight },
          end: { x: dimensions.width, y: dimensions.height - topHeight },
        },
        heights: {
          left: leftHeight,
          top: topHeight,
        },
      }
    }

    if (bevelConfig.bevel === "right") {
      const rightHeight = clampHeightToFurniture(bevelConfig.rightSideHeight)
      const topHeight = clampHeightToFurniture(bevelConfig.topHeight)
      return {
        type: "right" as const,
        line: {
          start: { x: 0, y: dimensions.height - topHeight },
          end: { x: dimensions.width, y: dimensions.height - rightHeight },
        },
        heights: {
          right: rightHeight,
          top: topHeight,
        },
      }
    }

    if (bevelConfig.bevel === "back") {
      const backHeight = clampHeightToFurniture(bevelConfig.backHeight)
      const backDepth = clampDepthToFurniture(bevelConfig.backDepthUpper)
      return {
        type: "back" as const,
        bevelStartY: dimensions.height - backHeight,
        bevelDepth: backDepth,
      }
    }

    return null
  }, [bevelConfig, clampDepthToFurniture, clampHeightToFurniture, dimensions.height, dimensions.width])

  const containerClipPath = useMemo(() => {
    if (!bevelParams) {
      return undefined
    }

    if (bevelParams.type === "left" || bevelParams.type === "right") {
      const startYDisplay = bevelParams.line.start.y * scale
      const endYDisplay = bevelParams.line.end.y * scale

      const points = [
        `0px ${startYDisplay}px`,
        `0px ${displayHeight}px`,
        `${displayWidth}px ${displayHeight}px`,
        `${displayWidth}px ${endYDisplay}px`,
      ]

      return `polygon(${points.join(", ")})`
    }

    if (bevelParams.type === "back") {
      const bevelDepthDisplay = (bevelParams.bevelDepth / dimensions.width) * displayWidth
      const bevelStartYDisplay = bevelParams.bevelStartY * scale

      const points = [
        "0px 0px",
        `0px ${displayHeight}px`,
        `${displayWidth}px ${displayHeight}px`,
        `${displayWidth}px 0px`,
        `${displayWidth - bevelDepthDisplay}px 0px`,
        `${displayWidth - bevelDepthDisplay}px ${bevelStartYDisplay}px`,
        `0px ${bevelStartYDisplay}px`,
      ]

      return `polygon(${points.join(", ")})`
    }

    return undefined
  }, [bevelParams, displayHeight, displayWidth, dimensions.width, scale])

  // Get effective compartment bounds considering bevel
  const getEffectiveCompartmentBounds = useCallback(
    (compartment: Compartment) => {
      if (!bevelParams || bevelParams.type === "back") {
        return {
          x: compartment.x,
          y: compartment.y,
          width: compartment.width,
          height: compartment.height,
        }
      }

      const clipped = clipRectangleWithLine(compartment, bevelParams.line)
      if (clipped.length < 3) {
        return {
          x: compartment.x,
          y: compartment.y,
          width: 0,
          height: 0,
        }
      }

      const xs = clipped.map((p) => p.x)
      const ys = clipped.map((p) => p.y)

      const minX = Math.min(...xs)
      const maxX = Math.max(...xs)
      const minY = Math.min(...ys)
      const maxY = Math.max(...ys)

      return {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY,
      }
    },
    [bevelParams],
  )

  // Find which compartment contains a point
  const findCompartmentAtPoint = useCallback(
    (x: number, y: number) => {
      const leafCompartments = getLeafCompartments()

      for (const comp of leafCompartments) {
        const inBounds = x >= comp.x && x <= comp.x + comp.width && y >= comp.y && y <= comp.y + comp.height
        if (inBounds) {
          return comp
        }
      }
      return null
    },
    [getLeafCompartments],
  )

  const collectDividersWithAbsolutePositions = useCallback(
    (
      compartments: Record<string, Compartment>,
      startCompId: string,
      excludeDividerId?: string,
    ): Array<{ divider: Divider; absolutePosition: number }> => {
      const result: Array<{ divider: Divider; absolutePosition: number }> = []

      const collectFromCompartment = (compId: string) => {
        const comp = compartments[compId]
        if (!comp) return

        // Collect dividers from this compartment (excluding the one being dragged)
        for (const divider of comp.dividers) {
          if (divider.id !== excludeDividerId) {
            result.push({
              divider: { ...divider },
              absolutePosition: getDividerAbsolutePosition(divider, comp),
            })
          }
        }

        // Recursively collect from children
        for (const childId of comp.children) {
          collectFromCompartment(childId)
        }
      }

      // Start from children of the changed compartment, not the compartment itself
      const comp = compartments[startCompId]
      if (comp) {
        for (const childId of comp.children) {
          collectFromCompartment(childId)
        }
      }

      return result
    },
    [getDividerAbsolutePosition],
  )

  // Recursively update all descendant compartments when a divider moves
  const updateAllCompartments = useCallback(
    (
      compartments: Record<string, Compartment>,
      changedCompartmentId: string,
      preservedDividers?: Array<{ divider: Divider; absolutePosition: number }>,
    ): Record<string, Compartment> => {
      const updatedCompartments = { ...compartments }

      // Function to recursively update a compartment and all its descendants
      const updateCompartmentAndChildren = (compId: string) => {
        const comp = updatedCompartments[compId]
        if (!comp || comp.children.length === 0) {
          return
        }

        // Update direct children based on this compartment's dividers
        comp.dividers.forEach((divider) => {
          const child1Id = `${compId}-1`
          const child2Id = `${compId}-2`

          if (updatedCompartments[child1Id] && updatedCompartments[child2Id]) {
            if (divider.type === "horizontal") {
              const splitY = comp.y + comp.height * divider.position

              updatedCompartments[child1Id] = {
                ...updatedCompartments[child1Id],
                x: comp.x,
                y: comp.y,
                width: comp.width,
                height: comp.height * divider.position,
              }

              updatedCompartments[child2Id] = {
                ...updatedCompartments[child2Id],
                x: comp.x,
                y: splitY,
                width: comp.width,
                height: comp.height * (1 - divider.position),
              }
            } else {
              // vertical divider
              const splitX = comp.x + comp.width * divider.position

              updatedCompartments[child1Id] = {
                ...updatedCompartments[child1Id],
                x: comp.x,
                y: comp.y,
                width: comp.width * divider.position,
                height: comp.height,
              }

              updatedCompartments[child2Id] = {
                ...updatedCompartments[child2Id],
                x: splitX,
                y: comp.y,
                width: comp.width * (1 - divider.position),
                height: comp.height,
              }
            }

            // Recursively update children of these children
            updateCompartmentAndChildren(child1Id)
            updateCompartmentAndChildren(child2Id)
          }
        })
      }

      // Start updating from the changed compartment
      updateCompartmentAndChildren(changedCompartmentId)

      if (preservedDividers && preservedDividers.length > 0) {
        for (const { divider, absolutePosition } of preservedDividers) {
          const targetComp = updatedCompartments[divider.compartmentId]
          if (targetComp) {
            // Calculate new relative position based on updated compartment bounds
            const newRelativePosition = getRelativePositionFromAbsolute(absolutePosition, divider.type, targetComp)

            // Update the divider's position in the compartment
            updatedCompartments[divider.compartmentId] = {
              ...updatedCompartments[divider.compartmentId],
              dividers: updatedCompartments[divider.compartmentId].dividers.map((d) =>
                d.id === divider.id ? { ...d, position: newRelativePosition } : d,
              ),
            }
          }
        }
      }

      return updatedCompartments
    },
    [getRelativePositionFromAbsolute],
  )

  // Function to notify parent of divider changes - only called in effects
  const notifyParentOfChanges = useCallback(
    (compartmentsToCheck: Record<string, Compartment>) => {
      if (onDividersChange) {
        const allDividers = Object.values(compartmentsToCheck).flatMap((comp) => comp.dividers)
        onDividersChange(allDividers)
      }
    },
    [onDividersChange],
  )

  // Effect to handle pending notifications
  useEffect(() => {
    if (pendingNotificationRef.current) {
      pendingNotificationRef.current = false
      notifyParentOfChanges(compartments)
    }
  }, [compartments, notifyParentOfChanges])

  // Reset compartments when dimensions change
  useEffect(() => {
    const rootCompartment = {
      id: "root",
      x: 0,
      y: 0,
      width: dimensions.width,
      height: dimensions.height,
      children: [],
      dividers: [],
      level: 0,
    }

    setCompartments({ root: rootCompartment })
  }, [dimensions.width, dimensions.height])

  // Load existing dividers when they are provided
  useEffect(() => {
    if (existingDividers && existingDividers.length > 0) {
      console.log("🔄 Loading existing dividers:", existingDividers)

      // Rebuild compartments from existing dividers
      const newCompartments: Record<string, Compartment> = {
        root: {
          id: "root",
          x: 0,
          y: 0,
          width: dimensions.width,
          height: dimensions.height,
          children: [],
          dividers: [],
          level: 0,
        },
      }

      // Group dividers by compartment
      const dividersByCompartment: Record<string, Divider[]> = {}
      existingDividers.forEach((divider) => {
        if (!dividersByCompartment[divider.compartmentId]) {
          dividersByCompartment[divider.compartmentId] = []
        }
        dividersByCompartment[divider.compartmentId].push(divider)
      })

      // Recursively rebuild compartments
      const rebuildCompartment = (compartmentId: string, compartment: Compartment) => {
        const compartmentDividers = dividersByCompartment[compartmentId] || []

        if (compartmentDividers.length > 0) {
          // For now, handle single divider per compartment (can be extended)
          const divider = compartmentDividers[0]
          const child1Id = `${compartmentId}-1`
          const child2Id = `${compartmentId}-2`

          let child1: Compartment, child2: Compartment

          if (divider.type === "horizontal") {
            const splitY = compartment.y + compartment.height * divider.position

            child1 = {
              id: child1Id,
              x: compartment.x,
              y: compartment.y,
              width: compartment.width,
              height: compartment.height * divider.position,
              parentId: compartmentId,
              children: [],
              dividers: [],
              level: compartment.level + 1,
            }

            child2 = {
              id: child2Id,
              x: compartment.x,
              y: splitY,
              width: compartment.width,
              height: compartment.height * (1 - divider.position),
              parentId: compartmentId,
              children: [],
              dividers: [],
              level: compartment.level + 1,
            }
          } else {
            const splitX = compartment.x + compartment.width * divider.position

            child1 = {
              id: child1Id,
              x: compartment.x,
              y: compartment.y,
              width: compartment.width * divider.position,
              height: compartment.height,
              parentId: compartmentId,
              children: [],
              dividers: [],
              level: compartment.level + 1,
            }

            child2 = {
              id: child2Id,
              x: splitX,
              y: compartment.y,
              width: compartment.width * (1 - divider.position),
              height: compartment.height,
              parentId: compartmentId,
              children: [],
              dividers: [],
              level: compartment.level + 1,
            }
          }

          // Update parent compartment
          newCompartments[compartmentId] = {
            ...compartment,
            dividers: compartmentDividers,
            children: [child1Id, child2Id],
          }

          // Add child compartments
          newCompartments[child1Id] = child1
          newCompartments[child2Id] = child2

          // Recursively process children
          rebuildCompartment(child1Id, child1)
          rebuildCompartment(child2Id, child2)
        }
      }

      rebuildCompartment("root", newCompartments.root)
      setCompartments(newCompartments)
      console.log("✅ Successfully rebuilt compartments from existing dividers")
    } else {
      // Reset to default state when no existing dividers
      const rootCompartment = {
        id: "root",
        x: 0,
        y: 0,
        width: dimensions.width,
        height: dimensions.height,
        children: [],
        dividers: [],
        level: 0,
      }
      setCompartments({ root: rootCompartment })
      console.log("🔄 Reset to default compartments (no existing dividers)")
    }
  }, [existingDividers, dimensions.width, dimensions.height])

  useEffect(() => {
    if (resetTrigger > 0) {
      resetAllDividers()
    }
  }, [resetTrigger])

  const handleCanvasClick = useCallback(
    (event: React.MouseEvent) => {
      if (isDragging) return

      if (!containerRef.current) {
        return
      }

      const rect = containerRef.current.getBoundingClientRect()
      // Convert from display space to furniture space
      const displayX = event.clientX - rect.left
      const displayY = event.clientY - rect.top

      // Transform from display coordinates to furniture coordinates
      const x = displayX / scale
      const y = displayY / scale

      console.log("[v0] Click at display:", { displayX, displayY }, "furniture:", { x, y }, "scale:", scale)

      const compartment = findCompartmentAtPoint(x, y)

      console.log(
        "[v0] Found compartment:",
        compartment?.id,
        compartment
          ? { bounds: { x: compartment.x, y: compartment.y, width: compartment.width, height: compartment.height } }
          : null,
      )

      if (compartment && compartment.children.length === 0) {
        const relativeX = x - compartment.x
        const relativeY = y - compartment.y

        console.log("[v0] Relative position in compartment:", { relativeX, relativeY })

        setSelectedCompartment(compartment.id)
        setClickPosition({
          x: relativeX,
          y: relativeY,
        })

        setShowAddDialog(true)
      } else {
        // Clear selection if clicking outside
        setSelectedCompartment(null)
        setClickPosition(null)
      }
    },
    [scale, isDragging, findCompartmentAtPoint],
  )

  const addDivider = useCallback(
    (type: "horizontal" | "vertical") => {
      if (!selectedCompartment || !clickPosition) {
        return
      }

      const compartment = compartments[selectedCompartment]
      if (!compartment || compartment.children.length > 0) {
        return
      }

      let position = type === "horizontal" ? clickPosition.y / compartment.height : clickPosition.x / compartment.width

      // If user entered a specific position, use that instead
      if (inputPosition) {
        const inputValue = Number.parseFloat(inputPosition)
        if (!isNaN(inputValue)) {
          if (type === "horizontal") {
            position = inputValue / compartment.height
          } else {
            position = inputValue / compartment.width
          }
        }
      }

      // Ensure position is within valid range
      position = Math.max(0.1, Math.min(0.9, position))

      const newDivider: Divider = {
        id: `divider-${Date.now()}`,
        type,
        position,
        compartmentId: selectedCompartment,
      }

      // Create child compartments
      const child1Id = `${selectedCompartment}-1`
      const child2Id = `${selectedCompartment}-2`

      let child1: Compartment, child2: Compartment

      if (type === "horizontal") {
        const splitY = compartment.y + compartment.height * position

        child1 = {
          id: child1Id,
          x: compartment.x,
          y: compartment.y,
          width: compartment.width,
          height: compartment.height * position,
          parentId: selectedCompartment,
          children: [],
          dividers: [],
          level: compartment.level + 1,
        }

        child2 = {
          id: child2Id,
          x: compartment.x,
          y: splitY,
          width: compartment.width,
          height: compartment.height * (1 - position),
          parentId: selectedCompartment,
          children: [],
          dividers: [],
          level: compartment.level + 1,
        }
      } else {
        const splitX = compartment.x + compartment.width * position

        child1 = {
          id: child1Id,
          x: compartment.x,
          y: compartment.y,
          width: compartment.width * position,
          height: compartment.height,
          parentId: selectedCompartment,
          children: [],
          dividers: [],
          level: compartment.level + 1,
        }

        child2 = {
          id: child2Id,
          x: splitX,
          y: compartment.y,
          width: compartment.width * (1 - position),
          height: compartment.height,
          parentId: selectedCompartment,
          children: [],
          dividers: [],
          level: compartment.level + 1,
        }
      }

      setCompartments((prev) => {
        const newCompartments = {
          ...prev,
          [selectedCompartment]: {
            ...prev[selectedCompartment],
            dividers: [...prev[selectedCompartment].dividers, newDivider],
            children: [child1Id, child2Id],
          },
          [child1Id]: child1,
          [child2Id]: child2,
        }

        // Mark that we need to notify parent
        pendingNotificationRef.current = true

        return newCompartments
      })

      setShowAddDialog(false)
      setSelectedCompartment(null)
      setClickPosition(null)
      setInputPosition("")
    },
    [selectedCompartment, clickPosition, compartments, inputPosition],
  )

  const handleDividerMouseDown = useCallback(
    (dividerId: string, event: React.MouseEvent) => {
      event.stopPropagation()

      console.log("[v0] Starting drag for divider:", dividerId)

      setSelectedDivider(dividerId)
      setDraggedDivider(dividerId)
      setIsDragging(true)

      // Find the compartment containing this divider
      const compartment = Object.values(compartments).find((comp) => comp.dividers.some((d) => d.id === dividerId))

      if (!compartment) {
        console.log("[v0] No compartment found for divider:", dividerId)
        return
      }

      const divider = compartment.dividers.find((d) => d.id === dividerId)
      if (!divider) {
        console.log("[v0] Divider not found:", dividerId)
        return
      }

      // Store drag state
      dragStateRef.current = {
        isDragging: true,
        dividerId,
        compartmentId: compartment.id,
        startPosition: divider.position,
      }

      let currentCompartments = compartments

      const preservedDividers = collectDividersWithAbsolutePositions(compartments, compartment.id, dividerId)

      console.log("[v0] Found compartment:", compartment.id, "with divider at position:", divider.position)
      console.log("[v0] Preserving", preservedDividers.length, "child dividers")

      const handleMouseMove = (e: MouseEvent) => {
        if (!containerRef.current || !dragStateRef.current.isDragging) return

        const rect = containerRef.current.getBoundingClientRect()
        const x = (e.clientX - rect.left) / scale
        const y = (e.clientY - rect.top) / scale

        const targetCompartment = currentCompartments[compartment.id]
        if (!targetCompartment) return

        const relativeX = x - targetCompartment.x
        const relativeY = y - targetCompartment.y

        const newPosition =
          divider.type === "horizontal"
            ? Math.max(0.1, Math.min(0.9, relativeY / targetCompartment.height))
            : Math.max(0.1, Math.min(0.9, relativeX / targetCompartment.width))

        // Calculate measurements for display
        if (divider.type === "horizontal") {
          const side1Value = Math.round(targetCompartment.height * newPosition)
          const side2Value = Math.round(targetCompartment.height * (1 - newPosition))
          const centerY = (targetCompartment.y + targetCompartment.height * newPosition) * scale
          const centerX = (targetCompartment.x + targetCompartment.width * 0.5) * scale

          setDragMeasurements({
            side1: {
              value: side1Value,
              x: centerX,
              y: centerY - 30,
            },
            side2: {
              value: side2Value,
              x: centerX,
              y: centerY + 20,
            },
            type: "horizontal",
          })
        } else {
          const side1Value = Math.round(targetCompartment.width * newPosition)
          const side2Value = Math.round(targetCompartment.width * (1 - newPosition))
          const centerX = (targetCompartment.x + targetCompartment.width * newPosition) * scale
          const centerY = (targetCompartment.y + targetCompartment.height * 0.5) * scale

          setDragMeasurements({
            side1: {
              value: side1Value,
              x: centerX - 40,
              y: centerY,
            },
            side2: {
              value: side2Value,
              x: centerX + 40,
              y: centerY,
            },
            type: "vertical",
          })
        }

        setCompartments((prev) => {
          // Only update the divider in this specific compartment
          const updatedCompartments = {
            ...prev,
            [compartment.id]: {
              ...prev[compartment.id],
              dividers: prev[compartment.id].dividers.map((d) =>
                d.id === dividerId ? { ...d, position: newPosition } : d,
              ),
            },
          }

          const finalCompartments = updateAllCompartments(updatedCompartments, compartment.id, preservedDividers)
          currentCompartments = finalCompartments
          return finalCompartments
        })
      }

      const handleMouseUp = () => {
        console.log("[v0] Ending drag for divider:", dividerId)

        // Clear drag state
        dragStateRef.current = {
          isDragging: false,
          dividerId: null,
          compartmentId: null,
          startPosition: 0,
        }

        setDraggedDivider(null)
        setDragMeasurements(null)

        notifyParentOfChanges(currentCompartments)

        // Small delay to ensure state is updated before clearing isDragging
        setTimeout(() => {
          setIsDragging(false)
        }, 50)

        document.removeEventListener("mousemove", handleMouseMove)
        document.removeEventListener("mouseup", handleMouseUp)
      }

      document.addEventListener("mousemove", handleMouseMove)
      document.addEventListener("mouseup", handleMouseUp)
    },
    [compartments, scale, updateAllCompartments, notifyParentOfChanges, collectDividersWithAbsolutePositions],
  )

  const handleDividerTouchStart = useCallback(
    (dividerId: string, event: React.TouchEvent) => {
      event.stopPropagation()

      console.log("[v0] Starting touch drag for divider:", dividerId)

      setSelectedDivider(dividerId)
      setDraggedDivider(dividerId)
      setIsDragging(true)

      // Find the compartment containing this divider
      const compartment = Object.values(compartments).find((comp) => comp.dividers.some((d) => d.id === dividerId))

      if (!compartment) {
        console.log("[v0] No compartment found for divider:", dividerId)
        return
      }

      const divider = compartment.dividers.find((d) => d.id === dividerId)
      if (!divider) {
        console.log("[v0] Divider not found:", dividerId)
        return
      }

      // Store drag state
      dragStateRef.current = {
        isDragging: true,
        dividerId,
        compartmentId: compartment.id,
        startPosition: divider.position,
      }

      let currentCompartments = compartments

      const preservedDividers = collectDividersWithAbsolutePositions(compartments, compartment.id, dividerId)

      console.log("[v0] Touch: Found compartment:", compartment.id, "with divider at position:", divider.position)
      console.log("[v0] Touch: Preserving", preservedDividers.length, "child dividers")

      const handleTouchMove = (e: TouchEvent) => {
        if (!containerRef.current || !dragStateRef.current.isDragging) return

        const touch = e.touches[0]
        if (!touch) return

        const rect = containerRef.current.getBoundingClientRect()
        const x = (touch.clientX - rect.left) / scale
        const y = (touch.clientY - rect.top) / scale

        const targetCompartment = currentCompartments[compartment.id]
        if (!targetCompartment) return

        const relativeX = x - targetCompartment.x
        const relativeY = y - targetCompartment.y

        const newPosition =
          divider.type === "horizontal"
            ? Math.max(0.1, Math.min(0.9, relativeY / targetCompartment.height))
            : Math.max(0.1, Math.min(0.9, relativeX / targetCompartment.width))

        // Calculate measurements for display
        if (divider.type === "horizontal") {
          const side1Value = Math.round(targetCompartment.height * newPosition)
          const side2Value = Math.round(targetCompartment.height * (1 - newPosition))
          const centerY = (targetCompartment.y + targetCompartment.height * newPosition) * scale
          const centerX = (targetCompartment.x + targetCompartment.width * 0.5) * scale

          setDragMeasurements({
            side1: {
              value: side1Value,
              x: centerX,
              y: centerY - 30,
            },
            side2: {
              value: side2Value,
              x: centerX,
              y: centerY + 20,
            },
            type: "horizontal",
          })
        } else {
          const side1Value = Math.round(targetCompartment.width * newPosition)
          const side2Value = Math.round(targetCompartment.width * (1 - newPosition))
          const centerX = (targetCompartment.x + targetCompartment.width * newPosition) * scale
          const centerY = (targetCompartment.y + targetCompartment.height * 0.5) * scale

          setDragMeasurements({
            side1: {
              value: side1Value,
              x: centerX - 40,
              y: centerY,
            },
            side2: {
              value: side2Value,
              x: centerX + 40,
              y: centerY,
            },
            type: "vertical",
          })
        }

        setCompartments((prev) => {
          // Only update the divider in this specific compartment
          const updatedCompartments = {
            ...prev,
            [compartment.id]: {
              ...prev[compartment.id],
              dividers: prev[compartment.id].dividers.map((d) =>
                d.id === dividerId ? { ...d, position: newPosition } : d,
              ),
            },
          }

          const finalCompartments = updateAllCompartments(updatedCompartments, compartment.id, preservedDividers)
          currentCompartments = finalCompartments
          return finalCompartments
        })
      }

      const handleTouchEnd = () => {
        console.log("[v0] Ending touch drag for divider:", dividerId)

        // Clear drag state
        dragStateRef.current = {
          isDragging: false,
          dividerId: null,
          compartmentId: null,
          startPosition: 0,
        }

        setDraggedDivider(null)
        setDragMeasurements(null)

        notifyParentOfChanges(currentCompartments)

        // Small delay to ensure state is updated before clearing isDragging
        setTimeout(() => {
          setIsDragging(false)
        }, 50)

        document.removeEventListener("touchmove", handleTouchMove)
        document.removeEventListener("touchend", handleTouchEnd)
      }

      document.addEventListener("touchmove", handleTouchMove, { passive: true })
      document.addEventListener("touchend", handleTouchEnd)
    },
    [compartments, scale, updateAllCompartments, notifyParentOfChanges, collectDividersWithAbsolutePositions],
  )

  const handleDividerClick = useCallback(
    (dividerId: string, event: React.MouseEvent) => {
      event.stopPropagation()
      event.preventDefault()
      setSelectedDivider(selectedDivider === dividerId ? null : dividerId)
    },
    [selectedDivider],
  )

  const removeDivider = useCallback(
    (dividerId: string) => {
      // Find the compartment containing this divider
      const compartment = Object.values(compartments).find((comp) => comp.dividers.some((d) => d.id === dividerId))

      if (compartment) {
        const child1Id = `${compartment.id}-1`
        const child2Id = `${compartment.id}-2`

        setCompartments((prev) => {
          const newCompartments = { ...prev }
          const child1 = prev[child1Id]
          const child2 = prev[child2Id]

          // This ensures only dividers that were directly dependent on the deleted divider are affected
          const collectDirectChildDividers = (compId: string): Divider[] => {
            const comp = newCompartments[compId]
            if (!comp) return []

            // Get dividers from this compartment and remap their position relative to parent
            return comp.dividers.map((d) => ({
              ...d,
              id: `divider-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, // New unique ID
              compartmentId: compartment.id, // Remap to parent compartment
              // Recalculate position relative to parent compartment
              position:
                d.type === "horizontal"
                  ? (comp.y - compartment.y + comp.height * d.position) / compartment.height
                  : (comp.x - compartment.x + comp.width * d.position) / compartment.width,
            }))
          }

          const collectAllSubtreeDividers = (compId: string): Divider[] => {
            const comp = newCompartments[compId]
            if (!comp) return []

            const ownDividers = comp.dividers.map((d) => ({
              ...d,
              id: `divider-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              compartmentId: compartment.id,
              position:
                d.type === "horizontal"
                  ? (comp.y - compartment.y + comp.height * d.position) / compartment.height
                  : (comp.x - compartment.x + comp.width * d.position) / compartment.width,
            }))

            const childDividers = comp.children.flatMap((childId) => collectAllSubtreeDividers(childId))

            return [...ownDividers, ...childDividers]
          }

          // Collect dividers from both children before removing them
          const preservedDividers: Divider[] = []
          if (child1) {
            preservedDividers.push(...collectAllSubtreeDividers(child1Id))
          }
          if (child2) {
            preservedDividers.push(...collectAllSubtreeDividers(child2Id))
          }

          // Remove child compartments and their descendants recursively
          const removeCompartmentAndChildren = (compId: string) => {
            const comp = newCompartments[compId]
            if (comp) {
              comp.children.forEach(removeCompartmentAndChildren)
              delete newCompartments[compId]
            }
          }

          removeCompartmentAndChildren(child1Id)
          removeCompartmentAndChildren(child2Id)

          newCompartments[compartment.id] = {
            ...prev[compartment.id],
            dividers: [],
            children: [],
          }

          // Sort dividers by their position to maintain proper order
          const sortedDividers = preservedDividers.sort((a, b) => a.position - b.position)

          // Helper function to add a divider to the appropriate leaf compartment
          const addDividerToStructure = (divider: Divider) => {
            // Find the leaf compartment that contains this divider's position
            const findLeafCompartmentForDivider = (compId: string): string | null => {
              const comp = newCompartments[compId]
              if (!comp) return null

              // Check if this compartment contains the divider position
              const dividerAbsPos =
                divider.type === "horizontal"
                  ? compartment.y + compartment.height * divider.position
                  : compartment.x + compartment.width * divider.position

              const isInside =
                divider.type === "horizontal"
                  ? dividerAbsPos >= comp.y && dividerAbsPos <= comp.y + comp.height
                  : dividerAbsPos >= comp.x && dividerAbsPos <= comp.x + comp.width

              if (!isInside) return null

              // If this is a leaf (no children), return it
              if (comp.children.length === 0) {
                return compId
              }

              // Otherwise, check children
              for (const childId of comp.children) {
                const result = findLeafCompartmentForDivider(childId)
                if (result) return result
              }

              return null
            }

            const targetCompId = findLeafCompartmentForDivider(compartment.id)
            if (!targetCompId) return

            const targetComp = newCompartments[targetCompId]
            if (!targetComp) return

            // Calculate the relative position within the target compartment
            const dividerAbsPos =
              divider.type === "horizontal"
                ? compartment.y + compartment.height * divider.position
                : compartment.x + compartment.width * divider.position

            const relativePosition =
              divider.type === "horizontal"
                ? (dividerAbsPos - targetComp.y) / targetComp.height
                : (dividerAbsPos - targetComp.x) / targetComp.width

            // Clamp position to valid range
            const clampedPosition = Math.max(0.1, Math.min(0.9, relativePosition))

            const newDividerId = `divider-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
            const newChild1Id = `${targetCompId}-1`
            const newChild2Id = `${targetCompId}-2`

            let child1: Compartment, child2: Compartment

            if (divider.type === "horizontal") {
              const splitY = targetComp.y + targetComp.height * clampedPosition

              child1 = {
                id: newChild1Id,
                x: targetComp.x,
                y: targetComp.y,
                width: targetComp.width,
                height: targetComp.height * clampedPosition,
                parentId: targetCompId,
                children: [],
                dividers: [],
                level: targetComp.level + 1,
              }

              child2 = {
                id: newChild2Id,
                x: targetComp.x,
                y: splitY,
                width: targetComp.width,
                height: targetComp.height * (1 - clampedPosition),
                parentId: targetCompId,
                children: [],
                dividers: [],
                level: targetComp.level + 1,
              }
            } else {
              const splitX = targetComp.x + targetComp.width * clampedPosition

              child1 = {
                id: newChild1Id,
                x: targetComp.x,
                y: targetComp.y,
                width: targetComp.width * clampedPosition,
                height: targetComp.height,
                parentId: targetCompId,
                children: [],
                dividers: [],
                level: targetComp.level + 1,
              }

              child2 = {
                id: newChild2Id,
                x: splitX,
                y: targetComp.y,
                width: targetComp.width * (1 - clampedPosition),
                height: targetComp.height,
                parentId: targetCompId,
                children: [],
                dividers: [],
                level: targetComp.level + 1,
              }
            }

            // Add the new divider to target compartment
            newCompartments[targetCompId] = {
              ...targetComp,
              dividers: [
                {
                  id: newDividerId,
                  type: divider.type,
                  position: clampedPosition,
                  compartmentId: targetCompId,
                },
              ],
              children: [newChild1Id, newChild2Id],
            }

            newCompartments[newChild1Id] = child1
            newCompartments[newChild2Id] = child2
          }

          // Re-add each preserved divider
          for (const divider of sortedDividers) {
            addDividerToStructure(divider)
          }

          // Mark that we need to notify parent
          pendingNotificationRef.current = true

          return newCompartments
        })
      }

      setSelectedDivider(null)
    },
    [compartments],
  )

  const resetAllDividers = useCallback(() => {
    const newCompartments = {
      root: {
        id: "root",
        x: 0,
        y: 0,
        width: dimensions.width,
        height: dimensions.height,
        children: [],
        dividers: [],
        level: 0,
      },
    }

    setCompartments(newCompartments)
    setSelectedDivider(null)
    setSelectedCompartment(null)

    // Mark that we need to notify parent
    pendingNotificationRef.current = true
  }, [dimensions])

  const leafCompartments = getLeafCompartments()

  const selectedBaseLabel = baseConfig?.label || (baseConfig?.type === "standard" ? "standard" : baseConfig?.type)

  const stats = {
    horizontal: Object.values(compartments).reduce(
      (count, comp) => count + comp.dividers.filter((d) => d.type === "horizontal").length,
      0,
    ),
    vertical: Object.values(compartments).reduce(
      (count, comp) => count + comp.dividers.filter((d) => d.type === "vertical").length,
      0,
    ),
    compartments: leafCompartments.length,
    baseType:
      baseConfig && baseConfig.category && baseConfig.category !== "foundations"
        ? `${baseConfig.category}: ${selectedBaseLabel}`
        : selectedBaseLabel || "standard",
  }

  const clampToRange = useCallback((value: number, min: number, max: number) => {
    if (Number.isNaN(value)) return min
    return Math.min(Math.max(value, min), max)
  }, [])

  // Render base based on type
  const renderBase = () => {
    if (!baseConfig) return null

    if (baseConfig.category && baseConfig.category !== "foundations") {
      const placement = baseConfig.placement
      if (!placement) {
        return null
      }

      const ratio = placement.heightRatio ?? 0.5
      const anchor = displayHeight * (1 - ratio)
      const insetPx = (placement.insetCm ?? 0) * scale
      const accessoryColors =
        baseConfig.category === "supports"
          ? { fill: "rgba(124, 58, 237, 0.75)", stroke: "rgba(88, 28, 135, 0.85)", label: "#6b21a8" }
          : { fill: "rgba(59, 130, 246, 0.75)", stroke: "rgba(37, 99, 235, 0.85)", label: "#1d4ed8" }

      const label = baseConfig.label || "Accessory"

      const getTop = (elementHeight: number) => {
        let top = anchor - elementHeight / 2
        if (placement.align === "top") {
          top = anchor
        } else if (placement.align === "bottom") {
          top = anchor - elementHeight
        }
        return clampToRange(top, 0, Math.max(displayHeight - elementHeight, 0))
      }

      const commonLabel = (topPosition: number) => (
        <div
          className="absolute text-[10px] font-semibold uppercase tracking-wide"
          style={{
            left: 8,
            top: clampToRange(topPosition - 14, 0, displayHeight - 12),
            color: accessoryColors.label,
            pointerEvents: "none",
          }}
        >
          {label}
        </div>
      )

      switch (placement.type) {
        case "center": {
          const barHeight = 6
          const width = Math.max(displayWidth - insetPx * 2, 16)
          const top = getTop(barHeight)
          return (
            <div
              className="absolute inset-0 pointer-events-none"
              aria-hidden="true"
              style={{ left: 0, top: 0, width: displayWidth, height: displayHeight }}
            >
              {commonLabel(top)}
              <div
                className="absolute rounded-full"
                style={{
                  left: insetPx,
                  top,
                  width,
                  height: barHeight,
                  backgroundColor: accessoryColors.fill,
                  border: `1px solid ${accessoryColors.stroke}`,
                }}
              />
            </div>
          )
        }
        case "left-right": {
          const barWidth = 8
          const barHeight = 32
          const top = getTop(barHeight)
          const leftBarX = insetPx
          const rightBarX = clampToRange(displayWidth - insetPx - barWidth, 0, displayWidth - barWidth)
          return (
            <div
              className="absolute inset-0 pointer-events-none"
              aria-hidden="true"
              style={{ left: 0, top: 0, width: displayWidth, height: displayHeight }}
            >
              {commonLabel(top)}
              <div
                className="absolute rounded"
                style={{
                  left: leftBarX,
                  top,
                  width: barWidth,
                  height: barHeight,
                  backgroundColor: accessoryColors.fill,
                  border: `1px solid ${accessoryColors.stroke}`,
                }}
              />
              <div
                className="absolute rounded"
                style={{
                  left: rightBarX,
                  top,
                  width: barWidth,
                  height: barHeight,
                  backgroundColor: accessoryColors.fill,
                  border: `1px solid ${accessoryColors.stroke}`,
                }}
              />
            </div>
          )
        }
        case "front-back": {
          const panelHeight = 10
          const width = Math.max(displayWidth - insetPx * 2, 20)
          const top = getTop(panelHeight)
          return (
            <div
              className="absolute inset-0 pointer-events-none"
              aria-hidden="true"
              style={{ left: 0, top: 0, width: displayWidth, height: displayHeight }}
            >
              {commonLabel(top)}
              <div
                className="absolute"
                style={{
                  left: insetPx,
                  top,
                  width,
                  height: panelHeight,
                  backgroundColor: accessoryColors.fill,
                  border: `1px dashed ${accessoryColors.stroke}`,
                  borderRadius: 4,
                }}
              />
            </div>
          )
        }
        default:
          return null
      }
    }

    if (baseConfig.type === "standard") return null

    const baseY = displayHeight
    const baseDisplayHeight = displayBaseHeight

    switch (baseConfig.type) {
      case "plinth":
        return (
          <div
            className="absolute bg-orange-400"
            style={{
              left: 0,
              top: baseY,
              width: displayWidth,
              height: baseDisplayHeight,
              border: "2px solid #000000",
            }}
          />
        )

      case "legs":
        const legWidth = 8
        const legCount = Math.max(2, Math.floor(displayWidth / 80))
        const legSpacing = displayWidth / (legCount + 1)

        return (
          <>
            {Array.from({ length: legCount }, (_, i) => (
              <div
                key={i}
                className="absolute"
                style={{
                  left: legSpacing * (i + 1) - legWidth / 2,
                  top: baseY,
                  width: legWidth,
                  height: baseDisplayHeight,
                  backgroundColor: baseConfig.legColor || "#8B4513",
                  border: "2px solid #000000",
                }}
              />
            ))}
          </>
        )

      case "floating":
        return (
          <div
            className="absolute bg-gray-300 opacity-50"
            style={{
              left: 10,
              top: baseY + 5,
              width: displayWidth - 20,
              height: Math.max(baseDisplayHeight - 10, 2),
              border: "1px solid #666666",
            }}
          />
        )

      case "wall-mounted":
        return (
          <div className="absolute" style={{ left: 0, top: baseY, width: displayWidth, height: 20 }}>
            {/* Wall mounting brackets */}
            <div
              className="absolute bg-gray-600"
              style={{
                left: displayWidth * 0.2 - 2,
                top: 0,
                width: 4,
                height: 8,
                border: "1px solid #333333",
              }}
            />
            <div
              className="absolute bg-gray-600"
              style={{
                left: displayWidth * 0.8 - 2,
                top: 0,
                width: 4,
                height: 8,
                border: "1px solid #333333",
              }}
            />
            {/* Wall line */}
            <div
              className="absolute bg-gray-400"
              style={{
                left: 0,
                top: 8,
                width: displayWidth,
                height: 2,
              }}
            />
            {/* Mounting text */}
            <div
              className="absolute text-xs text-gray-600 font-medium"
              style={{
                left: displayWidth / 2 - 20,
                top: 12,
                width: 40,
                textAlign: "center",
              }}
            >
              WALL
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="space-y-4">
      {showInstructions && (
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium">Structure Layout</h3>
            <p className="text-xs text-gray-500">Click compartments to divide • Drag dividers to adjust</p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={resetAllDividers}
            className="flex items-center gap-1 bg-transparent"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </Button>
        </div>
      )}

      {/* 2D Structure View */}
      <div className={containerSize ? "" : "p-2 sm:p-4 bg-white border rounded-lg max-w-full mx-auto"}>
        <div
          className={containerSize ? "relative" : "relative max-w-full"}
          style={
            containerSize ? {} : { paddingTop: "20px", paddingLeft: "40px", maxWidth: "fit-content", margin: "0 auto" }
          }
        >
          {!containerSize && (
            <>
              {/* Top dimension label */}
              <div
                className="absolute text-xs text-blue-600 font-medium"
                style={{
                  left: "40px",
                  top: "5px",
                  width: displayWidth,
                  textAlign: "center",
                }}
              >
                {dimensions.width} cm
              </div>

              {/* Left dimension label */}
              <div
                className="absolute text-xs text-blue-600 font-medium"
                style={{
                  left: "5px",
                  top: "20px",
                  height: displayHeight,
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <div className="transform -rotate-90 whitespace-nowrap">{dimensions.height} cm</div>
              </div>
            </>
          )}

          <div
            ref={containerRef}
            className="relative bg-white select-none"
            style={{
              width: displayWidth,
              height: displayHeight + displayBaseHeight,
              cursor: isDragging ? (draggedDivider ? "grabbing" : "default") : "crosshair",
            }}
            onClick={handleCanvasClick}
          >
            {/* Furniture outline with bevel support */}
            <svg
              className="absolute pointer-events-none"
              style={{
                left: 0,
                top: 0,
                width: displayWidth,
                height: displayHeight,
                zIndex: 1,
              }}
            >
              {(() => {
                if (bevelParams?.type === "left" || bevelParams?.type === "right") {
                  const startYDisplay = bevelParams.line.start.y * scale
                  const endYDisplay = bevelParams.line.end.y * scale

                  return (
                    <>
                      <path
                        d={`M 0,0 L ${displayWidth},0 L ${displayWidth},${endYDisplay} L 0,${startYDisplay} Z`}
                        fill="#f3f4f6"
                        fillOpacity="0.7"
                        stroke="none"
                      />
                      <path
                        d={`M 0,${startYDisplay} L 0,${displayHeight} L ${displayWidth},${displayHeight} L ${displayWidth},${endYDisplay} L 0,${startYDisplay} Z`}
                        fill="none"
                        stroke="#000000"
                        strokeWidth="2"
                      />
                    </>
                  )
                }

                if (bevelParams?.type === "back") {
                  const bevelDepthDisplay = (bevelParams.bevelDepth / dimensions.width) * displayWidth
                  const bevelStartYDisplay = bevelParams.bevelStartY * scale

                  return (
                    <>
                      <path
                        d={`M ${displayWidth - bevelDepthDisplay},0 L ${displayWidth},0 L ${displayWidth - bevelDepthDisplay},${bevelStartYDisplay} Z`}
                        fill="#f3f4f6"
                        fillOpacity="0.7"
                        stroke="none"
                      />
                      <path
                        d={`M 0,0 L 0,${displayHeight} L ${displayWidth},${displayHeight} L ${displayWidth},0 L ${displayWidth - bevelDepthDisplay},0 L ${displayWidth - bevelDepthDisplay},${bevelStartYDisplay} L 0,${bevelStartYDisplay} Z`}
                        fill="none"
                        stroke="#000000"
                        strokeWidth="2"
                      />
                    </>
                  )
                }

                return (
                  <rect
                    x="0"
                    y="0"
                    width={displayWidth}
                    height={displayHeight}
                    fill="none"
                    stroke="#000000"
                    strokeWidth="2"
                  />
                )
              })()}
            </svg>
            {/* Render compartments */}
            {Object.values(compartments).map((compartment) => {
              const isSelected = selectedCompartment === compartment.id
              const isHovered = hoveredElement === compartment.id
              const isLeaf = compartment.children.length === 0

              // Get effective bounds considering bevel
              const effectiveBounds = getEffectiveCompartmentBounds(compartment)
              const clipPath = getCompartmentClipPath(compartment, bevelParams)

              // Skip rendering if compartment is completely in bevel area
              if (effectiveBounds.width <= 0 || effectiveBounds.height <= 0) {
                return null
              }

              return (
                <div key={compartment.id}>
                  {/* Compartment background - only for leaf compartments */}
                  {isLeaf && (
                    <div
                      className={`absolute transition-all cursor-pointer ${
                        isSelected ? "bg-blue-50" : isHovered ? "bg-gray-50" : "bg-white"
                      }`}
                      style={{
                        left: effectiveBounds.x * scale,
                        top: effectiveBounds.y * scale,
                        width: effectiveBounds.width * scale,
                        height: effectiveBounds.height * scale,
                        clipPath: clipPath,
                      }}
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedCompartment(compartment.id)

                        const rect = containerRef.current?.getBoundingClientRect()
                        if (rect) {
                          const x = (e.clientX - rect.left) / scale - effectiveBounds.x
                          const y = (e.clientY - rect.top) / scale - effectiveBounds.y
                          setClickPosition({ x, y })
                          setShowAddDialog(true)
                        }
                      }}
                      onMouseEnter={() => setHoveredElement(compartment.id)}
                      onMouseLeave={() => setHoveredElement(null)}
                    >
                      {/* Compartment label */}
                      <div className="absolute inset-0 flex items-center justify-center text-xs text-gray-400 pointer-events-none">
                        <div className="text-center">
                          <div className="text-gray-400 text-lg">+</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Compartment borders for subdivided compartments */}
                  {compartment.level > 0 && (
                    <div
                      className="absolute pointer-events-none"
                      style={{
                        left: compartment.x * scale,
                        top: compartment.y * scale,
                        width: compartment.width * scale,
                        height: compartment.height * scale,
                        clipPath: clipPath,
                      }}
                    >
                      <div
                        className="absolute bg-black"
                        style={{
                          left: 0,
                          top: 0,
                          width: "100%",
                          height: 1,
                        }}
                      />
                      <div
                        className="absolute bg-black"
                        style={{
                          right: 0,
                          top: 0,
                          width: 1,
                          height: "100%",
                        }}
                      />
                      <div
                        className="absolute bg-black"
                        style={{
                          left: 0,
                          bottom: 0,
                          width: "100%",
                          height: 1,
                        }}
                      />
                      <div
                        className="absolute bg-black"
                        style={{
                          left: 0,
                          top: 0,
                          width: 1,
                          height: "100%",
                        }}
                      />
                    </div>
                  )}
                </div>
              )
            })}

            {/* Render dividers */}
            {Object.values(compartments).map((compartment) =>
              compartment.dividers.map((divider) => {
                const isHovered = hoveredElement === divider.id
                const isDragged = draggedDivider === divider.id
                const isSelected = selectedDivider === divider.id

                if (divider.type === "horizontal") {
                  const y = (compartment.y + compartment.height * divider.position) * scale
                  return (
                    <div key={divider.id}>
                      {/* Main divider line */}
                      <div
                        className="absolute pointer-events-none"
                        style={{
                          left: compartment.x * scale,
                          top: y - 1,
                          width: compartment.width * scale,
                          height: 3,
                          backgroundColor: isDragged ? "#ef4444" : isSelected ? "#3b82f6" : "#000000",
                          zIndex: 5,
                        }}
                      />

                      {/* Draggable area - larger for better interaction */}
                      <div
                        className="absolute cursor-ns-resize hover:bg-blue-200 hover:bg-opacity-30"
                        style={{
                          left: compartment.x * scale,
                          top: y - 12,
                          width: compartment.width * scale,
                          height: 24,
                          zIndex: 6,
                        }}
                        onClick={(e) => handleDividerClick(divider.id, e)}
                        onMouseDown={(e) => handleDividerMouseDown(divider.id, e)}
                        onTouchStart={(e) => handleDividerTouchStart(divider.id, e)}
                        onMouseEnter={() => setHoveredElement(divider.id)}
                        onMouseLeave={() => setHoveredElement(null)}
                      />

                      {/* Remove button when selected */}
                      {isSelected && (
                        <div
                          className="absolute w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-sm cursor-pointer border-2 border-white shadow-md hover:bg-red-600 active:bg-red-700"
                          style={{
                            left: (compartment.x + compartment.width) * scale - 28,
                            top: y - 12,
                            zIndex: 10,
                          }}
                          onClick={(e) => {
                            e.stopPropagation()
                            e.preventDefault()
                            removeDivider(divider.id)
                          }}
                          onTouchEnd={(e) => {
                            e.stopPropagation()
                            e.preventDefault()
                            removeDivider(divider.id)
                          }}
                        >
                          ×
                        </div>
                      )}
                    </div>
                  )
                } else {
                  const x = (compartment.x + compartment.width * divider.position) * scale
                  return (
                    <div key={divider.id}>
                      {/* Main divider line */}
                      <div
                        className="absolute pointer-events-none"
                        style={{
                          left: x - 1,
                          top: compartment.y * scale,
                          width: 3,
                          height: compartment.height * scale,
                          backgroundColor: isDragged ? "#ef4444" : isSelected ? "#3b82f6" : "#000000",
                          zIndex: 5,
                        }}
                      />

                      {/* Draggable area - larger for better interaction */}
                      <div
                        className="absolute cursor-ew-resize hover:bg-blue-200 hover:bg-opacity-30"
                        style={{
                          left: x - 12,
                          top: compartment.y * scale,
                          width: 24,
                          height: compartment.height * scale,
                          zIndex: 6,
                        }}
                        onClick={(e) => handleDividerClick(divider.id, e)}
                        onMouseDown={(e) => handleDividerMouseDown(divider.id, e)}
                        onTouchStart={(e) => handleDividerTouchStart(divider.id, e)}
                        onMouseEnter={() => setHoveredElement(divider.id)}
                        onMouseLeave={() => setHoveredElement(null)}
                      />

                      {/* Remove button when selected */}
                      {isSelected && (
                        <div
                          className="absolute w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-sm cursor-pointer border-2 border-white shadow-md hover:bg-red-600 active:bg-red-700"
                          style={{
                            left: x - 12,
                            top: (compartment.y + 20) * scale,
                            zIndex: 10,
                          }}
                          onClick={(e) => {
                            e.stopPropagation()
                            e.preventDefault()
                            removeDivider(divider.id)
                          }}
                          onTouchEnd={(e) => {
                            e.stopPropagation()
                            e.preventDefault()
                            removeDivider(divider.id)
                          }}
                        >
                          ×
                        </div>
                      )}
                    </div>
                  )
                }
              }),
            )}

            {/* Drag measurement displays */}
            {dragMeasurements && (
              <>
                <div
                  className="absolute bg-blue-600 text-white px-2 py-1 rounded text-xs font-medium pointer-events-none shadow-md"
                  style={{
                    left: dragMeasurements.side1.x - 20,
                    top: dragMeasurements.side1.y - 12,
                    zIndex: 20,
                    transform: "translateX(-50%)",
                  }}
                >
                  {dragMeasurements.side1.value} cm
                </div>

                <div
                  className="absolute bg-blue-600 text-white px-2 py-1 rounded text-xs font-medium pointer-events-none shadow-md"
                  style={{
                    left: dragMeasurements.side2.x - 20,
                    top: dragMeasurements.side2.y - 12,
                    zIndex: 20,
                    transform: "translateX(-50%)",
                  }}
                >
                  {dragMeasurements.side2.value} cm
                </div>
              </>
            )}

            {/* Click position indicator */}
            {clickPosition && selectedCompartment && showAddDialog && (
              <div
                className="absolute w-2 h-2 bg-blue-500 rounded-full animate-pulse pointer-events-none"
                style={{
                  left: (compartments[selectedCompartment].x + clickPosition.x) * scale - 1,
                  top: (compartments[selectedCompartment].y + clickPosition.y) * scale - 1,
                  zIndex: 15,
                }}
              />
            )}
          </div>

          {/* Render base */}
          {renderBase()}
        </div>
      </div>

      {showStats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 text-sm bg-gray-50 p-2 sm:p-3 rounded-lg">
          <div className="text-center">
            <div className="font-medium text-gray-900">{stats.horizontal}</div>
            <div className="text-xs text-gray-500">Horizontal</div>
          </div>
          <div className="text-center">
            <div className="font-medium text-gray-900">{stats.vertical}</div>
            <div className="text-xs text-gray-500">Vertical</div>
          </div>
          <div className="text-center">
            <div className="font-medium text-gray-900">{stats.compartments}</div>
            <div className="text-xs text-gray-500">Compartments</div>
          </div>
          <div className="text-center">
            <div className="font-medium text-gray-900">{stats.baseType}</div>
            <div className="text-xs text-gray-500">Base Type</div>
          </div>
        </div>
      )}

      {/* Add Divider Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="w-auto max-w-xs p-4 z-[70]">
          <DialogTitle className="sr-only">Add Divider</DialogTitle>
          <div className="space-y-3">
            <Button
              variant="outline"
              className="w-full h-12 flex items-center justify-center gap-2 bg-white hover:bg-gray-50"
              onClick={() => addDivider("horizontal")}
            >
              <div className="w-8 h-1 bg-current"></div>
              <span className="text-sm font-medium">Divide Horizontally</span>
            </Button>
            <Button
              variant="outline"
              className="w-full h-12 flex items-center justify-center gap-2 bg-white hover:bg-gray-50"
              onClick={() => addDivider("vertical")}
            >
              <div className="w-1 h-8 bg-current"></div>
              <span className="text-sm font-medium">Divide Vertically</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
