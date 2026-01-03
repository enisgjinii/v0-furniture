"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea" // Corrected import path
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Loader2, Plus, Edit, Trash2, AlertTriangle, CheckCircle, XCircle, Eye, Upload } from "lucide-react"
import { HardwareModelUpload } from "@/components/admin/hardware-model-upload"
import { Hardware3DViewer } from "@/components/hardware-3d-viewer"
import {
  getAllHardwareComponents,
  createHardwareComponent,
  deleteHardwareComponent,
  type HardwareComponent,
} from "@/utils/hardware-components-service" // Declare the variables here

// Types for hardware components

interface HardwareFormData {
  name: string
  description: string
  hardware_category: string
  manufacturer: string
  model_number: string
  price: number
  currency: string
  stock_quantity: number
  dimensions: {
    width?: number
    height?: number
    depth?: number
    diameter?: number
    flange_size?: number
    thread_pitch?: number
    adjustment_range?: number
  }
  weight?: number
  material: string
  finish: string
  color: string
  installation_notes: string
  compatibility_notes: string
  image_url?: string
  model_3d_url?: string
  product_url?: string
  is_active: boolean
  adjustment_range?: number
  available_colors?: string[]
  scale_x?: number
  scale_y?: number
  scale_z?: number
  technical_specs?: {
    flange_dimensions?: string
    flange_thickness?: string
    corner_holes?: string
    central_hole?: string
    body_diameter?: string
    body_height?: string
    adjuster_ring?: string
    tolerances?: {
      hole_diameter?: string
      central_hole?: string
      plate_size?: string
      overall_height?: string
    }
    foot_design?: string
    surface_finish?: string
  }
  height_variants?: number[] // Added for furniture legs
}

const HARDWARE_CATEGORIES = [
  "hinges",
  "handles",
  "knobs",
  "slides",
  "locks",
  "brackets",
  "screws",
  "fasteners",
  "leg",
  "other",
]

const HARDWARE_MATERIALS = ["steel", "stainless_steel", "brass", "aluminum", "zinc", "plastic", "wood", "other"]

const HARDWARE_FINISHES = [
  "chrome",
  "brushed_chrome",
  "nickel",
  "brushed_nickel",
  "brass",
  "antique_brass",
  "black",
  "white",
  "natural",
  "painted",
  "other",
]

