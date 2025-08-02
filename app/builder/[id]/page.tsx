"use client"

import { useState, useEffect } from "react"
import HybridFurnitureBuilder from "@/components/hybrid-furniture-builder"
import { getConfigurationById, updateConfiguration } from "@/utils/config-service"
import type { FurnitureConfig } from "@/types/config-types"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"

interface Props {
  params: { id: string }
  searchParams: { [key: string]: string | string[] | undefined }
}

export default function EditBuilderPage({ params, searchParams }: Props) {
  const [config, setConfig] = useState<FurnitureConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()
  const router = useRouter()
  const { id } = params

  useEffect(() => {
    async function loadConfiguration() {
      try {
        const loadedConfig = await getConfigurationById(id)
        setConfig(loadedConfig)
      } catch (error) {
        console.error("Error loading configuration:", error)
        toast({
          title: "Error",
          description: "Failed to load the configuration. Please try again.",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    loadConfiguration()
  }, [id, toast])

  const handleSave = async (updatedConfig: FurnitureConfig) => {
    try {
      setSaving(true)

      const savedConfig = await updateConfiguration(id, updatedConfig)

      if (savedConfig) {
        toast({
          title: "Configuration Updated",
          description: "Your furniture configuration has been updated successfully.",
        })

        // Redirect to the configurations page
        router.push("/configurations")
      } else {
        throw new Error("Failed to update configuration")
      }
    } catch (error) {
      console.error("Error updating configuration:", error)
      toast({
        title: "Error",
        description: "There was an error updating your configuration. Please try again.",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!config) {
    return (
      <div className="container mx-auto py-8 text-center">
        <h1 className="text-3xl font-bold mb-6">Configuration Not Found</h1>
        <p className="mb-4">The configuration you're looking for doesn't exist or has been deleted.</p>
        <button onClick={() => router.push("/configurations")} className="text-blue-600 hover:underline">
          Return to Configurations
        </button>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Edit Furniture Configuration</h1>
      <HybridFurnitureBuilder initialTemplate={{ id: id }} onSave={handleSave} />
    </div>
  )
}
