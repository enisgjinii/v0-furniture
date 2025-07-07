"use client"

import { useState } from "react"
import { MaterialImageUpload } from "@/components/admin/material-image-upload"
import { HardwareModelUpload } from "@/components/admin/hardware-model-upload"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { materialService, hardwareService } from "@/utils/database-service"
import { toast } from "sonner"

export default function TestUploadPage() {
  const [materials, setMaterials] = useState<any[]>([])
  const [hardware, setHardware] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  const loadMaterials = async () => {
    setLoading(true)
    try {
      const data = await materialService.getAll()
      setMaterials(data)
      toast.success(`Loaded ${data.length} materials`)
    } catch (error) {
      console.error("Error loading materials:", error)
      toast.error("Failed to load materials")
    } finally {
      setLoading(false)
    }
  }

  const loadHardware = async () => {
    setLoading(true)
    try {
      const data = await hardwareService.getAll()
      setHardware(data)
      toast.success(`Loaded ${data.length} hardware components`)
    } catch (error) {
      console.error("Error loading hardware:", error)
      toast.error("Failed to load hardware")
    } finally {
      setLoading(false)
    }
  }

  const handleMaterialComplete = (materialId: string) => {
    toast.success(`Material created with ID: ${materialId}`)
    loadMaterials()
  }

  const handleHardwareComplete = (hardwareId: string) => {
    toast.success(`Hardware created with ID: ${hardwareId}`)
    loadHardware()
  }

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold">Test File Upload System</h1>
        <p className="text-gray-600 mt-2">Test uploading materials and hardware with file attachments</p>
      </div>

      <Tabs defaultValue="materials" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="materials">Materials</TabsTrigger>
          <TabsTrigger value="hardware">Hardware</TabsTrigger>
        </TabsList>

        <TabsContent value="materials" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Upload Material</CardTitle>
            </CardHeader>
            <CardContent>
              <MaterialImageUpload onComplete={handleMaterialComplete} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Existing Materials ({materials.length})</CardTitle>
              <Button onClick={loadMaterials} disabled={loading}>
                {loading ? "Loading..." : "Refresh"}
              </Button>
            </CardHeader>
            <CardContent>
              {materials.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No materials found. Upload one above!</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {materials.map((material) => (
                    <div key={material.id} className="border rounded-lg p-4">
                      <h3 className="font-semibold">{material.name}</h3>
                      <p className="text-sm text-gray-600">{material.material_category}</p>
                      {material.image_url && (
                        <img
                          src={material.image_url || "/placeholder.svg"}
                          alt={material.name}
                          className="w-full h-32 object-cover rounded mt-2"
                        />
                      )}
                      <p className="text-xs text-gray-400 mt-2">
                        Created: {new Date(material.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="hardware" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Upload Hardware</CardTitle>
            </CardHeader>
            <CardContent>
              <HardwareModelUpload onComplete={handleHardwareComplete} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Existing Hardware ({hardware.length})</CardTitle>
              <Button onClick={loadHardware} disabled={loading}>
                {loading ? "Loading..." : "Refresh"}
              </Button>
            </CardHeader>
            <CardContent>
              {hardware.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No hardware found. Upload one above!</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {hardware.map((item) => (
                    <div key={item.id} className="border rounded-lg p-4">
                      <h3 className="font-semibold">{item.name}</h3>
                      <p className="text-sm text-gray-600">
                        {item.brand} - {item.hardware_category}
                      </p>
                      {item.image_url && (
                        <img
                          src={item.image_url || "/placeholder.svg"}
                          alt={item.name}
                          className="w-full h-32 object-cover rounded mt-2"
                        />
                      )}
                      {item.model_url && <p className="text-xs text-green-600 mt-1">✓ 3D Model Available</p>}
                      <p className="text-xs text-gray-400 mt-2">
                        Created: {new Date(item.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
