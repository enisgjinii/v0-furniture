"use client"

import type React from "react"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import type { BaseType } from "@/components/furniture-tabs/base-tab"

interface BaseOption {
  id: BaseType
  name: string
  description: string
  icon: React.ReactNode
}

interface FurnitureBaseSelectorProps {
  value: BaseType
  onChange: (value: BaseType) => void
}

export function FurnitureBaseSelector({ value, onChange }: FurnitureBaseSelectorProps) {
  const baseOptions: BaseOption[] = [
    {
      id: "standard",
      name: "Standard",
      description: "No base, furniture sits directly on the floor",
      icon: (
        <div className="w-full h-12 relative">
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-400"></div>
          <div className="absolute bottom-1 left-2 right-2 h-10 bg-gray-200 border border-gray-300"></div>
        </div>
      ),
    },
    {
      id: "plinth",
      name: "Plinth",
      description: "Solid base that raises the furniture slightly",
      icon: (
        <div className="w-full h-12 relative">
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-400"></div>
          <div className="absolute bottom-1 left-2 right-2 h-10 bg-gray-200 border border-gray-300"></div>
          <div className="absolute bottom-1 left-2 right-2 h-2 bg-amber-700"></div>
        </div>
      ),
    },
    {
      id: "legs",
      name: "Legs",
      description: "Furniture raised on legs",
      icon: (
        <div className="w-full h-12 relative">
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-400"></div>
          <div className="absolute bottom-3 left-2 right-2 h-8 bg-gray-200 border border-gray-300"></div>
          <div className="absolute bottom-1 left-3 w-1 h-2 bg-gray-600"></div>
          <div className="absolute bottom-1 right-3 w-1 h-2 bg-gray-600"></div>
        </div>
      ),
    },
    {
      id: "floating",
      name: "Floating",
      description: "Wall-mounted furniture",
      icon: (
        <div className="w-full h-12 relative">
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-gray-400"></div>
          <div className="absolute top-2 left-1 right-2 h-8 bg-gray-200 border border-gray-300"></div>
          <div className="absolute top-3 left-1 w-2 h-1 bg-gray-600"></div>
          <div className="absolute top-8 left-1 w-2 h-1 bg-gray-600"></div>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-3">
      <Label className="text-sm font-medium">Base Type</Label>
      <RadioGroup value={value} onValueChange={onChange as (value: string) => void} className="grid grid-cols-2 gap-2">
        {baseOptions.map((option) => (
          <div key={option.id}>
            <RadioGroupItem
              value={option.id}
              id={`base-${option.id}`}
              className="peer sr-only"
              aria-label={option.name}
            />
            <Label
              htmlFor={`base-${option.id}`}
              className={cn(
                "flex flex-col items-center justify-between rounded-md border-2 border-muted p-2",
                "hover:border-accent hover:bg-accent/5 cursor-pointer",
                "peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary",
              )}
            >
              <div className="w-full mb-2">{option.icon}</div>
              <div className="font-medium text-sm">{option.name}</div>
              <div className="text-xs text-muted-foreground text-center">{option.description}</div>
            </Label>
          </div>
        ))}
      </RadioGroup>
    </div>
  )
}
