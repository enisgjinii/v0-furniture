"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { ArrowLeft, Save, X } from "lucide-react"
import Link from "next/link"
import { getFinishTypeById, updateFinishType } from "@/utils/finish-types-client-service"
import { uploadToStorage } from "@/utils/storage-service"
import { toast } from "@/components/ui/use-toast"
import { FileUploadWithProgress } from "@/components/ui/file-upload"

export default function EditFinishTypePage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    abbreviation: "",
    description: "",
    image_url: "",
    active: true,
  })
  const [imagePreview, setImagePreview] = useState<string | null>(null)

  useEffect(() => {
    const loadFinishType = async () => {
      try {
        const finishType = await getFinishTypeById(params.id)
        if (finishType) {
          setFormData({
            name: finishType.name,
            abbreviation: finishType.abbreviation,
            description: finishType.description || "",
            image_url: finishType.image_url || "",
            active: finishType.active,
          })
          if (finishType.image_url) {
            setImagePreview(finishType.image_url)
          }
        }
      } catch (error) {
        console.error("Error loading finish type:", error)
        toast({
          title: "Error",
          description: "Failed to load finish type data",
          variant: "destructive",
        })
      } finally {
        setIsLoadingData(false)
      }
    }

    loadFinishType()
  }, [params.id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      await updateFinishType(params.id, formData)
      toast({
        title: "Success",
        description: "Finish type updated successfully",
      })
      router.push("/admin/finish-types")
    } catch (error) {
      console.error("Error updating finish type:", error)
      toast({
        title: "Error",
        description: "Failed to update finish type",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleFileUpload = async (file: File) => {
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "File size must be less than 5MB",
          variant: "destructive",
        })
        return
      }

      if (!file.type.startsWith("image/")) {
        toast({
          title: "Invalid file type",
          description: "Please select an image file",
          variant: "destructive",
        })
        return
      }

      try {
        setIsUploadingImage(true)

        const filePath = `finish-types/${params.id}/${Date.now()}-${file.name}`
        const result = await uploadToStorage(file, "materials", filePath)

        if (result.success && result.url) {
          setImagePreview(result.url)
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
      }
    }
  }

  const removeImage = () => {
    setImagePreview(null)
    handleInputChange("image_url", "")
  }

  if (isLoadingData) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center py-12">
          <div className="text-lg">Loading finish type...</div>
        </div>
      </div>
    )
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
        <h1 className="text-3xl font-bold">Edit Finish Type</h1>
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

            <div className="space-y-2">
              <Label>Image</Label>
              {!imagePreview ? (
                <Card className="max-w-md">
                  <CardContent className="p-4">
                    <FileUploadWithProgress
                      onFileSelect={handleFileUpload}
                      accept="image/*"
                      maxSize={5 * 1024 * 1024}
                      disabled={isUploadingImage}
                    />
                  </CardContent>
                </Card>
              ) : (
                <div className="relative">
                  <img
                    src={imagePreview || "/placeholder.svg"}
                    alt="Preview"
                    className="w-full max-w-xs h-32 object-cover rounded-lg border"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={removeImage}
                    disabled={isUploadingImage}
                  >
                    <X className="w-4 h-4" />
                  </Button>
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
                {isLoading ? "Updating..." : "Update Finish Type"}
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
