"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { BEVEL_TYPES, FURNITURE_TYPES } from "@/constants/furniture-constants"
import type { BevelConfig } from "@/types/furniture-types"
import { Canvas, Circle, Line, Polygon, type Object as FabricObject } from "fabric"

type DimensionKey = "width" | "height" | "depth" | "topWidth" | "backHeight" | "backDepthUpper"

type DimensionConstraints = Record<DimensionKey, { min: number; max: number }>

type DimensionCircle = Circle & { dimensionType: DimensionKey }

interface BevelTabProps {
  bevelConfig: BevelConfig
  onBevelChange: (config: BevelConfig) => void
  furnitureType?: string
  mobileCompact?: boolean
}

function areBevelConfigsEqual(a: BevelConfig, b: BevelConfig): boolean {
  const keysToCompare: (keyof BevelConfig)[] = [
    "bevel",
    "width",
    "height",
    "depth",
    "leftSideHeight",
    "rightSideHeight",
    "topHeight",
    "topWidth",
    "backDepthUpper",
    "backHeight",
    "frontLeftTopY",
    "frontRightTopY",
    "backLeftTopY",
    "backRightTopY",
  ]
  return keysToCompare.every((key) => a[key] === b[key])
}

export function BevelTab({
  bevelConfig,
  onBevelChange,
  furnitureType = "closet",
  mobileCompact = false,
}: BevelTabProps) {
  const furnitureDefaults = FURNITURE_TYPES[furnitureType as keyof typeof FURNITURE_TYPES] || FURNITURE_TYPES.closet

  const isSyncingRef = useRef(false)

  const [config, setConfig] = useState<BevelConfig>(() => ({
    bevel: "without",
    width: furnitureDefaults.width ?? 300,
    height: furnitureDefaults.height ?? 200,
    depth: furnitureDefaults.depth ?? 60,
    ...bevelConfig,
  }))

  const constraints: DimensionConstraints = {
    width: {
      min: FURNITURE_TYPES[furnitureType]?.minWidth || 40,
      max: FURNITURE_TYPES[furnitureType]?.maxWidth || 500,
    },
    height: {
      min: Math.max(
        FURNITURE_TYPES[furnitureType]?.minHeight || 40,
        config.bevel === "back" ? config.backHeight || 10 : 0,
      ),
      max: FURNITURE_TYPES[furnitureType]?.maxHeight || 280,
    },
    depth: {
      min: Math.max(
        FURNITURE_TYPES[furnitureType]?.minDepth || 30,
        config.bevel === "back" ? config.backDepthUpper || 0 : 0,
      ),
      max: FURNITURE_TYPES[furnitureType]?.maxDepth || 80,
    },
    topWidth: { min: 10, max: config.width },
    backHeight: { min: 10, max: config.height }, // backHeight cannot go above height (already set)
    backDepthUpper: { min: 0, max: config.depth },
  }

  const lastPropsBevelRef = useRef(JSON.stringify(bevelConfig))
  useEffect(() => {
    const propsStr = JSON.stringify(bevelConfig)
    if (propsStr === lastPropsBevelRef.current) {
      return // Props haven't changed
    }
    lastPropsBevelRef.current = propsStr

    // Don't sync if we're the source of this update
    if (isSyncingRef.current) {
      isSyncingRef.current = false
      return
    }

    setConfig((prev) => ({
      ...prev,
      ...bevelConfig,
    }))
  }, [bevelConfig])

  const lastSentConfigRef = useRef(JSON.stringify(config))
  useEffect(() => {
    const configStr = JSON.stringify(config)
    if (configStr === lastSentConfigRef.current) {
      return // Config hasn't changed
    }
    lastSentConfigRef.current = configStr
    lastPropsBevelRef.current = configStr // Prevent echo
    isSyncingRef.current = true
    onBevelChange(config)
  }, [config, onBevelChange])

  const handleBevelTypeChange = (bevel: "without" | "left" | "right" | "back") => {
    const newConfig: BevelConfig = {
      ...config,
      bevel,
      leftSideHeight: undefined,
      rightSideHeight: undefined,
      topHeight: undefined,
      topWidth: undefined,
      backDepthUpper: undefined,
      backHeight: undefined,
      frontLeftTopY: undefined,
      frontRightTopY: undefined,
      backLeftTopY: undefined,
      backRightTopY: undefined,
    }

    const fullHeight = config.height
    const fullDepth = config.depth
    const fullWidth = config.width

    if (bevel === "without") {
      // Explicitly set all heights to full height when "without" is selected
      newConfig.leftSideHeight = fullHeight
      newConfig.rightSideHeight = fullHeight
      newConfig.topHeight = fullHeight
      newConfig.backHeight = fullHeight
      newConfig.backDepthUpper = 0
      newConfig.frontLeftTopY = fullHeight
      newConfig.frontRightTopY = fullHeight
      newConfig.backLeftTopY = fullHeight
      newConfig.backRightTopY = fullHeight
    } else if (bevel === "left") {
      newConfig.leftSideHeight = Math.round(fullHeight * 0.7)
      newConfig.topHeight = fullHeight
      newConfig.topWidth = Math.round(fullWidth * 0.5)
    } else if (bevel === "right") {
      newConfig.rightSideHeight = Math.round(fullHeight * 0.7)
      newConfig.topHeight = fullHeight
      newConfig.topWidth = Math.round(fullWidth * 0.5)
    } else if (bevel === "back") {
      // backDepthUpper is how far from the back the bevel starts (default to 30% of depth)
      newConfig.backDepthUpper = Math.round(fullDepth * 0.3)
      newConfig.backHeight = Math.round(fullHeight * 0.7)
    }

    console.log("BevelTab: handleBevelTypeChange - new config:", newConfig)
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
    } else if (field === "topWidth") {
      clampedValue = Math.max(constraints.topWidth.min, Math.min(constraints.topWidth.max, value))
    } else if (field === "backHeight") {
      clampedValue = Math.max(constraints.backHeight.min, Math.min(constraints.backHeight.max, value))
    } else if (field === "backDepthUpper") {
      clampedValue = Math.max(constraints.backDepthUpper.min, Math.min(constraints.backDepthUpper.max, value))
    }
    setConfig((prev) => ({ ...prev, [field]: clampedValue }))
  }

  const IsometricVisualization = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)
    const fabricCanvasRef = useRef<Canvas | null>(null)
    const isDraggingRef = useRef(false)
    const controlObjectsRef = useRef<FabricObject[]>([])
    const tempConfigRef = useRef<{
      height?: number
      width?: number
      depth?: number
      topWidth?: number
      backHeight?: number
      backDepthUpper?: number
    }>({})
    const isEditingInputRef = useRef(false)

    // CHANGE: Initial state changed from 350 to 180 for mobile
    // CHANGE: Use percentage-based height calculation for truly dynamic sizing
    const [availableHeight, setAvailableHeight] = useState(180)

    // CHANGE: Reduced viewport percentage from 0.45 to 0.38 and max from 400 to 320 for mobile
    useEffect(() => {
      const calculateHeight = () => {
        const viewportHeight = window.innerHeight
        const calculatedHeight = Math.min(Math.max(viewportHeight * 0.38, 150), 320)
        setAvailableHeight(calculatedHeight)
      }

      calculateHeight()
      window.addEventListener("resize", calculateHeight)
      return () => window.removeEventListener("resize", calculateHeight)
    }, [])

    const [inputValues, setInputValues] = useState({
      width: config.width,
      height: config.height,
      depth: config.depth,
      topWidth: config.topWidth || Math.round(config.width * 0.75),
      backHeight: config.backHeight || Math.round(config.height * 0.6),
      backDepthUpper: config.backDepthUpper || Math.round(config.depth * 0.3),
    })

    useEffect(() => {
      if (!isEditingInputRef.current) {
        setInputValues({
          width: config.width,
          height: config.height,
          depth: config.depth,
          topWidth: config.topWidth || Math.round(config.width * 0.75),
          backHeight: config.backHeight || Math.round(config.height * 0.6),
          backDepthUpper: config.backDepthUpper || Math.round(config.depth * 0.3),
        })
      }
    }, [config.width, config.height, config.depth, config.topWidth, config.backHeight, config.backDepthUpper])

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

      const isMobileCanvas = canvasWidth < 400
      const scale = isMobileCanvas ? (canvasWidth / 900) * 3.0 : (canvasWidth / 900) * 4.0
      const baseX = isMobileCanvas ? canvasWidth * 0.7 : canvasWidth * 0.6
      const baseY = isMobileCanvas ? canvasHeight * 0.7 : canvasHeight * 0.82

      const w = scale * (currentConfig.depth / 200) * 100
      const h = scale * (currentConfig.height / 200) * 100
      const d = scale * (currentConfig.width / 200) * 100
      const tw = scale * ((currentConfig.topWidth || 150) / 200) * 100
      const bh = scale * ((currentConfig.backHeight || Math.round(currentConfig.height * 0.6)) / 200) * 100
      const bdu = scale * ((currentConfig.backDepthUpper || 40) / 200) * 100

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
        topFrontLeft: { x: isoX(0, d), y: isoY(0, d, h) },
        topFrontRight: { x: isoX(tw, d), y: isoY(tw, d, h) },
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
        const topWidth = scale * ((currentConfig.topWidth || 150) / 200) * 100
        const leftBevelFrontPoint = { x: isoX(0, d), y: isoY(0, d, bevelHeight) }
        const leftBevelBackPoint = { x: isoX(0, 0), y: isoY(0, 0, bevelHeight) }

        const splitX = w - topWidth
        const topSplitFrontPoint = { x: isoX(splitX, d), y: isoY(splitX, d, h) }
        const topSplitBackPoint = { x: isoX(splitX, 0), y: isoY(splitX, 0, h) }

        const topFaceRight = new Polygon(
          [topSplitFrontPoint, corners.backTopRight, corners.frontTopRight, topSplitBackPoint],
          {
            fill: "#f3f4f6",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(topFaceRight)

        const topFaceLeft = new Polygon(
          [leftBevelFrontPoint, topSplitFrontPoint, topSplitBackPoint, leftBevelBackPoint],
          {
            fill: "#e5e7eb",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(topFaceLeft)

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
        const rightSideHeight = scale * ((currentConfig.rightSideHeight || 120) / 200) * 100
        const topPanelWidth = scale * ((currentConfig.topWidth || 34) / 200) * 100

        // Key points for the bevel right shape (back-style model)
        // Right panel is shorter, with chamfer at back-top
        const backTopLeftPoint = { x: isoX(0, 0), y: isoY(0, 0, rightSideHeight) }
        const backTopRightPoint = { x: isoX(w, 0), y: isoY(w, 0, rightSideHeight) }
        // Top panel starts at topPanelWidth from front
        const topBackLeftPoint = { x: isoX(0, topPanelWidth), y: isoY(0, topPanelWidth, h) }
        const topBackRightPoint = { x: isoX(w, topPanelWidth), y: isoY(w, topPanelWidth, h) }

        // Top face (partial depth from front)
        const topFace = new Polygon(
          [corners.frontTopLeft, corners.frontTopRight, topBackRightPoint, topBackLeftPoint],
          {
            fill: "#f3f4f6",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(topFace)

        // Chamfer face (diagonal connecting top panel back edge to back panel top)
        const chamferFace = new Polygon([topBackLeftPoint, topBackRightPoint, backTopRightPoint, backTopLeftPoint], {
          fill: "#e5e7eb",
          stroke: "#4b5563",
          strokeWidth: lineWidth,
          selectable: false,
        })
        canvas.add(chamferFace)

        // Right side face (full height at front, shorter at back)
        const rightFace = new Polygon(
          [
            corners.backBottomRight,
            corners.frontBottomRight,
            corners.frontTopRight,
            topBackRightPoint,
            backTopRightPoint,
          ],
          {
            fill: "#d1d5db",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(rightFace)

        // Left side face (full height at front, shorter at back)
        const leftFace = new Polygon(
          [corners.backBottomLeft, backTopLeftPoint, topBackLeftPoint, corners.frontTopLeft, corners.frontBottomLeft],
          {
            fill: "#e5e7eb",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(leftFace)

        // Front face (full height)
        const frontFace = new Polygon(
          [corners.frontBottomLeft, corners.frontBottomRight, corners.frontTopRight, corners.frontTopLeft],
          {
            fill: "#f3f4f6",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(frontFace)

        // Back face (shorter height)
        const backFace = new Polygon(
          [corners.backBottomLeft, corners.backBottomRight, backTopRightPoint, backTopLeftPoint],
          {
            fill: "#d1d5db",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(backFace)
      } else if (currentConfig.bevel === "back") {
        const backHeight = scale * ((currentConfig.backHeight || Math.round(currentConfig.height * 0.6)) / 200) * 100
        const backDepthUpper = scale * ((currentConfig.backDepthUpper || 40) / 200) * 100

        // Calculate key points
        const rightPanelTopFront = { x: isoX(w, d), y: isoY(w, d, backHeight) }
        const rightPanelTopBack = { x: isoX(w, 0), y: isoY(w, 0, backHeight) }
        const topPanelRightFront = { x: isoX(backDepthUpper, d), y: isoY(backDepthUpper, d, h) }
        const topPanelRightBack = { x: isoX(backDepthUpper, 0), y: isoY(backDepthUpper, 0, h) }

        const backTopLeftFullHeight = { x: isoX(0, 0), y: isoY(0, 0, h) }

        // Left side face (full height)
        const leftFace = new Polygon(
          [corners.backBottomLeft, corners.frontBottomLeft, corners.frontTopLeft, backTopLeftFullHeight],
          {
            fill: "#e5e7eb",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(leftFace)

        // Right side face (shorter)
        const rightFace = new Polygon(
          [corners.backBottomRight, corners.frontBottomRight, rightPanelTopFront, rightPanelTopBack],
          {
            fill: "#d1d5db",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(rightFace)

        // Front face (shows the bevel cutout)
        const frontFace = new Polygon(
          [
            corners.frontBottomLeft,
            corners.frontBottomRight,
            rightPanelTopFront,
            topPanelRightFront,
            corners.frontTopLeft,
          ],
          {
            fill: "#d1d5db",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(frontFace)

        // Chamfer/diagonal face (connects right panel top to top panel right edge)
        const chamferFace = new Polygon(
          [rightPanelTopBack, rightPanelTopFront, topPanelRightFront, topPanelRightBack],
          {
            fill: "#e5e7eb",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(chamferFace)

        // Back face
        const backFace = new Polygon(
          [
            corners.backBottomLeft,
            corners.backBottomRight,
            rightPanelTopBack,
            topPanelRightBack,
            backTopLeftFullHeight,
          ],
          {
            fill: "#f3f4f6",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(backFace)

        const topFace = new Polygon(
          [backTopLeftFullHeight, topPanelRightBack, topPanelRightFront, corners.frontTopLeft],
          {
            fill: "#f3f4f6",
            stroke: "#4b5563",
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(topFace)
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

      const currentConfig = isDraggingRef.current ? { ...config, ...tempConfigRef.current } : config

      const canvasWidth = canvas.width || 900
      const canvasHeight = canvas.height || 600

      const isMobileCanvas = canvasWidth < 400
      const scale = isMobileCanvas ? (canvasWidth / 900) * 3.0 : (canvasWidth / 900) * 4.0
      const baseX = isMobileCanvas ? canvasWidth * 0.7 : canvasWidth * 0.6
      const baseY = isMobileCanvas ? canvasHeight * 0.7 : canvasHeight * 0.82

      const w = scale * (currentConfig.depth / 200) * 100
      const h = scale * (currentConfig.height / 200) * 100
      const d = scale * (currentConfig.width / 200) * 100
      const tw = scale * ((currentConfig.topWidth || 150) / 200) * 100
      const bh = scale * ((currentConfig.backHeight || Math.round(currentConfig.height * 0.6)) / 200) * 100
      const bdu = scale * ((currentConfig.backDepthUpper || 40) / 200) * 100

      const isoX = (x: number, y: number) => baseX + x * 0.866 - y * 0.866
      const isoY = (x: number, y: number, z: number) => baseY - x * 0.5 - y * 0.5 - z

      const corners = {
        backBottomLeft: { x: isoX(0, 0), y: isoY(0, 0, 0) },
        backBottomRight: { x: isoX(w, 0), y: isoY(w, 0, 0) },
        frontBottomLeft: { x: isoX(0, d), y: isoY(0, d, 0) },
        frontTopLeft: { x: isoX(0, d), y: isoY(0, d, h) },
        topFrontLeft: { x: isoX(0, d), y: isoY(0, d, h) },
        topFrontRight: { x: isoX(tw, d), y: isoY(tw, d, h) },
        backHeightTop: { x: isoX(w, 0), y: isoY(w, 0, bh) },
        backDepthUpperRightFront: { x: isoX(w - bdu, d), y: isoY(w - bdu, d, h) },
      }

      const lineWidth = Math.max(1.5, Math.min(3, canvasWidth / 300))
      // CHANGE: Increase circleRadius by 40% (from 8-12 to 11-17)
      const circleRadius = Math.max(11, Math.min(17, canvasWidth / 53))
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

      let backLeftHeightLine: Line | null = null
      let connectingHeightLine: Line | null = null
      if (currentConfig.bevel === "back") {
        const backTopLeft = { x: isoX(0, 0), y: isoY(0, 0, h) }
        backLeftHeightLine = new Line(
          [corners.backBottomLeft.x, corners.backBottomLeft.y, backTopLeft.x, backTopLeft.y],
          {
            stroke: "#6b7280", // default gray color
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(backLeftHeightLine)
        controlObjectsRef.current.push(backLeftHeightLine)

        connectingHeightLine = new Line(
          [corners.frontTopLeft.x, corners.frontTopLeft.y, backTopLeft.x, backTopLeft.y],
          {
            stroke: "#6b7280", // default gray color
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(connectingHeightLine)
        controlObjectsRef.current.push(connectingHeightLine)
      }

      let backHeightLine: Line | null = null
      if (currentConfig.bevel === "back") {
        const bh = scale * ((currentConfig.backHeight || Math.round(currentConfig.height * 0.6)) / 200) * 100
        const backHeightTop = { x: isoX(w, 0), y: isoY(w, 0, bh) }
        backHeightLine = new Line(
          [corners.backBottomRight.x, corners.backBottomRight.y, backHeightTop.x, backHeightTop.y],
          {
            stroke: "#f97316", // orange color for backHeight
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(backHeightLine)
        controlObjectsRef.current.push(backHeightLine)
      }

      let rightFrontHeightLine: Line | null = null
      if (currentConfig.bevel === "back") {
        const bh = scale * ((currentConfig.backHeight || Math.round(currentConfig.height * 0.6)) / 200) * 100
        const frontBottomRight = { x: isoX(w, d), y: isoY(w, d, 0) }
        const frontTopRight = { x: isoX(w, d), y: isoY(w, d, bh) }
        rightFrontHeightLine = new Line([frontBottomRight.x, frontBottomRight.y, frontTopRight.x, frontTopRight.y], {
          stroke: "#6b7280", // default gray color
          strokeWidth: lineWidth,
          selectable: false,
        })
        canvas.add(rightFrontHeightLine)
        controlObjectsRef.current.push(rightFrontHeightLine)
      }

      let backDepthUpperLine: Line | null = null
      if (currentConfig.bevel === "back") {
        const bdu = scale * ((currentConfig.backDepthUpper || 40) / 200) * 100
        const backDepthUpperEnd = { x: isoX(bdu, d), y: isoY(bdu, d, h) }
        backDepthUpperLine = new Line(
          [corners.frontTopLeft.x, corners.frontTopLeft.y, backDepthUpperEnd.x, backDepthUpperEnd.y],
          {
            stroke: "#8b5cf6", // purple color for backDepthUpper
            strokeWidth: lineWidth,
            selectable: false,
          },
        )
        canvas.add(backDepthUpperLine)
        controlObjectsRef.current.push(backDepthUpperLine)
      }

      const createDraggableControl = (
        x: number,
        y: number,
        dimension: "height" | "width" | "depth" | "topWidth" | "backHeight" | "backDepthUpper",
        direction: "vertical" | "horizontal" | "diagonal" | "diagonal-depth",
        associatedLine: Line,
      ) => {
        let buttonColor = "#3b82f6" // default blue for depth
        if (dimension === "height") {
          buttonColor = "#22c55e" // green for height
        } else if (dimension === "width") {
          buttonColor = "#ef4444" // red for width
        } else if (dimension === "topWidth") {
          buttonColor = "#8b5cf6" // purple for topWidth
        } else if (dimension === "backHeight") {
          buttonColor = "#f97316" // orange for backHeight
        } else if (dimension === "backDepthUpper") {
          buttonColor = "#8b5cf6" // purple for backDepthUpper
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
        }) as DimensionCircle
        circle.dimensionType = dimension

        let startValue = config[dimension]
        let startX = x
        let startY = y
        let currentValue = startValue

        tempConfigRef.current = {}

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
          } else if (dimension === "topWidth") {
            associatedLine.set({
              x2: circleCenterX,
              y2: circleCenterY,
            })
          } else if (dimension === "backHeight") {
            associatedLine.set({
              x2: circleCenterX,
              y2: circleCenterY,
            })
          } else if (dimension === "backDepthUpper") {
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

          const updatedConfig = { ...config, ...tempConfigRef.current }
          const w = scale * (updatedConfig.depth / 200) * 100
          const h = scale * (updatedConfig.height / 200) * 100
          const d = scale * (updatedConfig.width / 200) * 100
          const tw = scale * ((updatedConfig.topWidth || 150) / 200) * 100
          const bh = scale * ((updatedConfig.backHeight || Math.round(updatedConfig.height * 0.6)) / 200) * 100
          const bdu = scale * ((updatedConfig.backDepthUpper || 40) / 200) * 100

          const isoX = (x: number, y: number) => baseX + x * 0.866 - y * 0.866
          const isoY = (x: number, y: number, z: number) => baseY - x * 0.5 - y * 0.5 - z

          const updatedCorners = {
            backBottomLeft: { x: isoX(0, 0), y: isoY(0, 0, 0) },
            backBottomRight: { x: isoX(w, 0), y: isoY(w, 0, 0) },
            frontBottomLeft: { x: isoX(0, d), y: isoY(0, d, 0) },
            frontTopLeft: { x: isoX(0, d), y: isoY(0, d, h) },
            topFrontLeft: { x: isoX(0, d), y: isoY(0, d, h) },
            topFrontRight: { x: isoX(tw, d), y: isoY(tw, d, h) },
            backHeightTop: { x: isoX(w, 0), y: isoY(w, 0, bh) },
            backDepthUpperRightFront: { x: isoX(w - bdu, d), y: isoY(w - bdu, d, h) },
          }

          const heightLineObj = controlObjectsRef.current.find(
            (obj) =>
              obj instanceof Line &&
              obj !== depthLine &&
              obj !== widthLine &&
              obj !== backLeftHeightLine &&
              obj !== backHeightLine &&
              obj !== backDepthUpperLine &&
              obj !== rightFrontHeightLine &&
              obj !== connectingHeightLine,
          ) as Line | undefined
          const depthLineObj = depthLine
          const widthLineObj = widthLine
          const backLeftHeightLineObj = backLeftHeightLine
          const backHeightLineObj = backHeightLine
          const backDepthUpperLineObj = backDepthUpperLine
          const rightFrontHeightLineObj = rightFrontHeightLine
          const connectingHeightLineObj = connectingHeightLine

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

          if (backLeftHeightLineObj) {
            const backTopLeft = { x: isoX(0, 0), y: isoY(0, 0, h) }
            backLeftHeightLineObj.set({
              x1: updatedCorners.backBottomLeft.x,
              y1: updatedCorners.backBottomLeft.y,
              x2: backTopLeft.x,
              y2: backTopLeft.y,
            })
          }

          if (backHeightLineObj) {
            const bh = scale * ((currentConfig.backHeight || Math.round(currentConfig.height * 0.6)) / 200) * 100
            const backHeightTop = { x: isoX(w, 0), y: isoY(w, 0, bh) }
            backHeightLineObj.set({
              x1: updatedCorners.backBottomRight.x,
              y1: updatedCorners.backBottomRight.y,
              x2: backHeightTop.x,
              y2: backHeightTop.y,
            })
          }

          if (backDepthUpperLineObj) {
            const bdu = scale * ((currentConfig.backDepthUpper || 40) / 200) * 100
            const backDepthUpperEnd = { x: isoX(bdu, d), y: isoY(bdu, d, h) }
            backDepthUpperLineObj.set({
              x1: updatedCorners.frontTopLeft.x,
              y1: updatedCorners.frontTopLeft.y,
              x2: backDepthUpperEnd.x,
              y2: backDepthUpperEnd.y,
            })
          }

          if (rightFrontHeightLineObj) {
            const bh = scale * ((currentConfig.backHeight || Math.round(currentConfig.height * 0.6)) / 200) * 100
            const frontBottomRight = { x: isoX(w, d), y: isoY(w, d, 0) }
            const frontTopRight = { x: isoX(w, d), y: isoY(w, d, bh) }
            rightFrontHeightLineObj.set({
              x1: frontBottomRight.x,
              y1: frontBottomRight.y,
              x2: frontTopRight.x,
              y2: frontTopRight.y,
            })
          }

          if (connectingHeightLineObj) {
            const backTopLeft = { x: isoX(0, 0), y: isoY(0, 0, h) }
            connectingHeightLineObj.set({
              x1: updatedCorners.frontTopLeft.x,
              y1: updatedCorners.frontTopLeft.y,
              x2: backTopLeft.x,
              y2: backTopLeft.y,
            })
          }

          controlObjectsRef.current.forEach((controlObj) => {
            if (controlObj instanceof Circle && controlObj !== circle) {
              const dimType = (controlObj as DimensionCircle).dimensionType
              if (dimType === "height") {
                // Adjust to the top-left corner of the height line
                const targetHeightLine = controlObjectsRef.current.find(
                  (line) =>
                    line instanceof Line &&
                    line !== depthLine &&
                    line !== widthLine &&
                    line !== backLeftHeightLine &&
                    line !== backHeightLine &&
                    line !== backDepthUpperLine &&
                    line !== rightFrontHeightLine &&
                    line !== connectingHeightLine,
                ) as Line | undefined
                if (targetHeightLine) {
                  controlObj.set({
                    left: targetHeightLine.x1 - circleRadius,
                    top: targetHeightLine.y1 - circleRadius,
                  })
                }
              } else if (dimType === "width") {
                // Adjust to the front-bottom-left corner of the width line
                const targetWidthLine = controlObjectsRef.current.find((line) => line === widthLine) as Line | undefined
                if (targetWidthLine) {
                  controlObj.set({
                    left: targetWidthLine.x1 - circleRadius,
                    top: targetWidthLine.y1 - circleRadius,
                  })
                }
              } else if (dimType === "depth") {
                // Adjust to the back-bottom-right corner of the depth line
                const targetDepthLine = controlObjectsRef.current.find((line) => line === depthLine) as Line | undefined
                if (targetDepthLine) {
                  controlObj.set({
                    left: targetDepthLine.x2 - circleRadius,
                    top: targetDepthLine.y2 - circleRadius,
                  })
                }
              } else if (dimType === "topWidth") {
                // Adjust to the front-top-right corner
                controlObj.set({
                  left: updatedCorners.topFrontRight.x - circleRadius,
                  top: updatedCorners.topFrontRight.y - circleRadius,
                })
              } else if (dimType === "backHeight") {
                // Adjust to the back-top point of the backHeight line
                const targetBackHeightLine = controlObjectsRef.current.find((line) => line === backHeightLine) as
                  | Line
                  | undefined
                if (targetBackHeightLine) {
                  controlObj.set({
                    left: targetBackHeightLine.x2 - circleRadius,
                    top: targetBackHeightLine.y2 - circleRadius,
                  })
                }
              } else if (dimType === "backDepthUpper") {
                // Adjust to the back-depth-upper end point
                const targetBackDepthUpperLine = controlObjectsRef.current.find(
                  (line) => line === backDepthUpperLine,
                ) as Line | undefined
                if (targetBackDepthUpperLine) {
                  controlObj.set({
                    left: targetBackDepthUpperLine.x2 - circleRadius,
                    top: targetBackDepthUpperLine.y2 - circleRadius,
                  })
                }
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
        })

        return circle
      }

      // Create control for height, linked to the height line's second point
      const heightControl = createDraggableControl(
        corners.frontTopLeft.x,
        corners.frontTopLeft.y,
        "height",
        "vertical",
        heightLine,
      )
      canvas.add(heightControl)
      controlObjectsRef.current.push(heightControl)

      // Create control for width, linked to the front-bottom-left point of the width line
      const widthControl = createDraggableControl(
        corners.frontBottomLeft.x,
        corners.frontBottomLeft.y,
        "width",
        "diagonal",
        widthLine,
      )
      canvas.add(widthControl)
      controlObjectsRef.current.push(widthControl)

      // Create control for depth, linked to the back-bottom-right point of the depth line
      const depthControl = createDraggableControl(
        corners.backBottomRight.x,
        corners.backBottomRight.y,
        "depth",
        "diagonal-depth",
        depthLine,
      )
      canvas.add(depthControl)
      controlObjectsRef.current.push(depthControl)

      // Controls for bevel-specific dimensions
      if (currentConfig.bevel === "left" || currentConfig.bevel === "right") {
        const topWidthControl = createDraggableControl(
          corners.topFrontRight.x,
          corners.topFrontRight.y,
          "topWidth",
          "horizontal",
          // This line is used for width, but conceptually controls top width visually
          // Using widthLine here as a placeholder, but a dedicated line might be better if complex adjustments are needed.
          widthLine,
        )
        canvas.add(topWidthControl)
        controlObjectsRef.current.push(topWidthControl)
      }

      if (currentConfig.bevel === "back" && backHeightLine) {
        const bh = scale * ((currentConfig.backHeight || Math.round(currentConfig.height * 0.6)) / 200) * 100
        const backHeightTop = { x: isoX(w, 0), y: isoY(w, 0, bh) }
        const backHeightControl = createDraggableControl(
          backHeightTop.x,
          backHeightTop.y,
          "backHeight",
          "vertical",
          backHeightLine,
        )
        canvas.add(backHeightControl)
        controlObjectsRef.current.push(backHeightControl)
      }

      if (currentConfig.bevel === "back" && backDepthUpperLine) {
        const bdu = scale * ((currentConfig.backDepthUpper || 40) / 200) * 100
        const backDepthUpperEnd = { x: isoX(bdu, d), y: isoY(bdu, d, h) }
        const backDepthUpperControl = createDraggableControl(
          backDepthUpperEnd.x,
          backDepthUpperEnd.y,
          "backDepthUpper",
          "diagonal-depth",
          backDepthUpperLine,
        )
        canvas.add(backDepthUpperControl)
        controlObjectsRef.current.push(backDepthUpperControl)
      }

      canvas.renderAll()
    }, [config, renderWardrobe])

    useEffect(() => {
      if (!canvasRef.current || !containerRef.current) return

      const containerWidth = containerRef.current.offsetWidth
      const canvasWidth = mobileCompact ? Math.min(containerWidth - 16, 380) : Math.min(containerWidth - 64, 900)
      const canvasHeight = mobileCompact ? availableHeight : Math.min(canvasWidth * 0.9, 750)

      const canvas = new Canvas(canvasRef.current, {
        width: canvasWidth,
        height: canvasHeight,
        backgroundColor: "#f7f8fa",
        selection: false,
      })
      fabricCanvasRef.current = canvas

      renderWardrobe()
      renderControls()

      const handleResize = () => {
        if (!containerRef.current || !canvas) return

        const containerWidth = containerRef.current.offsetWidth
        const newCanvasWidth = mobileCompact ? Math.min(containerWidth - 16, 380) : Math.min(containerWidth - 64, 900)
        const newCanvasHeight = mobileCompact ? availableHeight : Math.min(newCanvasWidth * 0.9, 750)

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
    }, [availableHeight]) // Added availableHeight as dependency

    useEffect(() => {
      if (fabricCanvasRef.current) {
        renderWardrobe()
        if (!isDraggingRef.current) {
          renderControls()
        }
      }
    }, [config, renderWardrobe, renderControls])

    // CHANGE: Added overflow-hidden to prevent model showing outside box
    return (
      <div
        ref={containerRef}
        className={cn(
          "relative bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg border overflow-hidden",
          mobileCompact ? "p-2" : "p-8",
        )}
      >
        <canvas ref={canvasRef} className="w-full" />

        <div
          className="absolute flex flex-col items-center bg-white rounded-lg border-2 border-green-500 px-2 py-1 shadow-md"
          style={{
            left: "15%",
            top: "8%",
            transform: "translateX(-50%)",
          }}
        >
          <div className="flex items-center gap-1">
            <input
              type="number"
              value={inputValues.height}
              onChange={(e) => {
                const numValue = Number(e.target.value)
                if (!isNaN(numValue) || e.target.value === "") {
                  setInputValues((prev) => ({ ...prev, height: numValue || 0 }))
                }
              }}
              onFocus={() => {
                isEditingInputRef.current = true
              }}
              onBlur={(e) => {
                isEditingInputRef.current = false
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
          <span className="text-xs font-medium text-green-600">Height</span>
        </div>

        <div
          className="absolute flex flex-col items-center bg-white rounded-lg border-2 border-red-500 px-2 py-1 shadow-md"
          style={{
            left: "15%",
            bottom: "8%",
            transform: "translateX(-50%)",
          }}
        >
          <div className="flex items-center gap-1">
            <input
              type="number"
              value={inputValues.width}
              onChange={(e) => {
                const numValue = Number(e.target.value)
                if (!isNaN(numValue) || e.target.value === "") {
                  setInputValues((prev) => ({ ...prev, width: numValue || 0 }))
                }
              }}
              onFocus={() => {
                isEditingInputRef.current = true
              }}
              onBlur={(e) => {
                isEditingInputRef.current = false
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
          <span className="text-xs font-medium text-red-600">Width</span>
        </div>

        <div
          className="absolute flex flex-col items-center bg-white rounded-lg border-2 border-blue-500 px-2 py-1 shadow-md"
          style={{
            right: "15%",
            bottom: "8%",
            transform: "translateX(50%)",
          }}
        >
          <div className="flex items-center gap-1">
            <input
              type="number"
              value={inputValues.depth}
              onChange={(e) => {
                const numValue = Number(e.target.value)
                if (!isNaN(numValue) || e.target.value === "") {
                  setInputValues((prev) => ({ ...prev, depth: numValue || 0 }))
                }
              }}
              onFocus={() => {
                isEditingInputRef.current = true
              }}
              onBlur={(e) => {
                isEditingInputRef.current = false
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
          <span className="text-xs font-medium text-blue-600">Depth</span>
        </div>

        {(config.bevel === "left" || config.bevel === "right") && (
          <div
            className="absolute flex items-center gap-1 bg-white rounded-lg border border-gray-300 px-2 py-1 shadow-md"
            style={{
              left: "15%",
              top: "40%",
              transform: "translateX(-50%)",
            }}
          >
            <input
              type="number"
              value={inputValues.topWidth}
              onChange={(e) => {
                const numValue = Number(e.target.value)
                if (!isNaN(numValue) || e.target.value === "") {
                  setInputValues((prev) => ({ ...prev, topWidth: numValue || 0 }))
                }
              }}
              onFocus={() => {
                isEditingInputRef.current = true
              }}
              onBlur={(e) => {
                isEditingInputRef.current = false
                const value = Number(e.target.value)
                if (isNaN(value) || value < 0) {
                  clampField("topWidth", 0)
                } else if (value > config.width) {
                  clampField("topWidth", config.width)
                } else {
                  updateField("topWidth", value)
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
              min={0}
              max={config.width}
            />
            <span className="text-sm font-medium text-gray-500">cm</span>
          </div>
        )}

        {config.bevel === "back" && (
          <div
            className="absolute flex items-center gap-1 bg-white rounded-lg border border-gray-300 px-2 py-1 shadow-md"
            style={{
              right: "15%",
              top: "8%",
              transform: "translateX(50%)",
            }}
          >
            <input
              type="number"
              value={inputValues.backHeight}
              onChange={(e) => {
                const numValue = Number(e.target.value)
                if (!isNaN(numValue) || e.target.value === "") {
                  setInputValues((prev) => ({ ...prev, backHeight: numValue || 0 }))
                }
              }}
              onFocus={() => {
                isEditingInputRef.current = true
              }}
              onBlur={(e) => {
                isEditingInputRef.current = false
                const value = Number(e.target.value)
                if (isNaN(value) || value < constraints.backHeight.min) {
                  clampField("backHeight", constraints.backHeight.min)
                } else if (value > constraints.backHeight.max) {
                  clampField("backHeight", constraints.backHeight.max)
                } else {
                  updateField("backHeight", value)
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
              min={constraints.backHeight.min}
              max={constraints.backHeight.max}
            />
            <span className="text-sm font-medium text-gray-500">cm</span>
          </div>
        )}

        {config.bevel === "back" && (
          <div
            className="absolute flex items-center gap-1 bg-white rounded-lg border border-gray-300 px-2 py-1 shadow-md"
            style={{
              left: "50%",
              top: "8%",
              transform: "translateX(-50%)",
            }}
          >
            <input
              type="number"
              value={inputValues.backDepthUpper}
              onChange={(e) => {
                const numValue = Number(e.target.value)
                if (!isNaN(numValue) || e.target.value === "") {
                  setInputValues((prev) => ({ ...prev, backDepthUpper: numValue || 0 }))
                }
              }}
              onFocus={() => {
                isEditingInputRef.current = true
              }}
              onBlur={(e) => {
                isEditingInputRef.current = false
                const value = Number(e.target.value)
                if (isNaN(value) || value < constraints.backDepthUpper.min) {
                  clampField("backDepthUpper", constraints.backDepthUpper.min)
                } else if (value > constraints.backDepthUpper.max) {
                  clampField("backDepthUpper", constraints.backDepthUpper.max)
                } else {
                  updateField("backDepthUpper", value)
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
              min={constraints.backDepthUpper.min}
              max={constraints.backDepthUpper.max}
            />
            <span className="text-sm font-medium text-gray-500">cm</span>
          </div>
        )}
      </div>
    )
  }

  // CHANGE: Updated BevelTypeSelector to show "Coming soon" style for disabled bevels
  const BevelTypeSelector = () => (
    <div className={cn("grid gap-2 p-1 bg-gray-100 rounded-lg", mobileCompact ? "grid-cols-4" : "grid-cols-4")}>
      {BEVEL_TYPES.map((bevel) => {
        const isDisabled = bevel.comingSoon
        return (
          <button
            key={bevel.id}
            type="button"
            disabled={isDisabled}
            className={cn(
              "px-3 py-2 text-sm font-medium rounded-md transition-colors relative",
              isDisabled
                ? "bg-gray-200 text-gray-400 cursor-not-allowed opacity-60"
                : config.bevel === bevel.id
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900",
            )}
            onClick={() => !isDisabled && handleBevelTypeChange(bevel.id as "without" | "left" | "right" | "back")}
            title={isDisabled ? "Coming soon" : bevel.name}
          >
            <span className={cn(isDisabled && "line-through")}>
              {mobileCompact ? bevel.name.split(" ")[0] : bevel.name}
            </span>
            {isDisabled && (
              <span className="absolute -top-1 -right-1 text-[8px] bg-amber-100 text-amber-700 px-1 rounded-sm font-medium">
                Soon
              </span>
            )}
          </button>
        )
      })}
    </div>
  )

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className={cn("space-y-6", mobileCompact && "p-0")}>
          {!mobileCompact && (
            <>
              <div className="space-y-3">
                <Label className="text-sm font-medium">Bevel Type</Label>
                <BevelTypeSelector />
              </div>
              <Separator />
            </>
          )}

          <div className={cn("space-y-3", mobileCompact && "space-y-0")}>
            {!mobileCompact && <Label className="text-sm font-medium">Enter the dimensions</Label>}
            <IsometricVisualization />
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
                  <Label className="text-sm">Top panel width (cm)</Label>
                  <Input
                    type="number"
                    value={config.topWidth || 0}
                    onChange={(e) => updateField("topWidth", Number(e.target.value) || 0)}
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
                  <Label className="text-sm">Top panel width (cm)</Label>
                  <Input
                    type="number"
                    value={config.topWidth || 0}
                    onChange={(e) => updateField("topWidth", Number(e.target.value) || 0)}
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
