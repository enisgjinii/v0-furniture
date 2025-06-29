"use client"

import { useEffect, useState } from "react"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Slider } from "@/components/ui/slider"
import { getHardwareComponentsByType } from "@/utils/hardware-components-service"

export type BaseType = "standard" | "legs" | "plinth" | "raised"
export type LegStyle = "round" | "square" | "angled" | "furniture-leg" | "custom"

export interface BaseConfig {
  type: BaseType
  height: number
  legStyle?: LegStyle
  legColor?: string
  hasAdjustableFeet?: boolean
  furnitureLegId?: string // Add this new property
}

interface BaseTabProps {
  furnitureType: string
  baseConfig: BaseConfig
  setBaseConfig: (config: BaseConfig) => void
}

// Base types available by furniture type
const BASE_TYPES: Record<string, BaseType[]> = {
  closet: ["standard", "plinth", "legs", "raised"],
  table: ["legs"],
  cabinet: ["standard", "plinth", "legs", "raised"],
  desk: ["legs"],
  sideboard: ["standard", "plinth", "legs"],
}

// Available leg styles
const LEG_STYLES: Record<LegStyle, string> = {
  round: "Round Metal",
  square: "Square Wood",
  angled: "Angled Metal",
  "furniture-leg": "Furniture Leg (Hardware)",
  custom: "Custom Design",
}

// Available leg colors
const LEG_COLORS: Record<string, string> = {
  black: "#222222",
  white: "#FFFFFF",
  silver: "#C0C0C0",
  gold: "#D4AF37",
  wood: "#A0522D",
}

