"use client"

import * as React from "react"
import { Check, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { FURNITURE_TYPES } from "@/constants/furniture-constants"

interface FurnitureTypeDropdownProps {
  value: string
  onValueChange: (value: string) => void
}

export function FurnitureTypeDropdown({ value, onValueChange }: FurnitureTypeDropdownProps) {
  return (
    <div className="space-y-2">
      <label 
        htmlFor="furniture-type" 
        className="text-sm font-medium text-gray-700"
      >
        Furniture Type
      </label>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger id="furniture-type" className="w-full">
          <SelectValue placeholder="Select furniture type" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {Object.entries(FURNITURE_TYPES).map(([type, details]) => (
              <SelectItem key={type} value={type}>
                {details.name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  )
}
