"use client"

import { useState, useRef, useEffect } from "react"
import { Canvas, useThree } from "@react-three/fiber"
import { OrbitControls, Environment, Grid, TransformControls } from "@react-three/drei"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { SimplifiedFurnitureModel as FurnitureModel } from "@/components/simplified-furniture-model"
import { MaterialTabWithPatterns } from "@/components/furniture-tabs/material-tab-with-patterns"
import { cn } from "@/lib/utils"
import { RotateCcw, Save, Maximize, Minimize, Move, Layers, RotateCw, ZoomIn, Plus, Trash2, Copy } from "lucide-react"
import type { Pattern } from "@/types/pattern-types"
import type { Object3D } from "three"

// Define the mode types for the editor
type EditorMode = "select" | "move" | "rotate" | "scale" | "draw"
type ViewMode = "3d" | "top" | "front" | "side"

// Define furniture item interface
interface FurnitureItem {
  id: string
  type: string
  position: [number, number, number]
  rotation: [number, number, number]
  scale: [number, number, number]
  dimensions: {
    width: number
    height: number
    depth: number
  }
  material: string
  finish: string
  patternId: string | null
  color: string
}

// Scene component to handle 3D rendering
function Scene({
  furnitureItems,
  selectedItemId,
  handleObjectSelect,
  editorMode,
  snapToGrid,
  gridSize,
  showGrid,
  viewMode,
  finish,
  handleTransformChange,
}: {
  furnitureItems: FurnitureItem[]
  selectedItemId: string | null
  handleObjectSelect: (id: string) => void
  editorMode: EditorMode
  snapToGrid: boolean
  gridSize: number
  showGrid: boolean
  viewMode: ViewMode
  finish: string
  handleTransformChange: (object: Object3D) => void
}) {
  // Create refs for each furniture item
  const itemRefs = useRef<{ [key: string]: Object3D | null }>({})
  const { camera } = useThree()

  // Set camera position based on view mode
  useEffect(() => {
    switch (viewMode) {
      case "top":
        camera.position.set(0, 10, 0)
        camera.lookAt(0, 0, 0)
        break
      case "front":
        camera.position.set(0, 0, 10)
        camera.lookAt(0, 0, 0)
        break
      case "side":
        camera.position.set(10, 0, 0)
        camera.lookAt(0, 0, 0)
        break
      default:
        camera.position.set(5, 5, 5)
        camera.lookAt(0, 0, 0)
        break
    }
  }, [viewMode, camera])

  return (
    <>
      <color attach="background" args={["#f5f5f5"]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 5, 5]} intensity={1} castShadow />

      {/* Grid helper */}
      {showGrid && (
        <Grid
          infiniteGrid
          cellSize={gridSize / 100}
          cellThickness={0.5}
          sectionSize={gridSize / 100}
          sectionThickness={1}
          fadeDistance={30}
        />
      )}

      {/* Render furniture items */}
      {furnitureItems.map((item) => (
        <group
          key={item.id}
          position={item.position}
          rotation={item.rotation}
          scale={item.scale}
          onClick={(e) => {
            e.stopPropagation()
            handleObjectSelect(item.id)
          }}
          ref={(ref) => {
            if (ref) {
              itemRefs.current[item.id] = ref
            }
          }}
        >
          <FurnitureModel
            type={item.type}
            dimensions={item.dimensions}
            material={item.material}
            finish={item.finish}
            hasDoors={false}
            shelfCount={4}
            materialColor={item.color}
            patternFinishType={finish}
          />

          {/* Highlight selected object */}
          {selectedItemId === item.id && (
            <mesh position={[0, 0, 0]}>
              <boxGeometry
                args={[
                  item.dimensions.width / 100 + 0.05,
                  item.dimensions.height / 100 + 0.05,
                  item.dimensions.depth / 100 + 0.05,
                ]}
              />
              <meshBasicMaterial color="#2196f3" wireframe transparent opacity={0.5} />
            </mesh>
          )}
        </group>
      ))}

      {/* Transform controls for selected object */}
      {selectedItemId && itemRefs.current[selectedItemId] && (
        <TransformControls
          object={itemRefs.current[selectedItemId]}
          mode={
            editorMode === "move" || editorMode === "select"
              ? "translate"
              : editorMode === "rotate"
                ? "rotate"
                : "scale"
          }
          onObjectChange={handleTransformChange}
          size={1}
          translationSnap={snapToGrid ? gridSize / 100 : undefined}
          rotationSnap={snapToGrid ? Math.PI / 8 : undefined}
          scaleSnap={snapToGrid ? 0.1 : undefined}
          enabled={true}
          showX={true}
          showY={true}
          showZ={true}
        />
      )}

      <OrbitControls enablePan={true} enableZoom={true} enableRotate={viewMode === "3d"} />
      <Environment preset="apartment" />
    </>
  )
}

