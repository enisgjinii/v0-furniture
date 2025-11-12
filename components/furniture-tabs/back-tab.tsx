"use client"

import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Image from "next/image"
import { MATERIAL_CATEGORIES } from "@/constants/furniture-constants"
import type { BackPanelConfig } from "@/types/furniture-types"

interface BackTabProps {
  backPanelConfig: BackPanelConfig
  setBackPanelConfig: (config: BackPanelConfig) => void
}

export const BackTab = ({ backPanelConfig, setBackPanelConfig }: BackTabProps) => {
  // Get available materials for back panel
  const backMaterials = MATERIAL_CATEGORIES.slice(0, 2) // Only use first two material types for back panel

  // Find selected material category
  const selectedCategory = backMaterials.find((cat) => cat.id === backPanelConfig.material) || backMaterials[0]

  // Handle back panel material change
  const handleMaterialChange = (material: string) => {
    // Get first color of the selected material
    const firstColor = MATERIAL_CATEGORIES.find((cat) => cat.id === material)?.options[0]?.color || "#FFFFFF"

    setBackPanelConfig({
      ...backPanelConfig,
      material,
      color: firstColor,
    })
  }

  // Handle back panel thickness change
  const handleThicknessChange = (values: number[]) => {
    setBackPanelConfig({
      ...backPanelConfig,
      thickness: values[0],
    })
  }

  // Handle inset toggle change
  const handleInsetChange = (inset: boolean) => {
    setBackPanelConfig({
      ...backPanelConfig,
      inset,
    })
  }

  // Handle no offset toggle change
  const handleNoOffsetChange = (noOffset: boolean) => {
    setBackPanelConfig({
      ...backPanelConfig,
      noOffset,
    })
  }

  // Handle color selection
  const handleColorSelect = (color: string) => {
    setBackPanelConfig({
      ...backPanelConfig,
      color,
    })
  }

  // New mounting type options
  const mountingOptions = [
    {
      id: "whole-back-covered" as const,
      title: "Whole Back Covered",
      description: "Back panel covers the entire back, extending over the edges of all panels",
      details:
        "The back panel is mounted on the outside, covering the full width and height including the side panel edges.",
    },
    {
      id: "inset-in-cutout" as const,
      title: "Inset in Cutout",
      description: "Back panel is inset 16mm from the back and 8mm into the side panels",
      details:
        "The back panel sits in a groove cut into the side, top, and bottom panels. It's positioned 16mm from the back edge and 8mm deep into the panels.",
    },
    {
      id: "inset-from-back" as const,
      title: "Inset from Back",
      description: "Back panel inserted from the back, 16mm inset and 8mm into side panels",
      details:
        "Similar to inset in cutout, but the panel is installed from the back side. It sits 16mm from the back edge and 8mm deep into the panels.",
    },
  ]

  const handleMountingTypeChange = (mountingType: "whole-back-covered" | "inset-in-cutout" | "inset-from-back") => {
    setBackPanelConfig({
      ...backPanelConfig,
      mountingType,
    })
  }

  return (
    <div className="space-y-6">
      {/* Back panel type */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Back Panel Mounting Type</h3>

        <RadioGroup
          value={backPanelConfig.mountingType || "whole-back-covered"}
          onValueChange={handleMountingTypeChange}
          className="space-y-4"
        >
          {mountingOptions.map((option) => (
            <Card
              key={option.id}
              className={`p-4 cursor-pointer transition-all ${
                backPanelConfig.mountingType === option.id
                  ? "border-2 border-blue-500 bg-blue-50"
                  : "border border-gray-200 hover:border-blue-300"
              }`}
              onClick={() => handleMountingTypeChange(option.id)}
            >
              <div className="flex items-start gap-3">
                <RadioGroupItem value={option.id} id={option.id} className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor={option.id} className="text-base font-semibold cursor-pointer">
                    {option.title}
                  </Label>
                  <p className="text-sm text-gray-600 mt-1">{option.description}</p>
                  <p className="text-xs text-gray-500 mt-2">{option.details}</p>
                </div>
              </div>
            </Card>
          ))}
        </RadioGroup>
      </div>

      {/* Color options */}
      <div>
        <Label className="mb-2 block">Color</Label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {selectedCategory.options.map((option) => (
            <div
              key={option.id}
              className={`
                p-1 border-2 rounded-md cursor-pointer
                ${option.color === backPanelConfig.color ? "border-blue-500" : "border-transparent"}
                hover:border-blue-300 transition-colors
              `}
              onClick={() => handleColorSelect(option.color)}
              title={option.name}
            >
              <div className="w-full h-8 rounded-sm" style={{ backgroundColor: option.color }} />
            </div>
          ))}
        </div>
      </div>

      {/* Back panel thickness */}
      <div>
        <div className="flex justify-between mb-2">
          <Label htmlFor="back-thickness">Panel Thickness</Label>
          <span className="text-sm text-gray-500">{backPanelConfig.thickness}mm</span>
        </div>

        {/* Quick selection buttons for common thicknesses */}
        <div className="flex gap-2 mb-3">
          <Button
            variant={backPanelConfig.thickness === 3 ? "default" : "outline"}
            size="sm"
            className="text-xs"
            onClick={() => handleThicknessChange([3])}
          >
            3mm
          </Button>
          <Button
            variant={backPanelConfig.thickness === 8 ? "default" : "outline"}
            size="sm"
            className="text-xs"
            onClick={() => handleThicknessChange([8])}
          >
            8mm
          </Button>
          <Button
            variant={backPanelConfig.thickness === 12 ? "default" : "outline"}
            size="sm"
            className="text-xs"
            onClick={() => handleThicknessChange([12])}
          >
            12mm
          </Button>
          <Button
            variant={backPanelConfig.thickness === 16 ? "default" : "outline"}
            size="sm"
            className="text-xs"
            onClick={() => handleThicknessChange([16])}
          >
            16mm
          </Button>
        </div>

        <Slider
          id="back-thickness"
          value={[backPanelConfig.thickness]}
          min={3}
          max={16}
          step={1}
          onValueChange={handleThicknessChange}
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>3mm</span>
          <span>16mm</span>
        </div>
      </div>

      {/* Inset toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <Label htmlFor="inset-toggle" className="text-sm font-medium">
            Inset Back Panel
          </Label>
          <p className="text-xs text-gray-500">Set the back panel slightly inset from the edges</p>
        </div>
        <Switch id="inset-toggle" checked={backPanelConfig.inset} onCheckedChange={handleInsetChange} />
      </div>

      {/* No offset toggle (only visible when inset is true) */}
      {backPanelConfig.inset && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <Label htmlFor="no-offset-toggle" className="text-sm font-medium">
              Flush with Back
            </Label>
            <p className="text-xs text-gray-500">Align panel flush with the back edges</p>
          </div>
          <Switch
            id="no-offset-toggle"
            checked={backPanelConfig.noOffset || false}
            onCheckedChange={handleNoOffsetChange}
          />
        </div>
      )}

      {/* Visual reference */}
      <div className="mt-6">
        <h4 className="text-sm font-medium mb-3">Visual Reference (Birds-Eye View)</h4>
        <div className="border rounded-lg overflow-hidden bg-white">
          <Image
            src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-TayH0PAInKeX4wc2EPoxF1Yi0Wcze2.png"
            alt="Back panel mounting types comparison"
            width={800}
            height={600}
            className="w-full h-auto"
          />
        </div>
      </div>

      {/* Current selection summary */}
      <div className="p-4 bg-gray-50 rounded-md">
        <h4 className="text-sm font-medium mb-2">Current Configuration</h4>
        <div className="space-y-1 text-sm">
          <p>
            <span className="font-medium">Mounting Type:</span>{" "}
            {mountingOptions.find((o) => o.id === backPanelConfig.mountingType)?.title || "Whole Back Covered"}
          </p>
          <p>
            <span className="font-medium">Material:</span> {selectedCategory.name}
          </p>
          <p>
            <span className="font-medium">Thickness:</span> {backPanelConfig.thickness}mm
          </p>
          <p>
            <span className="font-medium">Position:</span> {backPanelConfig.inset ? "Inset" : "Standard"}
            {backPanelConfig.inset && backPanelConfig.noOffset && " (Flush)"}
          </p>
          <div className="flex items-center mt-2">
            <div
              className="w-6 h-6 rounded-sm border border-gray-300"
              style={{ backgroundColor: backPanelConfig.color }}
            />
            <span className="ml-2 text-xs text-gray-600">
              {selectedCategory.options.find((o) => o.color === backPanelConfig.color)?.name || "Custom"}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
