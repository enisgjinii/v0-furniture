"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { toast } from "@/components/ui/use-toast"
import { Settings } from "lucide-react"

interface AdminDesignControlsProps {
  designId: string
  currentActive: boolean
  currentCategory: string
  onUpdate: (designId: string, active: boolean, category: string) => void
}

const CATEGORIES = [
  { value: "kitchen", label: "Kitchen" },
  { value: "bedroom", label: "Bedroom" },
  { value: "bathroom", label: "Bathroom" },
  { value: "living room", label: "Living Room" },
]

export function AdminDesignControls({ designId, currentActive, currentCategory, onUpdate }: AdminDesignControlsProps) {
  const [isActive, setIsActive] = useState(currentActive)
  const [category, setCategory] = useState(currentCategory)
  const [isUpdating, setIsUpdating] = useState(false)

  const handleUpdate = async () => {
    try {
      setIsUpdating(true)

      console.log("[v0] Admin Controls - Updating design:", { designId, isActive, category })

      const response = await fetch("/api/admin/designs", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          designId,
          active: isActive,
          category,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        console.error("[v0] Admin Controls - Update failed:", errorData)
        throw new Error(errorData.error || "Failed to update design")
      }

      const result = await response.json()
      console.log("[v0] Admin Controls - Update successful:", result)

      onUpdate(designId, isActive, category)

      toast({
        title: "Design updated",
        description: `Design ${isActive ? "activated" : "deactivated"} and category set to ${category}`,
      })
    } catch (error) {
      console.error("[v0] Admin Controls - Error updating design:", error)
      toast({
        title: "Update failed",
        description: error instanceof Error ? error.message : "There was a problem updating the design.",
        variant: "destructive",
      })
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 p-3 bg-gray-50 rounded-lg border">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium text-gray-700">Admin Controls</Label>
        <Settings className="h-4 w-4 text-gray-500" />
      </div>

      <div className="flex items-center justify-between">
        <Label className="text-sm">Gallery Visibility</Label>
        <Button
          size="sm"
          variant={isActive ? "default" : "outline"}
          onClick={() => setIsActive(!isActive)}
          disabled={isUpdating}
          className="h-7 text-xs"
        >
          {isActive ? "Active" : "Hidden"}
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-sm">Category</Label>
        <Select value={category} onValueChange={setCategory} disabled={isUpdating}>
          <SelectTrigger className="h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat.value} value={cat.value}>
                {cat.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-between">
        <Badge variant={isActive ? "default" : "secondary"} className="text-xs">
          {isActive ? "In Gallery" : "Hidden"}
        </Badge>
        <Button
          size="sm"
          onClick={handleUpdate}
          disabled={isUpdating || (category === currentCategory && isActive === currentActive)}
          className="h-7 text-xs"
        >
          {isUpdating ? "Updating..." : "Update"}
        </Button>
      </div>
    </div>
  )
}
