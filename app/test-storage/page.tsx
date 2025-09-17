"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/components/ui/use-toast"
import { Upload, CheckCircle, XCircle, AlertCircle, Loader2 } from "lucide-react"
import { getSupabaseClient } from "@/utils/supabase-client"

interface BucketInfo {
  id: string
  name: string
  public: boolean
  file_size_limit: number
  allowed_mime_types: string[]
  created_at: string
}

interface TestResult {
  bucket: string
  success: boolean
  error?: string
  url?: string
  fileSize?: number
  uploadTime?: number
}

export default function StorageTestPage() {
  const [buckets, setBuckets] = useState<BucketInfo[]>([])
  const [loading, setLoading] = useState(false)
  const [testResults, setTestResults] = useState<TestResult[]>([])
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [testing, setTesting] = useState(false)

  // Load available storage buckets
  const loadBuckets = async () => {
    try {
      setLoading(true)
      console.log("🔍 Loading storage buckets...")

      const supabase = getSupabaseClient()
      const { data, error } = await supabase.storage.listBuckets()

      if (error) {
        console.error("❌ Error loading buckets:", error)
        toast({
          title: "Error",
          description: `Failed to load buckets: ${error.message}`,
          variant: "destructive",
        })
        return
      }

      console.log("✅ Buckets loaded:", data)
      setBuckets(data || [])

      toast({
        title: "Success",
        description: `Found ${data?.length || 0} storage buckets`,
      })
    } catch (error: any) {
      console.error("❌ Exception loading buckets:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to load buckets",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Test file upload to all buckets
  const testFileUpload = async () => {
    if (!selectedFile) {
      toast({
        title: "Error",
        description: "Please select a file to test upload",
        variant: "destructive",
      })
      return
    }

    try {
      setTesting(true)
      setTestResults([])
      console.log("🧪 Starting upload tests...")

      const supabase = getSupabaseClient()
      const results: TestResult[] = []

      // Test each bucket
      for (const bucket of buckets) {
        console.log(`🪣 Testing bucket: ${bucket.name}`)
        const startTime = Date.now()

        try {
          // Generate unique filename
          const fileExt = selectedFile.name.split(".").pop()
          const fileName = `test-${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
          const filePath = `test-uploads/${fileName}`

          // Attempt upload
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from(bucket.name)
            .upload(filePath, selectedFile, {
              cacheControl: "3600",
              upsert: false,
            })

          if (uploadError) {
            results.push({
              bucket: bucket.name,
              success: false,
              error: uploadError.message,
              fileSize: selectedFile.size,
              uploadTime: Date.now() - startTime,
            })
            continue
          }

          // Get public URL
          const { data: urlData } = supabase.storage.from(bucket.name).getPublicUrl(filePath)

          results.push({
            bucket: bucket.name,
            success: true,
            url: urlData.publicUrl,
            fileSize: selectedFile.size,
            uploadTime: Date.now() - startTime,
          })

          // Clean up test file
          try {
            await supabase.storage.from(bucket.name).remove([filePath])
          } catch (cleanupError) {
            console.log("⚠️ Could not clean up test file:", cleanupError)
          }
        } catch (bucketError: any) {
          results.push({
            bucket: bucket.name,
            success: false,
            error: bucketError.message || "Unknown error",
            fileSize: selectedFile.size,
            uploadTime: Date.now() - startTime,
          })
        }
      }

      setTestResults(results)

      const successCount = results.filter((r) => r.success).length
      const totalCount = results.length

      toast({
        title: "Upload Test Complete",
        description: `${successCount}/${totalCount} buckets working properly`,
        variant: successCount > 0 ? "default" : "destructive",
      })

      console.log("✅ Upload tests completed:", results)
    } catch (error: any) {
      console.error("❌ Error during upload tests:", error)
      toast({
        title: "Test Failed",
        description: error.message || "Upload test failed",
        variant: "destructive",
      })
    } finally {
      setTesting(false)
    }
  }

  // Handle file selection
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0])
      setTestResults([]) // Clear previous results
    }
  }

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Storage Bucket Test</h1>
        <p className="text-muted-foreground mt-2">
          Test and verify Supabase storage bucket configuration for the furniture application
        </p>
      </div>

      {/* Load Buckets Section */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Storage Buckets</CardTitle>
          <CardDescription>Load and inspect available storage buckets</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={loadBuckets} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Loading...
              </>
            ) : (
              "Load Buckets"
            )}
          </Button>

          {buckets.length > 0 && (
            <div className="mt-4 space-y-3">
              <h3 className="font-semibold">Found {buckets.length} buckets:</h3>
              {buckets.map((bucket) => (
                <div key={bucket.id} className="border rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">{bucket.name}</h4>
                    <div className="flex gap-2">
                      <Badge variant={bucket.public ? "default" : "secondary"}>
                        {bucket.public ? "Public" : "Private"}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>Size limit: {formatFileSize(bucket.file_size_limit || 0)}</p>
                    <p>Allowed types: {bucket.allowed_mime_types?.join(", ") || "All types"}</p>
                    <p>Created: {new Date(bucket.created_at).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* File Upload Test Section */}
      {buckets.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Upload Test</CardTitle>
            <CardDescription>Test file upload functionality across all buckets</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="test-file">Select Test File</Label>
              <Input
                id="test-file"
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="cursor-pointer"
              />
              {selectedFile && (
                <p className="text-sm text-muted-foreground mt-1">
                  Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
                </p>
              )}
            </div>

            <Button onClick={testFileUpload} disabled={!selectedFile || testing}>
              {testing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Testing...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Test Upload
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Test Results */}
      {testResults.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Test Results</CardTitle>
            <CardDescription>Upload test results for each storage bucket</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {testResults.map((result, index) => (
                <div key={index} className="border rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium flex items-center gap-2">
                      {result.success ? (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-600" />
                      )}
                      {result.bucket}
                    </h4>
                    <Badge variant={result.success ? "default" : "destructive"}>
                      {result.success ? "Success" : "Failed"}
                    </Badge>
                  </div>

                  {result.success ? (
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p>Upload time: {result.uploadTime}ms</p>
                      <p>File size: {formatFileSize(result.fileSize || 0)}</p>
                      {result.url && (
                        <p className="break-all">
                          URL: <span className="text-blue-600">{result.url}</span>
                        </p>
                      )}
                    </div>
                  ) : (
                    <Alert variant="destructive" className="mt-2">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>{result.error}</AlertDescription>
                    </Alert>
                  )}
                </div>
              ))}
            </div>

            <Separator className="my-4" />

            <div className="text-sm text-muted-foreground">
              <p>
                <strong>Summary:</strong> {testResults.filter((r) => r.success).length} of {testResults.length} buckets
                are working properly
              </p>
              {testResults.some((r) => r.success) && (
                <p className="text-green-600 mt-1">
                  ✓ File uploads are working! The application can use the working buckets as fallbacks.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
