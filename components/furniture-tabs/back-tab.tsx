"use client"

import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { MATERIAL_CATEGORIES } from "@/constants/furniture-constants"
import type { BackPanelConfig } from "@/types/furniture-types"

interface BackTabProps {
  backPanelConfig: BackPanelConfig
  setBackPanelConfig: (config: BackPanelConfig) => void
}

export const BackTab = ({
  backPanelConfig,
  setBackPanelConfig,
}: BackTabProps) => {
  // Get available materials for back panel
  const backMaterials = MATERIAL_CATEGORIES.slice(0, 2) // Only use first two material types for back panel
  
  // Find selected material category
  const selectedCategory = backMaterials.find(cat => cat.id === backPanelConfig.material) || backMaterials[0]
  
  // Handle back panel material change
  const handleMaterialChange = (material: string) => {
    // Get first color of the selected material
    const firstColor = MATERIAL_CATEGORIES.find(cat => cat.id === material)?.options[0]?.color || "#FFFFFF"
    
    setBackPanelConfig({
      ...backPanelConfig,
      material,
      color: firstColor
    })
  }
  
  // Handle back panel thickness change
  const handleThicknessChange = (values: number[]) => {
    setBackPanelConfig({
      ...backPanelConfig,
      thickness: values[0]
    })
  }
  
  // Handle inset toggle change
  const handleInsetChange = (inset: boolean) => {
    setBackPanelConfig({
      ...backPanelConfig,
      inset
    })
  }
  
  // Handle no offset toggle change
  const handleNoOffsetChange = (noOffset: boolean) => {
    setBackPanelConfig({
      ...backPanelConfig,
      noOffset
    })
  }
  
  // Handle color selection
  const handleColorSelect = (color: string) => {
    setBackPanelConfig({
      ...backPanelConfig,
      color
    })
  }
  
  return (
    <div className="space-y-4 md:space-y-6">
      {/* Back panel type */}
      <div>
        <Label className="mb-2 block">Back Panel Material</Label>
        <RadioGroup 
          value={backPanelConfig.material || backMaterials[0].id} 
          onValueChange={handleMaterialChange}
          className="flex flex-col space-y-2"
        >
          {backMaterials.map(category => (
            <div key={category.id} className="flex items-center space-x-2">
              <RadioGroupItem value={category.id} id={`back-${category.id}`} />
              <Label htmlFor={`back-${category.id}`}>{category.name}</Label>
            </div>
          ))}
        </RadioGroup>
      </div>
      
      {/* Color options */}
      <div>
        <Label className="mb-2 block">Color</Label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {selectedCategory.options.map(option => (
            <div 
              key={option.id} 
              className={`
                p-1 border-2 rounded-md cursor-pointer
                ${option.color === backPanelConfig.color ? 'border-blue-500' : 'border-transparent'}
                hover:border-blue-300 transition-colors
              `}
              onClick={() => handleColorSelect(option.color)}
              title={option.name}
            >
              <div 
                className="w-full h-8 rounded-sm" 
                style={{ backgroundColor: option.color }}
              />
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
          <Label htmlFor="inset-toggle" className="text-sm font-medium">Inset Back Panel</Label>
          <p className="text-xs text-gray-500">Set the back panel slightly inset from the edges</p>
        </div>
        <Switch 
          id="inset-toggle" 
          checked={backPanelConfig.inset}
          onCheckedChange={handleInsetChange}
        />
      </div>
      
      {/* No offset toggle (only visible when inset is true) */}
      {backPanelConfig.inset && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <Label htmlFor="no-offset-toggle" className="text-sm font-medium">Flush with Back</Label>
            <p className="text-xs text-gray-500">Align panel flush with the back edges</p>
          </div>
          <Switch 
            id="no-offset-toggle" 
            checked={backPanelConfig.noOffset || false}
            onCheckedChange={handleNoOffsetChange}
          />
        </div>
      )}
      
      {/* Back panel preview */}
      <div className="mt-4 p-3 bg-gray-50 rounded-md">
        <h3 className="text-sm font-medium mb-2">Back Panel Configuration</h3>
        <div className="space-y-1 text-sm">
          <p>Material: {selectedCategory.name}</p>
          <p>Thickness: {backPanelConfig.thickness}mm</p>
          <p>Position: {backPanelConfig.inset ? "Inset" : "Standard"} 
            {backPanelConfig.inset && backPanelConfig.noOffset && " (Flush)"}
          </p>
          <div className="flex items-center mt-2">
            <div 
              className="w-6 h-6 rounded-sm border border-gray-300" 
              style={{ backgroundColor: backPanelConfig.color }}
            />
            <span className="ml-2 text-xs text-gray-600">
              {selectedCategory.options.find(o => o.color === backPanelConfig.color)?.name || "Custom"}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
