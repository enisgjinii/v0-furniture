"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Upload, File, ImageIcon, AlertTriangle, CheckCircle } from "lucide-react"
import { uploadHardwareComponentImage, uploadHardwareComponentModel } from "@/utils/hardware-components-service"

interface HardwareComponent {
  id: string
  name: string
  description?: string
  hardware_category: string
  manufacturer?: string
  model_number?: string
  image_url?: string
  model_3d_url?: string
  datasheet_url?: string
}

interface HardwareModelUploadProps {
  hardware: HardwareComponent
  onUploadComplete: (url: string, type: "image" | "model" | "datasheet") => void
  onUploadError: (error: string) => void
}

interface UploadProgress {
  progress: number
  status: "idle" | "uploading" | "success" | "error"
  message?: string
}

const SUPPORTED_MODEL_FORMATS = [".glb", ".gltf", ".obj", ".stl", ".fbx"]
const SUPPORTED_IMAGE_FORMATS = [".jpg", ".jpeg", ".png", ".webp"]
const SUPPORTED_DOCUMENT_FORMATS = [".pdf", ".doc", ".docx"]

const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB
const MAX_IMAGE_SIZE = 10 * 1024 * 1024 // 10MB
const MAX_DOCUMENT_SIZE = 20 * 1024 * 1024 // 20MB

