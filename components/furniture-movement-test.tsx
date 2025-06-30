"use client"

import { Canvas } from "@react-three/fiber"
import { OrbitControls, Grid, Line, Text } from "@react-three/drei"
import { useState, useRef, useEffect } from "react"
import { useFurnitureStore } from "@/store/furniture-store"
import DraggableFurniture from "@/furniture3d/components/furniture-parts/DraggableFurniture"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"

interface CameraPosition {
  name: string
  position: [number, number, number]
  target: [number, number, number]
  description: string
}

const cameraPositions: CameraPosition[] = [
  {
    name: "Front",
    position: [0, 2, 5],
    target: [0, 0, 0],
    description: "Standard front view - normal movement",
  },
  {
    name: "Back",
    position: [0, 2, -5],
    target: [0, 0, 0],
    description: "Back view - movement should be compensated",
  },
  {
    name: "Left",
    position: [-5, 2, 0],
    target: [0, 0, 0],
    description: "Left side view - forward/back becomes left/right",
  },
  {
    name: "Right",
    position: [5, 2, 0],
    target: [0, 0, 0],
    description: "Right side view - forward/back becomes right/left",
  },
  {
    name: "Front-Left",
    position: [-3, 2, 3],
    target: [0, 0, 0],
    description: "Diagonal front-left view",
  },
  {
    name: "Front-Right",
    position: [3, 2, 3],
    target: [0, 0, 0],
    description: "Diagonal front-right view",
  },
  {
    name: "Back-Left",
    position: [-3, 2, -3],
    target: [0, 0, 0],
    description: "Diagonal back-left view",
  },
  {
    name: "Back-Right",
    position: [3, 2, -3],
    target: [0, 0, 0],
    description: "Diagonal back-right view",
  },
]

interface MovementLogEntry {
  timestamp: string
  action: string
  position: [number, number, number]
  delta?: [number, number]
  cameraView: string
  direction?: string
}

