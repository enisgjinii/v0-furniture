"use client"

import { useState, useEffect } from "react"
import { cn } from "@/lib/utils"
import { getAllWoodMaterials } from "@/utils/wood-materials-service"

interface ColorOption {
  id: string
  name: string
  color: string
  materialId: string | null
}

interface ColorSelectorProps {
  selectedColor: string
  onColorChange: (colorId: string, materialId: string | null) => void
}

interface Material {
  id: string
  name: string
  texture_url: string | null
  images: string[] | null
  color_hex: string
}

export function ColorSelector({ selectedColor, onColorChange }: ColorSelectorProps) {
  const [colorOptions, setColorOptions] = useState<ColorOption[]>([
    { id: "white-marble", name: "White Marble", color: "#F5F5F5", materialId: null },
    { id: "walnut-classic", name: "Walnut Classic", color: "#5C4033", materialId: null },
    { id: "oak-natural", name: "Oak Natural", color: "#D4BE9C", materialId: null },
    { id: "concrete-grey", name: "Concrete Grey", color: "#808080", materialId: null },
  ])

  const [materials, setMaterials] = useState<Material[]>([])
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const loadMaterials = async () => {
      try {
        // Initialize loading states
        const initialLoadingStates: Record<string, boolean> = {}
        colorOptions.forEach((option) => {
          initialLoadingStates[option.id] = true
        })
        setLoadingStates(initialLoadingStates)

        const allMaterials = await getAllWoodMaterials()
        setMaterials(allMaterials)

        console.log("Loaded materials for color selector:")

        const updatedOptions = colorOptions.map((option) => {
          let materialId = null
          let matchedMaterial = null

          // Find matching material based on exact name
          if (option.id === "white-marble") {
            matchedMaterial = allMaterials.find((m) => m.name === "White Marble")
          } else if (option.id === "walnut-classic") {
            matchedMaterial = allMaterials.find((m) => m.name === "Walnut Classic")
          } else if (option.id === "oak-natural") {
            matchedMaterial = allMaterials.find((m) => m.name === "Oak Natural")
          } else if (option.id === "concrete-grey") {
            matchedMaterial = allMaterials.find((m) => m.name === "Concrete Grey")
          }

          materialId = matchedMaterial?.id || null

          if (matchedMaterial) {
            console.log(
              `- ${option.name}: materialId=${materialId}, texture=${matchedMaterial.texture_url}, images=${matchedMaterial.images}`,
            )

            setLoadingStates((prev) => ({
              ...prev,
              [option.id]: false,
            }))
          } else {
            console.log(`- ${option.name}: No matching material found`)
            setLoadingStates((prev) => ({
              ...prev,
              [option.id]: false,
            }))
          }

          return { ...option, materialId }
        })

        setColorOptions(updatedOptions)
      } catch (error) {
        console.error("Error loading material IDs:", error)
        // Set all loading states to false on error
        const errorLoadingStates: Record<string, boolean> = {}
        colorOptions.forEach((option) => {
          errorLoadingStates[option.id] = false
        })
        setLoadingStates(errorLoadingStates)
      }
    }

    loadMaterials()
  }, [])

  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {colorOptions.map((option) => {
        const material = materials.find((m) => m.id === option.materialId)
        const isLoading = loadingStates[option.id] || false

        return (
          <button
            key={option.id}
            className={cn(
              "w-10 h-10 rounded-md border-2 transition-all relative",
              selectedColor === option.id
                ? "border-primary ring-2 ring-primary/30"
                : "border-gray-200 hover:border-gray-300",
            )}
            style={{ backgroundColor: option.color }}
            onClick={() => {
              if (material) {
                console.log(`Selected ${material.name}:`)
                console.log(`- Texture URL: ${material.texture_url || "none"}`)
                console.log(`- Images: ${material.images || "none"}`)
              }
              onColorChange(option.id, option.materialId)
            }}
            title={option.name}
            aria-label={`Select ${option.name} color`}
            disabled={isLoading}
          >
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/10 rounded-md">
                <svg
                  className="animate-spin h-4 w-4 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
              </div>
            )}
          </button>
        )
      })}
    </div>
  )
}
