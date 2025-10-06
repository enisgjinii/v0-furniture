"use client"

import type React from "react"
import { useState, useRef, useCallback, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
  }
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
  const maxWidth = 400 // Base width for desktop
  const scale = maxWidth / Math.max(dimensions.width, totalHeight)
  const displayWidth = dimensions.width * scale
  const displayHeight = dimensions.height * scale
  const displayBaseHeight = baseHeight * scale

  // Get all leaf compartments (compartments without children)
  const getLeafCompartments = useCallback(() => {
    return Object.values(compartments).filter((comp) => comp.children.length === 0)
  }, [compartments])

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

  // Recursively update all descendant compartments when a divider moves
  const updateAllCompartments = useCallback(
    (compartments: Record<string, Compartment>, changedCompartmentId: string): Record<string, Compartment> => {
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

      return updatedCompartments
    },
    [],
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

  const handleCanvasClick = useCallback(
    (event: React.MouseEvent) => {
      if (isDragging) return

      if (!containerRef.current) {
        return
      }

      const rect = containerRef.current.getBoundingClientRect()
      const x = (event.clientX - rect.left) / scale
      const y = (event.clientY - rect.top) / scale

      const compartment = findCompartmentAtPoint(x, y)

      if (compartment && compartment.children.length === 0) {
        const relativeX = x - compartment.x
        const relativeY = y - compartment.y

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
      event.preventDefault()

      console.log("🖱️ Starting drag for divider:", dividerId)

      setSelectedDivider(dividerId)
      setDraggedDivider(dividerId)
      setIsDragging(true)

      // Find the compartment containing this divider
      const compartment = Object.values(compartments).find((comp) => comp.dividers.some((d) => d.id === dividerId))

      if (!compartment) {
        console.log("❌ No compartment found for divider:", dividerId)
        return
      }

      const divider = compartment.dividers.find((d) => d.id === dividerId)
      if (!divider) {
        console.log("❌ Divider not found:", dividerId)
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

      console.log("✅ Found compartment and divider, setting up drag handlers")

      const handleMouseMove = (e: MouseEvent) => {
        if (!containerRef.current || !dragStateRef.current.isDragging) return

        const rect = containerRef.current.getBoundingClientRect()
        const x = (e.clientX - rect.left) / scale
        const y = (e.clientY - rect.top) / scale

        const relativeX = x - compartment.x
        const relativeY = y - compartment.y

        const newPosition =
          divider.type === "horizontal"
            ? Math.max(0.1, Math.min(0.9, relativeY / compartment.height))
            : Math.max(0.1, Math.min(0.9, relativeX / compartment.width))

        // Calculate measurements for display
        if (divider.type === "horizontal") {
          const side1Value = Math.round(compartment.height * newPosition)
          const side2Value = Math.round(compartment.height * (1 - newPosition))
          const centerY = (compartment.y + compartment.height * newPosition) * scale
          const centerX = (compartment.x + compartment.width * 0.5) * scale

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
          const side1Value = Math.round(compartment.width * newPosition)
          const side2Value = Math.round(compartment.width * (1 - newPosition))
          const centerX = (compartment.x + compartment.width * newPosition) * scale
          const centerY = (compartment.y + compartment.height * 0.5) * scale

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

        // Update compartments with new position
        setCompartments((prev) => {
          const updatedCompartments = {
            ...prev,
            [compartment.id]: {
              ...prev[compartment.id],
              dividers: prev[compartment.id].dividers.map((d) =>
                d.id === dividerId ? { ...d, position: newPosition } : d,
              ),
            },
          }

          const finalCompartments = updateAllCompartments(updatedCompartments, compartment.id)
          currentCompartments = finalCompartments
          return finalCompartments
        })
      }

      const handleMouseUp = () => {
        console.log("🖱️ Ending drag for divider:", dividerId)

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
    [compartments, scale, updateAllCompartments, notifyParentOfChanges],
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

          // Remove the divider from the parent compartment
          newCompartments[compartment.id] = {
            ...prev[compartment.id],
            dividers: prev[compartment.id].dividers.filter((d) => d.id !== dividerId),
            children: [],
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
    baseType: baseConfig?.type || "standard",
  }

  // Render base based on type
  const renderBase = () => {
    if (!baseConfig || baseConfig.type === "standard") return null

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

      {/* 2D Structure View */}
      <div className="p-2 sm:p-4 bg-white border rounded-lg">
        <div className="relative" style={{ paddingTop: "20px", paddingLeft: "40px" }}>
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
            {/* Main furniture container */}
            <div
              className="absolute bg-white"
              style={{
                left: 0,
                top: 0,
                width: displayWidth,
                height: displayHeight,
              }}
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
                  const hasBevel = bevelConfig && bevelConfig.bevel !== "without"
                  const leftHeight = bevelConfig?.leftSideHeight || dimensions.height
                  const rightHeight = bevelConfig?.rightSideHeight || dimensions.height
                  
                  // Convert to display pixels
                  const leftHeightDisplay = (leftHeight / dimensions.height) * displayHeight
                  const rightHeightDisplay = (rightHeight / dimensions.height) * displayHeight
                  
                  if (hasBevel && (bevelConfig.bevel === "left" || bevelConfig.bevel === "right")) {
                    // Draw beveled outline
                    const points = bevelConfig.bevel === "left"
                      ? `0,${displayHeight - leftHeightDisplay} 0,${displayHeight} ${displayWidth},${displayHeight} ${displayWidth},0 0,0`
                      : `0,0 0,${displayHeight} ${displayWidth},${displayHeight} ${displayWidth},${displayHeight - rightHeightDisplay} ${displayWidth},0`
                    
                    return (
                      <polyline
                        points={points}
                        fill="none"
                        stroke="#000000"
                        strokeWidth="2"
                      />
                    )
                  } else {
                    // Draw regular rectangle outline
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
                  }
                })()}
              </svg>
              {/* Render compartments */}
              {Object.values(compartments).map((compartment) => {
                const isSelected = selectedCompartment === compartment.id
                const isHovered = hoveredElement === compartment.id
                const isLeaf = compartment.children.length === 0

                return (
                  <div key={compartment.id}>
                    {/* Compartment background - only for leaf compartments */}
                    {isLeaf && (
                      <div
                        className={`absolute transition-all cursor-pointer ${
                          isSelected ? "bg-blue-50" : isHovered ? "bg-gray-50" : "bg-white"
                        }`}
                        style={{
                          left: compartment.x * scale,
                          top: compartment.y * scale,
                          width: compartment.width * scale,
                          height: compartment.height * scale,
                        }}
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedCompartment(compartment.id)

                          const rect = containerRef.current?.getBoundingClientRect()
                          if (rect) {
                            const x = (e.clientX - rect.left) / scale - compartment.x
                            const y = (e.clientY - rect.top) / scale - compartment.y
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
                      <>
                        <div
                          className="absolute bg-black pointer-events-none"
                          style={{
                            left: compartment.x * scale,
                            top: compartment.y * scale,
                            width: compartment.width * scale,
                            height: 1,
                          }}
                        />
                        <div
                          className="absolute bg-black pointer-events-none"
                          style={{
                            left: (compartment.x + compartment.width) * scale - 1,
                            top: compartment.y * scale,
                            width: 1,
                            height: compartment.height * scale,
                          }}
                        />
                        <div
                          className="absolute bg-black pointer-events-none"
                          style={{
                            left: compartment.x * scale,
                            top: (compartment.y + compartment.height) * scale - 1,
                            width: compartment.width * scale,
                            height: 1,
                          }}
                        />
                        <div
                          className="absolute bg-black pointer-events-none"
                          style={{
                            left: compartment.x * scale,
                            top: compartment.y * scale,
                            width: 1,
                            height: compartment.height * scale,
                          }}
                        />
                      </>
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
                            top: y - 8,
                            width: compartment.width * scale,
                            height: 16,
                            zIndex: 6,
                          }}
                          onClick={(e) => handleDividerClick(divider.id, e)}
                          onMouseDown={(e) => handleDividerMouseDown(divider.id, e)}
                          onMouseEnter={() => setHoveredElement(divider.id)}
                          onMouseLeave={() => setHoveredElement(null)}
                        />

                        {/* Remove button when selected */}
                        {isSelected && (
                          <div
                            className="absolute w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs cursor-pointer border-2 border-white shadow-md hover:bg-red-600"
                            style={{
                              left: (compartment.x + compartment.width) * scale - 25,
                              top: y - 10,
                              zIndex: 7,
                            }}
                            onClick={(e) => {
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
                            left: x - 8,
                            top: compartment.y * scale,
                            width: 16,
                            height: compartment.height * scale,
                            zIndex: 6,
                          }}
                          onClick={(e) => handleDividerClick(divider.id, e)}
                          onMouseDown={(e) => handleDividerMouseDown(divider.id, e)}
                          onMouseEnter={() => setHoveredElement(divider.id)}
                          onMouseLeave={() => setHoveredElement(null)}
                        />

                        {/* Remove button when selected */}
                        {isSelected && (
                          <div
                            className="absolute w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs cursor-pointer border-2 border-white shadow-md hover:bg-red-600"
                            style={{
                              left: x - 10,
                              top: (compartment.y + 20) * scale,
                              zIndex: 7,
                            }}
                            onClick={(e) => {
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
      </div>

      {/* Statistics */}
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

      {/* Add Divider Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="w-[90vw] max-w-md">
          <DialogHeader>
            <DialogTitle>Divide Compartment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Divide compartment {selectedCompartment} at position:{" "}
              {clickPosition ? `${Math.round(clickPosition.x)}cm, ${Math.round(clickPosition.y)}cm` : ""}
            </p>

            <div className="space-y-2">
              <Label htmlFor="position">Exact Position (cm)</Label>
              <Input
                id="position"
                type="number"
                placeholder="Enter position in cm"
                value={inputPosition}
                onChange={(e) => setInputPosition(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Button
                variant="outline"
                className="h-20 flex flex-col items-center justify-center bg-transparent"
                onClick={() => addDivider("horizontal")}
              >
                <div className="w-8 h-1 bg-current mb-2"></div>
                <span className="text-xs">Horizontal</span>
                <span className="text-xs text-gray-500">Split Top/Bottom</span>
              </Button>
              <Button
                variant="outline"
                className="h-20 flex flex-col items-center justify-center bg-transparent"
                onClick={() => addDivider("vertical")}
              >
                <div className="w-1 h-8 bg-current mb-2"></div>
                <span className="text-xs">Vertical</span>
                <span className="text-xs text-gray-500">Split Left/Right</span>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
