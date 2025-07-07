"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Separator } from "@/components/ui/separator"
import { Trash2, Plus, Download, Send, ChevronDown, ChevronRight } from "lucide-react"
import { toast } from "@/hooks/use-toast"

interface PlateOrder {
  id: string
  position: number
  quantity: number
  length: number
  width: number
  lengthEdges: number // 0 = no edges, 1 = one edge, 2 = two edges
  widthEdges: number // 0 = no edges, 1 = one edge, 2 = two edges
  notes: string
}

interface EdgeOption {
  id: string
  name: string
  code: string
  description?: string
  color?: string
}

interface MaterialOption {
  id: string
  name: string
  color: string
  description: string
  thickness: number[]
}

// Edge Icon Component - Smaller and without text
const EdgeIcon = ({ edges, isSelected, onClick }: { edges: number; isSelected: boolean; onClick: () => void }) => {
  const getEdgeStyle = (hasEdge: boolean) => ({
    stroke: hasEdge ? "#3b82f6" : "#e5e7eb",
    strokeWidth: hasEdge ? "2" : "1",
  })

  return (
    <button
      onClick={onClick}
      className={`p-1 border rounded transition-colors ${
        isSelected ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300"
      }`}
      title={edges === 0 ? "No Edge" : edges === 1 ? "1 Edge" : "2 Edges"}
    >
      <svg width="20" height="16" viewBox="0 0 20 16" className="mx-auto">
        <rect x="2" y="2" width="16" height="12" fill="none" stroke="#d1d5db" strokeWidth="1" />
        {/* Top edge */}
        <line x1="2" y1="2" x2="18" y2="2" {...getEdgeStyle(edges >= 1)} />
        {/* Bottom edge */}
        <line x1="2" y1="14" x2="18" y2="14" {...getEdgeStyle(edges >= 2)} />
      </svg>
    </button>
  )
}