export const BaseTab = ({ furnitureType, baseConfig, setBaseConfig }: BaseTabProps) => {
  // Get available base types for this furniture type
  const availableBaseTypes = BASE_TYPES[furnitureType] || ["standard"]

  const [furnitureLegs, setFurnitureLegs] = useState<any[]>([])
  const [selectedFurnitureLeg, setSelectedFurnitureLeg] = useState<string | null>(null)

  // Handle base type change
  const handleBaseTypeChange = (type: BaseType) => {
    // Set default height based on type
    let height = baseConfig.height

    if (type === "standard") height = 0
    else if (type === "plinth") height = 10
    else if (type === "legs") height = 15
    else if (type === "raised") height = 20

    setBaseConfig({
      ...baseConfig,
      type,
      height,
      // Set default leg style for 'legs' type
      ...(type === "legs" && !baseConfig.legStyle && { legStyle: "round" }),
      // Set default leg color if not already set
      ...(type === "legs" && !baseConfig.legColor && { legColor: "black" }),
    })
  }

  // Handle height change
  const handleHeightChange = (values: number[]) => {
    setBaseConfig({
      ...baseConfig,
      height: values[0],
    })
  }

  // Handle leg style change
  const handleLegStyleChange = (style: LegStyle) => {
    const updatedConfig = {
      ...baseConfig,
      legStyle: style,
    }

    // If switching to furniture-leg, clear leg color
    if (style === "furniture-leg") {
      delete updatedConfig.legColor
    }
    // If switching away from furniture-leg, clear furniture leg selection
    else if (baseConfig.legStyle === "furniture-leg") {
      delete updatedConfig.furnitureLegId
    }

    setBaseConfig(updatedConfig)
  }

  // Handle leg color change
  const handleLegColorChange = (color: string) => {
    setBaseConfig({
      ...baseConfig,
      legColor: color,
    })
  }

  // Handle adjustable feet toggle
  const handleAdjustableFeetChange = () => {
    setBaseConfig({
      ...baseConfig,
      hasAdjustableFeet: !baseConfig.hasAdjustableFeet,
    })
  }

  // Handle furniture leg selection
  const handleFurnitureLegChange = (legId: string) => {
    setSelectedFurnitureLeg(legId)
    setBaseConfig({
      ...baseConfig,
      furnitureLegId: legId,
    })
  }

  // Fetch furniture legs from hardware components
  useEffect(() => {
    const fetchFurnitureLegs = async () => {
      try {
        const legs = await getHardwareComponentsByType("furniture-leg")
        setFurnitureLegs(legs)
      } catch (error) {
        console.error("Failed to fetch furniture legs:", error)
      }
    }

    if (baseConfig.legStyle === "furniture-leg") {
      fetchFurnitureLegs()
    }
  }, [baseConfig.legStyle])

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Base type selection */}
      <div>
        <Label className="mb-2 block">Base Type</Label>
        <RadioGroup
          value={baseConfig.type}
          onValueChange={(value) => handleBaseTypeChange(value as BaseType)}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          {availableBaseTypes.map((type) => (
            <div
              key={type}
              className={`
                p-3 border rounded-md cursor-pointer
                ${baseConfig.type === type ? "border-blue-500 bg-blue-50" : "border-gray-200"}
                hover:border-blue-300 transition-colors
              `}
              onClick={() => handleBaseTypeChange(type)}
            >
              <RadioGroupItem value={type} id={`base-${type}`} className="sr-only" />
              <div className="flex items-center mb-2">
                <div className="w-8 h-8 bg-gray-200 rounded-md flex items-center justify-center mr-2">
                  {/* Replace with actual icons for each base type */}
                  <span className="text-xs">{type.charAt(0).toUpperCase()}</span>
                </div>
                <Label htmlFor={`base-${type}`} className="font-medium capitalize">
                  {type}
                </Label>
              </div>
              <p className="text-xs text-gray-500">
                {type === "standard" && "No base, sits directly on the floor"}
                {type === "plinth" && "Solid base with a recessed kick plate"}
                {type === "legs" && "Elevated with stylish legs"}
                {type === "raised" && "Raised design with a floating appearance"}
              </p>
            </div>
          ))}
        </RadioGroup>
      </div>

      {/* Height slider (only for non-standard base types) */}
      {baseConfig.type !== "standard" && (
        <div>
          <div className="flex justify-between mb-2">
            <Label htmlFor="base-height">Base Height</Label>
            <span className="text-sm text-gray-500">{baseConfig.height} cm</span>
          </div>
          <Slider
            id="base-height"
            value={[baseConfig.height]}
            min={baseConfig.type === "plinth" ? 5 : 10}
            max={baseConfig.type === "plinth" ? 15 : 25}
            step={1}
            onValueChange={handleHeightChange}
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>{baseConfig.type === "plinth" ? "5 cm" : "10 cm"}</span>
            <span>{baseConfig.type === "plinth" ? "15 cm" : "25 cm"}</span>
          </div>
        </div>
      )}

      {/* Leg style options (only for 'legs' base type) */}
      {baseConfig.type === "legs" && (
        <>
          <div>
            <Label className="mb-2 block">Leg Style</Label>
            <RadioGroup
              value={baseConfig.legStyle || "round"}
              onValueChange={(value) => handleLegStyleChange(value as LegStyle)}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {(Object.keys(LEG_STYLES) as LegStyle[]).map((style) => (
                <div
                  key={style}
                  className={`
                    p-3 border rounded-md cursor-pointer
                    ${baseConfig.legStyle === style ? "border-blue-500 bg-blue-50" : "border-gray-200"}
                    hover:border-blue-300 transition-colors
                  `}
                  onClick={() => handleLegStyleChange(style)}
                >
                  <RadioGroupItem value={style} id={`leg-${style}`} className="sr-only" />
                  <Label htmlFor={`leg-${style}`} className="font-medium">
                    {LEG_STYLES[style]}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Leg color options */}
          <div>
            <Label className="mb-2 block">Leg Color</Label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {Object.entries(LEG_COLORS).map(([name, color]) => (
                <div
                  key={name}
                  className={`
                    p-1 border-2 rounded-md cursor-pointer
                    ${baseConfig.legColor === color ? "border-blue-500" : "border-transparent"}
                    hover:border-blue-300 transition-colors
                  `}
                  onClick={() => handleLegColorChange(color)}
                  title={name}
                >
                  <div className="w-full h-8 rounded-sm" style={{ backgroundColor: color }} />
                </div>
              ))}
            </div>
          </div>

          {/* Furniture leg selector (only for 'furniture-leg' style) */}
          {baseConfig.legStyle === "furniture-leg" && (
            <div>
              <Label className="mb-2 block">Select Furniture Leg</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {furnitureLegs.map((leg) => (
                  <div
                    key={leg.id}
                    className={`
                      p-3 border rounded-md cursor-pointer
                      ${selectedFurnitureLeg === leg.id ? "border-blue-500 bg-blue-50" : "border-gray-200"}
                      hover:border-blue-300 transition-colors
                    `}
                    onClick={() => handleFurnitureLegChange(leg.id)}
                  >
                    <div className="flex items-center mb-2">
                      {leg.image_url && (
                        <img
                          src={leg.image_url || "/placeholder.svg"}
                          alt={leg.name}
                          className="w-8 h-8 object-cover rounded mr-2"
                        />
                      )}
                      <Label className="font-medium">{leg.name}</Label>
                    </div>
                    <p className="text-xs text-gray-500">{leg.description}</p>
                    {leg.price && <p className="text-xs text-green-600 font-medium mt-1">${leg.price}</p>}
                  </div>
                ))}
              </div>
              {furnitureLegs.length === 0 && (
                <p className="text-sm text-gray-500 italic">
                  No furniture legs available. Add them in the Hardware Components admin panel.
                </p>
              )}
            </div>
          )}

          {/* Adjustable feet toggle */}
          <div className="mt-4">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="adjustable-feet"
                checked={baseConfig.hasAdjustableFeet || false}
                onChange={handleAdjustableFeetChange}
                className="rounded text-blue-500 focus:ring-blue-500"
              />
              <Label htmlFor="adjustable-feet">Adjustable Feet</Label>
            </div>
            <p className="text-xs text-gray-500 mt-1 ml-6">Add adjustable feet for uneven floors</p>
          </div>
        </>
      )}

      {/* Base preview */}
      <div className="mt-4 p-3 bg-gray-50 rounded-md">
        <h3 className="text-sm font-medium mb-2">Base Configuration</h3>
        <div className="space-y-1 text-sm">
          <p>
            Type: <span className="capitalize">{baseConfig.type}</span>
          </p>
          {baseConfig.type !== "standard" && <p>Height: {baseConfig.height} cm</p>}
          {baseConfig.type === "legs" && (
            <>
              <p>Leg Style: {LEG_STYLES[baseConfig.legStyle || "round"]}</p>
              {baseConfig.legStyle === "furniture-leg" && selectedFurnitureLeg && (
                <p>Selected Leg: {furnitureLegs.find((leg) => leg.id === selectedFurnitureLeg)?.name}</p>
              )}
              {baseConfig.legStyle !== "furniture-leg" && (
                <p>
                  Leg Color:
                  <span
                    className="inline-block w-4 h-4 ml-2 align-middle border border-gray-300"
                    style={{ backgroundColor: baseConfig.legColor }}
                  ></span>
                </p>
              )}
              <p>Adjustable Feet: {baseConfig.hasAdjustableFeet ? "Yes" : "No"}</p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