export default function HardwarePage() {
  console.log("[v0] Hardware page loaded")
  const [components, setComponents] = useState<HardwareComponent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingComponent, setEditingComponent] = useState<HardwareComponent | null>(null)
  const [formData, setFormData] = useState<HardwareFormData>({
    name: "",
    description: "",
    hardware_category: "",
    manufacturer: "",
    model_number: "",
    price: 0,
    currency: "EUR",
    stock_quantity: 0,
    dimensions: {},
    weight: undefined,
    material: "",
    finish: "",
    color: "",
    installation_notes: "",
    compatibility_notes: "",
    image_url: "",
    model_3d_url: "",
    product_url: "",
    is_active: true,
    adjustment_range: undefined,
    available_colors: [],
    scale_x: 1.0,
    scale_y: 1.0,
    scale_z: 1.0,
    technical_specs: {},
    height_variants: [], // Initialize height_variants
  })
  const [submitting, setSubmitting] = useState(false)
  const [viewing3D, setViewing3D] = useState<HardwareComponent | null>(null)

  useEffect(() => {
    loadHardwareComponents()
  }, [])

  const createPickawoodComponents = async () => {
    const pickawoodComponents = [
      // Structure Connectors
      {
        name: "Structure Connector Dowel (Eccentric) V01",
        description: "Eccentric dowel connector for joining furniture panels. Used for main structural connections.",
        hardware_category: "fasteners",
        brand: "Pickawood",
        model_number: "V01",
        price: 2.99,
        stock_quantity: 100,
        material: "steel",
        finish: "zinc_plated",
        dimensions: { diameter: 8, height: 15 },
        weight: 0.02,
      },
      {
        name: "Structure Connector Housing (Eccentric) V02",
        description: "Eccentric housing for structure connector dowels. Provides secure panel connections.",
        hardware_category: "fasteners",
        brand: "Pickawood",
        model_number: "V02",
        price: 1.99,
        stock_quantity: 100,
        material: "steel",
        finish: "zinc_plated",
        dimensions: { diameter: 15, height: 8 },
        weight: 0.015,
      },
      // Shelf Connectors
      {
        name: "Shelf Connector Housing V03",
        description: "Housing for shelf connector dowels. Essential for adjustable shelf systems.",
        hardware_category: "fasteners",
        brand: "Pickawood",
        model_number: "V03",
        price: 1.49,
        stock_quantity: 150,
        material: "steel",
        finish: "zinc_plated",
        dimensions: { diameter: 12, height: 6 },
        weight: 0.01,
      },
      {
        name: "Shelf Connector Dowel V04",
        description: "Dowel for shelf connections. Works with shelf connector housings.",
        hardware_category: "fasteners",
        brand: "Pickawood",
        model_number: "V04",
        price: 0.99,
        stock_quantity: 200,
        material: "steel",
        finish: "zinc_plated",
        dimensions: { diameter: 6, height: 12 },
        weight: 0.008,
      },
      {
        name: "Wooden Dowels V05",
        description: "Standard wooden dowels for furniture assembly. Natural wood construction.",
        hardware_category: "fasteners",
        brand: "Pickawood",
        model_number: "V05",
        price: 0.49,
        stock_quantity: 300,
        material: "wood",
        finish: "natural",
        dimensions: { diameter: 8, height: 30 },
        weight: 0.005,
      },
      {
        name: "Surface Connector Dowel V06",
        description: "Dowel connector for joining large panels. Used when panels are separated into elements.",
        hardware_category: "fasteners",
        brand: "Pickawood",
        model_number: "V06",
        price: 3.49,
        stock_quantity: 80,
        material: "steel",
        finish: "zinc_plated",
        dimensions: { diameter: 10, height: 50 },
        weight: 0.025,
      },
      {
        name: "Shelf Connector for Mounting Strip V07",
        description: "Special connector for mounting strips with holes. Enables adjustable shelf positioning.",
        hardware_category: "fasteners",
        brand: "Pickawood",
        model_number: "V07",
        price: 1.99,
        stock_quantity: 120,
        material: "steel",
        finish: "zinc_plated",
        dimensions: { width: 15, height: 8, depth: 10 },
        weight: 0.012,
      },
      // Door and Panel Components
      {
        name: "Glass Shelf Support/Door Latch V08",
        description: "Multi-purpose component serving as glass shelf support and door latch mechanism.",
        hardware_category: "brackets",
        brand: "Pickawood",
        model_number: "V08",
        price: 4.99,
        stock_quantity: 60,
        material: "steel",
        finish: "chrome",
        dimensions: { width: 20, height: 15, depth: 8 },
        weight: 0.03,
      },
      {
        name: "Back Wall Panel Mount V10",
        description: "Mounting hardware for back wall panels. Ensures secure panel attachment.",
        hardware_category: "brackets",
        brand: "Pickawood",
        model_number: "V10",
        price: 2.49,
        stock_quantity: 90,
        material: "steel",
        finish: "zinc_plated",
        dimensions: { width: 25, height: 12, depth: 5 },
        weight: 0.02,
      },
      // Safety and Mounting
      {
        name: "Anti-Tilt Bracket V11",
        description: "Safety bracket for wall mounting. Prevents furniture tipping - essential for tall units.",
        hardware_category: "brackets",
        brand: "Pickawood",
        model_number: "V11",
        price: 8.99,
        stock_quantity: 50,
        material: "steel",
        finish: "zinc_plated",
        dimensions: { width: 100, height: 50, depth: 20 },
        weight: 0.15,
      },
      // Screws and Fasteners
      {
        name: "Screws and Dowels Set V12",
        description: "Assorted screws and dowels for wall mounting and general assembly.",
        hardware_category: "screws",
        brand: "Pickawood",
        model_number: "V12",
        price: 5.99,
        stock_quantity: 75,
        material: "steel",
        finish: "zinc_plated",
        dimensions: { width: 50, height: 30, depth: 20 },
        weight: 0.1,
      },
      {
        name: "Furniture Hinge V13",
        description: "High-quality furniture hinge for doors and flaps. Adjustable mounting positions.",
        hardware_category: "hinges",
        brand: "Pickawood",
        model_number: "V13",
        price: 12.99,
        stock_quantity: 40,
        material: "steel",
        finish: "nickel_plated",
        dimensions: { width: 35, height: 95, depth: 12 },
        weight: 0.08,
      },
      {
        name: "Hinge Base Plate V14",
        description: "Mounting plate for furniture hinges. Provides stable hinge support.",
        hardware_category: "hinges",
        brand: "Pickawood",
        model_number: "V14",
        price: 3.99,
        stock_quantity: 80,
        material: "steel",
        finish: "nickel_plated",
        dimensions: { width: 35, height: 15, depth: 3 },
        weight: 0.02,
      },
      {
        name: "Wood Screw Ø4x16mm V15",
        description: "Standard wood screws for furniture assembly. 4mm diameter, 16mm length.",
        hardware_category: "screws",
        brand: "Pickawood",
        model_number: "V15",
        price: 0.29,
        stock_quantity: 500,
        material: "steel",
        finish: "zinc_plated",
        dimensions: { diameter: 4, height: 16 },
        weight: 0.003,
      },
      {
        name: "Wood Screw Ø4x25mm V16",
        description: "Longer wood screws for furniture assembly. 4mm diameter, 25mm length.",
        hardware_category: "screws",
        brand: "Pickawood",
        model_number: "V16",
        price: 0.39,
        stock_quantity: 400,
        material: "steel",
        finish: "zinc_plated",
        dimensions: { diameter: 4, height: 25 },
        weight: 0.005,
      },
      {
        name: "M4 Threaded Screw V18",
        description: "M4 threaded screws for handle mounting and hardware attachment.",
        hardware_category: "screws",
        brand: "Pickawood",
        model_number: "V18",
        price: 0.49,
        stock_quantity: 300,
        material: "steel",
        finish: "zinc_plated",
        dimensions: { diameter: 4, height: 20 },
        weight: 0.004,
      },
      // Drawer Hardware
      {
        name: "Coupling Drawer Runner V20",
        description: "Drawer runner coupling mechanism. Available in left (L) and right (R) versions.",
        hardware_category: "slides",
        brand: "Pickawood",
        model_number: "V20",
        price: 15.99,
        stock_quantity: 30,
        material: "steel",
        finish: "zinc_plated",
        dimensions: { width: 45, height: 25, depth: 15 },
        weight: 0.12,
      },
      {
        name: "Drawer Runner Rail V21",
        description: "Heavy-duty drawer runner rail system. Smooth sliding mechanism for drawers.",
        hardware_category: "slides",
        brand: "Pickawood",
        model_number: "V21",
        price: 24.99,
        stock_quantity: 25,
        material: "steel",
        finish: "zinc_plated",
        dimensions: { width: 350, height: 45, depth: 12 },
        weight: 0.35,
      },
      {
        name: "Cover Strip Adjustable Fitting V22",
        description: "Adjustable fitting for cover strips. Enables precise alignment and positioning.",
        hardware_category: "brackets",
        brand: "Pickawood",
        model_number: "V22",
        price: 6.99,
        stock_quantity: 45,
        material: "steel",
        finish: "zinc_plated",
        dimensions: { width: 30, height: 20, depth: 8 },
        weight: 0.04,
      },
      // Push-to-Open Systems
      {
        name: "Push-To-Open Set Door V23",
        description: "Push-to-open mechanism for doors. Modern handleless door operation.",
        hardware_category: "other",
        brand: "Pickawood",
        model_number: "V23",
        price: 18.99,
        stock_quantity: 20,
        material: "plastic",
        finish: "white",
        dimensions: { width: 60, height: 40, depth: 25 },
        weight: 0.08,
      },
      {
        name: "Push-To-Open Set Drawer V24",
        description: "Push-to-open mechanism for drawers. Smooth handleless drawer operation.",
        hardware_category: "other",
        brand: "Pickawood",
        model_number: "V24",
        price: 22.99,
        stock_quantity: 18,
        material: "plastic",
        finish: "white",
        dimensions: { width: 70, height: 45, depth: 30 },
        weight: 0.1,
      },
      // Base Components
      {
        name: "Base Height Adjuster V31",
        description: "Adjustable base feet for furniture leveling. Compensates for uneven floors.",
        hardware_category: "leg",
        brand: "Pickawood",
        model_number: "V31",
        price: 4.99,
        stock_quantity: 60,
        material: "plastic",
        finish: "black",
        dimensions: { diameter: 30, height: 25, adjustment_range: 10 },
        weight: 0.05,
        height_variants: [50, 80, 100, 120], // Example height variants
        available_colors: ["black", "white", "silver", "grey"], // Example available colors
      },
      {
        name: "Base Cover Clip V32",
        description: "Decorative cover clips for base panels. Conceals adjustment mechanisms.",
        hardware_category: "other",
        brand: "Pickawood",
        model_number: "V32",
        price: 1.99,
        stock_quantity: 100,
        material: "plastic",
        finish: "white",
        dimensions: { width: 40, height: 15, depth: 8 },
        weight: 0.01,
      },
      // Interior Accessories
      {
        name: "Clothes Rail V45",
        description: "Standard clothes rail for wardrobe interiors. Chrome-plated steel construction.",
        hardware_category: "other",
        brand: "Pickawood",
        model_number: "V45",
        price: 12.99,
        stock_quantity: 35,
        material: "steel",
        finish: "chrome",
        dimensions: { diameter: 25, height: 800 },
        weight: 0.8,
      },
      {
        name: "Garment Lift V46",
        description: "Pull-down garment lift system. Ideal for high wardrobe compartments.",
        hardware_category: "other",
        brand: "Pickawood",
        model_number: "V46",
        price: 89.99,
        stock_quantity: 10,
        material: "aluminum",
        finish: "anodized",
        dimensions: { width: 600, height: 100, depth: 50 },
        weight: 1.2,
      },
      {
        name: "Belt & Tie Rack V47",
        description: "Extendable belt and tie rack. Space-saving organization solution.",
        hardware_category: "other",
        brand: "Pickawood",
        model_number: "V47",
        price: 34.99,
        stock_quantity: 15,
        material: "steel",
        finish: "chrome",
        dimensions: { width: 300, height: 50, depth: 80 },
        weight: 0.4,
      },
      {
        name: "Trouser Rack V48",
        description: "Pull-out trouser rack with multiple bars. Prevents creasing and saves space.",
        hardware_category: "other",
        brand: "Pickawood",
        model_number: "V48",
        price: 45.99,
        stock_quantity: 12,
        material: "steel",
        finish: "chrome",
        dimensions: { width: 400, height: 60, depth: 100 },
        weight: 0.6,
      },
      {
        name: "Wireless LED Lighting V49",
        description: "Battery-powered LED strip with motion sensor. Easy installation without wiring.",
        hardware_category: "other",
        brand: "Pickawood",
        model_number: "V49",
        price: 29.99,
        stock_quantity: 25,
        material: "plastic",
        finish: "white",
        dimensions: { width: 300, height: 20, depth: 15 },
        weight: 0.15,
      },
      {
        name: "Extendable Clothes Rail V50",
        description: "Adjustable length clothes rail. Telescopic design for flexible wardrobe layouts.",
        hardware_category: "other",
        brand: "Pickawood",
        model_number: "V50",
        price: 19.99,
        stock_quantity: 20,
        material: "steel",
        finish: "chrome",
        dimensions: { diameter: 25, height: 600, adjustment_range: 200 },
        weight: 0.5,
      },
    ]

    console.log("[v0] Creating Pickawood hardware components...")

    for (const component of pickawoodComponents) {
      try {
        const createdComponent = await createHardwareComponent({
          name: component.name,
          description: component.description,
          hardware_category: component.hardware_category,
          manufacturer: component.brand,
          brand: component.brand,
          model_number: component.model_number,
          price: component.price,
          currency: "EUR",
          stock_quantity: component.stock_quantity,
          dimensions: component.dimensions,
          weight: component.weight,
          material: component.material,
          finish: component.finish,
          color: "Silver", // Default color
          model_format: "glb",
          is_active: true,
        })

        if (createdComponent) {
          console.log(`[v0] Successfully created component: ${component.name}`)
        }
      } catch (error) {
        console.error(`[v0] Error creating component ${component.name}:`, error)
      }
    }
  }

  const loadHardwareComponents = async () => {
    try {
      setLoading(true)
      setError(null)

      console.log("[v0] Loading hardware components from database...")

      // Try to load from database first
      const dbComponents = await getAllHardwareComponents()
      console.log("[v0] Database components loaded:", dbComponents.length)

      // const pickawoodExists = dbComponents.some((comp) => comp.brand === "Pickawood")

      // if (!pickawoodExists) {
      //   console.log("[v0] No Pickawood components found, creating them...")
      //   await createPickawoodComponents()

      //   // Reload components after creation
      //   const updatedComponents = await getAllHardwareComponents()
      //   setComponents(updatedComponents)
      //   console.log("[v0] Total components after Pickawood creation:", updatedComponents.length)
      // } else {
      setComponents(dbComponents)
      // }

      setLoading(false)
    } catch (err) {
      console.error("Error loading hardware components:", err)
      setError(err instanceof Error ? err.message : "Failed to load hardware components")
    } finally {
      setLoading(false)
    }
  }

  const handleCreateComponent = async () => {
    try {
      setSubmitting(true)
      setError(null)

      // Validate required fields
      if (!formData.name || !formData.hardware_category || !formData.manufacturer) {
        throw new Error("Please fill in all required fields")
      }

      const createdComponent = await createHardwareComponent({
        name: formData.name,
        description: formData.description,
        hardware_category: formData.hardware_category,
        brand: formData.manufacturer,
        manufacturer: formData.manufacturer,
        model_number: formData.model_number,
        price: formData.price,
        currency: formData.currency,
        stock_quantity: formData.stock_quantity,
        dimensions: formData.dimensions,
        weight: formData.weight,
        material: formData.material,
        finish: formData.finish,
        color: formData.color,
        installation_notes: formData.installation_notes,
        compatibility_notes: formData.compatibility_notes,
        model_url: formData.model_3d_url,
        model_format: "glb",
        is_active: formData.is_active,
        scale_x: formData.scale_x,
        scale_y: formData.scale_y,
        scale_z: formData.scale_z,
      })

      if (createdComponent) {
        console.log("[v0] Successfully created component:", createdComponent.id)
        setComponents((prev) => [...prev, createdComponent])
        setIsCreateDialogOpen(false)
        resetForm()
      }
    } catch (err) {
      console.error("Error creating component:", err)
      setError(err instanceof Error ? err.message : "Failed to create component")
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdateComponent = async () => {
    if (!editingComponent) return

    try {
      setSubmitting(true)
      setError(null)

      // Mock update - in real implementation, this would call the hardware service
      const updatedComponent: HardwareComponent = {
        ...editingComponent,
        ...formData,
        updated_at: new Date().toISOString(),
      }

      setComponents((prev) => prev.map((comp) => (comp.id === editingComponent.id ? updatedComponent : comp)))
      setEditingComponent(null)
      resetForm()
    } catch (err) {
      console.error("Error updating component:", err)
      setError(err instanceof Error ? err.message : "Failed to update component")
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteComponent = async (id: string) => {
    if (!confirm("Are you sure you want to delete this component?")) return

    try {
      console.log("[v0] Deleting hardware component:", id)
      const success = await deleteHardwareComponent(id)

      if (success) {
        console.log("[v0] Component deleted successfully from database")
        // Remove from local state only after successful database deletion
        setComponents((prev) => prev.filter((comp) => comp.id !== id))
      } else {
        throw new Error("Failed to delete component from database")
      }
    } catch (err) {
      console.error("Error deleting component:", err)
      setError(err instanceof Error ? err.message : "Failed to delete component")
    }
  }

  const handleToggleActive = async (id: string, active: boolean) => {
    try {
      // Mock toggle - in real implementation, this would call the hardware service
      setComponents((prev) =>
        prev.map((comp) =>
          comp.id === id ? { ...comp, is_active: active, updated_at: new Date().toISOString() } : comp,
        ),
      )
    } catch (err) {
      console.error("Error toggling component status:", err)
      setError(err instanceof Error ? err.message : "Failed to toggle component status")
    }
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      hardware_category: "",
      manufacturer: "",
      model_number: "",
      price: 0,
      currency: "EUR",
      stock_quantity: 0,
      dimensions: {},
      weight: undefined,
      material: "",
      finish: "",
      color: "",
      installation_notes: "",
      compatibility_notes: "",
      image_url: "",
      model_3d_url: "",
      product_url: "",
      is_active: true,
      adjustment_range: undefined,
      available_colors: [],
      scale_x: 1.0,
      scale_y: 1.0,
      scale_z: 1.0,
      technical_specs: {},
      height_variants: [], // Reset height_variants
    })
  }

  const startEdit = (component: HardwareComponent) => {
    setEditingComponent(component)
    setFormData({
      name: component.name || "",
      description: component.description || "",
      hardware_category: component.hardware_category || "",
      manufacturer: component.manufacturer || "",
      model_number: component.model_number || "",
      price: component.price || 0,
      currency: component.currency || "EUR",
      stock_quantity: component.stock_quantity || 0,
      dimensions: component.dimensions || {},
      weight: component.weight,
      material: component.material || "",
      finish: component.finish || "",
      color: component.color || "",
      installation_notes: component.installation_notes || "",
      compatibility_notes: component.compatibility_notes || "",
      image_url: component.image_url || "",
      model_3d_url: component.model_3d_url || "",
      product_url: component.product_url || "",
      is_active: component.is_active !== false,
      adjustment_range: component.adjustment_range,
      available_colors: component.available_colors || [],
      scale_x: component.scale_x || 1.0,
      scale_y: component.scale_y || 1.0,
      scale_z: component.scale_z || 1.0,
      technical_specs: component.technical_specs || {},
      height_variants: component.height_variants || [], // Load existing height_variants
    })
  }

  const getStockStatus = (component: HardwareComponent) => {
    if (component.stock_quantity <= 0) {
      return { status: "out", color: "destructive", icon: XCircle }
    } else if (component.stock_quantity <= 10) {
      return { status: "low", color: "warning", icon: AlertTriangle }
    } else {
      return { status: "good", color: "success", icon: CheckCircle }
    }
  }

  const createBlazicLegComponent = async () => {
    try {
      console.log("[v0] Creating new Blazic leg component in database...")

      const blazicLegComponent = {
        name: "Blazic Leg",
        hardware_category: "leg",
        description: "Adjustable steel leg with powder-coated finish",
        manufacturer: "Blazic",
        brand: "Blazic",
        model_number: "NO40-100SSTR",
        price: 12.5,
        currency: "EUR",
        stock_quantity: 100,
        dimensions: { width: 60, depth: 60, height: 100 },
        weight: 0.25,
        material: "Steel",
        finish: "Powder-coated grey structure (RAL 9006)",
        color: "Grey",
        model_url: "/models/round leg 100.glb",
        model_format: "glb",
        is_active: true,
        height_variants: [50, 80, 100, 120], // Define height variants for this leg
        available_colors: ["black", "white", "silver", "grey"], // Define available colors for this leg
      }

      const createdComponent = await createHardwareComponent(blazicLegComponent)

      if (createdComponent) {
        console.log("[v0] Successfully created Blazic leg component:", createdComponent.id)
        setComponents((prev) => [...prev, createdComponent])
      }
    } catch (error) {
      console.error("[v0] Error creating Blazic leg component:", error)
    }
  }

  useEffect(() => {
    // const checkAndCreateBlazicLeg = async () => {
    //   const existingBlazicLeg = components.find((c) => c.model_number === "NO40-100SSTR")
    //   if (!existingBlazicLeg && components.length > 0) {
    //     await createBlazicLegComponent()
    //   }
    // }
    // checkAndCreateBlazicLeg()
  }, [components])

  if (loading) {
    return (
      <div className="container mx-auto p-6 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading hardware components...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Hardware Components</h1>
          <p className="text-gray-500 mt-1">Manage furniture hardware inventory and specifications</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <Plus className="h-4 w-4 mr-2" />
              Add Component
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add Hardware Component</DialogTitle>
              <DialogDescription>Create a new hardware component for your furniture inventory</DialogDescription>
            </DialogHeader>
            <HardwareForm
              formData={formData}
              setFormData={setFormData}
              onSubmit={handleCreateComponent}
              submitting={submitting}
              error={error}
            />
          </DialogContent>
        </Dialog>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="list" className="space-y-6">
        <TabsList>
          <TabsTrigger value="list">Component List</TabsTrigger>
          <TabsTrigger value="inventory">Inventory Status</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
        </TabsList>

        <TabsContent value="list">
          <Card>
            <CardHeader>
              <CardTitle>Hardware Components</CardTitle>
              <CardDescription>Manage your furniture hardware components and their specifications</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Manufacturer</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead>3D Model</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {components.map((component) => {
                    const stockStatus = getStockStatus(component)
                    const StockIcon = stockStatus.icon

                    return (
                      <TableRow key={component.id}>
                        <TableCell className="font-medium">{component.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{component.hardware_category?.replace("_", " ") || "N/A"}</Badge>
                        </TableCell>
                        <TableCell>{component.manufacturer || "N/A"}</TableCell>
                        <TableCell>{component.model_number || "N/A"}</TableCell>
                        <TableCell>
                          {component.model_3d_url ? (
                            <div className="flex items-center space-x-2">
                              <Badge variant="default">Available</Badge>
                              <Button variant="outline" size="sm" onClick={() => setViewing3D(component)}>
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <Badge variant="secondary">None</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {component.currency} {component.price?.toFixed(2) || "0.00"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <StockIcon
                              className={`h-4 w-4 ${
                                stockStatus.status === "good"
                                  ? "text-green-500"
                                  : stockStatus.status === "low"
                                    ? "text-yellow-500"
                                    : "text-red-500"
                              }`}
                            />
                            <span>{component.stock_quantity || 0}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={component.is_active ? "default" : "secondary"}>
                            {component.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button variant="outline" size="sm" onClick={() => startEdit(component)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleToggleActive(component.id, !component.is_active)}
                            >
                              {component.is_active ? (
                                <XCircle className="h-4 w-4" />
                              ) : (
                                <CheckCircle className="h-4 w-4" />
                              )}
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => handleDeleteComponent(component.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="inventory">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <CheckCircle className="h-5 w-5 mr-2 text-green-500" />
                  In Stock
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{components.filter((c) => c.stock_quantity > 10).length}</div>
                <p className="text-sm text-gray-500">Components with adequate stock</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <AlertTriangle className="h-5 w-5 mr-2 text-yellow-500" />
                  Low Stock
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {components.filter((c) => c.stock_quantity > 0 && c.stock_quantity <= 10).length}
                </div>
                <p className="text-sm text-gray-500">Components running low</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <XCircle className="h-5 w-5 mr-2 text-red-500" />
                  Out of Stock
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{components.filter((c) => c.stock_quantity <= 0).length}</div>
                <p className="text-sm text-gray-500">Components out of stock</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="categories">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {HARDWARE_CATEGORIES.map((category) => {
              const categoryCount = components.filter((c) => c.hardware_category === category).length
              return (
                <Card key={category}>
                  <CardHeader>
                    <CardTitle className="capitalize">{category.replace("_", " ")}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{categoryCount}</div>
                    <p className="text-sm text-gray-500">Components</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={!!editingComponent} onOpenChange={() => setEditingComponent(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Hardware Component</DialogTitle>
            <DialogDescription>Update the hardware component details</DialogDescription>
          </DialogHeader>
          <HardwareForm
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleUpdateComponent}
            submitting={submitting}
            error={error}
            isEditing={true}
            editingComponent={editingComponent}
          />
        </DialogContent>
      </Dialog>

      {/* 3D Viewer Dialog */}
      {viewing3D && (
        <Hardware3DViewer
          component={viewing3D}
          open={!!viewing3D}
          onOpenChange={(open) => !open && setViewing3D(null)}
        />
      )}
    </div>
  )
}

// Hardware Form Component
interface HardwareFormProps {
  formData: HardwareFormData
  setFormData: (data: HardwareFormData) => void
  onSubmit: () => void
  submitting: boolean
  error: string | null
  isEditing?: boolean
  editingComponent?: HardwareComponent | null
}

function HardwareForm({
  formData,
  setFormData,
  onSubmit,
  submitting,
  error,
  isEditing = false,
  editingComponent,
}: HardwareFormProps) {
  const [modelFile, setModelFile] = useState<File | null>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [uploadingModel, setUploadingModel] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const updateFormData = (field: keyof HardwareFormData, value: any) => {
    setFormData({ ...formData, [field]: value })
  }

  const updateDimensions = (field: keyof HardwareFormData["dimensions"], value: number | undefined) => {
    setFormData({
      ...formData,
      dimensions: { ...formData.dimensions, [field]: value },
    })
  }

  const handleModelFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const validExtensions = [".glb", ".gltf", ".obj", ".stl", ".fbx"]
      const fileExt = "." + file.name.split(".").pop()?.toLowerCase()
      if (!validExtensions.includes(fileExt)) {
        setUploadError(`Invalid file type. Supported: ${validExtensions.join(", ")}`)
        return
      }
      if (file.size > 50 * 1024 * 1024) {
        setUploadError("File too large. Maximum size: 50MB")
        return
      }
      setModelFile(file)
      setUploadError(null)
    }
  }

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const validExtensions = [".jpg", ".jpeg", ".png", ".webp"]
      const fileExt = "." + file.name.split(".").pop()?.toLowerCase()
      if (!validExtensions.includes(fileExt)) {
        setUploadError(`Invalid file type. Supported: ${validExtensions.join(", ")}`)
        return
      }
      if (file.size > 10 * 1024 * 1024) {
        setUploadError("File too large. Maximum size: 10MB")
        return
      }
      setImageFile(file)
      setUploadError(null)
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {uploadError && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{uploadError}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">Name *</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => updateFormData("name", e.target.value)}
            placeholder="Component name"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="hardware_category">Category *</Label>
          <Select
            value={formData.hardware_category}
            onValueChange={(value) => updateFormData("hardware_category", value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {HARDWARE_CATEGORIES.map((category) => (
                <SelectItem key={category} value={category}>
                  {category.replace("_", " ").charAt(0).toUpperCase() + category.replace("_", " ").slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="manufacturer">Manufacturer *</Label>
          <Input
            id="manufacturer"
            value={formData.manufacturer}
            onChange={(e) => updateFormData("manufacturer", e.target.value)}
            placeholder="Manufacturer name"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="model_number">Model Number</Label>
          <Input
            id="model_number"
            value={formData.model_number}
            onChange={(e) => updateFormData("model_number", e.target.value)}
            placeholder="Model number"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="price">Price ({formData.currency})</Label>
          <Input
            id="price"
            type="number"
            step="0.01"
            min="0"
            value={formData.price}
            onChange={(e) => updateFormData("price", Number.parseFloat(e.target.value) || 0)}
            placeholder="0.00"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="stock_quantity">Stock Quantity</Label>
          <Input
            id="stock_quantity"
            type="number"
            min="0"
            value={formData.stock_quantity}
            onChange={(e) => updateFormData("stock_quantity", Number.parseInt(e.target.value) || 0)}
            placeholder="0"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="material">Material</Label>
          <Select value={formData.material} onValueChange={(value) => updateFormData("material", value)}>
            <SelectTrigger>
              <SelectValue placeholder="Select material" />
            </SelectTrigger>
            <SelectContent>
              {HARDWARE_MATERIALS.map((material) => (
                <SelectItem key={material} value={material}>
                  {material.replace("_", " ").charAt(0).toUpperCase() + material.replace("_", " ").slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="finish">Finish</Label>
          <Select value={formData.finish} onValueChange={(value) => updateFormData("finish", value)}>
            <SelectTrigger>
              <SelectValue placeholder="Select finish" />
            </SelectTrigger>
            <SelectContent>
              {HARDWARE_FINISHES.map((finish) => (
                <SelectItem key={finish} value={finish}>
                  {finish.replace("_", " ").charAt(0).toUpperCase() + finish.replace("_", " ").slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="color">Color</Label>
          <Input
            id="color"
            value={formData.color}
            onChange={(e) => updateFormData("color", e.target.value)}
            placeholder="Color description"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="weight">Weight (kg)</Label>
          <Input
            id="weight"
            type="number"
            step="0.01"
            min="0"
            value={formData.weight || ""}
            onChange={(e) => updateFormData("weight", e.target.value ? Number.parseFloat(e.target.value) : undefined)}
            placeholder="0.00"
          />
        </div>
      </div>

      <div className="space-y-4">
        <Label>Dimensions (mm)</Label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-2">
            <Label htmlFor="width">Width</Label>
            <Input
              id="width"
              type="number"
              min="0"
              value={formData.dimensions.width || ""}
              onChange={(e) =>
                updateDimensions("width", e.target.value ? Number.parseFloat(e.target.value) : undefined)
              }
              placeholder="0"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="height">Height</Label>
            <Input
              id="height"
              type="number"
              min="0"
              value={formData.dimensions.height || ""}
              onChange={(e) =>
                updateDimensions("height", e.target.value ? Number.parseFloat(e.target.value) : undefined)
              }
              placeholder="0"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="depth">Depth</Label>
            <Input
              id="depth"
              type="number"
              min="0"
              value={formData.dimensions.depth || ""}
              onChange={(e) =>
                updateDimensions("depth", e.target.value ? Number.parseFloat(e.target.value) : undefined)
              }
              placeholder="0"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="diameter">Diameter</Label>
            <Input
              id="diameter"
              type="number"
              min="0"
              value={formData.dimensions.diameter || ""}
              onChange={(e) =>
                updateDimensions("diameter", e.target.value ? Number.parseFloat(e.target.value) : undefined)
              }
              placeholder="0"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="flange_size">Flange Size</Label>
            <Input
              id="flange_size"
              type="number"
              min="0"
              value={formData.dimensions.flange_size || ""}
              onChange={(e) =>
                updateDimensions("flange_size", e.target.value ? Number.parseFloat(e.target.value) : undefined)
              }
              placeholder="0"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="thread_pitch">Thread Pitch</Label>
            <Input
              id="thread_pitch"
              type="number"
              min="0"
              value={formData.dimensions.thread_pitch || ""}
              onChange={(e) =>
                updateDimensions("thread_pitch", e.target.value ? Number.parseFloat(e.target.value) : undefined)
              }
              placeholder="0"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="adjustment_range">Adjustment Range</Label>
            <Input
              id="adjustment_range"
              type="number"
              min="0"
              value={formData.dimensions.adjustment_range || ""}
              onChange={(e) =>
                updateDimensions("adjustment_range", e.target.value ? Number.parseFloat(e.target.value) : undefined)
              }
              placeholder="0"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => updateFormData("description", e.target.value)}
          placeholder="Component description"
          rows={3}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="installation_notes">Installation Notes</Label>
        <Textarea
          id="installation_notes"
          value={formData.installation_notes}
          onChange={(e) => updateFormData("installation_notes", e.target.value)}
          placeholder="Installation instructions and notes"
          rows={2}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="compatibility_notes">Compatibility Notes</Label>
        <Textarea
          id="compatibility_notes"
          value={formData.compatibility_notes}
          onChange={(e) => updateFormData("compatibility_notes", e.target.value)}
          placeholder="Compatibility information"
          rows={2}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="image_url">Image URL</Label>
          <Input
            id="image_url"
            value={formData.image_url}
            onChange={(e) => updateFormData("image_url", e.target.value)}
            placeholder="https://..."
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="model_3d_url">3D Model URL</Label>
          <Input
            id="model_3d_url"
            value={formData.model_3d_url}
            onChange={(e) => updateFormData("model_3d_url", e.target.value)}
            placeholder="https://..."
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Input
            id="currency"
            value={formData.currency}
            onChange={(e) => updateFormData("currency", e.target.value)}
            placeholder="EUR"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="product_url">Product URL</Label>
          <Input
            id="product_url"
            value={formData.product_url}
            onChange={(e) => updateFormData("product_url", e.target.value)}
            placeholder="https://..."
          />
        </div>
      </div>

      {!isEditing && (
        <div className="space-y-4 border rounded-lg p-4 bg-muted/30">
          <Label className="text-base font-semibold flex items-center gap-2">
            <Upload className="h-4 w-4" />
            File Uploads (Optional)
          </Label>
          <p className="text-sm text-muted-foreground">
            You can upload files after creating the component, or provide URLs above.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="model_file">3D Model File</Label>
              <Input
                id="model_file"
                type="file"
                accept=".glb,.gltf,.obj,.stl,.fbx"
                onChange={handleModelFileChange}
                className="cursor-pointer"
              />
              <p className="text-xs text-muted-foreground">Supported: .glb, .gltf, .obj, .stl, .fbx (Max: 50MB)</p>
              {modelFile && (
                <p className="text-xs text-green-600">
                  Selected: {modelFile.name} ({(modelFile.size / 1024 / 1024).toFixed(2)}MB)
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="image_file">Product Image</Label>
              <Input
                id="image_file"
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                onChange={handleImageFileChange}
                className="cursor-pointer"
              />
              <p className="text-xs text-muted-foreground">Supported: .jpg, .jpeg, .png, .webp (Max: 10MB)</p>
              {imageFile && (
                <p className="text-xs text-green-600">
                  Selected: {imageFile.name} ({(imageFile.size / 1024 / 1024).toFixed(2)}MB)
                </p>
              )}
            </div>
          </div>

          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Files will be uploaded after the component is created. You can also upload files later from the edit
              dialog.
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* File Upload Section - only show for existing components */}
      {isEditing && editingComponent && (
        <div className="space-y-4">
          <Label>File Uploads</Label>
          <HardwareModelUpload
            hardware={editingComponent}
            onUploadComplete={(url, type) => {
              if (type === "image") {
                updateFormData("image_url", url)
              } else if (type === "model") {
                updateFormData("model_3d_url", url)
              }
            }}
            onUploadError={(err) => {
              console.error("Upload error:", err)
              setUploadError(err)
            }}
          />
        </div>
      )}

      {/* Additional Fields for Adjustable Furniture Leg */}
      {isEditing && editingComponent && editingComponent.hardware_category === "leg" && (
        <div className="space-y-4">
          <Label>Adjustment Range (mm)</Label>
          <Input
            id="adjustment_range"
            type="number"
            min="0"
            value={formData.adjustment_range || ""}
            onChange={(e) =>
              updateFormData("adjustment_range", e.target.value ? Number.parseInt(e.target.value) : undefined)
            }
            placeholder="0"
          />
        </div>
      )}

      {isEditing && editingComponent && editingComponent.hardware_category === "leg" && (
        <div className="space-y-4">
          <Label>Available Colors</Label>
          <Select
            value={formData.color}
            onValueChange={(value) => {
              updateFormData("color", value)
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select colors" />
            </SelectTrigger>
            <SelectContent>
              {formData.available_colors?.map((color) => (
                <SelectItem key={color} value={color}>
                  {color.charAt(0).toUpperCase() + color.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {isEditing && editingComponent && editingComponent.hardware_category === "leg" && (
        <div className="space-y-4">
          <Label>Height Variants (mm)</Label>
          <Select
            value={formData.dimensions.height?.toString()} // Assuming height is one of the variants
            onValueChange={(value) => {
              const height = Number.parseInt(value)
              updateDimensions("height", height)
              // Also update formData.height_variants if needed, though it's less common for height to be directly set here
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select height variants" />
            </SelectTrigger>
            <SelectContent>
              {formData.height_variants?.map((height) => (
                <SelectItem key={height} value={height.toString()}>
                  {height}mm
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="flex items-center space-x-2">
        <input
          type="checkbox"
          id="is_active"
          checked={formData.is_active}
          onChange={(e) => updateFormData("is_active", e.target.checked)}
          className="rounded"
        />
        <Label htmlFor="is_active">Active</Label>
      </div>

      {/* Added scale fields for 3D model scaling */}
      {isEditing && editingComponent && (
        <div className="space-y-2 col-span-2">
          <Label>3D Model Scale (for adjusting imported models)</Label>
          <p className="text-sm text-muted-foreground">
            Adjust the scale of your 3D model. For example, if you upload a 100mm model but need 120mm, set Y scale to
            1.2
          </p>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="scale_x">Scale X</Label>
              <Input
                id="scale_x"
                type="number"
                step="0.01"
                min="0.01"
                max="10"
                value={formData.scale_x || 1.0}
                onChange={(e) => updateFormData("scale_x", Number.parseFloat(e.target.value) || 1.0)}
                placeholder="1.0"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="scale_y">Scale Y (Height)</Label>
              <Input
                id="scale_y"
                type="number"
                step="0.01"
                min="0.01"
                max="10"
                value={formData.scale_y || 1.0}
                onChange={(e) => updateFormData("scale_y", Number.parseFloat(e.target.value) || 1.0)}
                placeholder="1.0"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="scale_z">Scale Z</Label>
              <Input
                id="scale_z"
                type="number"
                step="0.01"
                min="0.01"
                max="10"
                value={formData.scale_z || 1.0}
                onChange={(e) => updateFormData("scale_z", Number.parseFloat(e.target.value) || 1.0)}
                placeholder="1.0"
              />
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={() => window.location.reload()}>
          Cancel
        </Button>
        <Button type="button" onClick={onSubmit} disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {isEditing ? "Update" : "Create"} Component
        </Button>
      </div>
    </div>
  )
}
