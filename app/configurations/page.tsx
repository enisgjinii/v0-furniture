"use client"

import { useState, useEffect } from "react"
import { getConfigurations, deleteConfiguration } from "@/utils/config-service"
import type { FurnitureConfig } from "@/types/config-types"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { Loader2, Trash2 } from "lucide-react"
import { SaveConfigurationModal } from "@/components/save-configuration-modal"

export default function ConfigurationsPage() {
  const [configurations, setConfigurations] = useState<FurnitureConfig[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadConfigurations() {
      try {
        const configs = await getConfigurations()
        setConfigurations(configs)
      } catch (error) {
        console.error("Error loading configurations:", error)
      } finally {
        setLoading(false)
      }
    }

    loadConfigurations()
  }, [])

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this configuration?")) {
      try {
        const success = await deleteConfiguration(id)
        if (success) {
          setConfigurations(configurations.filter((config) => config.id !== id))
        }
      } catch (error) {
        console.error("Error deleting configuration:", error)
      }
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">My Furniture Configurations</h1>
        <Link href="/builder">
          <Button>Create New</Button>
        </Link>
      </div>
      <SaveConfigurationModal />
      {configurations.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-xl text-gray-500 mb-4">You don't have any saved configurations yet.</p>
          <Link href="/builder">
            <Button>Create Your First Configuration</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {configurations.map((config) => (
            <Card key={config.id} className="overflow-hidden">
              <CardHeader>
                <CardTitle>{config.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="aspect-video bg-gray-100 rounded-md mb-4 flex items-center justify-center">
                  <div className="text-gray-400">Preview</div>
                </div>
                <div className="space-y-2 text-sm">
                  <p>
                    <span className="font-medium">Dimensions:</span> {config.width}mm × {config.height}mm ×{" "}
                    {config.depth}mm
                  </p>
                  <p>
                    <span className="font-medium">Material:</span> {config.material}
                  </p>
                  <p>
                    <span className="font-medium">Finish:</span> {config.finish}
                  </p>
                  <p>
                    <span className="font-medium">Features:</span> {config.hasDoors ? "Doors, " : ""}
                    {config.hasBackPanel ? "Back Panel, " : ""}
                    {config.shelfCount} Shelves
                  </p>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Link href={`/builder/${config.id}`}>
                  <Button variant="outline">Edit</Button>
                </Link>
                <Button variant="destructive" size="icon" onClick={() => handleDelete(config.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
