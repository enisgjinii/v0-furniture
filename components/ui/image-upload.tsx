"use client"

import type React from "react"

import { useState, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { X, Upload, ImageIcon, AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"

interface ImageUploadProps {
  onUpload: (file: File) => Promise<{ success: boolean; url?: string; error?: string }>
  onDelete?: (url: string) => Promise<{ success: boolean; error?: string }>
  currentImage?: string
  maxSizeBytes?: number
  allowedTypes?: string[]
  className?: string
  disabled?: boolean
  placeholder?: string
}

export function ImageUpload({
  onUpload,
  onDelete,
  currentImage,
  maxSizeBytes = 10 * 1024 * 1024, // 10MB default
  allowedTypes = ["image/jpeg", "image/png", "image/webp"],
  className,
  disabled = false,
  placeholder = "Click to upload or drag and drop",
}: ImageUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentImage || null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const validateFile = (file: File): { valid: boolean; error?: string } => {
    // Check file type
    if (!allowedTypes.includes(file.type)) {
      return {
        valid: false,
        error: `File type not allowed. Allowed types: ${allowedTypes.join(", ")}`,
      }
    }

    // Check file size
    if (file.size > maxSizeBytes) {
      const maxMB = Math.round(maxSizeBytes / 1024 / 1024)
      return {
        valid: false,
        error: `File size exceeds ${maxMB}MB limit`,
      }
    }

    return { valid: true }
  }

  const handleFileUpload = async (file: File) => {
    setError(null)

    // Validate file
    const validation = validateFile(file)
    if (!validation.valid) {
      setError(validation.error || "Invalid file")
      return
    }

    setIsUploading(true)
    setUploadProgress(0)

    // Simulate progress for better UX
    const progressInterval = setInterval(() => {
      setUploadProgress((prev) => Math.min(prev + 10, 90))
    }, 100)

    try {
      const result = await onUpload(file)

      clearInterval(progressInterval)
      setUploadProgress(100)

      if (result.success && result.url) {
        setPreviewUrl(result.url)
        setError(null)
      } else {
        setError(result.error || "Upload failed")
      }
    } catch (err) {
      clearInterval(progressInterval)
      setError(err instanceof Error ? err.message : "Upload failed")
    } finally {
      setIsUploading(false)
      setTimeout(() => setUploadProgress(0), 1000)
    }
  }

  const handleDelete = async () => {
    if (!previewUrl || !onDelete) return

    try {
      const result = await onDelete(previewUrl)
      if (result.success) {
        setPreviewUrl(null)
        setError(null)
      } else {
        setError(result.error || "Delete failed")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed")
    }
  }

  const handleDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      if (!disabled) {
        setIsDragging(true)
      }
    },
    [disabled],
  )

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)

      if (disabled) return

      const files = Array.from(e.dataTransfer.files)
      if (files.length > 0) {
        handleFileUpload(files[0])
      }
    },
    [disabled],
  )

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileUpload(files[0])
    }
  }

  const handleClick = () => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  return (
    <div className={cn("space-y-4", className)}>
      <Card
        className={cn(
          "border-2 border-dashed transition-colors cursor-pointer",
          isDragging && "border-blue-400 bg-blue-50",
          disabled && "opacity-50 cursor-not-allowed",
          error && "border-red-300",
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <CardContent className="p-6">
          <input
            ref={fileInputRef}
            type="file"
            accept={allowedTypes.join(",")}
            onChange={handleFileSelect}
            className="hidden"
            disabled={disabled}
          />

          {previewUrl ? (
            <div className="relative">
              <img
                src={previewUrl || "/placeholder.svg"}
                alt="Preview"
                className="w-full h-48 object-cover rounded-lg"
              />
              {onDelete && (
                <Button
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDelete()
                  }}
                  disabled={disabled}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          ) : (
            <div className="text-center">
              <div className="mx-auto h-12 w-12 text-gray-400 mb-4">
                {isUploading ? (
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
                ) : (
                  <ImageIcon className="h-12 w-12" />
                )}
              </div>

              <div className="text-sm text-gray-600 mb-2">{isUploading ? "Uploading..." : placeholder}</div>

              <div className="text-xs text-gray-500">Max size: {Math.round(maxSizeBytes / 1024 / 1024)}MB</div>

              {!isUploading && (
                <Button variant="outline" size="sm" className="mt-2 bg-transparent" disabled={disabled}>
                  <Upload className="h-4 w-4 mr-2" />
                  Choose File
                </Button>
              )}
            </div>
          )}

          {isUploading && (
            <div className="mt-4">
              <Progress value={uploadProgress} className="w-full" />
              <div className="text-xs text-gray-500 mt-1 text-center">{uploadProgress}% uploaded</div>
            </div>
          )}
        </CardContent>
      </Card>

      {error && (
        <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 p-3 rounded-lg">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}
    </div>
  )
}
