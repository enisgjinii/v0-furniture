"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { ArrowLeft, Save } from "lucide-react"
import Link from "next/link"
import { createFinishType } from "@/utils/finish-types-client-service"
import { uploadToStorage } from "@/utils/storage-service"
import { toast } from "@/components/ui/use-toast"
import { FileUploadWithProgress, type UploadProgress } from "@/components/ui/file-upload"

export default function CreateFinishTypePage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | undefined>()
  const [formData, setFormData] = useState({
    name: "",
    abbreviation: "",
    description: "",
    image_url: "",
    active: true,
  })
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      await createFinishType(formData)
      router.push("/admin/finish-types")
    } catch (error) {
      console.error("Error creating finish type:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleFileSelect = (file: File) => {
    setSelectedFile(file)
    // Create preview URL
    const previewUrl = URL.createObjectURL(file)
    setImagePreview(previewUrl)
  }

  const handleFileRemove = () => {
    setSelectedFile(null)
    setImagePreview(null)
    setUploadProgress(undefined)
    handleInputChange("image_url", "")
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    try {
      setIsUploadingImage(true)

      const filePath = `finish-types/${Date.now()}-${selectedFile.name}`
      const result = await uploadToStorage(selectedFile, "materials", filePath)

      if (result.success && result.url) {
        handleInputChange("image_url", result.url)
        toast({
          title: "Image uploaded",
          description: "Image uploaded successfully",
        })
      } else {
        throw new Error(result.error || "Upload failed")
      }
    } catch (error) {
      console.error("Error uploading image:", error)
      toast({
        title: "Upload failed",
        description: "Failed to upload image. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsUploadingImage(false)
      setUploadProgress(undefined)
    }
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/finish-types">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </Link>
        <h1 className="text-3xl font-bold">Create Finish Type</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Finish Type Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder="e.g., Raw Wood"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="abbreviation">Abbreviation *</Label>
                <Input
                  id="abbreviation"
                  value={formData.abbreviation}
                  onChange={(e) => handleInputChange("abbreviation", e.target.value)}
                  placeholder="e.g., RAW"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange("description", e.target.value)}
                placeholder="Describe this finish type..."
                rows={3}
              />
            </div>

            <div className="space-y-4">
              <Label>Image</Label>
              <Card className="max-w-md">
                <CardContent className="p-4">
                  <FileUploadWithProgress
                    onFileSelect={handleFileSelect}
                    onFileRemove={handleFileRemove}
                    accept="image/*"
                    maxSize={5 * 1024 * 1024} // 5MB
                    progress={uploadProgress}
                    isUploading={isUploadingImage}
                  >
                    Drop an image here or click to browse
                  </FileUploadWithProgress>
                </CardContent>
              </Card>

              {selectedFile && !isUploadingImage && !formData.image_url && (
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={handleFileRemove}>
                    Cancel
                  </Button>
                  <Button type="button" onClick={handleUpload}>
                    Upload Image
                  </Button>
                </div>
              )}

              {formData.image_url && (
                <div className="mt-4">
                  <p className="text-sm text-green-600 mb-2">✓ Image uploaded successfully</p>
                  <img
                    src={formData.image_url || "/placeholder.svg"}
                    alt="Uploaded preview"
                    className="w-full max-w-xs h-32 object-cover rounded-lg border"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="active"
                checked={formData.active}
                onCheckedChange={(checked) => handleInputChange("active", checked)}
              />
              <Label htmlFor="active">Active</Label>
            </div>

            <div className="flex gap-4">
              <Button type="submit" disabled={isLoading || isUploadingImage}>
                <Save className="w-4 h-4 mr-2" />
                {isLoading ? "Creating..." : "Create Finish Type"}
              </Button>
              <Link href="/admin/finish-types">
                <Button variant="outline" type="button">
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
