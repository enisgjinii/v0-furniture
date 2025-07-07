"use client"

import type React from "react"
import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Card, CardContent } from "@/components/ui/card"
import { Upload, X, File, ImageIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export interface FileUploadProps {
  onFileSelect: (file: File) => void
  onFileRemove?: () => void
  accept?: string
  maxSize?: number // in bytes
  className?: string
  disabled?: boolean
  multiple?: boolean
  children?: React.ReactNode
}

export interface UploadProgress {
  loaded: number
  total: number
  percentage: number
}

export function FileUpload({
  onFileSelect,
  onFileRemove,
  accept = "*/*",
  maxSize = 10 * 1024 * 1024, // 10MB default
  className,
  disabled = false,
  multiple = false,
  children,
}: FileUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)

  const validateFile = useCallback(
    (file: File): string | null => {
      if (file.size > maxSize) {
        return `File size must be less than ${Math.round(maxSize / 1024 / 1024)}MB`
      }

      if (accept !== "*/*") {
        const acceptedTypes = accept.split(",").map((type) => type.trim())
        const fileType = file.type
        const fileExtension = "." + file.name.split(".").pop()?.toLowerCase()

        const isAccepted = acceptedTypes.some((type) => {
          if (type.startsWith(".")) {
            return fileExtension === type
          }
          if (type.includes("*")) {
            return fileType.startsWith(type.replace("*", ""))
          }
          return fileType === type
        })

        if (!isAccepted) {
          return `File type not accepted. Accepted types: ${accept}`
        }
      }

      return null
    },
    [accept, maxSize],
  )

  const handleFileSelect = useCallback(
    (file: File) => {
      const validationError = validateFile(file)
      if (validationError) {
        setError(validationError)
        return
      }

      setError(null)
      setSelectedFile(file)
      onFileSelect(file)
    },
    [validateFile, onFileSelect],
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragOver(false)

      if (disabled) return

      const files = Array.from(e.dataTransfer.files)
      if (files.length > 0) {
        handleFileSelect(files[0])
      }
    },
    [disabled, handleFileSelect],
  )

  const handleDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      if (!disabled) {
        setIsDragOver(true)
      }
    },
    [disabled],
  )

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files
      if (files && files.length > 0) {
        handleFileSelect(files[0])
      }
    },
    [handleFileSelect],
  )

  const handleRemoveFile = useCallback(() => {
    setSelectedFile(null)
    setError(null)
    onFileRemove?.()
  }, [onFileRemove])

  const isImage = selectedFile?.type.startsWith("image/")

  return (
    <div className={cn("w-full", className)}>
      <Card
        className={cn(
          "border-2 border-dashed transition-colors cursor-pointer",
          isDragOver && !disabled ? "border-primary bg-primary/5" : "border-muted-foreground/25",
          disabled && "opacity-50 cursor-not-allowed",
          error && "border-destructive",
        )}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <CardContent className="p-6">
          {selectedFile ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {isImage ? (
                    <ImageIcon className="h-8 w-8 text-muted-foreground" />
                  ) : (
                    <File className="h-8 w-8 text-muted-foreground" />
                  )}
                  <div>
                    <p className="font-medium text-sm">{selectedFile.name}</p>
                    <p className="text-xs text-muted-foreground">{Math.round(selectedFile.size / 1024)} KB</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={handleRemoveFile} disabled={disabled}>
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {isImage && (
                <div className="mt-4">
                  <img
                    src={URL.createObjectURL(selectedFile) || "/placeholder.svg"}
                    alt="Preview"
                    className="max-h-32 mx-auto object-contain rounded"
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="text-center">
              <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <div className="space-y-2">
                <p className="text-sm font-medium">{children || "Drop files here or click to browse"}</p>
                <p className="text-xs text-muted-foreground">Max file size: {Math.round(maxSize / 1024 / 1024)}MB</p>
                {accept !== "*/*" && <p className="text-xs text-muted-foreground">Accepted types: {accept}</p>}
              </div>
            </div>
          )}

          <input
            type="file"
            accept={accept}
            multiple={multiple}
            onChange={handleFileInputChange}
            disabled={disabled}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          />
        </CardContent>
      </Card>

      {error && <p className="text-sm text-destructive mt-2">{error}</p>}
    </div>
  )
}

export interface FileUploadWithProgressProps extends FileUploadProps {
  progress?: UploadProgress
  isUploading?: boolean
}

export function FileUploadWithProgress({ progress, isUploading = false, ...props }: FileUploadWithProgressProps) {
  return (
    <div className="space-y-4">
      <FileUpload {...props} disabled={props.disabled || isUploading} />

      {isUploading && progress && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Uploading...</span>
            <span>{progress.percentage}%</span>
          </div>
          <Progress value={progress.percentage} className="w-full" />
        </div>
      )}
    </div>
  )
}