export default function FurnitureMovementTest() {
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture)
  const addFurniture = useFurnitureStore((state) => state.addFurniture)
  const updateFurniturePosition = useFurnitureStore((state) => state.updateFurniturePosition)
  const isMagnetizationEnabled = useFurnitureStore((state) => state.isMagnetizationEnabled)
  const setMagnetizationEnabled = useFurnitureStore((state) => state.setMagnetizationEnabled)

  const [selectedFurniture, setSelectedFurniture] = useState<string | null>(null)
  const [currentCameraPosition, setCurrentCameraPosition] = useState<CameraPosition>(cameraPositions[1]) // Start with Back view
  const [movementLog, setMovementLog] = useState<MovementLogEntry[]>([])
  const [isAltPressed, setIsAltPressed] = useState(false)
  const [lastPosition, setLastPosition] = useState<[number, number, number] | null>(null)
  const [testMode, setTestMode] = useState<"LEFT" | "RIGHT" | "UP" | "DOWN">("RIGHT")

  const controlsRef = useRef<any>(null)

  // Add some test furniture if none exists
  useEffect(() => {
    if (roomFurniture.length === 0) {
      // Add a cabinet for testing
      addFurniture({
        id: "test-cabinet-1",
        type: "cabinet",
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        dimensions: { width: 80, height: 80, depth: 40 },
        configuration: {
          material: "premium-decor",
          materialColor: "#8B4513",
          finish: "matte",
          hasDoors: true,
          doorConfig: {
            hasDoors: true,
            type: "double",
            material: "premium-decor",
            color: "#8B4513",
          },
        },
      })

      // Add a second cabinet for alignment testing
      addFurniture({
        id: "test-cabinet-2",
        type: "cabinet",
        position: [1.5, 0, 0],
        rotation: [0, 0, 0],
        dimensions: { width: 60, height: 80, depth: 40 },
        configuration: {
          material: "premium-decor",
          materialColor: "#4A4A4A",
          finish: "matte",
          hasDoors: true,
          doorConfig: {
            hasDoors: true,
            type: "single-right",
            material: "premium-decor",
            color: "#4A4A4A",
          },
        },
      })
    }
  }, [roomFurniture.length, addFurniture])

  // Handle keyboard events for Alt key
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey) {
        setIsAltPressed(true)
      }
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      if (!event.altKey) {
        setIsAltPressed(false)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("keyup", handleKeyUp)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("keyup", handleKeyUp)
    }
  }, [])

  // Update camera position when changed
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.object.position.set(...currentCameraPosition.position)
      controlsRef.current.target.set(...currentCameraPosition.target)
      controlsRef.current.update()
    }
  }, [currentCameraPosition])

  // Track furniture position changes to detect movement direction
  useEffect(() => {
    if (selectedFurniture) {
      const furniture = roomFurniture.find((f) => f.id === selectedFurniture)
      if (furniture && lastPosition) {
        const deltaX = furniture.position[0] - lastPosition[0]
        const deltaZ = furniture.position[2] - lastPosition[2]

        let direction = ""
        if (Math.abs(deltaX) > Math.abs(deltaZ)) {
          direction = deltaX > 0 ? "RIGHT (+X)" : "LEFT (-X)"
        } else if (Math.abs(deltaZ) > 0.01) {
          direction = deltaZ > 0 ? "FORWARD (+Z)" : "BACKWARD (-Z)"
        }

        if (direction) {
          addToMovementLog("Position changed", furniture.position, [deltaX, deltaZ], undefined, direction)
        }
      }

      if (furniture) {
        setLastPosition(furniture.position)
      }
    }
  }, [roomFurniture, selectedFurniture, lastPosition])

  const handleCameraPositionChange = (position: CameraPosition) => {
    setCurrentCameraPosition(position)
    addToMovementLog("Camera moved", [0, 0, 0], undefined, position.name)
  }

  const addToMovementLog = (
    action: string,
    position: [number, number, number],
    delta?: [number, number],
    cameraView?: string,
    direction?: string,
  ) => {
    const entry: MovementLogEntry = {
      timestamp: new Date().toLocaleTimeString(),
      action,
      position: [
        Math.round(position[0] * 100) / 100,
        Math.round(position[1] * 100) / 100,
        Math.round(position[2] * 100) / 100,
      ],
      delta,
      cameraView: cameraView || currentCameraPosition.name,
      direction,
    }
    setMovementLog((prev) => [entry, ...prev.slice(0, 9)]) // Keep last 10 entries
  }

  const handleFurnitureSelect = (furnitureId: string) => {
    setSelectedFurniture(furnitureId)
    const furniture = roomFurniture.find((f) => f.id === furnitureId)
    if (furniture) {
      setLastPosition(furniture.position)
      addToMovementLog("Furniture selected", furniture.position)
    }
  }

  const handleDragStart = () => {
    const furniture = roomFurniture.find((f) => f.id === selectedFurniture)
    if (furniture) {
      setLastPosition(furniture.position)
      addToMovementLog("Drag started", furniture.position)
    }
  }

  const handleDragEnd = () => {
    const furniture = roomFurniture.find((f) => f.id === selectedFurniture)
    if (furniture) {
      addToMovementLog("Drag ended", furniture.position)
    }
  }

  const resetFurniturePositions = () => {
    updateFurniturePosition("test-cabinet-1", [0, 0, 0])
    updateFurniturePosition("test-cabinet-2", [1.5, 0, 0])
    setLastPosition(null)
    addToMovementLog("Positions reset", [0, 0, 0])
  }

  const selectedFurnitureData = roomFurniture.find((f) => f.id === selectedFurniture)

  // Calculate camera angle for display
  const getCameraAngle = () => {
    const pos = currentCameraPosition.position
    const target = currentCameraPosition.target
    const angle = (Math.atan2(pos[0] - target[0], pos[2] - target[2]) * 180) / Math.PI
    return Math.round(angle)
  }

  // Analyze movement direction for current test
  const analyzeMovement = (entry: MovementLogEntry) => {
    if (!entry.direction) return null

    const isCorrect = (() => {
      switch (testMode) {
        case "RIGHT":
          return entry.direction.includes("RIGHT (+X)") || entry.direction.includes("LEFT (-X)")
        case "LEFT":
          return entry.direction.includes("LEFT (-X)") || entry.direction.includes("RIGHT (+X)")
        case "UP":
          return entry.direction.includes("FORWARD (+Z)")
        case "DOWN":
          return entry.direction.includes("BACKWARD (-Z)")
        default:
          return false
      }
    })()

    return {
      isCorrect,
      expected: getExpectedDirection(),
      actual: entry.direction,
    }
  }

  const getExpectedDirection = () => {
    switch (testMode) {
      case "RIGHT":
        return "RIGHT (+X) - X should DECREASE"
      case "LEFT":
        return "LEFT (-X) - X should INCREASE"
      case "UP":
        return "FORWARD (+Z) - Z should INCREASE"
      case "DOWN":
        return "BACKWARD (-Z) - Z should DECREASE"
      default:
        return ""
    }
  }

  return (
    <div className="w-full h-screen flex">
      {/* 3D Canvas */}
      <div className="flex-1 relative">
        {/* Camera Position Overlay */}
        <div className="absolute top-4 left-4 z-10 bg-black/70 text-white px-3 py-2 rounded-lg">
          <div className="font-medium">{currentCameraPosition.name} View</div>
          <div className="text-sm opacity-80">{currentCameraPosition.description}</div>
          <div className="text-xs opacity-60">Angle: {getCameraAngle()}°</div>
        </div>

        {/* RIGHT Drag Test Instructions */}
        <div className="absolute top-4 right-4 z-10 bg-blue-100 border-2 border-blue-300 rounded-lg px-4 py-3 shadow-lg max-w-sm">
          <div className="text-blue-800 font-bold text-center mb-2">🔍 RIGHT DRAG TEST</div>
          <div className="text-blue-700 text-sm space-y-1">
            <div className="font-medium">From Back View:</div>
            <div>• Drag furniture RIGHT on screen</div>
            <div>• Should move to YOUR right (-X)</div>
            <div>• Watch X coordinate DECREASE</div>
            <div className="text-xs mt-2 p-2 bg-blue-50 rounded">
              ✅ X decreases = CORRECT
              <br />❌ X increases = WRONG
            </div>
          </div>
        </div>

        {/* Movement Direction Indicators */}
        <div className="absolute bottom-4 left-4 z-10 bg-black/70 text-white px-3 py-2 rounded-lg">
          <div className="text-sm">Expected from Back View:</div>
          <div className="text-xs space-y-1">
            <div>← Left: X increases (+X)</div>
            <div className="bg-blue-600 px-2 py-1 rounded">→ Right: X decreases (-X) ← TESTING</div>
            <div>↑ Up: Z increases (+Z)</div>
            <div>↓ Down: Z decreases (-Z)</div>
          </div>
        </div>

        {/* Test Mode Selector */}
        <div className="absolute bottom-4 right-4 z-10 bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
          <div className="text-sm font-medium mb-2">Test Mode:</div>
          <div className="grid grid-cols-2 gap-1">
            {(["LEFT", "RIGHT", "UP", "DOWN"] as const).map((mode) => (
              <Button
                key={mode}
                variant={testMode === mode ? "default" : "outline"}
                size="sm"
                onClick={() => setTestMode(mode)}
                className="text-xs"
              >
                {mode}
              </Button>
            ))}
          </div>
        </div>

        <Canvas camera={{ position: currentCameraPosition.position, fov: 50 }}>
          <ambientLight intensity={0.6} />
          <directionalLight position={[10, 10, 5]} intensity={1} />

          {/* Grid and axes */}
          <Grid args={[20, 20]} />

          {/* World axes indicators */}
          <group>
            {/* X-axis (Red) */}
            <Line
              points={[
                [0, 0, 0],
                [2, 0, 0],
              ]}
              color="red"
              lineWidth={3}
            />
            <Text position={[2.2, 0, 0]} fontSize={0.2} color="red">
              +X
            </Text>

            {/* Negative X indicator */}
            <Line
              points={[
                [0, 0, 0],
                [-2, 0, 0],
              ]}
              color="darkred"
              lineWidth={2}
            />
            <Text position={[-2.2, 0, 0]} fontSize={0.2} color="darkred">
              -X
            </Text>

            {/* Y-axis (Green) */}
            <Line
              points={[
                [0, 0, 0],
                [0, 2, 0],
              ]}
              color="green"
              lineWidth={3}
            />
            <Text position={[0, 2.2, 0]} fontSize={0.2} color="green">
              +Y
            </Text>

            {/* Z-axis (Blue) */}
            <Line
              points={[
                [0, 0, 0],
                [0, 0, 2],
              ]}
              color="blue"
              lineWidth={3}
            />
            <Text position={[0, 0, 2.2]} fontSize={0.2} color="blue">
              +Z
            </Text>

            {/* Negative Z indicator */}
            <Line
              points={[
                [0, 0, 0],
                [0, 0, -2],
              ]}
              color="darkblue"
              lineWidth={2}
            />
            <Text position={[0, 0, -2.2]} fontSize={0.2} color="darkblue">
              -Z
            </Text>
          </group>

          {/* Camera direction indicator */}
          <group>
            <Line
              points={[
                currentCameraPosition.target,
                [
                  currentCameraPosition.target[0] +
                    (currentCameraPosition.position[0] - currentCameraPosition.target[0]) * 0.3,
                  currentCameraPosition.target[1] +
                    (currentCameraPosition.position[1] - currentCameraPosition.target[1]) * 0.3,
                  currentCameraPosition.target[2] +
                    (currentCameraPosition.position[2] - currentCameraPosition.target[2]) * 0.3,
                ],
              ]}
              color="red"
              lineWidth={2}
            />
            <Text
              position={[
                currentCameraPosition.target[0] +
                  (currentCameraPosition.position[0] - currentCameraPosition.target[0]) * 0.4,
                currentCameraPosition.target[1] +
                  (currentCameraPosition.position[1] - currentCameraPosition.target[1]) * 0.4,
                currentCameraPosition.target[2] +
                  (currentCameraPosition.position[2] - currentCameraPosition.target[2]) * 0.4,
              ]}
              fontSize={0.15}
              color="red"
            >
              Camera
            </Text>
          </group>

          {/* Render furniture */}
          {roomFurniture.map((furniture) => (
            <DraggableFurniture
              key={furniture.id}
              item={furniture}
              isSelected={selectedFurniture === furniture.id}
              onSelect={() => handleFurnitureSelect(furniture.id)}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              isAltKeyPressed={isAltPressed}
            />
          ))}

          <OrbitControls
            ref={controlsRef}
            target={currentCameraPosition.target}
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
          />
        </Canvas>
      </div>

      {/* Control Panel */}
      <div className="w-80 bg-gray-50 p-4 overflow-y-auto">
        <div className="space-y-4">
          {/* Camera Controls */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Camera Positions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                {cameraPositions.map((pos) => (
                  <Button
                    key={pos.name}
                    variant={currentCameraPosition.name === pos.name ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleCameraPositionChange(pos)}
                    className="text-xs"
                  >
                    {pos.name}
                  </Button>
                ))}
              </div>
              <div className="text-xs text-gray-600 mt-2">
                Current: {currentCameraPosition.name} - {currentCameraPosition.description}
              </div>
            </CardContent>
          </Card>

          {/* Test Controls */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Test Controls</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button onClick={resetFurniturePositions} variant="outline" size="sm" className="w-full bg-transparent">
                Reset Positions
              </Button>

              <div className="flex items-center justify-between">
                <span className="text-sm">Magnetization</span>
                <Switch checked={isMagnetizationEnabled} onCheckedChange={setMagnetizationEnabled} />
              </div>

              <div className="text-xs text-gray-600">
                Hold Alt key to disable furniture dragging and enable camera rotation
              </div>
            </CardContent>
          </Card>

          {/* Selected Furniture Info */}
          {selectedFurnitureData && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Selected Furniture</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div>
                    <Badge variant="outline">{selectedFurnitureData.type}</Badge>
                  </div>
                  <div>
                    <strong>Position:</strong>
                    <div className="font-mono text-xs bg-gray-100 p-2 rounded mt-1">
                      X:{" "}
                      <span className={testMode === "RIGHT" || testMode === "LEFT" ? "bg-yellow-200 px-1" : ""}>
                        {selectedFurnitureData.position[0].toFixed(2)}
                      </span>
                      <br />
                      Y: {selectedFurnitureData.position[1].toFixed(2)}
                      <br />
                      Z:{" "}
                      <span className={testMode === "UP" || testMode === "DOWN" ? "bg-yellow-200 px-1" : ""}>
                        {selectedFurnitureData.position[2].toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <div>
                    <strong>Dimensions:</strong>
                    <div className="text-xs">
                      {selectedFurnitureData.dimensions.width} × {selectedFurnitureData.dimensions.height} ×{" "}
                      {selectedFurnitureData.dimensions.depth} cm
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Movement Analysis */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Movement Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="text-xs font-medium text-blue-700 bg-blue-50 p-2 rounded">
                  {testMode} DRAG TEST ACTIVE
                </div>
                <div className="text-xs space-y-1">
                  <div>
                    <strong>Expected:</strong> {getExpectedDirection()}
                  </div>
                  <div className="text-gray-600">
                    Drag furniture {testMode.toLowerCase()} and watch the highlighted coordinate change
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Movement Log with Analysis */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Movement Log</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {movementLog.map((entry, index) => {
                  const analysis = analyzeMovement(entry)
                  return (
                    <div key={index} className="text-xs bg-gray-100 p-2 rounded">
                      <div className="font-medium flex items-center justify-between">
                        {entry.action}
                        {analysis && (
                          <Badge variant={analysis.isCorrect ? "default" : "destructive"} className="text-xs">
                            {analysis.isCorrect ? "✅" : "❌"}
                          </Badge>
                        )}
                      </div>
                      <div className="text-gray-600">
                        {entry.timestamp} | {entry.cameraView}
                      </div>
                      <div className="font-mono">[{entry.position.join(", ")}]</div>
                      {entry.direction && <div className="text-blue-600 font-medium">{entry.direction}</div>}
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
