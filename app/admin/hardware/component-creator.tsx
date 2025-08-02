"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "@/components/ui/use-toast"
import { createHardwareComponent, type HardwareComponentInput } from "@/utils/hardware-components-service"
import { useRouter } from "next/navigation"

const HardwareComponentCreator = () => {
  const router = useRouter()
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [type, setType] = useState("")
  const [manufacturer, setManufacturer] = useState("")
  const [modelNumber, setModelNumber] = useState("")
  const [price, setPrice] = useState(0)
  const [inventoryCount, setInventoryCount] = useState(0)
  const [minStockLevel, setMinStockLevel] = useState(0)
  const [wait_time_days, setWaitTimeDays] = useState(7)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const input: HardwareComponentInput = {
      name,
      description,
      type,
      manufacturer,
      model_number: modelNumber,
      price,
      inventory_count: inventoryCount,
      min_stock_level: minStockLevel,
      wait_time_days,
      active: true,
    }

    try {
      const newComponent = await createHardwareComponent(input)
      if (newComponent) {
        toast({
          title: "Hardware Component Created",
          description: `${newComponent.name} has been created successfully.`,
        })
        router.refresh()
        clearForm()
      } else {
        toast({
          title: "Error",
          description: "Failed to create hardware component.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error creating hardware component:", error)
      toast({
        title: "Error",
        description: "Failed to create hardware component.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const clearForm = () => {
    setName("")
    setDescription("")
    setType("")
    setManufacturer("")
    setModelNumber("")
    setPrice(0)
    setInventoryCount(0)
    setMinStockLevel(0)
    setWaitTimeDays(7)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="name">Name</Label>
        <Input type="text" id="name" value={name} onChange={(e) => setName(e.target.value)} required />
      </div>
      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="type">Type</Label>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger>
            <SelectValue placeholder="Select a type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="hinge">Hinge</SelectItem>
            <SelectItem value="handle">Handle</SelectItem>
            <SelectItem value="screw">Screw</SelectItem>
            <SelectItem value="connector">Connector</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="manufacturer">Manufacturer</Label>
        <Input type="text" id="manufacturer" value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="modelNumber">Model Number</Label>
        <Input type="text" id="modelNumber" value={modelNumber} onChange={(e) => setModelNumber(e.target.value)} />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label htmlFor="price">Price</Label>
          <Input
            type="number"
            id="price"
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            min="0"
            step="0.01"
          />
        </div>
        <div>
          <Label htmlFor="inventoryCount">Inventory Count</Label>
          <Input
            type="number"
            id="inventoryCount"
            value={inventoryCount}
            onChange={(e) => setInventoryCount(Number(e.target.value))}
            min="0"
          />
        </div>
        <div>
          <Label htmlFor="minStockLevel">Min Stock Level</Label>
          <Input
            type="number"
            id="minStockLevel"
            value={minStockLevel}
            onChange={(e) => setMinStockLevel(Number(e.target.value))}
            min="0"
          />
        </div>
      </div>
      <div>
        <Label htmlFor="wait_time_days">Wait Time (Days)</Label>
        <Input
          type="number"
          id="wait_time_days"
          value={wait_time_days}
          onChange={(e) => setWaitTimeDays(Number(e.target.value))}
          min="0"
        />
      </div>
      <Button type="submit" disabled={loading}>
        {loading ? "Creating..." : "Create Hardware Component"}
      </Button>
    </form>
  )
}

export default HardwareComponentCreator
