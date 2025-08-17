"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FileText, Download } from "lucide-react"
import { generateTechnicalDrawingPDF } from "@/utils/pdf-generator"
import type { Dimensions } from "@/types/furniture-types"

interface TechnicalDrawingGeneratorProps {
  furnitureType: string
  dimensions: Dimensions
  configuration: any
  projectName?: string
}

export function TechnicalDrawingGenerator({
  furnitureType,
  dimensions,
  configuration,
  projectName = "New Project",
}: TechnicalDrawingGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [drawingSettings, setDrawingSettings] = useState({
    scale: "1:5",
    showDimensions: true,
    showMaterials: true,
    showCutList: true,
    projectName: projectName,
    designer: "Designer Name",
    partNumber: "001",
    revision: "A",
  })

  const handleGeneratePDF = async () => {
    setIsGenerating(true)
    try {
      await generateTechnicalDrawingPDF({
        furnitureType,
        dimensions,
        configuration,
        settings: drawingSettings,
      })
    } catch (error) {
      console.error("Error generating PDF:", error)
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Technical Drawing Generator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Project Information */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="projectName">Project Name</Label>
            <Input
              id="projectName"
              value={drawingSettings.projectName}
              onChange={(e) => setDrawingSettings((prev) => ({ ...prev, projectName: e.target.value }))}
            />
          </div>
          <div>
            <Label htmlFor="designer">Designer</Label>
            <Input
              id="designer"
              value={drawingSettings.designer}
              onChange={(e) => setDrawingSettings((prev) => ({ ...prev, designer: e.target.value }))}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <Label htmlFor="scale">Drawing Scale</Label>
            <Select
              value={drawingSettings.scale}
              onValueChange={(value) => setDrawingSettings((prev) => ({ ...prev, scale: value }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1:2">1:2</SelectItem>
                <SelectItem value="1:4">1:4</SelectItem>
                <SelectItem value="1:5">1:5</SelectItem>
                <SelectItem value="1:6">1:6</SelectItem>
                <SelectItem value="1:10">1:10</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="partNumber">Part Number</Label>
            <Input
              id="partNumber"
              value={drawingSettings.partNumber}
              onChange={(e) => setDrawingSettings((prev) => ({ ...prev, partNumber: e.target.value }))}
            />
          </div>
          <div>
            <Label htmlFor="revision">Revision</Label>
            <Input
              id="revision"
              value={drawingSettings.revision}
              onChange={(e) => setDrawingSettings((prev) => ({ ...prev, revision: e.target.value }))}
            />
          </div>
        </div>

        {/* Drawing Options */}
        <div className="space-y-2">
          <Label>Drawing Options</Label>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={drawingSettings.showDimensions}
                onChange={(e) => setDrawingSettings((prev) => ({ ...prev, showDimensions: e.target.checked }))}
              />
              <span className="text-sm">Show Dimensions</span>
            </label>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={drawingSettings.showMaterials}
                onChange={(e) => setDrawingSettings((prev) => ({ ...prev, showMaterials: e.target.checked }))}
              />
              <span className="text-sm">Material Specifications</span>
            </label>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={drawingSettings.showCutList}
                onChange={(e) => setDrawingSettings((prev) => ({ ...prev, showCutList: e.target.checked }))}
              />
              <span className="text-sm">Cut List</span>
            </label>
          </div>
        </div>

        {/* Current Furniture Info */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h4 className="font-medium mb-2">Current Furniture</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Type:</span>
              <span className="ml-2 font-medium capitalize">{furnitureType}</span>
            </div>
            <div>
              <span className="text-gray-600">Dimensions:</span>
              <span className="ml-2 font-medium">
                {dimensions.width} × {dimensions.height} × {dimensions.depth} cm
              </span>
            </div>
          </div>
        </div>

        <Button onClick={handleGeneratePDF} disabled={isGenerating} className="w-full">
          <Download className="w-4 h-4 mr-2" />
          {isGenerating ? "Generating PDF..." : "Generate Technical Drawing"}
        </Button>
      </CardContent>
    </Card>
  )
}