export default function OrderPlatesPage() {
  const [plates, setPlates] = useState<PlateOrder[]>([
    {
      id: "1",
      position: 1,
      quantity: 1,
      length: 600,
      width: 400,
      lengthEdges: 0,
      widthEdges: 0,
      notes: "",
    },
  ])

  const [selectedMaterial, setSelectedMaterial] = useState<string>("melamine-white")
  const [selectedThickness, setSelectedThickness] = useState<number>(18)
  const [edgeOptions, setEdgeOptions] = useState<EdgeOption[]>([])
  const [materialOptions, setMaterialOptions] = useState<MaterialOption[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Collapsible states
  const [materialOpen, setMaterialOpen] = useState(true)
  const [thicknessOpen, setThicknessOpen] = useState(true)
  const [dimensionsOpen, setDimensionsOpen] = useState(true)
  const [summaryOpen, setSummaryOpen] = useState(true)

  // Mock data - replace with actual API calls
  useEffect(() => {
    const mockMaterialOptions: MaterialOption[] = [
      {
        id: "melamine-white",
        name: "Melamine White",
        color: "#FFFFFF",
        description: "Standard white melamine board",
        thickness: [16, 18, 25, 32],
      },
      {
        id: "melamine-black",
        name: "Melamine Black",
        color: "#2C2C2C",
        description: "Standard black melamine board",
        thickness: [16, 18, 25, 32],
      },
      {
        id: "oak-veneer",
        name: "Oak Veneer",
        color: "#D2B48C",
        description: "Natural oak wood veneer",
        thickness: [18, 25, 32],
      },
      {
        id: "birch-plywood",
        name: "Birch Plywood",
        color: "#F5DEB3",
        description: "High-quality birch plywood",
        thickness: [12, 18, 25, 32],
      },
    ]

    const mockEdgeOptions: EdgeOption[] = [
      { id: "1", name: "No Edge", code: "NONE", description: "No edge banding", color: "transparent" },
      { id: "2", name: "PVC White", code: "PVC_W", description: "White PVC edge banding", color: "#FFFFFF" },
      { id: "3", name: "PVC Black", code: "PVC_B", description: "Black PVC edge banding", color: "#2C2C2C" },
      { id: "4", name: "Wood Veneer", code: "WOOD", description: "Wood veneer edge banding", color: "#D2B48C" },
      { id: "5", name: "Melamine", code: "MEL", description: "Melamine edge banding", color: "#F0F0F0" },
    ]

    setMaterialOptions(mockMaterialOptions)
    setEdgeOptions(mockEdgeOptions)
    setIsLoading(false)
  }, [])

  const addPlate = () => {
    const newPlate: PlateOrder = {
      id: Date.now().toString(),
      position: plates.length + 1,
      quantity: 1,
      length: 600,
      width: 400,
      lengthEdges: 0,
      widthEdges: 0,
      notes: "",
    }
    setPlates([...plates, newPlate])
  }

  const removePlate = (id: string) => {
    const updatedPlates = plates.filter((plate) => plate.id !== id)
    const reorderedPlates = updatedPlates.map((plate, index) => ({
      ...plate,
      position: index + 1,
    }))
    setPlates(reorderedPlates)
  }

  const updatePlate = (id: string, field: keyof PlateOrder, value: any) => {
    setPlates(plates.map((plate) => (plate.id === id ? { ...plate, [field]: value } : plate)))
  }

  const calculateTotalPlates = () => {
    return plates.reduce((total, plate) => total + plate.quantity, 0)
  }

  const calculateTotalArea = () => {
    return plates.reduce((total, plate) => {
      const areaPerPlate = (plate.length * plate.width) / 1000000 // Convert to m²
      return total + areaPerPlate * plate.quantity
    }, 0)
  }

  const exportOrder = () => {
    const orderData = {
      material: selectedMaterial,
      thickness: selectedThickness,
      plates,
      summary: {
        totalPlates: calculateTotalPlates(),
        totalArea: calculateTotalArea(),
        orderDate: new Date().toISOString(),
      },
    }

    const dataStr = JSON.stringify(orderData, null, 2)
    const dataBlob = new Blob([dataStr], { type: "application/json" })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement("a")
    link.href = url
    link.download = `plate-order-${new Date().toISOString().split("T")[0]}.json`
    link.click()
    URL.revokeObjectURL(url)

    toast({
      title: "Order Exported",
      description: "Your plate order has been exported successfully.",
    })
  }

  const submitOrder = () => {
    console.log("Submitting order:", { material: selectedMaterial, thickness: selectedThickness, plates })
    toast({
      title: "Order Submitted",
      description: "Your plate order has been submitted for processing.",
    })
  }

  const selectedMaterialData = materialOptions.find((m) => m.id === selectedMaterial)

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Order Plates</h1>
          <p className="text-gray-600">Create and manage your plate cutting orders</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={exportOrder} variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          <Button onClick={submitOrder}>
            <Send className="w-4 h-4 mr-2" />
            Submit Order
          </Button>
        </div>
      </div>

      {/* Main Content - Two Column Layout */}
      <div className="grid grid-cols-12 gap-6">
        {/* Left Column - Current Material Display (Smaller) */}
        <div className="col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>Selected Material</CardTitle>
            </CardHeader>
            <CardContent>
              {selectedMaterialData && (
                <div className="space-y-4">
                  {/* Material Preview */}
                  <div className="text-center">
                    <div
                      className="w-24 h-24 rounded-lg border-2 border-gray-300 shadow-sm mx-auto mb-3"
                      style={{ backgroundColor: selectedMaterialData.color }}
                    />
                    <h3 className="font-semibold text-xl">{selectedMaterialData.name}</h3>
                    <p className="text-sm text-gray-600 mt-1">{selectedMaterialData.description}</p>
                    <p className="text-lg font-medium text-blue-600 mt-2">{selectedThickness}mm thickness</p>
                  </div>

                  <Separator />

                  {/* Material Properties */}
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">Material Properties:</h4>
                    <div className="text-sm text-gray-600 space-y-1">
                      <div className="flex justify-between">
                        <span>Available Thickness:</span>
                        <span>{selectedMaterialData.thickness.join(", ")}mm</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Current Thickness:</span>
                        <span className="font-medium">{selectedThickness}mm</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Retractable Sections (Larger) */}
        <div className="col-span-8 space-y-4">
          {/* Material & Edge Band Section */}
          <Card>
            <Collapsible open={materialOpen} onOpenChange={setMaterialOpen}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Material & Edge Band</CardTitle>
                    {materialOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium mb-3 block">Material Selection:</Label>
                      <RadioGroup value={selectedMaterial} onValueChange={setSelectedMaterial}>
                        <div className="grid grid-cols-2 gap-3">
                          {materialOptions.map((material) => (
                            <div key={material.id} className="flex items-center space-x-3 p-3 border rounded-lg">
                              <RadioGroupItem value={material.id} id={material.id} />
                              <div
                                className="w-6 h-6 rounded border border-gray-300"
                                style={{ backgroundColor: material.color }}
                              />
                              <div className="flex-1">
                                <Label htmlFor={material.id} className="font-medium cursor-pointer text-sm">
                                  {material.name}
                                </Label>
                              </div>
                            </div>
                          ))}
                        </div>
                      </RadioGroup>
                    </div>
                    <Separator />
                    <div>
                      <Label className="text-sm font-medium mb-3 block">Available Edge Options:</Label>
                      <div className="grid grid-cols-3 gap-3">
                        {edgeOptions.map((edge) => (
                          <div key={edge.id} className="flex items-center space-x-3 p-3 border rounded-lg">
                            <div
                              className="w-6 h-6 rounded border border-gray-300"
                              style={{ backgroundColor: edge.color === "transparent" ? "#f3f4f6" : edge.color }}
                            />
                            <div>
                              <p className="text-sm font-medium">{edge.code}</p>
                              <p className="text-xs text-gray-500">{edge.name}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>

          {/* Thickness Section */}
          <Card>
            <Collapsible open={thicknessOpen} onOpenChange={setThicknessOpen}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Thickness</CardTitle>
                    {thicknessOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  <div>
                    <Label className="text-sm font-medium mb-3 block">Select Thickness:</Label>
                    <RadioGroup
                      value={selectedThickness.toString()}
                      onValueChange={(value) => setSelectedThickness(Number(value))}
                    >
                      <div className="grid grid-cols-4 gap-3">
                        {selectedMaterialData?.thickness.map((thickness) => (
                          <div key={thickness} className="flex items-center space-x-2 p-3 border rounded-lg">
                            <RadioGroupItem value={thickness.toString()} id={`thickness-${thickness}`} />
                            <Label htmlFor={`thickness-${thickness}`} className="cursor-pointer font-medium">
                              {thickness}mm
                            </Label>
                          </div>
                        ))}
                      </div>
                    </RadioGroup>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>

          {/* Plate Dimensions Section */}
          <Card>
            <Collapsible open={dimensionsOpen} onOpenChange={setDimensionsOpen}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Plate Dimensions</CardTitle>
                    <div className="flex items-center space-x-2">
                      <Button onClick={addPlate} size="sm" variant="outline">
                        <Plus className="w-4 h-4 mr-1" />
                        Add Plate
                      </Button>
                      {dimensionsOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                    </div>
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="grid grid-cols-12 gap-3 text-sm font-medium text-gray-600 border-b pb-2">
                      <div className="col-span-1">#</div>
                      <div className="col-span-1">Qty</div>
                      <div className="col-span-1">Length</div>
                      <div className="col-span-1">Width</div>
                      <div className="col-span-3">Length Edges</div>
                      <div className="col-span-3">Width Edges</div>
                      <div className="col-span-1">Notes</div>
                      <div className="col-span-1">Action</div>
                    </div>

                    {/* Plate Rows */}
                    {plates.map((plate) => (
                      <div
                        key={plate.id}
                        className="grid grid-cols-12 gap-3 items-center py-3 border-b border-gray-100"
                      >
                        {/* Position */}
                        <div className="col-span-1">
                          <Badge variant="outline">{plate.position}</Badge>
                        </div>

                        {/* Quantity */}
                        <div className="col-span-1">
                          <Input
                            type="number"
                            min="1"
                            value={plate.quantity}
                            onChange={(e) => updatePlate(plate.id, "quantity", Number.parseInt(e.target.value) || 1)}
                            className="h-8 w-full"
                          />
                        </div>

                        {/* Length */}
                        <div className="col-span-1">
                          <Input
                            type="number"
                            min="1"
                            value={plate.length}
                            onChange={(e) => updatePlate(plate.id, "length", Number.parseInt(e.target.value) || 0)}
                            className="h-8"
                            placeholder="mm"
                          />
                        </div>

                        {/* Width */}
                        <div className="col-span-1">
                          <Input
                            type="number"
                            min="1"
                            value={plate.width}
                            onChange={(e) => updatePlate(plate.id, "width", Number.parseInt(e.target.value) || 0)}
                            className="h-8"
                            placeholder="mm"
                          />
                        </div>

                        {/* Length Edges */}
                        <div className="col-span-3">
                          <div className="flex gap-1">
                            {[0, 1, 2].map((edgeCount) => (
                              <EdgeIcon
                                key={`length-${edgeCount}`}
                                edges={edgeCount}
                                isSelected={plate.lengthEdges === edgeCount}
                                onClick={() => updatePlate(plate.id, "lengthEdges", edgeCount)}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Width Edges */}
                        <div className="col-span-3">
                          <div className="flex gap-1">
                            {[0, 1, 2].map((edgeCount) => (
                              <EdgeIcon
                                key={`width-${edgeCount}`}
                                edges={edgeCount}
                                isSelected={plate.widthEdges === edgeCount}
                                onClick={() => updatePlate(plate.id, "widthEdges", edgeCount)}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Notes */}
                        <div className="col-span-1">
                          <Textarea
                            value={plate.notes}
                            onChange={(e) => updatePlate(plate.id, "notes", e.target.value)}
                            placeholder="Notes..."
                            className="h-8 resize-none text-sm"
                            rows={1}
                          />
                        </div>

                        {/* Remove Button */}
                        <div className="col-span-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => removePlate(plate.id)}
                            className="h-8 w-8 p-0"
                            disabled={plates.length === 1}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>

          {/* Order Summary Section */}
          <Card>
            <Collapsible open={summaryOpen} onOpenChange={setSummaryOpen}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Order Summary</CardTitle>
                    {summaryOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Total Plates:</span>
                        <span className="font-semibold">{calculateTotalPlates()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Total Area:</span>
                        <span className="font-semibold">{calculateTotalArea().toFixed(2)} m²</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Unique Dimensions:</span>
                        <span className="font-semibold">{plates.length}</span>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Material:</span>
                        <span className="font-semibold text-sm">{selectedMaterialData?.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Thickness:</span>
                        <span className="font-semibold">{selectedThickness}mm</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Order Date:</span>
                        <span className="font-semibold text-sm">{new Date().toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        </div>
      </div>
    </div>
  )
}