export function HardwareModelUpload({ hardware, onUploadComplete, onUploadError }: HardwareModelUploadProps) {
  const [modelUpload, setModelUpload] = useState<UploadProgress>({ progress: 0, status: "idle" })
  const [imageUpload, setImageUpload] = useState<UploadProgress>({ progress: 0, status: "idle" })
  const [datasheetUpload, setDatasheetUpload] = useState<UploadProgress>({ progress: 0, status: "idle" })

  const validateFile = (file: File, type: "model" | "image" | "datasheet"): string | null => {
    let supportedFormats: string[]
    let maxSize: number

    switch (type) {
      case "model":
        supportedFormats = SUPPORTED_MODEL_FORMATS
        maxSize = MAX_FILE_SIZE
        break
      case "image":
        supportedFormats = SUPPORTED_IMAGE_FORMATS
        maxSize = MAX_IMAGE_SIZE
        break
      case "datasheet":
        supportedFormats = SUPPORTED_DOCUMENT_FORMATS
        maxSize = MAX_DOCUMENT_SIZE
        break
    }

    const fileExtension = "." + file.name.split(".").pop()?.toLowerCase()
    if (!supportedFormats.includes(fileExtension)) {
      return `Unsupported file format. Supported formats: ${supportedFormats.join(", ")}`
    }

    if (file.size > maxSize) {
      return `File too large. Maximum size: ${Math.round(maxSize / (1024 * 1024))}MB`
    }

    return null
  }

  const uploadFile = async (file: File, type: "model" | "image" | "datasheet") => {
    const validation = validateFile(file, type)
    if (validation) {
      onUploadError(validation)
      return
    }

    const setUploadState = type === "model" ? setModelUpload : type === "image" ? setImageUpload : setDatasheetUpload

    try {
      setUploadState({ progress: 0, status: "uploading", message: `Uploading ${file.name}...` })

      let url: string | null = null

      // Upload to appropriate Supabase storage bucket
      if (type === "image") {
        // Upload to hardware-images bucket
        setUploadState({ progress: 50, status: "uploading", message: `Uploading to hardware-images bucket...` })
        url = await uploadHardwareComponentImage(hardware.id, file)
      } else if (type === "model") {
        // Upload to hardware-models bucket
        setUploadState({ progress: 50, status: "uploading", message: `Uploading to hardware-models bucket...` })
        url = await uploadHardwareComponentModel(hardware.id, file)
      } else if (type === "datasheet") {
        // For datasheets, we can use the hardware-images bucket with a subfolder
        // or create a dedicated bucket. Using hardware-images for now.
        setUploadState({ progress: 50, status: "uploading", message: `Uploading datasheet...` })
        // Datasheets not yet implemented in the service, show error
        throw new Error("Datasheet upload not yet implemented")
      }

      if (!url) {
        throw new Error(`Failed to upload ${type}. Please check storage bucket permissions.`)
      }

      setUploadState({
        progress: 100,
        status: "success",
        message: "Upload completed successfully!",
      })

      onUploadComplete(url, type)

      // Reset after 3 seconds
      setTimeout(() => {
        setUploadState({ progress: 0, status: "idle" })
      }, 3000)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Upload failed"
      setUploadState({
        progress: 0,
        status: "error",
        message: errorMessage,
      })
      onUploadError(errorMessage)

      // Reset after 5 seconds
      setTimeout(() => {
        setUploadState({ progress: 0, status: "idle" })
      }, 5000)
    }
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>, type: "model" | "image" | "datasheet") => {
    const file = event.target.files?.[0]
    if (file) {
      uploadFile(file, type)
    }
  }

  const getStatusIcon = (status: UploadProgress["status"]) => {
    switch (status) {
      case "uploading":
        return <Upload className="h-4 w-4 animate-pulse" />
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "error":
        return <AlertTriangle className="h-4 w-4 text-red-500" />
      default:
        return null
    }
  }

  const getStatusColor = (status: UploadProgress["status"]) => {
    switch (status) {
      case "uploading":
        return "bg-blue-500"
      case "success":
        return "bg-green-500"
      case "error":
        return "bg-red-500"
      default:
        return "bg-gray-200"
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Upload className="h-5 w-5" />
          <span>Upload Files for {hardware.name}</span>
        </CardTitle>
        <CardDescription>Upload 3D models, images, and documentation for this hardware component</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="model" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="model" className="flex items-center space-x-2">
              <File className="h-4 w-4" />
              <span>3D Model</span>
            </TabsTrigger>
            <TabsTrigger value="image" className="flex items-center space-x-2">
              <ImageIcon className="h-4 w-4" />
              <span>Images</span>
            </TabsTrigger>
            <TabsTrigger value="datasheet" className="flex items-center space-x-2">
              <File className="h-4 w-4" />
              <span>Datasheet</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="model" className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="model-upload">3D Model File</Label>
                <div className="mt-2">
                  <Input
                    id="model-upload"
                    type="file"
                    accept={SUPPORTED_MODEL_FORMATS.join(",")}
                    onChange={(e) => handleFileSelect(e, "model")}
                    disabled={modelUpload.status === "uploading"}
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Supported formats: {SUPPORTED_MODEL_FORMATS.join(", ")} (Max: 50MB)
                  </p>
                </div>
              </div>

              {modelUpload.status !== "idle" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(modelUpload.status)}
                      <span className="text-sm">{modelUpload.message}</span>
                    </div>
                    {modelUpload.status === "uploading" && (
                      <span className="text-sm text-gray-500">{modelUpload.progress}%</span>
                    )}
                  </div>
                  {modelUpload.status === "uploading" && (
                    <Progress value={modelUpload.progress} className={`h-2 ${getStatusColor(modelUpload.status)}`} />
                  )}
                </div>
              )}

              {hardware.model_3d_url && (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    <div className="flex items-center justify-between">
                      <span>Current 3D model: {hardware.model_3d_url.split("/").pop()}</span>
                      <Badge variant="secondary">Active</Badge>
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </TabsContent>

          <TabsContent value="image" className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="image-upload">Product Image</Label>
                <div className="mt-2">
                  <Input
                    id="image-upload"
                    type="file"
                    accept={SUPPORTED_IMAGE_FORMATS.join(",")}
                    onChange={(e) => handleFileSelect(e, "image")}
                    disabled={imageUpload.status === "uploading"}
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Supported formats: {SUPPORTED_IMAGE_FORMATS.join(", ")} (Max: 10MB)
                  </p>
                </div>
              </div>

              {imageUpload.status !== "idle" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(imageUpload.status)}
                      <span className="text-sm">{imageUpload.message}</span>
                    </div>
                    {imageUpload.status === "uploading" && (
                      <span className="text-sm text-gray-500">{imageUpload.progress}%</span>
                    )}
                  </div>
                  {imageUpload.status === "uploading" && (
                    <Progress value={imageUpload.progress} className={`h-2 ${getStatusColor(imageUpload.status)}`} />
                  )}
                </div>
              )}

              {hardware.image_url && (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    <div className="flex items-center justify-between">
                      <span>Current image: {hardware.image_url.split("/").pop()}</span>
                      <Badge variant="secondary">Active</Badge>
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </TabsContent>

          <TabsContent value="datasheet" className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="datasheet-upload">Technical Datasheet</Label>
                <div className="mt-2">
                  <Input
                    id="datasheet-upload"
                    type="file"
                    accept={SUPPORTED_DOCUMENT_FORMATS.join(",")}
                    onChange={(e) => handleFileSelect(e, "datasheet")}
                    disabled={datasheetUpload.status === "uploading"}
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Supported formats: {SUPPORTED_DOCUMENT_FORMATS.join(", ")} (Max: 20MB)
                  </p>
                </div>
              </div>

              {datasheetUpload.status !== "idle" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(datasheetUpload.status)}
                      <span className="text-sm">{datasheetUpload.message}</span>
                    </div>
                    {datasheetUpload.status === "uploading" && (
                      <span className="text-sm text-gray-500">{datasheetUpload.progress}%</span>
                    )}
                  </div>
                  {datasheetUpload.status === "uploading" && (
                    <Progress
                      value={datasheetUpload.progress}
                      className={`h-2 ${getStatusColor(datasheetUpload.status)}`}
                    />
                  )}
                </div>
              )}

              {hardware.datasheet_url && (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    <div className="flex items-center justify-between">
                      <span>Current datasheet: {hardware.datasheet_url.split("/").pop()}</span>
                      <Badge variant="secondary">Active</Badge>
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </TabsContent>
        </Tabs>

        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h4 className="font-medium mb-2">Upload Guidelines</h4>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• 3D models should be optimized for web viewing (low poly count recommended)</li>
            <li>• Images should be high quality product photos with transparent or white backgrounds</li>
            <li>• Datasheets should contain technical specifications and installation instructions</li>
            <li>• All files are automatically optimized and compressed after upload</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
