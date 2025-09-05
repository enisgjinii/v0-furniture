"use client"

import { useState } from "react"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  MATERIAL_CATEGORIES, 
  FINISHES 
} from "@/constants/furniture-constants"
import { ColorSquares } from "@/components/color-squares"
import type { Pattern } from "@/types/pattern-types"

interface MaterialTabProps {
  furnitureType: string
  material: string
  setMaterial: (material: string) => void
  materialColor: string
  setMaterialColor: (color: string) => void
  finish: string
  setFinish: (finish: string) => void
  // Optional: integrate texture picker below colors
  selectedPatternId?: string | null
  onPatternSelect?: (pattern: Pattern) => void
}

export const MaterialTab = ({
  furnitureType,
  material,
  setMaterial,
  materialColor,
  setMaterialColor,
  finish,
  setFinish,
  selectedPatternId = null,
  onPatternSelect
}: MaterialTabProps) => {
  // Get the selected material category
  const selectedCategory = MATERIAL_CATEGORIES.find(category => category.id === material) 
    || MATERIAL_CATEGORIES[0]
  
  // Find the selected color option
  const selectedColorOption = selectedCategory.options.find(option => option.color === materialColor)
    || selectedCategory.options[0]
    
  // Track the active panel (colors or finishes)
  const [activePanel, setActivePanel] = useState<string>("colors")

  return (
    <div className="space-y-6">
      {/* Material type selector */}
      <div>
        <Label className="mb-2 block">Material Type</Label>
        <RadioGroup 
          value={material} 
          onValueChange={setMaterial}
          className="flex flex-col space-y-2"
        >
          {MATERIAL_CATEGORIES.map(category => (
            <div key={category.id} className="flex items-center space-x-2">
              <RadioGroupItem value={category.id} id={category.id} />
              <Label htmlFor={category.id}>{category.name}</Label>
            </div>
            ))}
        </RadioGroup>
      </div>

      {/* Color and finish tabs */}
      <Tabs value={activePanel} onValueChange={setActivePanel}>
        <TabsList className="w-full grid grid-cols-2">
          <TabsTrigger value="colors">Colors</TabsTrigger>
          <TabsTrigger value="finishes">Finishes</TabsTrigger>
        </TabsList>

        {/* Color options */}
        <TabsContent value="colors" className="mt-4">
          <div className="grid grid-cols-2 gap-2">
            {selectedCategory.options.map(option => (
              <div 
                key={option.id} 
                className={`
                  p-2 rounded-md cursor-pointer border-2 
                  ${option.color === materialColor ? 'border-blue-500' : 'border-transparent'}
                  hover:border-blue-300 transition-colors
                `}
                onClick={() => setMaterialColor(option.color)}
              >
                <div 
                  className="w-full h-12 rounded-sm mb-1" 
                  style={{ backgroundColor: option.color }}
                ></div>
                <div className="text-xs font-medium">{option.name}</div>
                <div className="text-xs text-gray-500 truncate">{option.description.split('(')[0]}</div>
              </div>
            ))}
        </div>

          {/* Texture/Pattern picker from Supabase below colors */}
          <div className="mt-5">
            <Label className="mb-2 block">Textures</Label>
            <ColorSquares
              selectedPatternId={selectedPatternId}
              onSelectPattern={(pattern) => {
                // Propagate to parent if provided
                onPatternSelect?.(pattern)
                // If pattern suggests a finish, sync it
                if (pattern.finishType) setFinish(pattern.finishType)
              }}
              showPopularFirst
            />
          </div>
        </TabsContent>

        {/* Finish options */}
        <TabsContent value="finishes" className="mt-4">
          <RadioGroup 
            value={finish} 
            onValueChange={setFinish}
            className="flex flex-col space-y-3"
          >
            {FINISHES.map(finishOption => (
              <div key={finishOption.id} 
                className={`
                  border rounded-md p-3 cursor-pointer
                  ${finishOption.id === finish ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}
                  hover:border-blue-300 transition-colors
                `}
              >
                <div className="flex items-center">
                  <RadioGroupItem value={finishOption.id} id={`finish-${finishOption.id}`} />
                  <Label 
                    htmlFor={`finish-${finishOption.id}`}
                    className="flex-1 ml-2 cursor-pointer"
                  >
                    <div className="font-medium">{finishOption.name}</div>
                    <div className="text-xs text-gray-500">
                      Finish factor: {finishOption.factor.toFixed(2)}x
                  </div>
                </Label>
                </div>
              </div>
            ))}
          </RadioGroup>
        </TabsContent>
      </Tabs>

      {/* Selected material preview */}
      <div className="mt-6 p-3 bg-gray-50 rounded-md">
        <h3 className="text-sm font-medium mb-2">Selected Material</h3>
        <div className="flex items-center">
          <div 
            className="w-8 h-8 rounded-sm mr-3" 
            style={{ backgroundColor: materialColor }}
          ></div>
          <div>
            <div className="text-sm font-medium">{selectedCategory.name} - {selectedColorOption?.name}</div>
            <div className="text-xs text-gray-500">{FINISHES.find(f => f.id === finish)?.name} finish</div>
          </div>
        </div>
      </div>
    </div>
  )
}
