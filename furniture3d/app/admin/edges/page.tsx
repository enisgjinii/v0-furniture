"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Plus, Edit, Trash2, Eye, EyeOff } from "lucide-react"
import { getEdgeOptions, deleteEdgeOption, type EdgeOption } from "../../utils/edge-options-service"
import { toast } from "@/hooks/use-toast"
import EdgeCreator from "./edge-creator"

export default function EdgeOptionsPage() {
  const [edgeOptions, setEdgeOptions] = useState<EdgeOption[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreator, setShowCreator] = useState(false)
  const [selectedEdge, setSelectedEdge] = useState<EdgeOption | null>(null)

  const loadEdgeOptions = async () => {
    try {
      setLoading(true)
      const options = await getEdgeOptions()
      setEdgeOptions(options)
    } catch (error) {
      console.error("Error loading edge options:", error)
      toast({
        title: "Error",
        description: "Failed to load edge options",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadEdgeOptions()
  }, [])

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this edge option?")) {
      return
    }

    try {
      await deleteEdgeOption(id)
      toast({
        title: "Success",
        description: "Edge option deleted successfully",
      })
      loadEdgeOptions()
    } catch (error) {
      console.error("Error deleting edge option:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete edge option",
        variant: "destructive",
      })
    }
  }

  const handleCreatorSuccess = () => {
    setShowCreator(false)
    loadEdgeOptions()
  }

  if (showCreator) {
    return (
      <div className="container mx-auto py-6">
        <EdgeCreator onSuccess={handleCreatorSuccess} onCancel={() => setShowCreator(false)} />
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Edge Options</h1>
          <p className="text-gray-600">Manage edge banding options for furniture pieces</p>
        </div>
        <Button onClick={() => setShowCreator(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Edge Option
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-8">Loading edge options...</div>
      ) : edgeOptions.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-gray-500 mb-4">No edge options found</p>
            <Button onClick={() => setShowCreator(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create First Edge Option
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {edgeOptions.map((edge) => (
            <Card key={edge.id} className="relative">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{edge.name}</CardTitle>
                    <CardDescription>{edge.description || "No description"}</CardDescription>
                  </div>
                  <div className="flex items-center gap-1">
                    {edge.active ? (
                      <Badge variant="default">
                        <Eye className="h-3 w-3 mr-1" />
                        Active
                      </Badge>
                    ) : (
                      <Badge variant="secondary">
                        <EyeOff className="h-3 w-3 mr-1" />
                        Inactive
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Material:</span>
                      <p className="text-gray-600">{edge.material_type}</p>
                    </div>
                    <div>
                      <span className="font-medium">Color:</span>
                      <p className="text-gray-600">{edge.color}</p>
                    </div>
                    <div>
                      <span className="font-medium">Thickness:</span>
                      <p className="text-gray-600">{edge.thickness}mm</p>
                    </div>
                    <div>
                      <span className="font-medium">Price:</span>
                      <p className="text-gray-600">${edge.price_per_meter}/m</p>
                    </div>
                  </div>

                  {edge.finish && (
                    <div className="text-sm">
                      <span className="font-medium">Finish:</span>
                      <p className="text-gray-600">{edge.finish}</p>
                    </div>
                  )}

                  {edge.compatible_materials && edge.compatible_materials.length > 0 && (
                    <div>
                      <span className="font-medium text-sm">Compatible Materials:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {edge.compatible_materials.slice(0, 3).map((material) => (
                          <Badge key={material} variant="outline" className="text-xs">
                            {material}
                          </Badge>
                        ))}
                        {edge.compatible_materials.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{edge.compatible_materials.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  {edge.material_id && (
                    <div className="text-sm">
                      <span className="font-medium">Linked Material:</span>
                      <p className="text-gray-600 font-mono text-xs">{edge.material_id}</p>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <Button variant="outline" size="sm">
                      <Edit className="h-3 w-3" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDelete(edge.id!)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
