"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "@/components/ui/use-toast"
import { createWoodMaterial, type WoodMaterialInput } from "@/utils/wood-materials-service"
import { TestTube, CheckCircle, XCircle } from "lucide-react"

export default function MaterialCreationTest() {
  const [isLoading, setIsLoading] = useState(false)
  const [testResult, setTestResult] = useState<"success" | "error" | null>(null)
  const [testMaterialName, setTestMaterialName] = useState(`Test Material ${Date.now()}`)

  const runTest = async () => {
    setIsLoading(true)
    setTestResult(null)

    try {
      const testMaterial: WoodMaterialInput = {
        name: testMaterialName,
        description: "Test material created by diagnostic tool",
        material_type: "plywood",
        available_dimensions: [{ width: 1220, height: 2440, thickness: 18 }],
        base_price: 30.0,
        price_per_sqm: 20.0,
        wait_time_days: 5,
        active: true,
      }

      console.log("Testing material creation with:", testMaterial)

      const result = await createWoodMaterial(testMaterial)

      if (result) {
        setTestResult("success")
        toast({
          title: "Test Successful!",
          description: `Test material "${result.name}" was created successfully.`,
          variant: "default",
        })
      } else {
        setTestResult("error")
        toast({
          title: "Test Failed",
          description: "Material creation returned null result.",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("Material creation test failed:", error)
      setTestResult("error")
      toast({
        title: "Test Failed",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TestTube className="h-5 w-5" />
          Material Creation Test
        </CardTitle>
        <CardDescription>Test the material creation functionality with a sample material</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="test-material-name">Test Material Name</Label>
          <Input
            id="test-material-name"
            value={testMaterialName}
            onChange={(e) => setTestMaterialName(e.target.value)}
            placeholder="Enter test material name"
          />
        </div>

        <Button onClick={runTest} disabled={isLoading || !testMaterialName.trim()} className="w-full">
          {isLoading ? (
            <>
              <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
              Running Test...
            </>
          ) : (
            <>
              <TestTube className="mr-2 h-4 w-4" />
              Run Material Creation Test
            </>
          )}
        </Button>

        {testResult && (
          <div
            className={`flex items-center gap-2 p-3 rounded-lg ${
              testResult === "success"
                ? "bg-green-50 border border-green-200 text-green-700"
                : "bg-red-50 border border-red-200 text-red-700"
            }`}
          >
            {testResult === "success" ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
            <span className="text-sm font-medium">
              {testResult === "success" ? "Material creation test passed!" : "Material creation test failed!"}
            </span>
          </div>
        )}

        <div className="text-xs text-gray-500 space-y-1">
          <p>
            <strong>Test Details:</strong>
          </p>
          <p>• Creates a test material with sample data</p>
          <p>• Verifies admin permissions</p>
          <p>• Tests database connection and insertion</p>
          <p>• Material will appear in the materials list if successful</p>
        </div>
      </CardContent>
    </Card>
  )
}
