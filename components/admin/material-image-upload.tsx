"use client"

import { useState } from "react"
import { FileUploadWithProgress, type UploadProgress } from "@/components/ui/file-upload"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "@/components/ui/use-toast"
import { uploadToStorage } from "@/utils/storage-service"
import type { Material } from "@/types/database-types"

interface MaterialImageUploadProps {
  material: Material
  onUploadComplete: (imageUrl: string) => void
  onUploadError?: (error: string) => void
}

export function MaterialImageUpload({ material, onUploadComplete, onUploadError }: MaterialImageUploadProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState<UploadProgress | undefined>()

  const handleFileSelect = (file: File) => {
    setSelectedFile(file)
  }

  const handleFileRemove = () => {
    setSelectedFile(null)
    setProgress(undefined)
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    try {
      setIsUploading(true)

      const filePath = `materials/${material.id}/${Date.now()}-${selectedFile.name}`

      const result = await uploadToStorage({
        file: selectedFile,
        bucket: "materials",
        path: filePath,
        entityType: "material",
        entityId: material.id,
        onProgress: (loaded, total) => {
          setProgress({
            loaded,
            total,
            percentage: Math.round((loaded / total) * 100),
          })
        },
      })

      if (result.success && result.publicUrl) {
        onUploadComplete(result.publicUrl)
        toast({
          title: "Upload successful",
          description: "Material image uploaded successfully",
        })
        handleFileRemove()
      } else {
        throw new Error(result.error || "Upload failed")
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Upload failed"
      onUploadError?.(errorMessage)
      toast({
        title: "Upload failed",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsUploading(false)
      setProgress(undefined)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload Material Image</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <FileUploadWithProgress
          onFileSelect={handleFileSelect}
          onFileRemove={handleFileRemove}
          accept="image/*"
          maxSize={5 * 1024 * 1024} // 5MB
          progress={progress}
          isUploading={isUploading}
        >
          Drop an image here or click to browse
        </FileUploadWithProgress>

        {selectedFile && !isUploading && (
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={handleFileRemove}>
              Cancel
            </Button>
            <Button onClick={handleUpload}>Upload Image</Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
