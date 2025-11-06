"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { Ruler } from "lucide-react"
import { cn } from "@/lib/utils"
import { BEVEL_TYPES, FURNITURE_TYPES } from "@/constants/furniture-constants"
import type { BevelConfig } from "@/types/furniture-types"
import { Canvas, Circle, Line, Polygon, type Object as FabricObject } from "fabric"

interface BevelTabProps {
  bevelConfig: BevelConfig
  onBevelChange: (config: BevelConfig) => void
  furnitureType?: string
}

export function BevelTab({ bevelConfig, onBevelChange, furnitureType = "closet" }: BevelTabProps) {
  const [config, setConfig] = useState<BevelConfig>({
    bevel: "without",
    width: 300,
    height: 200,
    depth: 60,
    ...bevelConfig,
  })

  const furnitureConfig = FURNITURE_TYPES[furnitureType as keyof typeof FURNITURE_TYPES] || FURNITURE_TYPES.closet
  const constraints = {
    width: { min: 30, max: 300 },
    height: { min: 50, max: 300 },
    depth: { min: 20, max: 80 },
  }

  useEffect(() => {
    console.log("BevelTab: config changed, calling onBevelChange with:", config)
    onBevelChange(config)
  }, [config])

  const handleBevelTypeChange = (bevel: "without" | "left" | "right" | "back") => {
    const newConfig: BevelConfig = {
      ...config,
      bevel,
      leftSideHeight: undefined,
      rightSideHeight: undefined,
      topHeight: undefined,
      backDepthUpper: undefined,
      backHeight: undefined,
    }

    if (bevel === "left") {
      newConfig.leftSideHeight = 120 // Using leftSideHeight for left bevel
      newConfig.topHeight = 200
    } else if (bevel === "right") {
      newConfig.rightSideHeight = 120 // Using rightSideHeight for right bevel
      newConfig.topHeight = 200
    } else if (bevel === "back") {
      newConfig.backDepthUpper = 34
      newConfig.backHeight = 120
    }

    setConfig(newConfig)
  }

  const updateField = (field: keyof BevelConfig, value: number) => {
    setConfig((prev) => ({ ...prev, [field]: value }))
  }

  const clampField = (field: keyof BevelConfig, value: number) => {
    let clampedValue = value
    if (field === "width") {
      clampedValue = Math.max(constraints.width.min, Math.min(constraints.width.max, value))
    } else if (field === "height") {
      clampedValue = Math.max(constraints.height.min, Math.min(constraints.height.max, value))
    } else if (field === "depth") {
      clampedValue = Math.max(constraints.depth.min, Math.min(constraints.depth.max, value))
    }
    setConfig((prev) => ({ ...prev, [field]: clampedValue }))
  }

  const handleSliderChange = (dimension: "width" | "height" | "depth", values: number[]) => {
    updateField(dimension, values[0])
  }

  const IsometricVisualization = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)
    const fabricCanvasRef = useRef<Canvas | null>(null)
    const isDraggingRef = useRef(false)
    const controlObjectsRef = useRef<FabricObject[]>([])
    const tempConfigRef = useRef<{ height?: number; width?: number; depth?: number }>({})

    const [inputValues, setInputValues] = useState({
      height: config.height,
      width: config.width,
      depth: config.depth,
    })

    useEffect(() => {
      setInputValues({
        height: config.height,
        width: config.width,
        depth: config.depth,
      })
    }, [config.height, config.width, config.depth])

    const renderWardrobe = useCallback(() => {
      const canvas = fabricCanvasRef.current
      if (!canvas) return

      const currentConfig = isDraggingRef.current ? { ...config, ...tempConfigRef.current } : config

      const objects = canvas.getObjects()
      const controlObjects = controlObjectsRef.current
      objects.forEach((obj) => {
        if (!controlObjects.includes(obj)) {
          canvas.remove(obj)
        }
      })

      const canvasWidth = canvas.width || 900
      const canvasHeight = canvas.height || 600

      const scale = (canvasWidth / 900) * 3.2
      const baseX = canvasWidth / 2
      const baseY = canvasHeight * 0.73

      const w = scale * (currentConfig.depth / 200) * 100
      const h = scale * (currentConfig.height / 200) * 100
      const d = scale * (currentConfig.width / 200) * 100

      const isoX = (x: number, y: number) => baseX + x * 0.866 - y * 0.866
      const isoY = (x: number, y: number, z: number) => baseY - x * 0.5 - y * 0.5 - z

      const corners = {
        frontBottomLeft: { x: isoX(0, d), y: isoY(0, d, 0) },
        frontBottomRight: { x: isoX(w, d), y: isoY(w, d, 0) },
        frontTopLeft: { x: isoX(0, d), y: isoY(0, d, h) },
        frontTopRight: { x: isoX(w, d), y: isoY(w, d, h) },
        backBottomLeft: { x: isoX(0, 0), y: isoY(0, 0, 0) },
        backBottomRight: { x: isoX(w, 0), y: isoY(w, 0, 0) },
        backTopLeft: { x: isoX(0, 0), y: isoY(0, 0, h) },
        backTopRight: { x: isoX(w, 0), y: isoY(w, 0, h) },
      }

      const lineWidth = Math.max(1.5, Math.min(3, canvasWidth / 300))

      if (currentConfig.bevel === "without") {
        const rightFace = new Polygon(
          [corners.backBottomRight, corners.frontBottomRight, corners.frontTopRight, corners.backTopRight],
          {
            fill: "#d1d5db",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(rightFace)

        const topFace = new Polygon(
          [corners.backTopLeft, corners.backTopRight, corners.frontTopRight, corners.frontTopLeft],
          {
            fill: "#f3f4f6",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(topFace)

        const frontFace = new Polygon(
          [corners.backBottomLeft, corners.backBottomRight, corners.backTopRight, corners.backTopLeft],
          {
            fill: "#f3f4f6",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(frontFace)

        const heightEdgeLine = new Line(
          [corners.frontBottomLeft.x, corners.frontBottomLeft.y, corners.frontTopLeft.x, corners.frontTopLeft.y],
          {
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            strokeLineCap: "round",
            strokeLineJoin: "round",
            selectable: false,
          },
        )
        canvas.add(heightEdgeLine)

        const widthEdgeLine = new Line(
          [corners.frontBottomLeft.x, corners.frontBottomLeft.y, corners.backBottomLeft.x, corners.backBottomLeft.y],
          {
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            strokeLineCap: "round",
            strokeLineJoin: "round",
            selectable: false,
          },
        )
        canvas.add(widthEdgeLine)

        const backBottomEdgeLine = new Line(
          [
            corners.frontBottomLeft.x,
            corners.frontBottomLeft.y,
            corners.frontBottomRight.x,
            corners.frontBottomRight.y,
          ],
          {
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            strokeLineCap: "round",
            strokeLineJoin: "round",
            selectable: false,
          },
        )
        canvas.add(backBottomEdgeLine)
      } else if (currentConfig.bevel === "left") {
        const bevelHeight = scale * ((currentConfig.leftSideHeight || 120) / 200) * 100
        const leftBevelFrontPoint = { x: isoX(0, d), y: isoY(0, d, bevelHeight) }
        const leftBevelBackPoint = { x: isoX(0, 0), y: isoY(0, 0, bevelHeight) }

        const topFace = new Polygon(
          [leftBevelFrontPoint, corners.backTopRight, corners.frontTopRight, leftBevelBackPoint],
          {
            fill: "#f3f4f6",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(topFace)

        const rightFace = new Polygon(
          [corners.backBottomRight, corners.frontBottomRight, corners.frontTopRight, corners.backTopRight],
          {
            fill: "#d1d5db",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(rightFace)

        const frontFace = new Polygon(
          [corners.backBottomLeft, corners.backBottomRight, corners.backTopRight, leftBevelBackPoint],
          {
            fill: "#f3f4f6",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(frontFace)

        const leftBevelFace = new Polygon(
          [corners.backBottomLeft, leftBevelBackPoint, leftBevelFrontPoint, corners.frontBottomLeft],
          {
            fill: "#e5e7eb",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(leftBevelFace)

        const backFace = new Polygon(
          [corners.frontBottomLeft, leftBevelFrontPoint, corners.frontTopRight, corners.frontBottomRight],
          {
            fill: "#d1d5db",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
            opacity: 0.7,
          },
        )
        canvas.add(backFace)
      } else if (currentConfig.bevel === "right") {
        const bevelHeight = scale * ((currentConfig.rightSideHeight || 120) / 200) * 100
        const rightBevelFrontPoint = { x: isoX(w, d), y: isoY(w, d, bevelHeight) }
        const rightBevelBackPoint = { x: isoX(w, 0), y: isoY(w, 0, bevelHeight) }

        const topFace = new Polygon(
          [corners.backTopLeft, rightBevelBackPoint, rightBevelFrontPoint, corners.frontTopLeft],
          {
            fill: "#f3f4f6",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(topFace)

        const leftFace = new Polygon(
          [corners.backBottomLeft, corners.frontBottomLeft, corners.frontTopLeft, corners.backTopLeft],
          {
            fill: "#e5e7eb",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(leftFace)

        const frontFace = new Polygon(
          [corners.backBottomLeft, corners.backBottomRight, rightBevelBackPoint, corners.backTopLeft],
          {
            fill: "#f3f4f6",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(frontFace)

        const rightBevelFace = new Polygon(
          [corners.backBottomRight, corners.frontBottomRight, rightBevelFrontPoint, rightBevelBackPoint],
          {
            fill: "#d1d5db",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(rightBevelFace)

        const backFace = new Polygon(
          [corners.frontBottomLeft, corners.frontBottomRight, rightBevelFrontPoint, corners.frontTopLeft],
          {
            fill: "#d1d5db",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
            opacity: 0.7,
          },
        )
        canvas.add(backFace)
      } else if (currentConfig.bevel === "back") {
        const bevelHeight = scale * ((currentConfig.backHeight || 120) / 200) * 100
        const bevelDepth = scale * ((currentConfig.backDepthUpper || 34) / 200) * 100
        const backBevelLeftPoint = { x: isoX(0, bevelDepth), y: isoY(0, bevelDepth, bevelHeight) }
        const backBevelRightPoint = { x: isoX(w, bevelDepth), y: isoY(w, bevelDepth, bevelHeight) }

        const topFace = new Polygon(
          [corners.backTopLeft, corners.backTopRight, backBevelRightPoint, backBevelLeftPoint],
          {
            fill: "#f3f4f6",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(topFace)

        const rightFace = new Polygon(
          [corners.backBottomRight, corners.frontBottomRight, backBevelRightPoint, corners.backTopRight],
          {
            fill: "#d1d5db",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(rightFace)

        const leftFace = new Polygon(
          [corners.backBottomLeft, corners.frontBottomLeft, backBevelLeftPoint, corners.backTopLeft],
          {
            fill: "#e5e7eb",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(leftFace)

        const frontFace = new Polygon(
          [corners.backBottomLeft, corners.backBottomRight, corners.backTopRight, corners.backTopLeft],
          {
            fill: "#f3f4f6",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(frontFace)

        const backBevelFace = new Polygon(
          [corners.frontBottomLeft, corners.frontBottomRight, backBevelRightPoint, backBevelLeftPoint],
          {
            fill: "#d1d5db",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
            opacity: 0.7,
          },
        )
        canvas.add(backBevelFace)
      }

      controlObjectsRef.current.forEach((obj) => {
        canvas.bringObjectToFront(obj)
      })

      canvas.renderAll()
    }, [config, isDraggingRef])

    const renderControls = useCallback(() => {
      const canvas = fabricCanvasRef.current
      if (!canvas) return

      controlObjectsRef.current.forEach((obj) => canvas.remove(obj))
      controlObjectsRef.current = []

      const canvasWidth = canvas.width || 900
      const canvasHeight = canvas.height || 600

      const scale = (canvasWidth / 900) * 3.2
      const baseX = canvasWidth / 2
      const baseY = canvasHeight * 0.73

      const w = scale * (config.depth / 200) * 100
      const h = scale * (config.height / 200) * 100
      const d = scale * (config.width / 200) * 100

      const isoX = (x: number, y: number) => baseX + x * 0.866 - y * 0.866
      const isoY = (x: number, y: number, z: number) => baseY - x * 0.5 - y * 0.5 - z

      const corners = {
        backBottomLeft: { x: isoX(0, 0), y: isoY(0, 0, 0) },
        backBottomRight: { x: isoX(w, 0), y: isoY(w, 0, 0) },
        frontBottomLeft: { x: isoX(0, d), y: isoY(0, d, 0) },
        frontTopLeft: { x: isoX(0, d), y: isoY(0, d, h) },
      }

      const lineWidth = Math.max(1.5, Math.min(3, canvasWidth / 300))
      const circleRadius = Math.max(8, Math.min(12, canvasWidth / 75))
      const strokeWidth = Math.max(2, Math.min(3, canvasWidth / 300))

      const heightLine = new Line(
        [corners.frontBottomLeft.x, corners.frontBottomLeft.y, corners.frontTopLeft.x, corners.frontTopLeft.y],
        {
          stroke: "#22c55e",
          strokeWidth: lineWidth,
          selectable: false,
        },
      )
      canvas.add(heightLine)
      controlObjectsRef.current.push(heightLine)

      const depthLine = new Line(
        [corners.backBottomLeft.x, corners.backBottomLeft.y, corners.backBottomRight.x, corners.backBottomRight.y],
        {
          stroke: "#3b82f6",
          strokeWidth: lineWidth,
          selectable: false,
        },
      )
      canvas.add(depthLine)
      controlObjectsRef.current.push(depthLine)

      const widthLine = new Line(
        [corners.frontBottomLeft.x, corners.frontBottomLeft.y, corners.backBottomLeft.x, corners.backBottomLeft.y],
        {
          stroke: "#ef4444",
          strokeWidth: lineWidth,
          selectable: false,
        },
      )
      canvas.add(widthLine)
      controlObjectsRef.current.push(widthLine)

      const createDraggableControl = (
        x: number,
        y: number,
        dimension: "height" | "width" | "depth",
        direction: "vertical" | "horizontal" | "diagonal" | "diagonal-depth",
        associatedLine: Line,
      ) => {
        let buttonColor = "#3b82f6" // default blue for depth
        if (dimension === "height") {
          buttonColor = "#22c55e" // green for height
        } else if (dimension === "width") {
          buttonColor = "#ef4444" // red for width
        }

        const circle = new Circle({
          left: x - circleRadius,
          top: y - circleRadius,
          radius: circleRadius,
          fill: buttonColor,
          stroke: "#fff",
          strokeWidth: strokeWidth,
          selectable: true,
          hasControls: false,
          hasBorders: false,
          lockRotation: true,
          lockScalingX: direction === "vertical",
          lockScalingY: direction === "horizontal",
          lockMovementX: direction === "vertical",
          lockMovementY: direction === "horizontal",
          hoverCursor: "grab",
          moveCursor: "grabbing",
        })
        ;(circle as any).dimensionType = dimension

        let startValue = config[dimension]
        let startX = x
        let startY = y
        let currentValue = startValue

        circle.on("mousedown", () => {
          isDraggingRef.current = true
          startValue = config[dimension]
          currentValue = startValue
          startX = x
          startY = y
          tempConfigRef.current = {}
        })

        circle.on("moving", () => {
          const obj = circle
          if (!obj) return

          const constraint = constraints[dimension]
          const maxIncrease = constraint.max - startValue
          const maxDecrease = startValue - constraint.min

          const sensitivity = direction === "vertical" ? 2 / scale : 2 / (scale * 0.866)

          let maxPixelsPositive = 0
          let maxPixelsNegative = 0

          if (direction === "vertical") {
            maxPixelsNegative = -(maxIncrease / sensitivity)
            maxPixelsPositive = maxDecrease / sensitivity
          } else if (direction === "diagonal") {
            maxPixelsNegative = -(maxIncrease / sensitivity)
            maxPixelsPositive = maxDecrease / sensitivity
          } else if (direction === "diagonal-depth") {
            maxPixelsPositive = maxIncrease / sensitivity
            maxPixelsNegative = -(maxDecrease / sensitivity)
          } else {
            maxPixelsPositive = maxIncrease / sensitivity
            maxPixelsNegative = -(maxDecrease / sensitivity)
          }

          if (direction === "vertical") {
            obj.set({ left: startX - circleRadius })
            const deltaY = obj.top! - (startY - circleRadius)
            const clampedDeltaY = Math.max(maxPixelsNegative, Math.min(maxPixelsPositive, deltaY))
            obj.set({ top: startY - circleRadius + clampedDeltaY })
          } else if (direction === "horizontal") {
            obj.set({ top: startY - circleRadius })
            const deltaX = obj.left! - (startX - circleRadius)
            const clampedDeltaX = Math.max(maxPixelsNegative, Math.min(maxPixelsPositive, deltaX))
            obj.set({ left: startX - circleRadius + clampedDeltaX })
          } else if (direction === "diagonal") {
            const deltaX = obj.left! - (startX - circleRadius)
            const clampedDeltaX = Math.max(maxPixelsNegative, Math.min(maxPixelsPositive, deltaX))
            const expectedDeltaY = clampedDeltaX * 0.5
            obj.set({
              left: startX - circleRadius + clampedDeltaX,
              top: startY - circleRadius + expectedDeltaY,
            })
          } else if (direction === "diagonal-depth") {
            const deltaX = obj.left! - (startX - circleRadius)
            const clampedDeltaX = Math.max(maxPixelsNegative, Math.min(maxPixelsPositive, deltaX))
            const expectedDeltaY = clampedDeltaX * -0.577
            obj.set({
              left: startX - circleRadius + clampedDeltaX,
              top: startY - circleRadius + expectedDeltaY,
            })
          }

          const circleCenterX = obj.left! + circleRadius
          const circleCenterY = obj.top! + circleRadius

          if (dimension === "height") {
            associatedLine.set({
              x2: circleCenterX,
              y2: circleCenterY,
            })
          } else if (dimension === "width") {
            associatedLine.set({
              x2: circleCenterX,
              y2: circleCenterY,
            })
          } else if (dimension === "depth") {
            associatedLine.set({
              x2: circleCenterX,
              y2: circleCenterY,
            })
          }

          const deltaX = obj.left! - (startX - circleRadius)
          const deltaY = obj.top! - (startY - circleRadius)

          let delta = 0

          if (direction === "vertical") {
            delta = -deltaY * sensitivity
          } else if (direction === "diagonal") {
            delta = -deltaX * sensitivity
          } else if (direction === "diagonal-depth") {
            delta = deltaX * sensitivity
          } else {
            delta = deltaX * sensitivity
          }

          const newValue = Math.round(startValue + delta)
          const clampedValue = Math.max(constraint.min, Math.min(constraint.max, newValue))

          if (clampedValue !== currentValue) {
            currentValue = clampedValue
            tempConfigRef.current[dimension] = currentValue
            setInputValues((prev) => ({ ...prev, [dimension]: currentValue }))
            renderWardrobe()
          }

          const currentConfig = { ...config, ...tempConfigRef.current }
          const w = scale * (currentConfig.depth / 200) * 100
          const h = scale * (currentConfig.height / 200) * 100
          const d = scale * (currentConfig.width / 200) * 100

          const isoX = (x: number, y: number) => baseX + x * 0.866 - y * 0.866
          const isoY = (x: number, y: number, z: number) => baseY - x * 0.5 - y * 0.5 - z

          const updatedCorners = {
            backBottomLeft: { x: isoX(0, 0), y: isoY(0, 0, 0) },
            backBottomRight: { x: isoX(w, 0), y: isoY(w, 0, 0) },
            frontBottomLeft: { x: isoX(0, d), y: isoY(0, d, 0) },
            frontTopLeft: { x: isoX(0, d), y: isoY(0, d, h) },
          }

          const heightLineObj = controlObjectsRef.current.find(
            (obj) => obj instanceof Line && obj !== depthLine && obj !== widthLine,
          ) as Line | undefined
          const depthLineObj = depthLine
          const widthLineObj = widthLine

          if (heightLineObj) {
            heightLineObj.set({
              x1: updatedCorners.frontBottomLeft.x,
              y1: updatedCorners.frontBottomLeft.y,
              x2: updatedCorners.frontTopLeft.x,
              y2: updatedCorners.frontTopLeft.y,
            })
          }

          if (widthLineObj) {
            widthLineObj.set({
              x1: updatedCorners.frontBottomLeft.x,
              y1: updatedCorners.frontBottomLeft.y,
              x2: updatedCorners.backBottomLeft.x,
              y2: updatedCorners.backBottomLeft.y,
            })
          }

          if (depthLineObj) {
            depthLineObj.set({
              x1: updatedCorners.backBottomLeft.x,
              y1: updatedCorners.backBottomLeft.y,
              x2: updatedCorners.backBottomRight.x,
              y2: updatedCorners.backBottomRight.y,
            })
          }

          controlObjectsRef.current.forEach((controlObj) => {
            if (controlObj instanceof Circle && controlObj !== circle) {
              const dimType = (controlObj as any).dimensionType
              if (dimType === "height") {
                controlObj.set({
                  left: updatedCorners.frontTopLeft.x - circleRadius,
                  top: updatedCorners.frontTopLeft.y - circleRadius,
                })
              } else if (dimType === "width") {
                controlObj.set({
                  left: updatedCorners.frontBottomLeft.x - circleRadius,
                  top: updatedCorners.frontBottomLeft.y - circleRadius,
                })
              } else if (dimType === "depth") {
                controlObj.set({
                  left: updatedCorners.backBottomRight.x - circleRadius,
                  top: updatedCorners.backBottomRight.y - circleRadius,
                })
              }
            }
          })

          canvas.renderAll()
        })

        circle.on("mouseup", () => {
          isDraggingRef.current = false
          if (currentValue !== config[dimension]) {
            updateField(dimension, currentValue)
          }
          tempConfigRef.current = {}
        })

        return circle
      }

      const heightControl1 = createDraggableControl(
        corners.frontTopLeft.x,
        corners.frontTopLeft.y,
        "height",
        "vertical",
        heightLine,
      )
      canvas.add(heightControl1)
      controlObjectsRef.current.push(heightControl1)

      const depthControl2 = createDraggableControl(
        corners.backBottomRight.x,
        corners.backBottomRight.y,
        "depth",
        "diagonal-depth",
        depthLine,
      )
      canvas.add(depthControl2)
      controlObjectsRef.current.push(depthControl2)

      const widthControl2 = createDraggableControl(
        corners.frontBottomLeft.x,
        corners.frontBottomLeft.y,
        "width",
        "diagonal",
        widthLine,
      )
      canvas.add(widthControl2)
      controlObjectsRef.current.push(widthControl2)

      canvas.renderAll()
    }, [config, renderWardrobe])

    useEffect(() => {
      if (!canvasRef.current || !containerRef.current) return

      const containerWidth = containerRef.current.offsetWidth
      const canvasWidth = Math.min(containerWidth - 64, 900)
      const canvasHeight = Math.min(canvasWidth * 0.75, 600)

      const canvas = new Canvas(canvasRef.current, {
        width: canvasWidth,
        height: canvasHeight,
        backgroundColor: "#f9fafb",
        selection: false,
      })
      fabricCanvasRef.current = canvas

      renderWardrobe()
      renderControls()

      const handleResize = () => {
        if (!containerRef.current || !canvas) return

        const containerWidth = containerRef.current.offsetWidth
        const newCanvasWidth = Math.min(containerWidth - 64, 900)
        const newCanvasHeight = Math.min(newCanvasWidth * 0.75, 600)

        canvas.setDimensions({
          width: newCanvasWidth,
          height: newCanvasHeight,
        })

        renderWardrobe()
        renderControls()
      }

      window.addEventListener("resize", handleResize)

      return () => {
        window.removeEventListener("resize", handleResize)
        canvas.dispose()
      }
    }, [])

    useEffect(() => {
      if (fabricCanvasRef.current) {
        renderWardrobe()
        if (!isDraggingRef.current) {
          renderControls()
        }
      }
    }, [config, renderWardrobe, renderControls])

    return (
      <div ref={containerRef} className="relative bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-8 border">
        <canvas ref={canvasRef} className="w-full" />

        <div
          className="absolute flex items-center gap-1 bg-white rounded-lg border border-gray-300 px-2 py-1 shadow-md"
          style={{
            left: "15%",
            top: "8%",
            transform: "translateX(-50%)",
          }}
        >
          <input
            type="number"
            value={inputValues.height}
            onChange={(e) => {
              const numValue = Number(e.target.value)
              if (!isNaN(numValue) || e.target.value === "") {
                setInputValues((prev) => ({ ...prev, height: numValue || 0 }))
              }
            }}
            onBlur={(e) => {
              const value = Number(e.target.value)
              if (isNaN(value) || value < constraints.height.min) {
                clampField("height", constraints.height.min)
              } else if (value > constraints.height.max) {
                clampField("height", constraints.height.max)
              } else {
                updateField("height", value)
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.currentTarget.blur()
              }
            }}
            onClick={(e) => {
              const target = e.target as HTMLInputElement
              target.select()
            }}
            className="w-12 text-base font-semibold text-center border-none outline-none bg-transparent text-gray-900 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            min={constraints.height.min}
            max={constraints.height.max}
          />
          <span className="text-sm font-medium text-gray-500">cm</span>
        </div>

        <div
          className="absolute flex items-center gap-1 bg-white rounded-lg border border-gray-300 px-2 py-1 shadow-md"
          style={{
            left: "15%",
            bottom: "8%",
            transform: "translateX(-50%)",
          }}
        >
          <input
            type="number"
            value={inputValues.width}
            onChange={(e) => {
              const numValue = Number(e.target.value)
              if (!isNaN(numValue) || e.target.value === "") {
                setInputValues((prev) => ({ ...prev, width: numValue || 0 }))
              }
            }}
            onBlur={(e) => {
              const value = Number(e.target.value)
              if (isNaN(value) || value < constraints.width.min) {
                clampField("width", constraints.width.min)
              } else if (value > constraints.width.max) {
                clampField("width", constraints.width.max)
              } else {
                updateField("width", value)
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.currentTarget.blur()
              }
            }}
            onClick={(e) => {
              const target = e.target as HTMLInputElement
              target.select()
            }}
            className="w-12 text-base font-semibold text-center border-none outline-none bg-transparent text-gray-900 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            min={constraints.width.min}
            max={constraints.width.max}
          />
          <span className="text-sm font-medium text-gray-500">cm</span>
        </div>

        <div
          className="absolute flex items-center gap-1 bg-white rounded-lg border border-gray-300 px-2 py-1 shadow-md"
          style={{
            right: "8%",
            bottom: "25%",
          }}
        >
          <input
            type="number"
            value={inputValues.depth}
            onChange={(e) => {
              const numValue = Number(e.target.value)
              if (!isNaN(numValue) || e.target.value === "") {
                setInputValues((prev) => ({ ...prev, depth: numValue || 0 }))
              }
            }}
            onBlur={(e) => {
              const value = Number(e.target.value)
              if (isNaN(value) || value < constraints.depth.min) {
                clampField("depth", constraints.depth.min)
              } else if (value > constraints.depth.max) {
                clampField("depth", constraints.depth.max)
              } else {
                updateField("depth", value)
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.currentTarget.blur()
              }
            }}
            onClick={(e) => {
              const target = e.target as HTMLInputElement
              target.select()
            }}
            className="w-12 text-base font-semibold text-center border-none outline-none bg-transparent text-gray-900 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            min={constraints.depth.min}
            max={constraints.depth.max}
          />
          <span className="text-sm font-medium text-gray-500">cm</span>
        </div>
      </div>
    )
  }

  const BevelTypeSelector = () => (
    <div className="grid grid-cols-4 gap-2 p-1 bg-gray-100 rounded-lg">
      {BEVEL_TYPES.map((bevel) => (
        <button
          key={bevel.id}
          type="button"
          className={cn(
            "px-3 py-2 text-sm font-medium rounded-md transition-colors",
            config.bevel === bevel.id ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900",
          )}
          onClick={() => handleBevelTypeChange(bevel.id as "without" | "left" | "right" | "back")}
        >
          {bevel.name}
        </button>
      ))}
    </div>
  )

  const BevelVisualization = () => {
    const selectedBevel = BEVEL_TYPES.find((b) => b.id === config.bevel)
    if (!selectedBevel) return null

    return (
      <div className="border rounded-lg p-4 bg-gray-50">
        <div className="flex items-center justify-center h-32">
          <BevelSVG type={config.bevel} />
        </div>
        <div className="text-center mt-2">
          <p className="text-sm font-medium">{selectedBevel.name}</p>
          <p className="text-xs text-gray-500">{selectedBevel.description}</p>
        </div>
      </div>
    )
  }

  const BevelSVG = ({ type }: { type: string }) => {
    const baseProps = {
      viewBox: "0 0 400 300",
      className: "w-full h-24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
    }

    switch (type) {
      case "without":
        return (
          <svg {...baseProps}>
            <rect x="100" y="75" width="200" height="150" fill="#f3f4f6" stroke="#374151" />
            <text x="200" y="60" textAnchor="middle" fontSize="12" fill="#6b7280">
              {config.width} cm
            </text>
            <text x="85" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 85 150)">
              {config.height} cm
            </text>
            <text x="320" y="100" fontSize="12" fill="#6b7280">
              {config.depth} cm
            </text>
          </svg>
        )

      case "left":
        return (
          <svg {...baseProps}>
            <path d="M 100 75 L 300 75 L 260 115 L 260 185 L 300 225 L 100 225 Z" fill="#f3f4f6" stroke="#374151" />
            <text x="200" y="60" textAnchor="middle" fontSize="12" fill="#6b7280">
              {config.width} cm
            </text>
            <text x="85" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 85 150)">
              {config.height} cm
            </text>
            <text x="275" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 275 150)">
              {config.leftSideHeight || 120} cm
            </text>
            <text x="320" y="100" fontSize="12" fill="#6b7280">
              {config.depth} cm
            </text>
          </svg>
        )

      case "right":
        return (
          <svg {...baseProps}>
            <path d="M 100 75 L 300 75 L 300 225 L 100 225 L 140 185 L 140 115 Z" fill="#f3f4f6" stroke="#374151" />
            <text x="200" y="60" textAnchor="middle" fontSize="12" fill="#6b7280">
              {config.width} cm
            </text>
            <text x="85" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 85 150)">
              {config.height} cm
            </text>
            <text x="125" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 125 150)">
              {config.rightSideHeight || 120} cm
            </text>
            <text x="320" y="100" fontSize="12" fill="#6b7280">
              {config.depth} cm
            </text>
          </svg>
        )

      case "back":
        return (
          <svg {...baseProps}>
            <path
              d="M 100 75 L 300 75 L 300 225 L 100 225 L 100 195 L 120 175 L 120 95 L 100 75"
              fill="#f3f4f6"
              stroke="#374151"
            />
            <text x="200" y="60" textAnchor="middle" fontSize="12" fill="#6b7280">
              {config.width} cm
            </text>
            <text x="85" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 85 150)">
              {config.height} cm
            </text>
            <text x="110" y="135" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 110 135)">
              {config.backHeight || 120} cm
            </text>
            <text x="110" y="90" textAnchor="middle" fontSize="12" fill="#6b7280">
              {config.backDepthUpper || 34} cm
            </text>
            <text x="320" y="100" fontSize="12" fill="#6b7280">
              {config.depth} cm
            </text>
          </svg>
        )

      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Size</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <Label className="text-sm font-medium">Enter the dimensions</Label>
            <IsometricVisualization />
          </div>

          <Separator />

          <div className="space-y-3">
            <Label className="text-sm font-medium">Bevel</Label>
            <BevelTypeSelector />
          </div>

          <Separator />

          <div className="space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <Ruler className="w-5 h-5" />
              <h4 className="text-lg font-medium">Furniture Dimensions</h4>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Width</Label>
                <Badge variant="secondary">{config.width} cm</Badge>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <Slider
                    value={[config.width]}
                    onValueChange={(values) => handleSliderChange("width", values)}
                    min={constraints.width.min}
                    max={constraints.width.max}
                    step={1}
                    className="w-full"
                  />
                </div>
                <Input
                  type="number"
                  value={config.width}
                  onChange={(e) => {
                    const numValue = Number(e.target.value)
                    if (!isNaN(numValue)) {
                      updateField("width", numValue)
                    }
                  }}
                  onBlur={(e) => {
                    const value = Number(e.target.value)
                    if (isNaN(value)) {
                      clampField("width", constraints.width.min)
                    } else {
                      clampField("width", value)
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.currentTarget.blur()
                    }
                  }}
                  onClick={(e) => {
                    const target = e.target as HTMLInputElement
                    target.select()
                  }}
                  className="w-36 h-16 text-2xl font-semibold px-5 py-4 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  min={constraints.width.min}
                  max={constraints.width.max}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>{constraints.width.min} cm</span>
                <span>{constraints.width.max} cm</span>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Height</Label>
                <Badge variant="secondary">{config.height} cm</Badge>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <Slider
                    value={[config.height]}
                    onValueChange={(values) => handleSliderChange("height", values)}
                    min={constraints.height.min}
                    max={constraints.height.max}
                    step={1}
                    className="w-full"
                  />
                </div>
                <Input
                  type="number"
                  value={config.height}
                  onChange={(e) => {
                    const numValue = Number(e.target.value)
                    if (!isNaN(numValue)) {
                      updateField("height", numValue)
                    }
                  }}
                  onBlur={(e) => {
                    const value = Number(e.target.value)
                    if (isNaN(value)) {
                      clampField("height", constraints.height.min)
                    } else {
                      clampField("height", value)
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.currentTarget.blur()
                    }
                  }}
                  onClick={(e) => {
                    const target = e.target as HTMLInputElement
                    target.select()
                  }}
                  className="w-36 h-16 text-2xl font-semibold px-5 py-4 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  min={constraints.height.min}
                  max={constraints.height.max}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>{constraints.height.min} cm</span>
                <span>{constraints.height.max} cm</span>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Depth</Label>
                <Badge variant="secondary">{config.depth} cm</Badge>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <Slider
                    value={[config.depth]}
                    onValueChange={(values) => handleSliderChange("depth", values)}
                    min={constraints.depth.min}
                    max={constraints.depth.max}
                    step={1}
                    className="w-full"
                  />
                </div>
                <Input
                  type="number"
                  value={config.depth}
                  onChange={(e) => {
                    const numValue = Number(e.target.value)
                    if (!isNaN(numValue)) {
                      updateField("depth", numValue)
                    }
                  }}
                  onBlur={(e) => {
                    const value = Number(e.target.value)
                    if (isNaN(value)) {
                      clampField("depth", constraints.depth.min)
                    } else {
                      clampField("depth", value)
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.currentTarget.blur()
                    }
                  }}
                  onClick={(e) => {
                    const target = e.target as HTMLInputElement
                    target.select()
                  }}
                  className="w-36 h-16 text-2xl font-semibold px-5 py-4 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  min={constraints.depth.min}
                  max={constraints.depth.max}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>{constraints.depth.min} cm</span>
                <span>{constraints.depth.max} cm</span>
              </div>
            </div>
          </div>

          {config.bevel === "left" && (
            <>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm">Left side height (cm)</Label>
                  <Input
                    type="number"
                    value={config.leftSideHeight || 0}
                    onChange={(e) => updateField("leftSideHeight", Number(e.target.value) || 0)}
                    onFocus={(e) => e.target.select()}
                    min="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Top height (cm)</Label>
                  <Input
                    type="number"
                    value={config.topHeight || 0}
                    onChange={(e) => updateField("topHeight", Number(e.target.value) || 0)}
                    onFocus={(e) => e.target.select()}
                    min="0"
                  />
                </div>
              </div>
            </>
          )}

          {config.bevel === "right" && (
            <>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm">Right side height (cm)</Label>
                  <Input
                    type="number"
                    value={config.rightSideHeight || 0}
                    onChange={(e) => updateField("rightSideHeight", Number(e.target.value) || 0)}
                    onFocus={(e) => e.target.select()}
                    min="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Top height (cm)</Label>
                  <Input
                    type="number"
                    value={config.topHeight || 0}
                    onChange={(e) => updateField("topHeight", Number(e.target.value) || 0)}
                    onFocus={(e) => e.target.select()}
                    min="0"
                  />
                </div>
              </div>
            </>
          )}

          {config.bevel === "back" && (
            <>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm">Back depth (upper) (cm)</Label>
                  <Input
                    type="number"
                    value={config.backDepthUpper || 0}
                    onChange={(e) => updateField("backDepthUpper", Number(e.target.value) || 0)}
                    onFocus={(e) => e.target.select()}
                    min="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Back height (cm)</Label>
                  <Input
                    type="number"
                    value={config.backHeight || 0}
                    onChange={(e) => updateField("backHeight", Number(e.target.value) || 0)}
                    onFocus={(e) => e.target.select()}
                    min="0"
                  />
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
