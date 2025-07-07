"use client"

import { useState } from "react"
import { FileUploadWithProgress, type UploadProgress } from "@/components/ui/file-upload"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/use-toast"
import { uploadToStorage } from "@/utils/storage-service"
import type { HardwareComponent } from "@/types/database-types"

interface HardwareModelUploadProps {
  hardware: HardwareComponent
  onUploadComplete: (url: string, type: "image" | "model") => void
  onUploadError?: (error: string) => void
}

export function HardwareModelUpload({ hardware, onUploadComplete, onUploadError }: HardwareModelUploadProps) {
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null)
  const [selectedModelFile, setSelectedModelFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState<UploadProgress | undefined>()
  const [activeTab, setActiveTab] = useState<"image" | "model">("image")

  const handleImageFileSelect = (file: File) => {
    setSelectedImageFile(file)
  }

  const handleModelFileSelect = (file: File) => {
    setSelectedModelFile(file)
  }

  const handleImageFileRemove = () => {
    setSelectedImageFile(null)
    setProgress(undefined)
  }

  const handleModelFileRemove = () => {
    setSelectedModelFile(null)
    setProgress(undefined)
  }

  const handleUpload = async (type: "image" | "model") => {
    const file = type === "image" ? selectedImageFile : selectedModelFile
    if (!file) return

    try {
      setIsUploading(true)

      const filePath = `hardware/${hardware.id}/${type}s/${Date.now()}-${file.name}`

      const result = await uploadToStorage({
        file,
        bucket: "hardware",
        path: filePath,
        entityType: "hardware",
        entityId: hardware.id,
        onProgress: (loaded, total) => {
          setProgress({
            loaded,
            total,
            percentage: Math.round((loaded / total) * 100),
          })
        },
      })

      if (result.success && result.publicUrl) {
        onUploadComplete(result.publicUrl, type)
        toast({
          title: "Upload successful",
          description: `Hardware ${type} uploaded successfully`,
        })

        if (type === "image") {
          handleImageFileRemove()
        } else {
          handleModelFileRemove()
        }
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
        <CardTitle>Upload Hardware Files</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "image" | "model")}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="image">Image</TabsTrigger>
            <TabsTrigger value="model">3D Model</TabsTrigger>
          </TabsList>

          <TabsContent value="image" className="space-y-4">
            <FileUploadWithProgress
              onFileSelect={handleImageFileSelect}
              onFileRemove={handleImageFileRemove}
              accept="image/*"
              maxSize={5 * 1024 * 1024} // 5MB
              progress={progress}
              isUploading={isUploading}
            >
              Drop an image here or click to browse
            </FileUploadWithProgress>

            {selectedImageFile && !isUploading && (
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={handleImageFileRemove}>
                  Cancel
                </Button>
                <Button onClick={() => handleUpload("image")}>Upload Image</Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="model" className="space-y-4">
            <FileUploadWithProgress
              onFileSelect={handleModelFileSelect}
              onFileRemove={handleModelFileRemove}
              accept=".glb,.gltf,.obj,.stl"
              maxSize={50 * 1024 * 1024} // 50MB for 3D models
              progress={progress}
              isUploading={isUploading}
            >
              Drop a 3D model here or click to browse
            </FileUploadWithProgress>

            {selectedModelFile && !isUploading && (
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={handleModelFileRemove}>
                  Cancel
                </Button>
                <Button onClick={() => handleUpload("model")}>Upload 3D Model</Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
