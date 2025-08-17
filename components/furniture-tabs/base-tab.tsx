"use client"

import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"

export type BaseType = "standard" | "legs" | "plinth"

export interface BaseConfig {
  type: BaseType
  height: number
}

interface BaseTabProps {
  furnitureType: string
  baseConfig: BaseConfig
  setBaseConfig: (config: BaseConfig) => void
}

const BASE_OPTIONS = [
  {
    type: "standard" as BaseType,
    label: "No base",
    description: "Sits directly on the floor",
    height: 0,
  },
  {
    type: "legs" as BaseType,
    label: "Legs",
    description: "Elevated with legs",
    height: 15,
  },
  {
    type: "plinth" as BaseType,
    label: "Plinth base",
    description: "Solid base with kick plate",
    height: 10,
  },
]

export const BaseTab = ({ furnitureType, baseConfig, setBaseConfig }: BaseTabProps) => {
  const handleBaseTypeChange = (type: BaseType, height: number) => {
    setBaseConfig({
      type,
      height,
    })
  }

  return (
    <div className="space-y-4">
      <div>
        <Label className="mb-4 block text-lg font-medium">Base Configuration</Label>
        <div className="grid grid-cols-1 gap-3">
          {BASE_OPTIONS.map((option) => (
            <Button
              key={option.type}
              variant={baseConfig.type === option.type ? "default" : "outline"}
              className={`
                p-6 h-auto text-left justify-start
                ${baseConfig.type === option.type ? "bg-blue-600 hover:bg-blue-700" : "hover:bg-gray-50"}
              `}
              onClick={() => handleBaseTypeChange(option.type, option.height)}
            >
              <div>
                <div className="font-medium text-base mb-1">{option.label}</div>
                <div className="text-sm opacity-80">{option.description}</div>
              </div>
            </Button>
          ))}
        </div>
      </div>

      <div className="mt-6 p-4 bg-gray-50 rounded-md">
        <h3 className="text-sm font-medium mb-2">Selected Configuration</h3>
        <div className="text-sm">
          <p>
            Base: <span className="font-medium">{BASE_OPTIONS.find((opt) => opt.type === baseConfig.type)?.label}</span>
          </p>
          {baseConfig.height > 0 && (
            <p>
              Height: <span className="font-medium">{baseConfig.height} cm</span>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
