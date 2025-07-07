"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Trash2, Plus, Download, Send } from "lucide-react"
import { toast } from "@/hooks/use-toast"

interface PlateOrder {
  id: string
  position: number
  quantity: number
  length: number
  width: number
  lengthEdges: string[]
  widthEdges: string[]
  notes: string
}

interface EdgeOption {
  id: string
  name: string
  code: string
  description?: string
}

export default function OrderPlatesPage() {
  const [plates, setPlates] = useState<PlateOrder[]>([
    {
      id: "1",
      position: 1,
      quantity: 1,
      length: 600,
      width: 400,
      lengthEdges: [],
      widthEdges: [],
      notes: "",
    },
  ])

  const [edgeOptions, setEdgeOptions] = useState<EdgeOption[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Mock edge options - replace with actual API call
  useEffect(() => {
    const mockEdgeOptions: EdgeOption[] = [
      { id: "1", name: "No Edge", code: "NONE", description: "No edge banding" },
      { id: "2", name: "PVC White", code: "PVC_W", description: "White PVC edge banding" },
      { id: "3", name: "PVC Black", code: "PVC_B", description: "Black PVC edge banding" },
      { id: "4", name: "Wood Veneer", code: "WOOD", description: "Wood veneer edge banding" },
      { id: "5", name: "Melamine", code: "MEL", description: "Melamine edge banding" },
    ]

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
      lengthEdges: [],
      widthEdges: [],
      notes: "",
    }
    setPlates([...plates, newPlate])
  }

  const removePlate = (id: string) => {
    const updatedPlates = plates.filter((plate) => plate.id !== id)
    // Reorder positions
    const reorderedPlates = updatedPlates.map((plate, index) => ({
      ...plate,
      position: index + 1,
    }))
    setPlates(reorderedPlates)
  }

  const updatePlate = (id: string, field: keyof PlateOrder, value: any) => {
    setPlates(plates.map((plate) => (plate.id === id ? { ...plate, [field]: value } : plate)))
  }

  const toggleEdge = (plateId: string, edgeType: "lengthEdges" | "widthEdges", edgeCode: string) => {
    setPlates(
      plates.map((plate) => {
        if (plate.id === plateId) {
          const currentEdges = plate[edgeType]
          const updatedEdges = currentEdges.includes(edgeCode)
            ? currentEdges.filter((edge) => edge !== edgeCode)
            : [...currentEdges, edgeCode]
          return { ...plate, [edgeType]: updatedEdges }
        }
        return plate
      }),
    )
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
    // Here you would typically send the order to your backend
    console.log("Submitting order:", plates)
    toast({
      title: "Order Submitted",
      description: "Your plate order has been submitted for processing.",
    })
  }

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Order Plates</h1>
          <p className="text-muted-foreground">Create and manage your plate cutting orders</p>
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

      {/* Order Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Order Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{calculateTotalPlates()}</div>
              <div className="text-sm text-muted-foreground">Total Plates</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{calculateTotalArea().toFixed(2)} m²</div>
              <div className="text-sm text-muted-foreground">Total Area</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{plates.length}</div>
              <div className="text-sm text-muted-foreground">Unique Dimensions</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Plates List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Plate Specifications</CardTitle>
            <Button onClick={addPlate} size="sm">
              <Plus className="w-4 h-4 mr-2" />
              Add Plate
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Header */}
            <div className="grid grid-cols-12 gap-3 text-sm font-medium text-muted-foreground border-b pb-2">
              <div className="col-span-1">#</div>
              <div className="col-span-1">Qty</div>
              <div className="col-span-1">Length</div>
              <div className="col-span-1">Width</div>
              <div className="col-span-2">Length Edges</div>
              <div className="col-span-2">Width Edges</div>
              <div className="col-span-3">Notes</div>
              <div className="col-span-1">Action</div>
            </div>

            {/* Plate Rows */}
            {plates.map((plate) => (
              <div key={plate.id} className="grid grid-cols-12 gap-3 items-center py-2 border-b border-gray-100">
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
                    className="h-10 w-full"
                  />
                </div>

                {/* Length */}
                <div className="col-span-1">
                  <Input
                    type="number"
                    min="1"
                    value={plate.length}
                    onChange={(e) => updatePlate(plate.id, "length", Number.parseInt(e.target.value) || 0)}
                    className="h-10 w-20"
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
                    className="h-10 w-20"
                    placeholder="mm"
                  />
                </div>

                {/* Length Edges */}
                <div className="col-span-2">
                  <div className="flex flex-wrap gap-1">
                    {edgeOptions.map((edge) => (
                      <Button
                        key={`length-${edge.id}`}
                        variant={plate.lengthEdges.includes(edge.code) ? "default" : "outline"}
                        size="sm"
                        onClick={() => toggleEdge(plate.id, "lengthEdges", edge.code)}
                        className="h-8 px-2 text-xs"
                      >
                        {edge.code}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Width Edges */}
                <div className="col-span-2">
                  <div className="flex flex-wrap gap-1">
                    {edgeOptions.map((edge) => (
                      <Button
                        key={`width-${edge.id}`}
                        variant={plate.widthEdges.includes(edge.code) ? "default" : "outline"}
                        size="sm"
                        onClick={() => toggleEdge(plate.id, "widthEdges", edge.code)}
                        className="h-8 px-2 text-xs"
                      >
                        {edge.code}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                <div className="col-span-3">
                  <Textarea
                    value={plate.notes}
                    onChange={(e) => updatePlate(plate.id, "notes", e.target.value)}
                    placeholder="Special instructions..."
                    className="h-10 resize-none"
                    rows={1}
                  />
                </div>

                {/* Remove Button */}
                <div className="col-span-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => removePlate(plate.id)}
                    className="h-10 w-10 p-0"
                    disabled={plates.length === 1}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Edge Options Reference */}
      <Card>
        <CardHeader>
          <CardTitle>Edge Options Reference</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {edgeOptions.map((edge) => (
              <div key={edge.id} className="flex items-center space-x-3 p-3 border rounded-lg">
                <Badge variant="secondary">{edge.code}</Badge>
                <div>
                  <div className="font-medium">{edge.name}</div>
                  {edge.description && <div className="text-sm text-muted-foreground">{edge.description}</div>}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
