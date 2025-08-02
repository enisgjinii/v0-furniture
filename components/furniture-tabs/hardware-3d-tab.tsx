"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Search, Plus } from "lucide-react"
import { getAllHardwareComponents, type HardwareComponent } from "@/utils/hardware-components-service"
import { Hardware3DComponent } from "@/components/furniture-parts/Hardware3DComponent"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, Environment } from "@react-three/drei"

interface Hardware3DTabProps {
  onHardwareSelect?: (hardware: HardwareComponent) => void
  selectedHardware?: HardwareComponent[]
}

export function Hardware3DTab({ onHardwareSelect, selectedHardware = [] }: Hardware3DTabProps) {
  const [hardwareComponents, setHardwareComponents] = useState<HardwareComponent[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [previewHardware, setPreviewHardware] = useState<HardwareComponent | null>(null)

  const categories = [
    { value: "all", label: "All Categories" },
    { value: "handle", label: "Handles" },
    { value: "hinge", label: "Hinges" },
    { value: "slider", label: "Slides" },
    { value: "leg", label: "Legs" },
    { value: "knob", label: "Knobs" },
    { value: "lock", label: "Locks" },
    { value: "bracket", label: "Brackets" },
  ]

  useEffect(() => {
    loadHardwareComponents()
  }, [])

  const loadHardwareComponents = async () => {
    try {
      setLoading(true)
      const components = await getAllHardwareComponents()
      setHardwareComponents(components)
    } catch (error) {
      console.error("Failed to load hardware components:", error)
    } finally {
      setLoading(false)
    }
  }

  const filteredComponents = hardwareComponents.filter((component) => {
    const matchesSearch =
      component.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      component.description?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = selectedCategory === "all" || component.type === selectedCategory
    return matchesSearch && matchesCategory
  })

  const handleHardwareClick = (hardware: HardwareComponent) => {
    onHardwareSelect?.(hardware)
  }

  const isSelected = (hardware: HardwareComponent) => {
    return selectedHardware.some((selected) => selected.id === hardware.id)
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">3D Hardware Components</h3>
        <p className="text-sm text-gray-600">Select and place 3D hardware components on your furniture</p>
      </div>

      {/* Search and Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Label htmlFor="hardware-search">Search Hardware</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              id="hardware-search"
              placeholder="Search by name or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <div className="sm:w-48">
          <Label htmlFor="category-filter">Category</Label>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem key={category.value} value={category.value}>
                  {category.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs defaultValue="grid" className="w-full">
        <TabsList>
          <TabsTrigger value="grid">Grid View</TabsTrigger>
          <TabsTrigger value="preview">3D Preview</TabsTrigger>
        </TabsList>

        <TabsContent value="grid" className="space-y-4">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-4">
                    <div className="h-32 bg-gray-200 rounded mb-4"></div>
                    <div className="h-4 bg-gray-200 rounded mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredComponents.map((hardware) => (
                <Card
                  key={hardware.id}
                  className={`cursor-pointer transition-all hover:shadow-md ${
                    isSelected(hardware) ? "ring-2 ring-blue-500" : ""
                  }`}
                  onClick={() => handleHardwareClick(hardware)}
                >
                  <CardContent className="p-4">
                    {/* Hardware Image or 3D Preview */}
                    <div className="h-32 bg-gray-100 rounded mb-4 flex items-center justify-center">
                      {hardware.images.length > 0 ? (
                        <img
                          src={hardware.images[0].url || "/placeholder.svg"}
                          alt={hardware.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <div className="text-gray-400 text-sm">No Image</div>
                      )}
                    </div>

                    {/* Hardware Info */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-sm">{hardware.name}</h4>
                        {hardware.model_url && (
                          <Badge variant="secondary" className="text-xs">
                            3D
                          </Badge>
                        )}
                      </div>

                      <p className="text-xs text-gray-600 line-clamp-2">{hardware.description}</p>

                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="text-xs">
                          {hardware.type}
                        </Badge>
                        <span className="text-sm font-medium">${hardware.price.toFixed(2)}</span>
                      </div>

                      {/* Stock Status */}
                      <div className="flex items-center justify-between text-xs">
                        <span className={`${hardware.inventory_count > 0 ? "text-green-600" : "text-red-600"}`}>
                          Stock: {hardware.inventory_count}
                        </span>
                        {hardware.wait_time_days > 0 && (
                          <span className="text-gray-500">{hardware.wait_time_days} days</span>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {!loading && filteredComponents.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">No hardware components found matching your criteria.</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="preview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Hardware List */}
            <div className="lg:col-span-1 space-y-2 max-h-96 overflow-y-auto">
              {filteredComponents.map((hardware) => (
                <div
                  key={hardware.id}
                  className={`p-3 border rounded cursor-pointer transition-colors ${
                    previewHardware?.id === hardware.id ? "bg-blue-50 border-blue-300" : "hover:bg-gray-50"
                  }`}
                  onClick={() => setPreviewHardware(hardware)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-sm">{hardware.name}</h4>
                      <p className="text-xs text-gray-600">{hardware.type}</p>
                    </div>
                    {hardware.model_url && (
                      <Badge variant="secondary" className="text-xs">
                        3D
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* 3D Preview */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">3D Preview</CardTitle>
                  <CardDescription>
                    {previewHardware ? `Previewing: ${previewHardware.name}` : "Select a hardware component to preview"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-64 bg-gray-100 rounded">
                    {previewHardware?.model_url ? (
                      <Canvas camera={{ position: [0.1, 0.1, 0.1], fov: 50 }}>
                        <ambientLight intensity={0.6} />
                        <directionalLight position={[10, 10, 5]} intensity={1} />
                        <Environment preset="studio" />

                        <Hardware3DComponent
                          hardwareId={previewHardware.id}
                          name={previewHardware.name}
                          modelUrl={previewHardware.model_url}
                          position={[0, 0, 0]}
                          scale={1}
                        />

                        <OrbitControls enablePan={true} enableZoom={true} enableRotate={true} />
                      </Canvas>
                    ) : (
                      <div className="h-full flex items-center justify-center text-gray-500">
                        {previewHardware ? "No 3D model available" : "Select a component to preview"}
                      </div>
                    )}
                  </div>

                  {previewHardware && (
                    <div className="mt-4 space-y-2">
                      <div className="flex justify-between items-center">
                        <Button onClick={() => handleHardwareClick(previewHardware)} className="w-full">
                          <Plus className="h-4 w-4 mr-2" />
                          Add to Furniture
                        </Button>
                      </div>

                      <Separator />

                      <div className="text-sm space-y-1">
                        <p>
                          <strong>Price:</strong> ${previewHardware.price.toFixed(2)}
                        </p>
                        <p>
                          <strong>Stock:</strong> {previewHardware.inventory_count}
                        </p>
                        {previewHardware.wait_time_days > 0 && (
                          <p>
                            <strong>Lead Time:</strong> {previewHardware.wait_time_days} days
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Selected Hardware Summary */}
      {selectedHardware.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Selected Hardware ({selectedHardware.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {selectedHardware.map((hardware) => (
                <div key={hardware.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <div>
                    <span className="font-medium text-sm">{hardware.name}</span>
                    <span className="text-xs text-gray-600 ml-2">({hardware.type})</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm">${hardware.price.toFixed(2)}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // Remove from selection logic would go here
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
