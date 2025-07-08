"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Grid3X3,
  Magnet,
  Home,
  Save,
  Share2,
  Download,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Move3D,
  RotateCcw,
  Settings,
  Palette,
} from "lucide-react"

// Mock furniture data
const furnitureLibrary = [
  { id: 1, name: "Modern Sofa", category: "Seating", dimensions: "200x90x80cm", price: "$1,200" },
  { id: 2, name: "Coffee Table", category: "Tables", dimensions: "120x60x45cm", price: "$450" },
  { id: 3, name: "Bookshelf", category: "Storage", dimensions: "180x30x200cm", price: "$680" },
  { id: 4, name: "Dining Chair", category: "Seating", dimensions: "45x50x85cm", price: "$180" },
  { id: 5, name: "Wardrobe", category: "Storage", dimensions: "150x60x200cm", price: "$890" },
  { id: 6, name: "Desk", category: "Tables", dimensions: "140x70x75cm", price: "$520" },
  { id: 7, name: "Armchair", category: "Seating", dimensions: "80x85x90cm", price: "$650" },
  { id: 8, name: "Side Table", category: "Tables", dimensions: "50x50x60cm", price: "$220" },
]

const wallTypes = [
  { id: 1, name: "Drywall", color: "#f5f5f5", description: "Standard white drywall" },
  { id: 2, name: "Brick", color: "#8b4513", description: "Red brick wall" },
  { id: 3, name: "Wood Paneling", color: "#deb887", description: "Natural wood panels" },
  { id: 4, name: "Concrete", color: "#696969", description: "Industrial concrete" },
  { id: 5, name: "Tile", color: "#e6e6fa", description: "Ceramic tile wall" },
]

const floorTypes = [
  { id: 1, name: "Hardwood", color: "#8b4513", description: "Oak hardwood flooring" },
  { id: 2, name: "Ceramic Tile", color: "#f5f5dc", description: "Beige ceramic tiles" },
  { id: 3, name: "Carpet", color: "#708090", description: "Gray carpet flooring" },
  { id: 4, name: "Laminate", color: "#daa520", description: "Wood-look laminate" },
  { id: 5, name: "Concrete", color: "#696969", description: "Polished concrete" },
]

