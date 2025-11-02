import type * as THREE from "three"

export interface Hardware3DModel {
  id: string
  name: string
  model: THREE.Object3D
  boundingBox: THREE.Box3
  scale: number
}

class Hardware3DLoaderService {
  private modelCache = new Map<string, Hardware3DModel>()

  /**
   * Get cached model metadata
   */
  getCachedModel(hardwareId: string): Hardware3DModel | null {
    return this.modelCache.get(hardwareId) || null
  }

  /**
   * Cache model metadata (called after successful load)
   */
  cacheModel(hardwareId: string, model: Hardware3DModel): void {
    this.modelCache.set(hardwareId, model)
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.modelCache.clear()
  }

  /**
   * Remove specific model from cache
   */
  removeFromCache(hardwareId: string): void {
    this.modelCache.delete(hardwareId)
  }
}

export const hardware3DLoader = new Hardware3DLoaderService()
