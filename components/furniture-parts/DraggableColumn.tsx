"use client"

import type React from "react"
import { useState, useCallback, useMemo } from "react"
import { useGesture } from "@use-gesture/react"
import { RoundedBox, Html, Text } from "@react-three/drei"
import { useFurnitureStore } from "@/store/furniture-store"
import * as THREE from "three"
import { useThree } from "@react-three/fiber"
import { ChevronLeft, ChevronRight, GripHorizontal } from "lucide-react"

interface DraggableColumnProps {
  index: number
  minX: number
  maxX: number
  dimensions: [number, number, number]
  materialProps: any
  onRemove?: (index: number) => void
  topProfile?: {
    left: number
    right: number
  }
}

export function DraggableColumn({
  index,
  minX,
  maxX,
  dimensions,
  materialProps,
  onRemove,
  topProfile,
}: DraggableColumnProps) {
  const columnPosition = useFurnitureStore(
    (state) => state.columnPositions.find((p) => p.index === index)?.position || 0,
  )
  const updateColumnPosition = useFurnitureStore((state) => state.updateColumnPosition)
  const removeColumn = useFurnitureStore((state) => state.removeColumn)

  const [hovered, setHovered] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [snapGuidePosition, setSnapGuidePosition] = useState<number | null>(null)
  const [dragHandleHovered, setDragHandleHovered] = useState(false)
  const [isEditingPosition, setIsEditingPosition] = useState(false)
  const [inputPosition, setInputPosition] = useState("")

  // Move this line to the top level, after the useState hooks
  const { viewport, camera } = useThree()

  const position = useMemo<[number, number, number]>(() => [columnPosition, 0, 0], [columnPosition])

  // Get Three.js context at component level
  // const { viewport, camera } = useThree()

  const effectiveHeight = useMemo(() => {
    if (topProfile) {
      return Math.max(topProfile.left, topProfile.right)
    }
    return dimensions[1]
  }, [dimensions, topProfile])

  const bevelAdjustedGeometry = useMemo(() => {
    if (!topProfile) {
      return null
    }

    const width = dimensions[0]
    const depth = dimensions[2]
    const maxHeight = Math.max(topProfile.left, topProfile.right)

    if (maxHeight <= 0 || width <= 0 || depth <= 0) {
      return null
    }

    const geometry = new THREE.BoxGeometry(width, maxHeight, depth, 1, 1, 1)
    const positionAttr = geometry.attributes.position as THREE.BufferAttribute

    for (let i = 0; i < positionAttr.count; i++) {
      const y = positionAttr.getY(i)
      if (y <= 0) {
        positionAttr.setY(i, -maxHeight / 2)
        continue
      }

      const x = positionAttr.getX(i)
      const lerpFactor = width === 0 ? 0.5 : THREE.MathUtils.clamp((x + width / 2) / width, 0, 1)
      const targetHeight = THREE.MathUtils.lerp(topProfile.left, topProfile.right, lerpFactor)
      const adjustedY = -maxHeight / 2 + targetHeight
      positionAttr.setY(i, adjustedY)
    }

    positionAttr.needsUpdate = true
    geometry.computeVertexNormals()

    return geometry
  }, [dimensions, topProfile])

  const allColumnPositions = useMemo(
    () =>
      useFurnitureStore
        .getState()
        .columnPositions.filter((p) => p.index !== index)
        .map((p) => p.position),
    [index, columnPosition],
  )

  const snapToGrid = useCallback(
    (pos: number): number => {
      const gridSize = 0.1
      const snapGridPosition = Math.round(pos / gridSize) * gridSize
      const snapThreshold = 0.05

      for (const otherPosition of allColumnPositions) {
        if (Math.abs(pos - otherPosition) < snapThreshold) {
          if (isDragging) {
            setSnapGuidePosition(otherPosition)
          }
          return otherPosition
        }
      }

      if (isDragging) {
        setSnapGuidePosition(snapGridPosition)
      }
      return snapGridPosition
    },
    [allColumnPositions, isDragging],
  )

  const handleMove = useCallback(
    (direction: "left" | "right") => {
      const moveStep = 0.1
      const newX =
        direction === "right" ? Math.min(maxX, columnPosition + moveStep) : Math.max(minX, columnPosition - moveStep)
      updateColumnPosition(index, snapToGrid(newX))
    },
    [index, maxX, minX, columnPosition, snapToGrid, updateColumnPosition],
  )

  const bind = useGesture({
    onDragStart: () => {
      setIsDragging(true)
      document.body.style.cursor = "ew-resize"
    },
    onDrag: ({ delta }) => {
      try {
        const viewportSize = viewport.getCurrentViewport(camera, [0, 0, 0])
        const scaleFactor = viewportSize.width
        const dx = delta[0] / scaleFactor / 2.0
        const newX = columnPosition + dx
        const constrainedX = Math.max(minX, Math.min(maxX, newX))

        if (constrainedX >= minX && constrainedX <= maxX) {
          updateColumnPosition(index, constrainedX)
          if (isDragging) {
            snapToGrid(constrainedX)
          }
        }
      } catch (error) {
        console.warn("Error during column drag:", error)
      }
    },
    onDragEnd: () => {
      const snappedX = snapToGrid(columnPosition)
      updateColumnPosition(index, snappedX)
      setIsDragging(false)
      setSnapGuidePosition(null)
      document.body.style.cursor = "auto"
    },
  })

  const handleRemove = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation()
      if (onRemove) {
        onRemove(index)
      } else {
        removeColumn(index)
      }
    },
    [index, onRemove, removeColumn],
  )

  const formatPosition = useCallback((pos: number) => {
    return `${Math.round(pos * 100)}`
  }, [])

  const startEditing = useCallback(() => {
    setInputPosition(formatPosition(columnPosition))
    setIsEditingPosition(true)
  }, [columnPosition, formatPosition])

  const handlePositionChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setInputPosition(e.target.value)
  }, [])

  const applyNewPosition = useCallback(() => {
    const numValue = Number.parseFloat(inputPosition)
    if (!isNaN(numValue)) {
      const newPos = Math.max(minX, Math.min(maxX, numValue / 100))
      updateColumnPosition(index, snapToGrid(newPos))
    }
    setIsEditingPosition(false)
  }, [inputPosition, minX, maxX, updateColumnPosition, index, snapToGrid])

  const handleKeyPress = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        applyNewPosition()
      } else if (e.key === "Escape") {
        setIsEditingPosition(false)
      }
    },
    [applyNewPosition],
  )

  return (
    <group position={position}>
      {bevelAdjustedGeometry ? (
        <mesh
          geometry={bevelAdjustedGeometry}
          {...bind()}
          onPointerOver={() => setHovered(true)}
          onPointerOut={() => setHovered(false)}
          onPointerEnter={() => {
            document.body.style.cursor = "grab"
          }}
          onPointerLeave={() => {
            document.body.style.cursor = "auto"
          }}
        >
          <meshStandardMaterial {...materialProps} color={hovered || isDragging ? "#ffea00" : materialProps.color} />
        </mesh>
      ) : (
        <RoundedBox
          args={dimensions}
          radius={0.005}
          smoothness={4}
          {...bind()}
          onPointerOver={() => setHovered(true)}
          onPointerOut={() => setHovered(false)}
          onPointerEnter={() => {
            document.body.style.cursor = "grab"
          }}
          onPointerLeave={() => {
            document.body.style.cursor = "auto"
          }}
        >
          <meshStandardMaterial {...materialProps} color={hovered || isDragging ? "#ffea00" : materialProps.color} />
        </RoundedBox>
      )}

      <group position={[0, effectiveHeight / 2 + 0.02, dimensions[2] / 2 + 0.005]} visible={true}>
        <Html center distanceFactor={10}>
          <div
            className={`
              bg-white/70 border border-gray-300 rounded-md shadow-md p-1 
              transition-opacity duration-300 cursor-grab active:cursor-grabbing
              ${hovered ? "opacity-100" : "opacity-70 hover:opacity-100"}
            `}
            onPointerOver={() => setDragHandleHovered(true)}
            onPointerOut={() => setDragHandleHovered(false)}
            style={{ touchAction: "none" }}
            {...bind()}
          >
            <GripHorizontal className={`h-5 w-5 ${dragHandleHovered ? "text-blue-600" : "text-gray-500"}`} />
          </div>
        </Html>
      </group>

      <group position={[0, effectiveHeight / 2 + 0.05, dimensions[2] / 2]} visible={true}>
        <Html center distanceFactor={10}>
          {isEditingPosition ? (
            <div className="bg-white px-2 py-1 rounded shadow-md text-xs border border-gray-200 flex items-center">
              <input
                type="number"
                className="w-12 px-1 py-0.5 text-xs border border-blue-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                value={inputPosition}
                onChange={handlePositionChange}
                onKeyDown={handleKeyPress}
                onBlur={applyNewPosition}
                autoFocus
              />
              <span className="ml-1">cm</span>
            </div>
          ) : (
            <div
              className="bg-white px-2 py-1 rounded shadow-md text-xs border border-gray-200 cursor-pointer hover:bg-blue-50"
              onClick={startEditing}
            >
              {formatPosition(columnPosition)} cm
            </div>
          )}
        </Html>
      </group>

      {hovered && (
        <>
          <group position={[-dimensions[0] / 2 - 0.05, 0, dimensions[2] / 2]} onClick={() => handleMove("left")}>
            <Html center distanceFactor={10}>
              <button
                className="bg-white rounded-full p-1 shadow-md border border-gray-200 cursor-pointer hover:bg-blue-50"
                onClick={(e) => {
                  e.stopPropagation()
                  handleMove("left")
                }}
              >
                <ChevronLeft className="h-4 w-4 text-blue-600" />
              </button>
            </Html>
          </group>

          <group position={[dimensions[0] / 2 + 0.05, 0, dimensions[2] / 2]} onClick={() => handleMove("right")}>
            <Html center distanceFactor={10}>
              <button
                className="bg-white rounded-full p-1 shadow-md border border-gray-200 cursor-pointer hover:bg-blue-50"
                onClick={(e) => {
                  e.stopPropagation()
                  handleMove("right")
                }}
              >
                <ChevronRight className="h-4 w-4 text-blue-600" />
              </button>
            </Html>
          </group>
        </>
      )}

      {isDragging && (
        <group position={[0, 0, dimensions[2] / 2]}>
          <Html center distanceFactor={10}>
            <div className="bg-blue-600 text-white px-2 py-1 rounded shadow-md text-xs animate-pulse">
              Dragging column...
            </div>
          </Html>
        </group>
      )}

      {hovered && (
        <group position={[0, effectiveHeight / 2 + 0.03, dimensions[2] / 2]} onClick={handleRemove}>
          <sprite scale={[0.04, 0.04, 0.04]}>
            <spriteMaterial>
              <meshBasicMaterial color="#ff3333" />
            </spriteMaterial>
          </sprite>
        </group>
      )}

      {isDragging && (
        <line>
          <bufferGeometry
            attach="geometry"
            onUpdate={(self) => {
              self.setFromPoints([new THREE.Vector3(0, -10, 0), new THREE.Vector3(0, 10, 0)])
            }}
          />
          <lineBasicMaterial attach="material" color="#ffea00" linewidth={2} />
        </line>
      )}

      {isDragging && snapGuidePosition !== null && (
        <>
          <line>
            <bufferGeometry
              attach="geometry"
              onUpdate={(self) => {
                self.setFromPoints([
                  new THREE.Vector3(snapGuidePosition! - position[0], -effectiveHeight, 0),
                  new THREE.Vector3(snapGuidePosition! - position[0], effectiveHeight, 0),
                ])
              }}
            />
            <lineBasicMaterial attach="material" color="#22c55e" linewidth={2} />
          </line>

          <group position={[snapGuidePosition! - position[0], effectiveHeight + 0.1, 0]}>
            <Text
              fontSize={0.03}
              color="#22c55e"
              anchorX="center"
              anchorY="bottom"
              outlineWidth={0.002}
              outlineColor="#ffffff"
            >
              {formatPosition(snapGuidePosition!)} cm
            </Text>
          </group>
        </>
      )}
    </group>
  )
}
