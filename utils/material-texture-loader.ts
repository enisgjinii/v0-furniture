"use client"

import { getWoodMaterialById } from "./wood-materials-service"
import { useState, useEffect } from "react"

export interface MaterialTexture {
  id: string
  name: string
  textureUrl?: string
  thumbnailUrl?: string
  color: string
}

function isValidUUID(str: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(str)
}

// Hook to load material texture by ID
export function useMaterialTexture(materialId: string | undefined) {
  const [materialData, setMaterialData] = useState<MaterialTexture | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!materialId || materialId.trim() === "" || !isValidUUID(materialId)) {
      console.log(`[v0] Invalid or empty material ID: ${materialId}`)
      setMaterialData(null)
      return
    }

    const loadMaterial = async () => {
      setLoading(true)
      try {
        console.log(`[v0] Loading material texture for ID: ${materialId}`)
        const material = await getWoodMaterialById(materialId)

        if (material) {
          const materialData = {
            id: material.id,
            name: material.name,
            textureUrl: material.texture_url,
            thumbnailUrl: material.thumbnail_url,
            color: "#D2B48C", // Default wood color as fallback
          }
          setMaterialData(materialData)
          console.log(`[v0] Material texture loaded:`, material.name, material.texture_url, materialData)
        } else {
          console.log(`[v0] Material not found for ID: ${materialId}`)
          setMaterialData(null)
        }
      } catch (error) {
        console.error(`[v0] Error loading material texture:`, error)
        setMaterialData(null)
      } finally {
        setLoading(false)
      }
    }

    loadMaterial()
  }, [materialId])

  return { materialData, loading }
}
