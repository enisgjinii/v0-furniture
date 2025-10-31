import { uploadFile, deleteFile, getPublicUrl, type UploadResult } from "./storage-service"

/**
 * Upload material image
 */
export async function uploadMaterialImage(file: File, materialId?: string): Promise<UploadResult> {
  const fileName = materialId ? `material_${materialId}_${Date.now()}.${file.name.split(".").pop()}` : undefined
  return uploadFile(file, "materials", fileName)
}

/**
 * Upload hardware component image
 */
export async function uploadHardwareImage(file: File, hardwareId?: string): Promise<UploadResult> {
  const fileName = hardwareId ? `hardware_${hardwareId}_${Date.now()}.${file.name.split(".").pop()}` : undefined
  return uploadFile(file, "hardware", fileName)
}

/**
 * Upload gallery image
 */
export async function uploadGalleryImage(file: File, projectId?: string): Promise<UploadResult> {
  const fileName = projectId ? `project_${projectId}_${Date.now()}.${file.name.split(".").pop()}` : undefined
  return uploadFile(file, "gallery", fileName)
}

/**
 * Delete material image
 */
export async function deleteMaterialImage(path: string) {
  return deleteFile("materials", path)
}

/**
 * Delete hardware image
 */
export async function deleteHardwareImage(path: string) {
  return deleteFile("hardware", path)
}

/**
 * Delete gallery image
 */
export async function deleteGalleryImage(path: string) {
  return deleteFile("gallery", path)
}

/**
 * Get material image URL
 */
export function getMaterialImageUrl(path: string): string {
  return getPublicUrl("materials", path)
}

/**
 * Get hardware image URL
 */
export function getHardwareImageUrl(path: string): string {
  return getPublicUrl("hardware", path)
}

/**
 * Get gallery image URL
 */
export function getGalleryImageUrl(path: string): string {
  return getPublicUrl("gallery", path)
}

/**
 * Validate image file
 */
export function validateImageFile(file: File): { valid: boolean; error?: string } {
  // Check if it's an image
  if (!file.type.startsWith("image/")) {
    return { valid: false, error: "File must be an image" }
  }

  // Check file size (max 20MB)
  const maxSize = 20 * 1024 * 1024
  if (file.size > maxSize) {
    return { valid: false, error: "Image must be smaller than 20MB" }
  }

  // Check image dimensions (optional - would need to load image)
  return { valid: true }
}

/**
 * Resize image before upload (client-side)
 */
export function resizeImage(file: File, maxWidth = 1920, maxHeight = 1080, quality = 0.8): Promise<File> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")
    const img = new Image()

    img.onload = () => {
      // Calculate new dimensions
      let { width, height } = img

      if (width > maxWidth) {
        height = (height * maxWidth) / width
        width = maxWidth
      }

      if (height > maxHeight) {
        width = (width * maxHeight) / height
        height = maxHeight
      }

      // Set canvas size
      canvas.width = width
      canvas.height = height

      // Draw resized image
      ctx?.drawImage(img, 0, 0, width, height)

      // Convert to blob
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const resizedFile = new File([blob], file.name, {
              type: file.type,
              lastModified: Date.now(),
            })
            resolve(resizedFile)
          } else {
            reject(new Error("Failed to resize image"))
          }
        },
        file.type,
        quality,
      )
    }

    img.onerror = () => reject(new Error("Failed to load image"))
    img.src = URL.createObjectURL(file)
  })
}
