"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"

const EdgeCreator = () => {
  const [name, setName] = useState("")
  const [price, setPrice] = useState("")
  const [active, setActive] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (isSubmitting) {
      console.log("EdgeCreator: Already submitting, ignoring")
      return
    }

    setIsSubmitting(true)
    setError("")
    setSuccess("")

    try {
      // Validation
      if (!name.trim()) throw new Error("Edge name is required")
      if (!price || isNaN(Number(price)) || Number(price) <= 0)
        throw new Error("Valid price greater than 0 is required")

      // Check admin role
      // const isAdmin = await hasRole('admin')
      const isAdmin = true // Temporarily set to true for testing
      if (!isAdmin) {
        throw new Error("You need admin privileges to create edge options")
      }

      console.log("EdgeCreator: Creating edge:", { name, price: Number(price), active })

      // Simulate API call for now - replace with actual edge creation service
      await new Promise((resolve) => setTimeout(resolve, 1000))

      setSuccess("Edge option created successfully!")

      // Reset form
      setName("")
      setPrice("")
      setActive(true)
    } catch (err: any) {
      console.error("EdgeCreator: Error:", err)
      setError(err.message || "Failed to create edge option")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="bg-red-50 text-red-700 p-3 rounded-md text-sm">{error}</div>}

      {success && <div className="bg-green-50 text-green-700 p-3 rounded-md text-sm">{success}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">Edge Name</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Rounded Edge"
            disabled={isSubmitting}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="price">Price ($)</Label>
          <Input
            id="price"
            type="number"
            step="0.01"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
            disabled={isSubmitting}
          />
        </div>
      </div>

      <div className="flex items-center space-x-2">
        <Switch id="active" checked={active} onCheckedChange={setActive} disabled={isSubmitting} />
        <Label htmlFor="active">Active</Label>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting || !name.trim() || !price || Number(price) <= 0}>
          {isSubmitting ? "Creating..." : "Create Edge Option"}
        </Button>
      </div>
    </form>
  )
}

export default EdgeCreator
