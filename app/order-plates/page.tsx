"use client"

import { useState, useEffect } from "react"
import { Plus, Trash2, ShoppingCart, Info, ChevronDown, ChevronRight, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getSupabaseClient, getCurrentUserId, isAuthenticated } from "@/utils/supabase-client"
import { isSupabaseConfigured } from "@/lib/env-check"
import { useRouter } from "next/navigation"

// Types
interface PlateOrder {
  id?: string
  user_id?: string
  material: string
  thickness: number
  length_cm: number
  width_cm: number
  quantity: number
  length_edge: string
  width_edge: string
  area_m2: number
  price: number
  notes?: string
  created_at?: string
}

interface DimensionLine {
  id: string
  quantity: number
  length_cm: number
  width_cm: number
  length_edge: string
  width_edge: string
  notes: string
}

interface Material {
  name: string
  basePrice: number
  color: string
  description: string
  image: string
  properties: string[]
  applications: string[]
}

// Constants
const MATERIALS: Material[] = [
  {
    name: "Chipboard White",
    basePrice: 18,
    color: "#F8F9FA",
    description: "Melamine-faced chipboard, white finish",
    image: "/placeholder.svg?height=200&width=200&text=White+Chipboard",
    properties: ["Moisture resistant", "Easy to clean", "Smooth surface", "Lightweight"],
    applications: ["Kitchen cabinets", "Office furniture", "Shelving", "Interior panels"],
  },
  {
    name: "Chipboard Oak",
    basePrice: 22,
    color: "#D2B48C",
    description: "Oak-effect melamine chipboard",
    image: "/placeholder.svg?height=200&width=200&text=Oak+Chipboard",
    properties: ["Wood grain texture", "Durable finish", "Scratch resistant", "Natural appearance"],
    applications: ["Living room furniture", "Bedroom sets", "Dining tables", "Decorative panels"],
  },
  {
    name: "MDF",
    basePrice: 15,
    color: "#8B7355",
    description: "Medium-density fiberboard, raw finish",
    image: "/placeholder.svg?height=200&width=200&text=MDF+Board",
    properties: ["Smooth surface", "Easy to machine", "Paint-ready", "Consistent density"],
    applications: ["Painted furniture", "Moldings", "Craft projects", "Speaker boxes"],
  },
  {
    name: "Plywood Birch",
    basePrice: 28,
    color: "#F5DEB3",
    description: "Baltic birch plywood, natural finish",
    image: "/placeholder.svg?height=200&width=200&text=Birch+Plywood",
    properties: ["High strength", "Beautiful grain", "Void-free core", "Premium quality"],
    applications: ["Furniture making", "Cabinetry", "Architectural millwork", "High-end projects"],
  },
  {
    name: "OSB",
    basePrice: 12,
    color: "#DEB887",
    description: "Oriented strand board, structural grade",
    image: "/placeholder.svg?height=200&width=200&text=OSB+Board",
    properties: ["Structural strength", "Cost effective", "Moisture resistant", "Large panels"],
    applications: ["Construction", "Subflooring", "Wall sheathing", "Temporary structures"],
  },
]

const THICKNESSES = [
  { value: 6, label: "6mm", modifier: 0, description: "Thin panels, backing" },
  { value: 9, label: "9mm", modifier: 2, description: "Light shelving, drawer bottoms" },
  { value: 12, label: "12mm", modifier: 4, description: "Standard shelving, panels" },
  { value: 16, label: "16mm", modifier: 6, description: "Heavy duty shelving" },
  { value: 18, label: "18mm", modifier: 8, description: "Worktops, thick shelves" },
  { value: 22, label: "22mm", modifier: 10, description: "Heavy worktops, structural" },
  { value: 25, label: "25mm", modifier: 12, description: "Extra thick worktops" },
  { value: 30, label: "30mm", modifier: 15, description: "Industrial applications" },
]

const EDGE_OPTIONS = [
  { value: "none", label: "No Edge", icon: "⬜", price: 0, description: "Raw cut edge" },
  { value: "single", label: "Single Edge", icon: "📏", price: 2, description: "One edge banded" },
  { value: "double", label: "Double Edge", icon: "📐", price: 4, description: "Both edges banded" },
]

