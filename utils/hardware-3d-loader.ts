import * as THREE from "three"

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
   * Load a 3D model from URL based on file extension
   */
  async loadModel(url: string, hardwareId: string, name: string): Promise<Hardware3DModel | null> {
    // Check cache first
    if (this.modelCache.has(hardwareId)) {
      return this.modelCache.get(hardwareId)!
    }

    try {
      const fileExtension = this.getFileExtension(url)
      let model: THREE.Object3D

      switch (fileExtension) {
        case "glb":
        case "gltf":
          model = await this.loadGLTF(url)
          break
        case "obj":
          model = await this.loadOBJ(url)
          break
        case "stl":
          model = await this.loadSTL(url)
          break
        case "fbx":
          model = await this.loadFBX(url)
          break
        default:
          throw new Error(`Unsupported file format: ${fileExtension}`)
      }

      // Calculate bounding box and optimal scale
      const boundingBox = new THREE.Box3().setFromObject(model)
      const size = boundingBox.getSize(new THREE.Vector3())
      const maxDimension = Math.max(size.x, size.y, size.z)

      // Scale to reasonable size (max 10cm for hardware components)
      const targetSize = 0.1 // 10cm in meters
      const scale = maxDimension > targetSize ? targetSize / maxDimension : 1

      const hardware3DModel: Hardware3DModel = {
        id: hardwareId,
        name,
        model: model.clone(),
        boundingBox,
        scale,
      }

      // Cache the model
      this.modelCache.set(hardwareId, hardware3DModel)

      return hardware3DModel
    } catch (error) {
      console.error(`Failed to load 3D model for hardware ${hardwareId}:`, error)
      return null
    }
  }

  private getFileExtension(url: string): string {
    return url.split(".").pop()?.toLowerCase() || ""
  }

  private async loadGLTF(url: string): Promise<THREE.Object3D> {
    const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader")
    const loader = new GLTFLoader()
    return new Promise((resolve, reject) => {
      loader.load(url, (gltf) => resolve(gltf.scene), undefined, reject)
    })
  }

  private async loadOBJ(url: string): Promise<THREE.Object3D> {
    const { OBJLoader } = await import("three/examples/jsm/loaders/OBJLoader")
    const loader = new OBJLoader()
    return new Promise((resolve, reject) => {
      loader.load(url, resolve, undefined, reject)
    })
  }

  private async loadSTL(url: string): Promise<THREE.Object3D> {
    const { STLLoader } = await import("three/examples/jsm/loaders/STLLoader")
    const loader = new STLLoader()
    return new Promise((resolve, reject) => {
      loader.load(
        url,
        (geometry) => {
          const material = new THREE.MeshStandardMaterial({ color: 0x888888 })
          const mesh = new THREE.Mesh(geometry, material)
          resolve(mesh)
        },
        undefined,
        reject,
      )
    })
  }

  private async loadFBX(url: string): Promise<THREE.Object3D> {
    const { FBXLoader } = await import("three/examples/jsm/loaders/FBXLoader")
    const loader = new FBXLoader()
    return new Promise((resolve, reject) => {
      loader.load(url, resolve, undefined, reject)
    })
  }

  /**
   * Get cached model
   */
  getCachedModel(hardwareId: string): Hardware3DModel | null {
    return this.modelCache.get(hardwareId) || null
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
