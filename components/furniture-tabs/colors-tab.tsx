"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Palette, Paintbrush, Eye } from "lucide-react"
import { MATERIAL_CATEGORIES } from "@/constants/furniture-constants"

interface ColorConfig {
  bodyMaterial: string
  bodyColor: string
  frontMaterial: string
  frontColor: string
  backMaterial: string
  backColor: string
}

interface ColorsTabProps {
  colorConfig: ColorConfig
  onColorConfigChange: (config: ColorConfig) => void
}

export function ColorsTab({ colorConfig, onColorConfigChange }: ColorsTabProps) {
  const [previewMode, setPreviewMode] = useState<"body" | "front" | "back">("body")

  const handleMaterialChange = (part: keyof ColorConfig, material: string) => {
    const category = MATERIAL_CATEGORIES.find((cat) => cat.id === material)
    const defaultColor = category?.options[0]?.color || "#FFFFFF"

    onColorConfigChange({
      ...colorConfig,
      [part]: material,
      [`${part.replace("Material", "Color")}`]: defaultColor,
    })
  }

  const handleColorChange = (part: keyof ColorConfig, color: string) => {
    onColorConfigChange({
      ...colorConfig,
      [part]: color,
    })
  }

  const getMaterialOptions = (materialId: string) => {
    const category = MATERIAL_CATEGORIES.find((cat) => cat.id === materialId)
    return category?.options || []
  }

  const renderColorPicker = (label: string, materialKey: keyof ColorConfig, colorKey: keyof ColorConfig) => {
    const materialId = colorConfig[materialKey] as string
    const currentColor = colorConfig[colorKey] as string
    const options = getMaterialOptions(materialId)

    return (
      <div className="space-y-3">
        <Label className="text-sm font-medium">{label}</Label>

        {/* Material Selection */}
        <div>
          <Label className="text-xs text-gray-600 mb-1 block">Material Type</Label>
          <Select value={materialId} onValueChange={(value) => handleMaterialChange(materialKey, value)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MATERIAL_CATEGORIES.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Color Selection */}
        <div>
          <Label className="text-xs text-gray-600 mb-2 block">Color Options</Label>
          <div className="grid grid-cols-4 gap-2">
            {options.map((option) => (
              <button
                key={option.id}
                className={`
                  relative w-full aspect-square rounded-lg border-2 transition-all
                  ${currentColor === option.color ? "border-blue-500 ring-2 ring-blue-200" : "border-gray-300"}
                  hover:border-blue-400
                `}
                style={{ backgroundColor: option.color }}
                onClick={() => handleColorChange(colorKey, option.color)}
                title={option.name}
              >
                {currentColor === option.color && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-3 h-3 bg-white rounded-full border border-gray-400"></div>
                  </div>
                )}
              </button>
            ))}
          </div>

          {/* Selected color info */}
          <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Selected:</span>
              <span className="font-medium">{options.find((opt) => opt.color === currentColor)?.name || "Custom"}</span>
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-gray-600">Color:</span>
              <span className="font-mono text-xs">{currentColor}</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Color Preview */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Eye className="w-5 h-5" />
            Color Preview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Preview Mode Selector */}
            <div className="flex gap-2">
              {[
                { key: "body", label: "Body" },
                { key: "front", label: "Fronts" },
                { key: "back", label: "Back" },
              ].map((mode) => (
                <Button
                  key={mode.key}
                  size="sm"
                  variant={previewMode === mode.key ? "default" : "outline"}
                  onClick={() => setPreviewMode(mode.key as any)}
                >
                  {mode.label}
                </Button>
              ))}
            </div>

            {/* 3D Preview Mockup */}
            <div className="relative w-full h-48 bg-gray-100 rounded-lg overflow-hidden">
              <div className="absolute inset-4">
                {/* Furniture outline */}
                <div
                  className="w-full h-full border-2 border-gray-400 rounded relative"
                  style={{
                    backgroundColor:
                      previewMode === "body"
                        ? colorConfig.bodyColor
                        : previewMode === "front"
                          ? colorConfig.frontColor
                          : colorConfig.backColor,
                  }}
                >
                  {/* Front panels */}
                  {previewMode !== "back" && (
                    <>
                      <div
                        className="absolute top-2 left-2 w-1/3 h-full border border-gray-300 rounded"
                        style={{ backgroundColor: colorConfig.frontColor }}
                      />
                      <div
                        className="absolute top-2 right-2 w-1/3 h-full border border-gray-300 rounded"
                        style={{ backgroundColor: colorConfig.frontColor }}
                      />
                    </>
                  )}

                  {/* Back panel indicator */}
                  {previewMode === "back" && (
                    <div className="absolute inset-2 border border-dashed border-gray-400 rounded opacity-50" />
                  )}
                </div>
              </div>

              {/* Preview label */}
              <div className="absolute top-2 right-2 bg-white px-2 py-1 rounded text-xs font-medium">
                {previewMode.charAt(0).toUpperCase() + previewMode.slice(1)} Preview
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Body Colors */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Palette className="w-5 h-5" />
            Body & Structure
          </CardTitle>
        </CardHeader>
        <CardContent>{renderColorPicker("Body Material & Color", "bodyMaterial", "bodyColor")}</CardContent>
      </Card>

      {/* Front Colors */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Paintbrush className="w-5 h-5" />
            Fronts & Doors
          </CardTitle>
        </CardHeader>
        <CardContent>{renderColorPicker("Front Material & Color", "frontMaterial", "frontColor")}</CardContent>
      </Card>

      {/* Back Panel Colors */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Back Panel</CardTitle>
        </CardHeader>
        <CardContent>{renderColorPicker("Back Panel Material & Color", "backMaterial", "backColor")}</CardContent>
      </Card>

      {/* Color Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Color Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div
                  className="w-6 h-6 rounded border border-gray-300"
                  style={{ backgroundColor: colorConfig.bodyColor }}
                />
                <span className="text-sm font-medium">Body</span>
              </div>
              <Badge variant="outline">
                {MATERIAL_CATEGORIES.find((cat) => cat.id === colorConfig.bodyMaterial)?.name}
              </Badge>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div
                  className="w-6 h-6 rounded border border-gray-300"
                  style={{ backgroundColor: colorConfig.frontColor }}
                />
                <span className="text-sm font-medium">Fronts</span>
              </div>
              <Badge variant="outline">
                {MATERIAL_CATEGORIES.find((cat) => cat.id === colorConfig.frontMaterial)?.name}
              </Badge>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div
                  className="w-6 h-6 rounded border border-gray-300"
                  style={{ backgroundColor: colorConfig.backColor }}
                />
                <span className="text-sm font-medium">Back Panel</span>
              </div>
              <Badge variant="outline">
                {MATERIAL_CATEGORIES.find((cat) => cat.id === colorConfig.backMaterial)?.name}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