export default function OrderPlatesPage() {
  // Step management
  const [currentStep, setCurrentStep] = useState(1)
  const [completedSteps, setCompletedSteps] = useState<number[]>([])

  // Form state
  const [selectedMaterial, setSelectedMaterial] = useState<string>("")
  const [selectedThickness, setSelectedThickness] = useState<number>(16)

  // Dimensions state
  const [dimensionLines, setDimensionLines] = useState<DimensionLine[]>([
    {
      id: "line_1",
      quantity: 1,
      length_cm: 100,
      width_cm: 60,
      length_edge: "none",
      width_edge: "none",
      notes: "",
    },
  ])
  const [selectedLineId, setSelectedLineId] = useState<string>("line_1")

  // Order management state
  const [orders, setOrders] = useState<PlateOrder[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [isUserAuthenticated, setIsUserAuthenticated] = useState(false)
  const [supabaseAvailable, setSupabaseAvailable] = useState(false)

  const router = useRouter()

  // Initialize component
  useEffect(() => {
    const initializeComponent = async () => {
      setSupabaseAvailable(isSupabaseConfigured())

      if (isSupabaseConfigured()) {
        const authenticated = await isAuthenticated()
        setIsUserAuthenticated(authenticated)
        await loadOrders()
      } else {
        loadOrdersFromLocalStorage()
      }
    }

    initializeComponent()
  }, [])

  // Load orders from Supabase or localStorage
  const loadOrders = async () => {
    if (!supabaseAvailable) {
      loadOrdersFromLocalStorage()
      return
    }

    try {
      setLoading(true)
      const supabase = getSupabaseClient()
      const userId = await getCurrentUserId()

      if (userId) {
        const { data, error } = await supabase
          .from("plate_orders")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })

        if (error) throw error
        setOrders(data || [])
      } else {
        loadOrdersFromLocalStorage()
      }
    } catch (err) {
      console.error("Error loading orders:", err)
      setError("Failed to load orders")
      loadOrdersFromLocalStorage()
    } finally {
      setLoading(false)
    }
  }

  // Load orders from localStorage
  const loadOrdersFromLocalStorage = () => {
    try {
      const savedOrders = localStorage.getItem("plate_orders")
      if (savedOrders) {
        setOrders(JSON.parse(savedOrders))
      }
    } catch (err) {
      console.error("Error loading from localStorage:", err)
    }
  }

  // Save orders to localStorage
  const saveOrdersToLocalStorage = (updatedOrders: PlateOrder[]) => {
    try {
      localStorage.setItem("plate_orders", JSON.stringify(updatedOrders))
    } catch (err) {
      console.error("Error saving to localStorage:", err)
    }
  }

  // Step management functions
  const completeStep = (step: number) => {
    if (!completedSteps.includes(step)) {
      setCompletedSteps([...completedSteps, step])
    }
    if (step < 3) {
      setCurrentStep(step + 1)
    }
  }

  const goToStep = (step: number) => {
    if (step === 1 || completedSteps.includes(step - 1)) {
      setCurrentStep(step)
    }
  }

  // Material selection
  const selectMaterial = (material: string) => {
    setSelectedMaterial(material)
    completeStep(1)
  }

  // Thickness selection
  const selectThickness = (thickness: number) => {
    setSelectedThickness(thickness)
    completeStep(2)
  }

  // Dimension line management
  const addDimensionLine = () => {
    const newLine: DimensionLine = {
      id: `line_${Date.now()}`,
      quantity: 1,
      length_cm: 100,
      width_cm: 60,
      length_edge: "none",
      width_edge: "none",
      notes: "",
    }
    setDimensionLines([...dimensionLines, newLine])
    setSelectedLineId(newLine.id)
  }

  const removeDimensionLine = (lineId: string) => {
    if (dimensionLines.length > 1) {
      const updatedLines = dimensionLines.filter((line) => line.id !== lineId)
      setDimensionLines(updatedLines)
      if (selectedLineId === lineId) {
        setSelectedLineId(updatedLines[0]?.id || "")
      }
    }
  }

  const updateDimensionLine = (lineId: string, field: keyof DimensionLine, value: any) => {
    setDimensionLines(dimensionLines.map((line) => (line.id === lineId ? { ...line, [field]: value } : line)))
  }

  // Calculate order for dimension line
  const calculateLineOrder = (line: DimensionLine) => {
    if (!selectedMaterial) return { area: 0, price: 0 }

    const material = MATERIALS.find((m) => m.name === selectedMaterial)
    const thickness = THICKNESSES.find((t) => t.value === selectedThickness)
    const lengthEdge = EDGE_OPTIONS.find((e) => e.value === line.length_edge)
    const widthEdge = EDGE_OPTIONS.find((e) => e.value === line.width_edge)

    if (!material || !thickness || !lengthEdge || !widthEdge) {
      return { area: 0, price: 0 }
    }

    // Calculate area in m²
    const area = (line.length_cm * line.width_cm * line.quantity) / 10000

    // Calculate price
    const pricePerM2 = material.basePrice + thickness.modifier + lengthEdge.price + widthEdge.price
    const totalPrice = pricePerM2 * area

    return { area: Number(area.toFixed(4)), price: Number(totalPrice.toFixed(2)) }
  }

  // Calculate totals
  const calculateTotals = () => {
    return dimensionLines.reduce(
      (totals, line) => {
        const { area, price } = calculateLineOrder(line)
        return {
          area: totals.area + area,
          price: totals.price + price,
        }
      },
      { area: 0, price: 0 },
    )
  }

  // Add orders to database
  const addOrdersToDatabase = async () => {
    if (!selectedMaterial) {
      setError("Please complete all steps")
      return
    }

    try {
      setLoading(true)
      setError("")

      const ordersToAdd = dimensionLines.map((line) => {
        const { area, price } = calculateLineOrder(line)
        return {
          material: selectedMaterial,
          thickness: selectedThickness,
          length_cm: line.length_cm,
          width_cm: line.width_cm,
          quantity: line.quantity,
          length_edge: line.length_edge,
          width_edge: line.width_edge,
          area_m2: area,
          price,
          notes: line.notes,
        }
      })

      for (const order of ordersToAdd) {
        await addOrderToDatabase(order)
      }

      // Reset form
      setDimensionLines([
        {
          id: "line_1",
          quantity: 1,
          length_cm: 100,
          width_cm: 60,
          length_edge: "none",
          width_edge: "none",
          notes: "",
        },
      ])
      setSelectedLineId("line_1")
      setCurrentStep(1)
      setCompletedSteps([])
      setSelectedMaterial("")
      setSelectedThickness(16)
    } catch (err) {
      console.error("Error adding orders:", err)
      setError("Failed to add orders")
    } finally {
      setLoading(false)
    }
  }

  // Add order to database
  const addOrderToDatabase = async (orderData: Omit<PlateOrder, "id" | "user_id" | "created_at">) => {
    if (supabaseAvailable && isUserAuthenticated) {
      // Save to Supabase
      const supabase = getSupabaseClient()
      const userId = await getCurrentUserId()

      const { data, error } = await supabase
        .from("plate_orders")
        .insert([{ ...orderData, user_id: userId }])
        .select()
        .single()

      if (error) throw error

      setOrders((prev) => [data, ...prev])
    } else {
      // Save to localStorage
      const orderWithId = {
        ...orderData,
        id: `local_${Date.now()}_${Math.random()}`,
        created_at: new Date().toISOString(),
      }
      const updatedOrders = [orderWithId, ...orders]
      setOrders(updatedOrders)
      saveOrdersToLocalStorage(updatedOrders)
    }
  }

  // Delete order
  const deleteOrder = async (orderId: string) => {
    try {
      setLoading(true)
      setError("")

      if (supabaseAvailable && isUserAuthenticated && !orderId.startsWith("local_")) {
        const supabase = getSupabaseClient()
        const { error } = await supabase.from("plate_orders").delete().eq("id", orderId)
        if (error) throw error
      }

      const updatedOrders = orders.filter((order) => order.id !== orderId)
      setOrders(updatedOrders)

      if (!supabaseAvailable || !isUserAuthenticated) {
        saveOrdersToLocalStorage(updatedOrders)
      }
    } catch (err) {
      console.error("Error deleting order:", err)
      setError("Failed to delete order")
    } finally {
      setLoading(false)
    }
  }

  // Edge button component
  const EdgeButton = ({
    type,
    value,
    selected,
    onClick,
  }: {
    type: "length" | "width"
    value: string
    selected: boolean
    onClick: () => void
  }) => {
    const option = EDGE_OPTIONS.find((e) => e.value === value)
    if (!option) return null

    const isLength = type === "length"

    return (
      <button
        onClick={onClick}
        className={`p-1.5 border rounded transition-all hover:border-teal-400 ${
          selected ? "border-teal-500 bg-teal-50" : "border-gray-300 bg-white"
        }`}
        title={option.label}
      >
        <div className={`w-5 h-5 border-2 border-gray-400 relative`}>
          {value === "single" && (
            <div
              className={`absolute ${
                isLength ? "top-0 left-0 w-full h-1 bg-red-500" : "left-0 top-0 w-1 h-full bg-red-500"
              }`}
            />
          )}
          {value === "double" && (
            <>
              <div
                className={`absolute ${
                  isLength ? "top-0 left-0 w-full h-1 bg-red-500" : "left-0 top-0 w-1 h-full bg-red-500"
                }`}
              />
              <div
                className={`absolute ${
                  isLength ? "bottom-0 left-0 w-full h-1 bg-red-500" : "right-0 top-0 w-1 h-full bg-red-500"
                }`}
              />
            </>
          )}
        </div>
      </button>
    )
  }

  const selectedLine = dimensionLines.find((line) => line.id === selectedLineId)
  const totals = calculateTotals()
  const selectedMaterialData = MATERIALS.find((m) => m.name === selectedMaterial)
  const selectedThicknessData = THICKNESSES.find((t) => t.value === selectedThickness)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Breadcrumb */}
      <div className="bg-white border-b">
        <div className="container py-3">
          <nav className="text-sm text-gray-600">
            <span>Home</span>
            <span className="mx-2">/</span>
            <span>Wood and sheet material</span>
            <span className="mx-2">/</span>
            <span className="text-gray-900 font-medium">Order Plates</span>
          </nav>
        </div>
      </div>

      <div className="container py-6">
        <div className="max-w-7xl mx-auto">
          {/* Authentication Notice */}
          {!supabaseAvailable && (
            <Alert className="mb-6 bg-blue-50 border-blue-200">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                Demo mode: Orders are saved locally. Set up database connection for full functionality.
              </AlertDescription>
            </Alert>
          )}

          {supabaseAvailable && !isUserAuthenticated && (
            <Alert className="mb-6 bg-amber-50 border-amber-200">
              <Info className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-800">
                <span className="mr-2">Sign in to save your orders permanently.</span>
                <Button
                  variant="link"
                  className="p-0 h-auto text-amber-700 underline"
                  onClick={() => router.push("/auth")}
                >
                  Sign In
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {error && (
            <Alert variant="destructive" className="mb-6 bg-red-50 border-red-200">
              <AlertDescription className="text-red-800">{error}</AlertDescription>
            </Alert>
          )}

          {/* Main Layout - 3/4 screen width with left preview and right selection */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 w-full max-w-none">
            {/* Left Side - Material Preview (1/4) */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-sm border p-6 sticky top-6">
                <h3 className="text-lg font-semibold mb-4">Material Preview</h3>

                {selectedMaterial ? (
                  <div className="space-y-4">
                    {/* Material Image */}
                    <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                      <img
                        src={selectedMaterialData?.image || "/placeholder.svg"}
                        alt={selectedMaterial}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Material Details */}
                    <div className="space-y-3">
                      <div>
                        <h4 className="font-semibold text-gray-900">{selectedMaterial}</h4>
                        <p className="text-sm text-gray-600">{selectedMaterialData?.description}</p>
                      </div>

                      {/* Thickness Info */}
                      {completedSteps.includes(1) && (
                        <div className="bg-gray-50 p-3 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium">Thickness:</span>
                            <span className="text-sm font-semibold">{selectedThickness}mm</span>
                          </div>
                          <p className="text-xs text-gray-600">{selectedThicknessData?.description}</p>
                        </div>
                      )}

                      {/* Pricing */}
                      <div className="bg-teal-50 p-3 rounded-lg">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium">Base Price:</span>
                          <span className="text-sm font-semibold text-teal-600">
                            €{selectedMaterialData?.basePrice}/m²
                          </span>
                        </div>
                        {completedSteps.includes(1) && selectedThicknessData && selectedThicknessData.modifier > 0 && (
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-600">Thickness modifier:</span>
                            <span className="text-xs text-teal-600">+€{selectedThicknessData.modifier}/m²</span>
                          </div>
                        )}
                      </div>

                      {/* Properties */}
                      <div>
                        <h5 className="text-sm font-medium mb-2">Properties:</h5>
                        <div className="space-y-1">
                          {selectedMaterialData?.properties.map((property, index) => (
                            <div key={index} className="flex items-center gap-2">
                              <div className="w-1.5 h-1.5 bg-teal-500 rounded-full"></div>
                              <span className="text-xs text-gray-600">{property}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Applications */}
                      <div>
                        <h5 className="text-sm font-medium mb-2">Applications:</h5>
                        <div className="space-y-1">
                          {selectedMaterialData?.applications.map((application, index) => (
                            <div key={index} className="flex items-center gap-2">
                              <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                              <span className="text-xs text-gray-600">{application}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Current Order Summary */}
                      {completedSteps.includes(2) && totals.area > 0 && (
                        <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                          <h5 className="text-sm font-medium mb-2 text-green-800">Current Order:</h5>
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-green-700">Total Area:</span>
                              <span className="font-semibold text-green-800">{totals.area.toFixed(4)} m²</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-green-700">Total Price:</span>
                              <span className="font-semibold text-green-800">€{totals.price.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-green-700">Lines:</span>
                              <span className="font-semibold text-green-800">{dimensionLines.length}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-gray-500 py-8">
                    <div className="w-16 h-16 bg-gray-200 rounded-lg mx-auto mb-3 flex items-center justify-center">
                      <Info className="h-8 w-8 text-gray-400" />
                    </div>
                    <p className="text-sm">Select a material to see preview and details</p>
                  </div>
                )}
              </div>
            </div>

            {/* Right Side - Selection Steps (3/4) */}
            <div className="lg:col-span-3">
              <div className="space-y-6">
                {/* Step 1: Material Selection */}
                <Card>
                  <CardHeader className="cursor-pointer" onClick={() => goToStep(1)}>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                            completedSteps.includes(1)
                              ? "bg-green-500 text-white"
                              : currentStep === 1
                                ? "bg-teal-500 text-white"
                                : "bg-gray-200 text-gray-600"
                          }`}
                        >
                          1
                        </div>
                        <span>Select Material</span>
                        {selectedMaterial && (
                          <Badge variant="secondary" className="bg-teal-100 text-teal-800">
                            {selectedMaterial}
                          </Badge>
                        )}
                      </div>
                      {currentStep === 1 ? <ChevronDown className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                    </CardTitle>
                  </CardHeader>
                  {currentStep === 1 && (
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {MATERIALS.map((material) => (
                          <button
                            key={material.name}
                            onClick={() => selectMaterial(material.name)}
                            className={`p-4 border-2 rounded-lg text-left transition-all hover:border-teal-300 ${
                              selectedMaterial === material.name
                                ? "border-teal-500 bg-teal-50"
                                : "border-gray-200 bg-white"
                            }`}
                          >
                            <div className="space-y-3">
                              <img
                                src={material.image || "/placeholder.svg"}
                                alt={material.name}
                                className="w-full h-24 rounded border object-cover"
                              />
                              <div>
                                <div className="font-medium text-gray-900">{material.name}</div>
                                <div className="text-sm text-gray-600 line-clamp-2">{material.description}</div>
                                <div className="text-sm font-semibold text-teal-600 mt-1">€{material.basePrice}/m²</div>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </CardContent>
                  )}
                </Card>

                {/* Step 2: Thickness Selection */}
                <Card>
                  <CardHeader
                    className={`cursor-pointer ${!completedSteps.includes(1) ? "opacity-50 cursor-not-allowed" : ""}`}
                    onClick={() => goToStep(2)}
                  >
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                            completedSteps.includes(2)
                              ? "bg-green-500 text-white"
                              : currentStep === 2
                                ? "bg-teal-500 text-white"
                                : "bg-gray-200 text-gray-600"
                          }`}
                        >
                          2
                        </div>
                        <span>Select Thickness</span>
                        {completedSteps.includes(2) && (
                          <Badge variant="secondary" className="bg-teal-100 text-teal-800">
                            {selectedThickness}mm
                          </Badge>
                        )}
                      </div>
                      {currentStep === 2 ? <ChevronDown className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                    </CardTitle>
                  </CardHeader>
                  {currentStep === 2 && completedSteps.includes(1) && (
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                        {THICKNESSES.map((thickness) => (
                          <button
                            key={thickness.value}
                            onClick={() => selectThickness(thickness.value)}
                            className={`p-4 border-2 rounded-lg text-center transition-all hover:border-teal-300 ${
                              selectedThickness === thickness.value
                                ? "border-teal-500 bg-teal-50"
                                : "border-gray-200 bg-white"
                            }`}
                          >
                            <div className="font-medium text-sm">{thickness.label}</div>
                            <div className="text-xs text-gray-500 mt-1">{thickness.description}</div>
                            {thickness.modifier > 0 && (
                              <div className="text-xs text-teal-600 mt-1">+€{thickness.modifier}</div>
                            )}
                          </button>
                        ))}
                      </div>
                    </CardContent>
                  )}
                </Card>

                {/* Step 3: Dimensions */}
                <Card>
                  <CardHeader
                    className={`cursor-pointer ${!completedSteps.includes(2) ? "opacity-50 cursor-not-allowed" : ""}`}
                    onClick={() => goToStep(3)}
                  >
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                            currentStep === 3 ? "bg-teal-500 text-white" : "bg-gray-200 text-gray-600"
                          }`}
                        >
                          3
                        </div>
                        <span>Configure Dimensions</span>
                        <Badge variant="secondary" className="bg-teal-100 text-teal-800">
                          {dimensionLines.length} line{dimensionLines.length > 1 ? "s" : ""}
                        </Badge>
                      </div>
                      {currentStep === 3 ? <ChevronDown className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                    </CardTitle>
                  </CardHeader>
                  {currentStep === 3 && completedSteps.includes(2) && (
                    <CardContent className="space-y-4">
                      {/* Table Header */}
                      <div className="bg-gray-50 border rounded-lg">
                        <div className="grid grid-cols-12 gap-4 items-center p-3 text-sm font-medium text-gray-700">
                          <div className="col-span-1 text-center">#</div>
                          <div className="col-span-1 text-center">Qty</div>
                          <div className="col-span-1 text-center">Length (cm)</div>
                          <div className="col-span-1 text-center">Width (cm)</div>
                          <div className="col-span-2 text-center">Length Edge</div>
                          <div className="col-span-2 text-center">Width Edge</div>
                          <div className="col-span-3 text-center">Notes</div>
                          <div className="col-span-1"></div>
                        </div>
                      </div>

                      {/* Dimension Lines */}
                      <div className="space-y-2">
                        {dimensionLines.map((line, index) => (
                          <div key={line.id} className="bg-white border rounded-lg p-3">
                            {/* Single Line Configuration */}
                            <div className="grid grid-cols-12 gap-4 items-center">
                              {/* Position Number */}
                              <div className="col-span-1 text-center">
                                <span className="text-sm font-medium text-gray-700">{index + 1}</span>
                              </div>

                              {/* Quantity */}
                              <div className="col-span-1">
                                <Input
                                  type="number"
                                  value={line.quantity}
                                  onChange={(e) =>
                                    updateDimensionLine(line.id, "quantity", Math.max(1, Number(e.target.value)))
                                  }
                                  min="1"
                                  className="h-10 text-sm text-center"
                                />
                              </div>

                              {/* Length */}
                              <div className="col-span-1">
                                <Input
                                  type="number"
                                  value={line.length_cm}
                                  onChange={(e) => updateDimensionLine(line.id, "length_cm", Number(e.target.value))}
                                  min="1"
                                  className="h-10 text-sm text-center w-24"
                                />
                              </div>

                              {/* Width */}
                              <div className="col-span-1">
                                <Input
                                  type="number"
                                  value={line.width_cm}
                                  onChange={(e) => updateDimensionLine(line.id, "width_cm", Number(e.target.value))}
                                  min="1"
                                  className="h-10 text-sm text-center w-24"
                                />
                              </div>

                              {/* Length Edge - Horizontal Layout */}
                              <div className="col-span-2">
                                <div className="flex gap-1 justify-center">
                                  <div className="flex flex-col items-center gap-1">
                                    <div className="flex gap-1">
                                      {EDGE_OPTIONS.map((option) => (
                                        <EdgeButton
                                          key={option.value}
                                          type="length"
                                          value={option.value}
                                          selected={line.length_edge === option.value}
                                          onClick={() => updateDimensionLine(line.id, "length_edge", option.value)}
                                        />
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Width Edge */}
                              <div className="col-span-2">
                                <div className="flex gap-1 justify-center">
                                  {EDGE_OPTIONS.map((option) => (
                                    <EdgeButton
                                      key={option.value}
                                      type="width"
                                      value={option.value}
                                      selected={line.width_edge === option.value}
                                      onClick={() => updateDimensionLine(line.id, "width_edge", option.value)}
                                    />
                                  ))}
                                </div>
                              </div>

                              {/* Notes */}
                              <div className="col-span-3">
                                <Input
                                  type="text"
                                  value={line.notes}
                                  onChange={(e) => updateDimensionLine(line.id, "notes", e.target.value)}
                                  placeholder="Optional notes..."
                                  className="h-10 text-sm"
                                />
                              </div>

                              {/* Remove Button */}
                              <div className="col-span-1 flex justify-center">
                                {dimensionLines.length > 1 && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => removeDimensionLine(line.id)}
                                    className="h-10 w-10 text-red-500 hover:text-red-700 hover:bg-red-50"
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}

                        {/* Add Line Button - Below existing lines */}
                        <div className="flex justify-center pt-2">
                          <Button
                            onClick={addDimensionLine}
                            variant="outline"
                            size="sm"
                            className="text-teal-600 border-teal-200 hover:bg-teal-50 hover:border-teal-300 bg-transparent"
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Add Line
                          </Button>
                        </div>
                      </div>

                      {/* Order Summary */}
                      <div className="bg-gray-50 p-4 rounded-lg border">
                        <div className="flex justify-between items-center mb-4">
                          <h4 className="font-semibold">Order Summary</h4>
                          <div className="text-right">
                            <div className="text-sm text-gray-600">{totals.area.toFixed(4)} m²</div>
                            <div className="text-lg font-bold text-teal-600">€{totals.price.toFixed(2)}</div>
                          </div>
                        </div>

                        <Button
                          onClick={addOrdersToDatabase}
                          disabled={loading || !selectedMaterial || dimensionLines.length === 0}
                          className="w-full h-10 bg-teal-600 hover:bg-teal-700"
                        >
                          {loading ? (
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              Adding to Order...
                            </div>
                          ) : (
                            <>
                              <ShoppingCart className="h-4 w-4 mr-2" />
                              Add to Order ({dimensionLines.length} lines)
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  )}
                </Card>
              </div>
            </div>
          </div>

          {/* Order History */}
          {orders.length > 0 && (
            <Card className="mt-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5" />
                  Your Orders ({orders.length} items)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 mb-6 max-h-96 overflow-y-auto">
                  {orders.map((order, index) => (
                    <div key={order.id || index} className="border rounded-lg p-4 bg-gray-50">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={MATERIALS.find((m) => m.name === order.material)?.image || "/placeholder.svg"}
                            alt={order.material}
                            className="w-12 h-12 rounded border object-cover"
                          />
                          <div>
                            <span className="font-semibold text-gray-900">{order.material}</span>
                            <div className="text-sm text-gray-600">
                              {order.thickness}mm • {order.length_cm} × {order.width_cm} cm
                            </div>
                            <div className="text-sm text-gray-600">
                              {order.quantity} piece{order.quantity > 1 ? "s" : ""} • Length:{" "}
                              {EDGE_OPTIONS.find((e) => e.value === order.length_edge)?.label} • Width:{" "}
                              {EDGE_OPTIONS.find((e) => e.value === order.width_edge)?.label}
                            </div>
                            <div className="text-xs text-gray-500">{order.area_m2.toFixed(4)} m²</div>
                            {order.notes && <div className="text-xs text-gray-500 mt-1">Note: {order.notes}</div>}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-lg">€{order.price.toFixed(2)}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteOrder(order.id!)}
                            className="h-8 w-8 text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <Separator className="my-6" />

                {/* Final Totals */}
                <div className="space-y-3 mb-6">
                  <div className="flex justify-between items-center text-lg">
                    <span className="font-semibold">Total Area:</span>
                    <span className="font-bold">
                      {orders.reduce((acc, order) => acc + order.area_m2, 0).toFixed(4)} m²
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xl">
                    <span className="font-semibold">Total Price:</span>
                    <span className="font-bold text-teal-600">
                      €{orders.reduce((acc, order) => acc + order.price, 0).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Checkout Button */}
                <Button
                  className="w-full h-14 text-lg bg-green-600 hover:bg-green-700"
                  onClick={() => {
                    if (!supabaseAvailable || !isUserAuthenticated) {
                      router.push("/auth?redirect=/order-plates")
                    } else {
                      router.push("/checkout")
                    }
                  }}
                >
                  {!supabaseAvailable || !isUserAuthenticated ? "Sign In to Checkout" : "Proceed to Checkout"}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