export default function DesignPage() {
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true)
  const [rightSidebarOpen, setRightSidebarOpen] = useState(true)
  const [gridEnabled, setGridEnabled] = useState(true)
  const [magnetEnabled, setMagnetEnabled] = useState(true)
  const [showWallCreator, setShowWallCreator] = useState(false)
  const [currentFurniture, setCurrentFurniture] = useState([])
  const [selectedWallType, setSelectedWallType] = useState(wallTypes[0])
  const [selectedFloorType, setSelectedFloorType] = useState(floorTypes[0])
  const [roomDimensions, setRoomDimensions] = useState({ width: 400, height: 300, depth: 400 })

  const addFurnitureToScene = (furniture) => {
    setCurrentFurniture((prev) => [...prev, { ...furniture, sceneId: Date.now() }])
  }

  const removeFurnitureFromScene = (sceneId) => {
    setCurrentFurniture((prev) => prev.filter((item) => item.sceneId !== sceneId))
  }

  const clearAllFurniture = () => {
    setCurrentFurniture([])
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Top Navigation Bar */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-semibold text-gray-900">Design Your Own</h1>

          {/* Grid and Magnetization Controls */}
          <div className="flex items-center gap-2">
            <Button
              variant={gridEnabled ? "default" : "outline"}
              size="sm"
              onClick={() => setGridEnabled(!gridEnabled)}
              className="flex items-center gap-2"
            >
              <Grid3X3 className="h-4 w-4" />
              Grid
            </Button>
            <Button
              variant={magnetEnabled ? "default" : "outline"}
              size="sm"
              onClick={() => setMagnetEnabled(!magnetEnabled)}
              className="flex items-center gap-2"
            >
              <Magnet className="h-4 w-4" />
              Snap
            </Button>

            {/* Create Walls Button */}
            <Button
              variant={showWallCreator ? "default" : "outline"}
              size="sm"
              onClick={() => setShowWallCreator(!showWallCreator)}
              className="flex items-center gap-2"
            >
              <Home className="h-4 w-4" />
              Create Walls
            </Button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="flex items-center gap-2 bg-transparent">
            <Save className="h-4 w-4" />
            Save
          </Button>
          <Button variant="outline" size="sm" className="flex items-center gap-2 bg-transparent">
            <Download className="h-4 w-4" />
            Export
          </Button>
          <Button variant="outline" size="sm" className="flex items-center gap-2 bg-transparent">
            <Share2 className="h-4 w-4" />
            Share
          </Button>
        </div>
      </div>

      {/* Wall Creator Panel */}
      {showWallCreator && (
        <div className="bg-blue-50 border-b border-blue-200 px-4 py-3">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-blue-900">Room Size:</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={roomDimensions.width}
                  onChange={(e) => setRoomDimensions((prev) => ({ ...prev, width: Number.parseInt(e.target.value) }))}
                  className="w-16 px-2 py-1 text-xs border border-blue-300 rounded"
                  placeholder="W"
                />
                <span className="text-xs text-blue-700">×</span>
                <input
                  type="number"
                  value={roomDimensions.depth}
                  onChange={(e) => setRoomDimensions((prev) => ({ ...prev, depth: Number.parseInt(e.target.value) }))}
                  className="w-16 px-2 py-1 text-xs border border-blue-300 rounded"
                  placeholder="D"
                />
                <span className="text-xs text-blue-700">×</span>
                <input
                  type="number"
                  value={roomDimensions.height}
                  onChange={(e) => setRoomDimensions((prev) => ({ ...prev, height: Number.parseInt(e.target.value) }))}
                  className="w-16 px-2 py-1 text-xs border border-blue-300 rounded"
                  placeholder="H"
                />
                <span className="text-xs text-blue-700">cm</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-blue-900">Wall:</span>
              <div className="flex gap-1">
                {wallTypes.map((wall) => (
                  <button
                    key={wall.id}
                    onClick={() => setSelectedWallType(wall)}
                    className={`w-6 h-6 rounded border-2 ${
                      selectedWallType.id === wall.id ? "border-blue-600" : "border-gray-300"
                    }`}
                    style={{ backgroundColor: wall.color }}
                    title={wall.name}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-blue-900">Floor:</span>
              <div className="flex gap-1">
                {floorTypes.map((floor) => (
                  <button
                    key={floor.id}
                    onClick={() => setSelectedFloorType(floor)}
                    className={`w-6 h-6 rounded border-2 ${
                      selectedFloorType.id === floor.id ? "border-blue-600" : "border-gray-300"
                    }`}
                    style={{ backgroundColor: floor.color }}
                    title={floor.name}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <div
          className={`bg-white border-r border-gray-200 transition-all duration-300 ${
            leftSidebarOpen ? "w-80" : "w-0"
          } overflow-hidden relative`}
        >
          {/* Sidebar Toggle Button */}
          <button
            onClick={() => setLeftSidebarOpen(!leftSidebarOpen)}
            className="absolute -right-3 top-1/2 transform -translate-y-1/2 bg-white border border-gray-200 rounded-full p-1 shadow-sm hover:shadow-md z-10"
          >
            {leftSidebarOpen ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>

          <div className="h-full flex flex-col">
            {/* Furniture Library (75%) */}
            <div className="flex-[3] p-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold mb-4">Furniture Library</h3>
              <div className="space-y-2 overflow-y-auto max-h-full">
                {furnitureLibrary.map((item) => (
                  <Card key={item.id} className="cursor-pointer hover:shadow-md transition-shadow">
                    <CardContent className="p-3">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium text-sm">{item.name}</h4>
                        <Badge variant="secondary" className="text-xs">
                          {item.category}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-600 mb-2">{item.dimensions}</p>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-semibold text-green-600">{item.price}</span>
                        <Button size="sm" onClick={() => addFurnitureToScene(item)} className="text-xs px-2 py-1">
                          Add to Scene
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Current Furniture (25%) */}
            <div className="flex-1 p-4">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-semibold">Current Scene</h3>
                <Badge variant="outline">{currentFurniture.length} items</Badge>
              </div>

              {currentFurniture.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">No furniture in scene</p>
              ) : (
                <div className="space-y-2 overflow-y-auto max-h-full">
                  {currentFurniture.map((item) => (
                    <div key={item.sceneId} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <div>
                        <p className="text-sm font-medium">{item.name}</p>
                        <p className="text-xs text-gray-600">{item.dimensions}</p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => removeFurnitureFromScene(item.sceneId)}
                        className="p-1"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={clearAllFurniture}
                    className="w-full mt-2 text-xs bg-transparent"
                  >
                    Clear All
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3D Canvas Area */}
        <div className="flex-1 bg-gradient-to-br from-gray-100 to-gray-200 relative">
          {/* Canvas Placeholder */}
          <div className="absolute inset-4 bg-white rounded-lg shadow-inner border-2 border-dashed border-gray-300 flex items-center justify-center">
            <div className="text-center">
              <div className="w-24 h-24 mx-auto mb-4 bg-gray-200 rounded-lg flex items-center justify-center">
                <Move3D className="h-12 w-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-600 mb-2">3D Design Canvas</h3>
              <p className="text-gray-500 mb-4">Drag furniture from the library to start designing</p>
              <div className="flex justify-center gap-2">
                <Badge variant="outline" className={gridEnabled ? "bg-blue-50" : ""}>
                  Grid: {gridEnabled ? "ON" : "OFF"}
                </Badge>
                <Badge variant="outline" className={magnetEnabled ? "bg-green-50" : ""}>
                  Snap: {magnetEnabled ? "ON" : "OFF"}
                </Badge>
              </div>
            </div>
          </div>

          {/* Canvas Controls */}
          <div className="absolute bottom-4 left-4 flex gap-2">
            <Button size="sm" variant="outline" className="bg-white/90">
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset View
            </Button>
          </div>
        </div>

        {/* Right Sidebar */}
        <div
          className={`bg-white border-l border-gray-200 transition-all duration-300 ${
            rightSidebarOpen ? "w-80" : "w-0"
          } overflow-hidden relative`}
        >
          {/* Sidebar Toggle Button */}
          <button
            onClick={() => setRightSidebarOpen(!rightSidebarOpen)}
            className="absolute -left-3 top-1/2 transform -translate-y-1/2 bg-white border border-gray-200 rounded-full p-1 shadow-sm hover:shadow-md z-10"
          >
            {rightSidebarOpen ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>

          <div className="h-full p-4">
            <Tabs defaultValue="materials" className="h-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="materials" className="text-xs">
                  <Palette className="h-3 w-3 mr-1" />
                  Materials
                </TabsTrigger>
                <TabsTrigger value="room" className="text-xs">
                  <Home className="h-3 w-3 mr-1" />
                  Room
                </TabsTrigger>
                <TabsTrigger value="settings" className="text-xs">
                  <Settings className="h-3 w-3 mr-1" />
                  Settings
                </TabsTrigger>
              </TabsList>

              <TabsContent value="materials" className="mt-4 space-y-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Material Properties</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <label className="text-xs font-medium text-gray-700">Wood Type</label>
                      <select className="w-full mt-1 text-xs border border-gray-300 rounded px-2 py-1">
                        <option>Oak</option>
                        <option>Pine</option>
                        <option>Walnut</option>
                        <option>Maple</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-700">Finish</label>
                      <select className="w-full mt-1 text-xs border border-gray-300 rounded px-2 py-1">
                        <option>Natural</option>
                        <option>Stained</option>
                        <option>Painted</option>
                        <option>Lacquered</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-700">Color</label>
                      <div className="flex gap-2 mt-1">
                        {["#8b4513", "#deb887", "#f5deb3", "#d2691e", "#a0522d"].map((color) => (
                          <button
                            key={color}
                            className="w-6 h-6 rounded border border-gray-300"
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="room" className="mt-4 space-y-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Wall Types</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {wallTypes.map((wall) => (
                      <div
                        key={wall.id}
                        className={`flex items-center gap-3 p-2 rounded cursor-pointer ${
                          selectedWallType.id === wall.id ? "bg-blue-50 border border-blue-200" : "hover:bg-gray-50"
                        }`}
                        onClick={() => setSelectedWallType(wall)}
                      >
                        <div
                          className="w-4 h-4 rounded border border-gray-300"
                          style={{ backgroundColor: wall.color }}
                        />
                        <div>
                          <p className="text-xs font-medium">{wall.name}</p>
                          <p className="text-xs text-gray-600">{wall.description}</p>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Floor Types</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {floorTypes.map((floor) => (
                      <div
                        key={floor.id}
                        className={`flex items-center gap-3 p-2 rounded cursor-pointer ${
                          selectedFloorType.id === floor.id ? "bg-blue-50 border border-blue-200" : "hover:bg-gray-50"
                        }`}
                        onClick={() => setSelectedFloorType(floor)}
                      >
                        <div
                          className="w-4 h-4 rounded border border-gray-300"
                          style={{ backgroundColor: floor.color }}
                        />
                        <div>
                          <p className="text-xs font-medium">{floor.name}</p>
                          <p className="text-xs text-gray-600">{floor.description}</p>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="settings" className="mt-4 space-y-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">View Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs">Show Grid</span>
                      <Button
                        size="sm"
                        variant={gridEnabled ? "default" : "outline"}
                        onClick={() => setGridEnabled(!gridEnabled)}
                        className="text-xs px-2 py-1"
                      >
                        {gridEnabled ? "ON" : "OFF"}
                      </Button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs">Snap to Grid</span>
                      <Button
                        size="sm"
                        variant={magnetEnabled ? "default" : "outline"}
                        onClick={() => setMagnetEnabled(!magnetEnabled)}
                        className="text-xs px-2 py-1"
                      >
                        {magnetEnabled ? "ON" : "OFF"}
                      </Button>
                    </div>
                    <Separator />
                    <div>
                      <label className="text-xs font-medium text-gray-700">Camera Angle</label>
                      <select className="w-full mt-1 text-xs border border-gray-300 rounded px-2 py-1">
                        <option>Perspective</option>
                        <option>Top View</option>
                        <option>Front View</option>
                        <option>Side View</option>
                      </select>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  )
}
