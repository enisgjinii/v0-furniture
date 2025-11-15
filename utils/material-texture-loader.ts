"use client"

import { getWoodMaterialById, getWoodMaterialByMaterialId } from "./wood-materials-service"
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

const materialCache = new Map<string, MaterialTexture | null>()

// Hook to load material texture by ID
export function useMaterialTexture(materialId: string | undefined) {
  const [materialData, setMaterialData] = useState<MaterialTexture | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const trimmedId = materialId?.trim()

    if (!trimmedId) {
      console.log(`[v0] Invalid or empty material ID: ${materialId}`)
      setMaterialData(null)
      setLoading(false)
      return
    }

    if (/^#|^rgb/i.test(trimmedId) || ["premium-decor", "default", "standard", "material"].includes(trimmedId)) {
      materialCache.set(trimmedId, null)
      setMaterialData(null)
      setLoading(false)
      return
    }

    const cacheKey = trimmedId
    if (materialCache.has(cacheKey)) {
      setMaterialData(materialCache.get(cacheKey) || null)
      setLoading(false)
      return
    }

    let cancelled = false

    const loadMaterial = async () => {
      setLoading(true)
      try {
        console.log(`[v0] Loading material texture for key: ${trimmedId}`)

        let material = null

        if (isValidUUID(trimmedId)) {
          try {
            material = await getWoodMaterialById(trimmedId)
          } catch (error) {
            console.error(`[v0] Error fetching material by ID ${trimmedId}:`, error)
          }
        }

        if (!material) {
          try {
            material = await getWoodMaterialByMaterialId(trimmedId)
          } catch (error) {
            console.error(`[v0] Error fetching material by material_id ${trimmedId}:`, error)
          }
        }

        if (!material && trimmedId.toLowerCase() !== trimmedId) {
          try {
            material = await getWoodMaterialByMaterialId(trimmedId.toLowerCase())
          } catch (error) {
            console.error(`[v0] Error fetching material by lowercase material_id ${trimmedId.toLowerCase()}:`, error)
          }
        }

        if (material) {
          const materialInfo: MaterialTexture = {
            id: material.id,
            name: material.name,
            textureUrl: material.texture_url || undefined,
            thumbnailUrl: material.thumbnail_url || undefined,
            color: (material as any)?.color_hex || (material as any)?.color || "#D2B48C",
          }
          if (!cancelled) {
            setMaterialData(materialInfo)
            console.log(`[v0] Material texture loaded:`, material.name, material.texture_url || material.thumbnail_url)
          }
          materialCache.set(cacheKey, materialInfo)
          materialCache.set(material.id, materialInfo)
          if ((material as any)?.material_id) {
            materialCache.set((material as any).material_id, materialInfo)
          }
        } else {
          console.log(`[v0] Material not found for key: ${trimmedId}`)
          materialCache.set(cacheKey, null)
          if (!cancelled) {
            setMaterialData(null)
          }
        }
      } catch (error) {
        console.error(`[v0] Error loading material texture for ${trimmedId}:`, error)
        materialCache.set(cacheKey, null)
        if (!cancelled) {
          setMaterialData(null)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadMaterial()

    return () => {
      cancelled = true
    }
  }, [materialId])

  return { materialData, loading }
}
