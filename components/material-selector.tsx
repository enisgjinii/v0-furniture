"use client"

import { useState, useEffect } from "react"
import { Loader2 } from "lucide-react"
import { getAllWoodMaterials } from "@/utils/wood-materials-service"

interface Material {
  id: string
  name: string
  wood_type: string
  category: string
  texture_url: string | null
  images: string[] | null
  color_hex: string
}

interface MaterialSelectorProps {
  onSelectMaterial: (material: Material) => void
  selectedMaterialId: string | null
}

export function MaterialSelector({ onSelectMaterial, selectedMaterialId }: MaterialSelectorProps) {
  const [materials, setMaterials] = useState<Material[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadMaterials() {
      try {
        setIsLoading(true)
        setError(null)
        console.log("MaterialSelector: Loading all materials")

        const allMaterials = await getAllWoodMaterials()
        console.log(`MaterialSelector: Loaded ${allMaterials.length} materials`)

        if (allMaterials.length === 0) {
          console.warn("No materials found in the database")
          setMaterials([])
          return
        }

        // Filter to get just 4 materials (preferably one from each main category)
        const mainMaterials: Material[] = []

        // Try to get one material from each of these categories if available
        const desiredCategories = ["wood", "marble", "solid", "metal"]

        // First, try to get one from each category
        desiredCategories.forEach((category) => {
          const materialFromCategory = allMaterials.find((m) => m.category === category || m.wood_type === category)
          if (materialFromCategory && mainMaterials.length < 4) {
            mainMaterials.push(materialFromCategory)
          }
        })

        // If we don't have 4 yet, add more from any category
        if (mainMaterials.length < 4) {
          allMaterials.forEach((material) => {
            if (mainMaterials.length < 4 && !mainMaterials.includes(material)) {
              mainMaterials.push(material)
            }
          })
        }

        // If we still don't have enough, just use what we have
        setMaterials(mainMaterials.length > 0 ? mainMaterials : allMaterials.slice(0, 4))
      } catch (err) {
        console.error("Error loading materials:", err)
        setError("Failed to load materials. Please try again.")
      } finally {
        setIsLoading(false)
      }
    }

    loadMaterials()
  }, [])

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-4">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-sm">Loading materials...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-2 text-center text-red-500 text-sm">
        <p>{error}</p>
      </div>
    )
  }

  if (materials.length === 0) {
    return <div className="p-2 text-center text-muted-foreground text-sm">No materials found.</div>
  }

  return (
    <div className="grid grid-cols-2 gap-4">
      {materials.map((material) => (
        <MaterialSquare
          key={material.id}
          material={material}
          isSelected={material.id === selectedMaterialId}
          onSelect={() => onSelectMaterial(material)}
        />
      ))}
    </div>
  )
}

interface MaterialSquareProps {
  material: Material
  isSelected: boolean
  onSelect: () => void
}

function MaterialSquare({ material, isSelected, onSelect }: MaterialSquareProps) {
  const [imageError, setImageError] = useState(false)

  const imageUrl = material.images && material.images.length > 0 ? material.images[0] : material.texture_url

  return (
    <div
      className={`cursor-pointer transition-all overflow-hidden rounded-md border ${
        isSelected ? "ring-2 ring-primary border-primary" : "hover:border-gray-400"
      }`}
      onClick={onSelect}
    >
      <div className="aspect-square relative">
        {imageUrl && !imageError ? (
          <img
            src={imageUrl || "/placeholder.svg?height=200&width=200&text=Material"}
            alt={material.name}
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center"
            style={{ backgroundColor: material.color_hex }}
          />
        )}
        <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-2 text-white text-center text-sm">
          {material.name}
        </div>
      </div>
    </div>
  )
}