export default function EnhancedFurnitureBuilder() {
  // State for editor modes
  const [editorMode, setEditorMode] = useState<EditorMode>("select")
  const [viewMode, setViewMode] = useState<ViewMode>("3d")
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showGrid, setShowGrid] = useState(true)
  const [snapToGrid, setSnapToGrid] = useState(true)
  const [gridSize, setGridSize] = useState(10) // Grid size in cm

  // State for furniture items in the scene
  const [furnitureItems, setFurnitureItems] = useState<FurnitureItem[]>([])
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)

  // State for the library panel
  const [libraryCategory, setLibraryCategory] = useState("all")

  // State for the properties panel
  const [dimensions, setDimensions] = useState({
    width: 80,
    height: 180,
    depth: 30,
  })

  // State for material selection
  const [selectedPattern, setSelectedPattern] = useState<string | null>(null)
  const [currentPattern, setCurrentPattern] = useState<Pattern | null>(null)
  const [finish, setFinish] = useState("natural")

  // Refs
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Get the selected item
  const selectedItem = furnitureItems.find((item) => item.id === selectedItemId)

  // Handle pattern selection
  const handlePatternSelect = async (pattern: Pattern) => {
    console.log("Pattern selected:", pattern.name)
    setSelectedPattern(pattern.id)
    setCurrentPattern(pattern)

    // If an item is selected, update its material
    if (selectedItemId) {
      setFurnitureItems((items) =>
        items.map((item) =>
          item.id === selectedItemId ? { ...item, patternId: pattern.id, color: pattern.color_hex } : item,
        ),
      )
    }
  }

  // Handle dimension change
  const handleDimensionChange = (dimension: "width" | "height" | "depth", value: number) => {
    setDimensions((prev) => ({ ...prev, [dimension]: value }))

    // If an item is selected, update its dimensions
    if (selectedItemId) {
      setFurnitureItems((items) =>
        items.map((item) =>
          item.id === selectedItemId ? { ...item, dimensions: { ...item.dimensions, [dimension]: value } } : item,
        ),
      )
    }
  }

  // Add a new furniture item
  const addFurnitureItem = (type: string) => {
    const newItem: FurnitureItem = {
      id: `furniture-${Date.now()}`,
      type,
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      dimensions: { ...dimensions },
      material: "premium-decor",
      finish: finish,
      patternId: selectedPattern,
      color: currentPattern?.color_hex || "#FFFFFF",
    }

    setFurnitureItems([...furnitureItems, newItem])
    setSelectedItemId(newItem.id)
  }

  // Delete the selected item
  const deleteSelectedItem = () => {
    if (selectedItemId) {
      setFurnitureItems((items) => items.filter((item) => item.id !== selectedItemId))
      setSelectedItemId(null)
    }
  }

  // Duplicate the selected item
  const duplicateSelectedItem = () => {
    if (selectedItemId) {
      const itemToDuplicate = furnitureItems.find((item) => item.id === selectedItemId)
      if (itemToDuplicate) {
        const newItem = {
          ...itemToDuplicate,
          id: `furniture-${Date.now()}`,
          position: [itemToDuplicate.position[0] + 20, itemToDuplicate.position[1], itemToDuplicate.position[2]],
        }
        setFurnitureItems([...furnitureItems, newItem])
        setSelectedItemId(newItem.id)
      }
    }
  }

  // Handle object selection
  const handleObjectSelect = (itemId: string) => {
    setSelectedItemId(itemId === selectedItemId ? null : itemId)
  }

  // Handle transform changes
  const handleTransformChange = (object: Object3D) => {
    if (selectedItemId) {
      setFurnitureItems((items) =>
        items.map((item) =>
          item.id === selectedItemId
            ? {
                ...item,
                position: [object.position.x, object.position.y, object.position.z],
                rotation: [object.rotation.x, object.rotation.y, object.rotation.z],
                scale: [object.scale.x, object.scale.y, object.scale.z],
              }
            : item,
        ),
      )
    }
  }

  // Check for object intersections
  const checkIntersections = () => {
    // This would be a more complex implementation in a real app
    alert("Checking for intersections between objects...")
  }

  // Toggle fullscreen
  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen)
  }

  // Reset the scene
  const resetScene = () => {
    if (confirm("Are you sure you want to reset the scene? All items will be removed.")) {
      setFurnitureItems([])
      setSelectedItemId(null)
    }
  }

  // Save the project
  const saveProject = () => {
    const projectData = {
      furnitureItems,
      gridSettings: {
        showGrid,
        snapToGrid,
        gridSize,
      },
    }

    const dataStr = JSON.stringify(projectData)
    const dataUri = "data:application/json;charset=utf-8," + encodeURIComponent(dataStr)

    const exportFileDefaultName = "furniture-project.json"

    const linkElement = document.createElement("a")
    linkElement.setAttribute("href", dataUri)
    linkElement.setAttribute("download", exportFileDefaultName)
    linkElement.click()
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] relative">
      {/* Top toolbar */}
      <div className="bg-white border-b p-2 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" onClick={resetScene}>
            <RotateCcw className="h-4 w-4 mr-1" />
            Reset
          </Button>
          <Button variant="outline" size="sm" onClick={saveProject}>
            <Save className="h-4 w-4 mr-1" />
            Save
          </Button>
        </div>

        <div className="flex items-center space-x-2">
          <Button
            variant={editorMode === "select" ? "default" : "outline"}
            size="sm"
            onClick={() => setEditorMode("select")}
          >
            <Layers className="h-4 w-4" />
          </Button>
          <Button
            variant={editorMode === "move" ? "default" : "outline"}
            size="sm"
            onClick={() => setEditorMode("move")}
          >
            <Move className="h-4 w-4" />
          </Button>
          <Button
            variant={editorMode === "rotate" ? "default" : "outline"}
            size="sm"
            onClick={() => setEditorMode("rotate")}
          >
            <RotateCw className="h-4 w-4" />
          </Button>
          <Button
            variant={editorMode === "scale" ? "default" : "outline"}
            size="sm"
            onClick={() => setEditorMode("scale")}
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button
            variant={editorMode === "draw" ? "default" : "outline"}
            size="sm"
            onClick={() => setEditorMode("draw")}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center space-x-2">
          <Button variant={viewMode === "3d" ? "default" : "outline"} size="sm" onClick={() => setViewMode("3d")}>
            3D
          </Button>
          <Button variant={viewMode === "top" ? "default" : "outline"} size="sm" onClick={() => setViewMode("top")}>
            Top
          </Button>
          <Button variant={viewMode === "front" ? "default" : "outline"} size="sm" onClick={() => setViewMode("front")}>
            Front
          </Button>
          <Button variant={viewMode === "side" ? "default" : "outline"} size="sm" onClick={() => setViewMode("side")}>
            Side
          </Button>
        </div>

        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1">
            <Label htmlFor="show-grid" className="text-xs">
              Grid
            </Label>
            <Switch id="show-grid" checked={showGrid} onCheckedChange={setShowGrid} size="sm" />
          </div>
          <div className="flex items-center space-x-1">
            <Label htmlFor="snap-grid" className="text-xs">
              Snap
            </Label>
            <Switch id="snap-grid" checked={snapToGrid} onCheckedChange={setSnapToGrid} size="sm" />
          </div>
          <Button variant="outline" size="sm" onClick={toggleFullscreen}>
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Main content area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left sidebar - Library */}
        {!isFullscreen && (
          <div className="w-64 border-r bg-white overflow-y-auto">
            <div className="p-4">
              <h2 className="text-lg font-semibold mb-4">Library</h2>

              <Tabs defaultValue="furniture" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="furniture">Furniture</TabsTrigger>
                  <TabsTrigger value="materials">Materials</TabsTrigger>
                </TabsList>

                <TabsContent value="furniture" className="mt-4">
                  <div className="space-y-1">
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-sm"
                      onClick={() => setLibraryCategory("all")}
                    >
                      All
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-sm"
                      onClick={() => setLibraryCategory("bookshelf")}
                    >
                      Bookshelves
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-sm"
                      onClick={() => setLibraryCategory("table")}
                    >
                      Tables
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-sm"
                      onClick={() => setLibraryCategory("cabinet")}
                    >
                      Cabinets
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-sm"
                      onClick={() => setLibraryCategory("desk")}
                    >
                      Desks
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-sm"
                      onClick={() => setLibraryCategory("sideboard")}
                    >
                      Sideboards
                    </Button>
                  </div>

                  <Separator className="my-4" />

                  <div className="grid grid-cols-2 gap-2">
                    <div
                      className="border rounded p-2 cursor-pointer hover:bg-gray-50"
                      onClick={() => addFurnitureItem("bookshelf")}
                    >
                      <div className="aspect-square bg-gray-100 mb-1 flex items-center justify-center">
                        <span className="text-xs">Bookshelf</span>
                      </div>
                    </div>
                    <div
                      className="border rounded p-2 cursor-pointer hover:bg-gray-50"
                      onClick={() => addFurnitureItem("table")}
                    >
                      <div className="aspect-square bg-gray-100 mb-1 flex items-center justify-center">
                        <span className="text-xs">Table</span>
                      </div>
                    </div>
                    <div
                      className="border rounded p-2 cursor-pointer hover:bg-gray-50"
                      onClick={() => addFurnitureItem("cabinet")}
                    >
                      <div className="aspect-square bg-gray-100 mb-1 flex items-center justify-center">
                        <span className="text-xs">Cabinet</span>
                      </div>
                    </div>
                    <div
                      className="border rounded p-2 cursor-pointer hover:bg-gray-50"
                      onClick={() => addFurnitureItem("desk")}
                    >
                      <div className="aspect-square bg-gray-100 mb-1 flex items-center justify-center">
                        <span className="text-xs">Desk</span>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="materials" className="mt-4">
                  <MaterialTabWithPatterns
                    selectedPattern={selectedPattern}
                    setSelectedPattern={setSelectedPattern}
                    finish={finish}
                    setFinish={setFinish}
                    onPatternSelect={handlePatternSelect}
                  />
                </TabsContent>
              </Tabs>
            </div>
          </div>
        )}

        {/* Main 3D canvas */}
        <div className={cn("relative flex-1", isFullscreen ? "w-full" : "w-[calc(100%-24rem)]")}>
          <Canvas ref={canvasRef} shadows camera={{ position: [5, 5, 5], fov: 50 }} gl={{ antialias: true }}>
            <Scene
              furnitureItems={furnitureItems}
              selectedItemId={selectedItemId}
              handleObjectSelect={handleObjectSelect}
              editorMode={editorMode}
              snapToGrid={snapToGrid}
              gridSize={gridSize}
              showGrid={showGrid}
              viewMode={viewMode}
              finish={finish}
              handleTransformChange={handleTransformChange}
            />
          </Canvas>

          {/* Axis indicators */}
          <div className="absolute bottom-4 right-4 flex space-x-2">
            <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center text-white font-bold">
              X
            </div>
            <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white font-bold">
              Y
            </div>
            <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold">
              Z
            </div>
          </div>
        </div>

        {/* Right sidebar - Properties */}
        {!isFullscreen && (
          <div className="w-80 border-l bg-white overflow-y-auto">
            <div className="p-4">
              <h2 className="text-lg font-semibold mb-4">Properties</h2>

              {selectedItemId ? (
                <div className="space-y-4">
                  <div>
                    <Label className="text-sm">Type</Label>
                    <div className="text-sm font-medium mt-1">
                      {selectedItem?.type.charAt(0).toUpperCase() + selectedItem?.type.slice(1)}
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-3">
                    <Label className="text-sm">Dimensions (cm)</Label>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <Label htmlFor="width" className="text-xs">
                          Width
                        </Label>
                        <Input
                          id="width"
                          type="number"
                          value={selectedItem?.dimensions.width}
                          onChange={(e) => handleDimensionChange("width", Number(e.target.value))}
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="height" className="text-xs">
                          Height
                        </Label>
                        <Input
                          id="height"
                          type="number"
                          value={selectedItem?.dimensions.height}
                          onChange={(e) => handleDimensionChange("height", Number(e.target.value))}
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="depth" className="text-xs">
                          Depth
                        </Label>
                        <Input
                          id="depth"
                          type="number"
                          value={selectedItem?.dimensions.depth}
                          onChange={(e) => handleDimensionChange("depth", Number(e.target.value))}
                          className="h-8"
                        />
                      </div>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-3">
                    <Label className="text-sm">Position (m)</Label>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <Label htmlFor="pos-x" className="text-xs">
                          X
                        </Label>
                        <Input
                          id="pos-x"
                          type="number"
                          value={selectedItem?.position[0].toFixed(2)}
                          step="0.1"
                          className="h-8"
                          readOnly
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="pos-y" className="text-xs">
                          Y
                        </Label>
                        <Input
                          id="pos-y"
                          type="number"
                          value={selectedItem?.position[1].toFixed(2)}
                          step="0.1"
                          className="h-8"
                          readOnly
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="pos-z" className="text-xs">
                          Z
                        </Label>
                        <Input
                          id="pos-z"
                          type="number"
                          value={selectedItem?.position[2].toFixed(2)}
                          step="0.1"
                          className="h-8"
                          readOnly
                        />
                      </div>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-3">
                    <Label className="text-sm">Material</Label>

                    <div className="flex items-center space-x-2">
                      <div
                        className="w-6 h-6 rounded-full border"
                        style={{ backgroundColor: selectedItem?.color || "#FFFFFF" }}
                      />
                      <span className="text-sm">{currentPattern?.name || "Default"}</span>
                    </div>

                    <Button variant="outline" size="sm" className="w-full bg-transparent">
                      Change Material
                    </Button>
                  </div>

                  <Separator />

                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 bg-transparent"
                      onClick={duplicateSelectedItem}
                    >
                      <Copy className="h-4 w-4 mr-1" />
                      Duplicate
                    </Button>
                    <Button variant="destructive" size="sm" className="flex-1" onClick={deleteSelectedItem}>
                      <Trash2 className="h-4 w-4 mr-1" />
                      Delete
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <p>No object selected</p>
                  <p className="text-sm mt-2">Click on an object to edit its properties</p>
                </div>
              )}

              <Separator className="my-4" />

              <div className="space-y-4">
                <h3 className="font-medium">Scene Settings</h3>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="grid-size" className="text-sm">
                      Grid Size (cm)
                    </Label>
                    <Input
                      id="grid-size"
                      type="number"
                      value={gridSize}
                      onChange={(e) => setGridSize(Number(e.target.value))}
                      className="w-20 h-8"
                    />
                  </div>

                  <Button variant="outline" size="sm" className="w-full bg-transparent" onClick={checkIntersections}>
                    Check Intersections
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
