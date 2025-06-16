"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import {
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  Info,
  Package,
  Layers,
  Upload,
  Download,
  Copy,
  X,
  FileText,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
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
  edge_treatment: string
  area_m2: number
  price: number
  created_at?: string
}

interface BulkDimension {
  id: string
  length_cm: number
  width_cm: number
  quantity: number
  label?: string
}

interface Material {
  name: string
  basePrice: number
  color: string
  description: string
  image: string
}

interface EdgeTreatment {
  name: string
  price: number
  description: string
  icon: string
}

// Constants
const MATERIALS: Material[] = [
  {
    name: "Chipboard White",
    basePrice: 18,
    color: "#F8F9FA",
    description: "Melamine-faced chipboard, white finish",
    image: "/placeholder.svg?height=60&width=60",
  },
  {
    name: "Chipboard Oak",
    basePrice: 22,
    color: "#D2B48C",
    description: "Oak-effect melamine chipboard",
    image: "/placeholder.svg?height=60&width=60",
  },
  {
    name: "MDF",
    basePrice: 15,
    color: "#8B7355",
    description: "Medium-density fiberboard, raw finish",
    image: "/placeholder.svg?height=60&width=60",
  },
  {
    name: "Plywood Birch",
    basePrice: 28,
    color: "#F5DEB3",
    description: "Baltic birch plywood, natural finish",
    image: "/placeholder.svg?height=60&width=60",
  },
  {
    name: "OSB",
    basePrice: 12,
    color: "#DEB887",
    description: "Oriented strand board, structural grade",
    image: "/placeholder.svg?height=60&width=60",
  },
]

const THICKNESSES = [
  { value: 6, label: "6mm", modifier: 0 },
  { value: 9, label: "9mm", modifier: 2 },
  { value: 12, label: "12mm", modifier: 4 },
  { value: 16, label: "16mm", modifier: 6 },
  { value: 18, label: "18mm", modifier: 8 },
  { value: 22, label: "22mm", modifier: 10 },
  { value: 25, label: "25mm", modifier: 12 },
  { value: 30, label: "30mm", modifier: 15 },
]

const EDGE_TREATMENTS: EdgeTreatment[] = [
  { name: "Raw edge", price: 0, description: "Unfinished cut edge", icon: "⬜" },
  { name: "ABS edge", price: 3, description: "ABS plastic edge banding", icon: "📏" },
  { name: "Veneer edge", price: 5, description: "Real wood veneer edge", icon: "🌳" },
  { name: "Soft forming", price: 4, description: "Rounded soft-form edge", icon: "🔄" },
]

// CSV Template
const CSV_TEMPLATE = `Length (cm),Width (cm),Quantity,Label
100,60,2,Shelf
80,40,4,Door panel
120,30,1,Top panel`

export default function OrderPlatesPage() {
  // Form state
  const [material, setMaterial] = useState("")
  const [thickness, setThickness] = useState<number>(16)
  const [edgeTreatment, setEdgeTreatment] = useState("Raw edge")
  const [unitToggle, setUnitToggle] = useState<"cm" | "mm">("cm")

  // Single dimension state
  const [lengthCm, setLengthCm] = useState<number>(100)
  const [widthCm, setWidthCm] = useState<number>(60)
  const [quantity, setQuantity] = useState<number>(1)

  // Bulk dimensions state
  const [bulkDimensions, setBulkDimensions] = useState<BulkDimension[]>([])
  const [csvText, setCsvText] = useState("")
  const [csvError, setCsvError] = useState("")
  const [showCsvDialog, setShowCsvDialog] = useState(false)
  const [showBulkDialog, setShowBulkDialog] = useState(false)

  // Order management state
  const [orders, setOrders] = useState<PlateOrder[]>([])
  const [editingOrder, setEditingOrder] = useState<PlateOrder | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [isUserAuthenticated, setIsUserAuthenticated] = useState(false)
  const [supabaseAvailable, setSupabaseAvailable] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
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

  // Add bulk dimension
  const addBulkDimension = () => {
    const newDimension: BulkDimension = {
      id: `bulk_${Date.now()}`,
      length_cm: 100,
      width_cm: 60,
      quantity: 1,
      label: "",
    }
    setBulkDimensions([...bulkDimensions, newDimension])
  }

  // Update bulk dimension
  const updateBulkDimension = (id: string, field: keyof BulkDimension, value: any) => {
    setBulkDimensions(bulkDimensions.map((dim) => (dim.id === id ? { ...dim, [field]: value } : dim)))
  }

  // Remove bulk dimension
  const removeBulkDimension = (id: string) => {
    setBulkDimensions(bulkDimensions.filter((dim) => dim.id !== id))
  }

  // Parse CSV
  const parseCSV = (csvContent: string): BulkDimension[] => {
    const lines = csvContent.trim().split("\n")
    if (lines.length < 2) {
      throw new Error("CSV must have at least a header row and one data row")
    }

    const header = lines[0].toLowerCase()
    const expectedHeaders = ["length", "width", "quantity"]

    if (!expectedHeaders.every((h) => header.includes(h))) {
      throw new Error("CSV must include columns: Length (cm), Width (cm), Quantity")
    }

    const dimensions: BulkDimension[] = []

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(",").map((v) => v.trim())
      if (values.length < 3) continue

      const length = Number.parseFloat(values[0])
      const width = Number.parseFloat(values[1])
      const quantity = Number.parseInt(values[2])
      const label = values[3] || `Item ${i}`

      if (isNaN(length) || isNaN(width) || isNaN(quantity) || length <= 0 || width <= 0 || quantity <= 0) {
        throw new Error(`Invalid data in row ${i + 1}: Length, Width, and Quantity must be positive numbers`)
      }

      dimensions.push({
        id: `csv_${Date.now()}_${i}`,
        length_cm: length,
        width_cm: width,
        quantity,
        label,
      })
    }

    return dimensions
  }

  // Import CSV
  const importCSV = () => {
    try {
      setCsvError("")
      const dimensions = parseCSV(csvText)
      setBulkDimensions([...bulkDimensions, ...dimensions])
      setCsvText("")
      setShowCsvDialog(false)
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : "Failed to parse CSV")
    }
  }

  // Handle file upload
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target?.result as string
      setCsvText(content)
    }
    reader.readAsText(file)
  }

  // Download CSV template
  const downloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "plate_dimensions_template.csv"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  // Calculate order for single dimension
  const calculateSingleOrder = () => {
    if (!material || lengthCm <= 0 || widthCm <= 0 || quantity <= 0) {
      return { area: 0, price: 0 }
    }

    return calculateOrderForDimensions(lengthCm, widthCm, quantity)
  }

  // Calculate order for given dimensions
  const calculateOrderForDimensions = (length: number, width: number, qty: number) => {
    const selectedMaterial = MATERIALS.find((m) => m.name === material)
    const selectedThickness = THICKNESSES.find((t) => t.value === thickness)
    const selectedEdge = EDGE_TREATMENTS.find((e) => e.name === edgeTreatment)

    if (!selectedMaterial || !selectedThickness || !selectedEdge) {
      return { area: 0, price: 0 }
    }

    // Convert dimensions based on unit toggle
    const lengthInCm = unitToggle === "mm" ? length / 10 : length
    const widthInCm = unitToggle === "mm" ? width / 10 : width

    // Calculate area in m²
    const area = (lengthInCm * widthInCm * qty) / 10000

    // Calculate price
    const pricePerM2 = selectedMaterial.basePrice + selectedThickness.modifier + selectedEdge.price
    const totalPrice = pricePerM2 * area

    return { area: Number(area.toFixed(4)), price: Number(totalPrice.toFixed(2)) }
  }

  // Calculate bulk totals
  const calculateBulkTotals = () => {
    return bulkDimensions.reduce(
      (totals, dim) => {
        const { area, price } = calculateOrderForDimensions(dim.length_cm, dim.width_cm, dim.quantity)
        return {
          area: totals.area + area,
          price: totals.price + price,
        }
      },
      { area: 0, price: 0 },
    )
  }

  // Add single order
  const addSingleOrder = async () => {
    if (!material) {
      setError("Please select a material")
      return
    }

    const { area, price } = calculateSingleOrder()
    if (area === 0 || price === 0) {
      setError("Please enter valid dimensions")
      return
    }

    await addOrderToDatabase({
      material,
      thickness,
      length_cm: unitToggle === "mm" ? lengthCm / 10 : lengthCm,
      width_cm: unitToggle === "mm" ? widthCm / 10 : widthCm,
      quantity,
      edge_treatment: edgeTreatment,
      area_m2: area,
      price,
    })

    // Reset single form
    setLengthCm(100)
    setWidthCm(60)
    setQuantity(1)
  }

  // Add bulk orders
  const addBulkOrders = async () => {
    if (!material) {
      setError("Please select a material")
      return
    }

    if (bulkDimensions.length === 0) {
      setError("Please add at least one dimension")
      return
    }

    try {
      setLoading(true)
      setError("")

      const ordersToAdd = bulkDimensions.map((dim) => {
        const { area, price } = calculateOrderForDimensions(dim.length_cm, dim.width_cm, dim.quantity)
        return {
          material,
          thickness,
          length_cm: dim.length_cm,
          width_cm: dim.width_cm,
          quantity: dim.quantity,
          edge_treatment: edgeTreatment,
          area_m2: area,
          price,
        }
      })

      for (const order of ordersToAdd) {
        await addOrderToDatabase(order)
      }

      // Clear bulk dimensions
      setBulkDimensions([])
      setShowBulkDialog(false)
    } catch (err) {
      console.error("Error adding bulk orders:", err)
      setError("Failed to add bulk orders")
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

  // Calculate totals
  const totals = orders.reduce(
    (acc, order) => ({
      area: acc.area + order.area_m2,
      price: acc.price + order.price,
    }),
    { area: 0, price: 0 },
  )

  const { area: currentArea, price: currentPrice } = calculateSingleOrder()
  const { area: bulkArea, price: bulkPrice } = calculateBulkTotals()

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

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Product Image Section - Properly positioned sticky */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-sm border p-6 lg:sticky lg:top-[calc(theme(spacing.24)+theme(spacing.3))] lg:self-start transition-all duration-300 ease-in-out lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
                <div className="aspect-square bg-gray-100 rounded-lg mb-4 flex items-center justify-center">
                  {material ? (
                    <img
                      src={MATERIALS.find((m) => m.name === material)?.image || "/placeholder.svg"}
                      alt={material}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  ) : (
                    <div className="text-center text-gray-500">
                      <Package className="h-16 w-16 mx-auto mb-2 opacity-50" />
                      <p>Select a material to preview</p>
                    </div>
                  )}
                </div>

                {/* Material Info */}
                {material && (
                  <div className="space-y-2">
                    <h3 className="font-semibold text-lg">{material}</h3>
                    <p className="text-sm text-gray-600">{MATERIALS.find((m) => m.name === material)?.description}</p>
                    <div className="flex items-center gap-2 text-sm">
                      <Layers className="h-4 w-4" />
                      <span>{thickness}mm thickness</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-teal-600 font-medium">{edgeTreatment}</span>
                    </div>
                  </div>
                )}

                {/* Visual indicator for sticky behavior */}
                <div className="hidden lg:block mt-4 pt-4 border-t border-gray-100">
                  <div className="text-xs text-gray-500 text-center">
                    <Info className="h-3 w-3 inline mr-1" />
                    Preview follows as you scroll
                  </div>
                </div>
              </div>
            </div>

            {/* Configuration Panel */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-lg shadow-sm border">
                <div className="p-6 border-b">
                  <h1 className="text-2xl font-bold text-gray-900 mb-2">Configure {material || "Custom Plate"}</h1>
                  <p className="text-gray-600">Specify your requirements and see real-time pricing</p>
                </div>

                <div className="p-6 space-y-8">
                  {error && (
                    <Alert variant="destructive" className="bg-red-50 border-red-200">
                      <AlertDescription className="text-red-800">{error}</AlertDescription>
                    </Alert>
                  )}

                  {/* Material Selection */}
                  <div className="space-y-4">
                    <Label className="text-base font-semibold text-gray-900">Material</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {MATERIALS.map((mat) => (
                        <button
                          key={mat.name}
                          onClick={() => setMaterial(mat.name)}
                          className={`p-4 border-2 rounded-lg text-left transition-all hover:border-teal-300 ${
                            material === mat.name ? "border-teal-500 bg-teal-50" : "border-gray-200 bg-white"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={mat.image || "/placeholder.svg"}
                              alt={mat.name}
                              className="w-12 h-12 rounded border object-cover"
                            />
                            <div className="flex-1">
                              <div className="font-medium text-gray-900">{mat.name}</div>
                              <div className="text-sm text-gray-600">{mat.description}</div>
                              <div className="text-sm font-semibold text-teal-600">€{mat.basePrice}/m²</div>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Thickness Selection */}
                  <div className="space-y-4">
                    <Label className="text-base font-semibold text-gray-900">Thickness</Label>
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                      {THICKNESSES.map((t) => (
                        <button
                          key={t.value}
                          onClick={() => setThickness(t.value)}
                          className={`p-3 border-2 rounded-lg text-center transition-all hover:border-teal-300 ${
                            thickness === t.value ? "border-teal-500 bg-teal-50" : "border-gray-200 bg-white"
                          }`}
                        >
                          <div className="font-medium text-sm">{t.label}</div>
                          {t.modifier > 0 && <div className="text-xs text-gray-500">+€{t.modifier}</div>}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Edge Treatment */}
                  <div className="space-y-4">
                    <Label className="text-base font-semibold text-gray-900">Edge Treatment</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {EDGE_TREATMENTS.map((edge) => (
                        <button
                          key={edge.name}
                          onClick={() => setEdgeTreatment(edge.name)}
                          className={`p-4 border-2 rounded-lg text-left transition-all hover:border-teal-300 ${
                            edgeTreatment === edge.name ? "border-teal-500 bg-teal-50" : "border-gray-200 bg-white"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <span className="text-2xl">{edge.icon}</span>
                              <div>
                                <div className="font-medium text-gray-900">{edge.name}</div>
                                <div className="text-sm text-gray-600">{edge.description}</div>
                              </div>
                            </div>
                            {edge.price > 0 && (
                              <Badge variant="secondary" className="bg-teal-100 text-teal-800">
                                +€{edge.price}/m²
                              </Badge>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Dimensions Input Tabs */}
                  <div className="space-y-4">
                    <Label className="text-base font-semibold text-gray-900">Dimensions</Label>

                    <Tabs defaultValue="single" className="w-full">
                      <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="single">Single Size</TabsTrigger>
                        <TabsTrigger value="multiple">Multiple Sizes</TabsTrigger>
                        <TabsTrigger value="csv">Import CSV</TabsTrigger>
                      </TabsList>

                      {/* Single Dimension Tab */}
                      <TabsContent value="single" className="space-y-4">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm font-medium">Unit</Label>
                          <div className="flex border rounded-lg overflow-hidden">
                            <button
                              onClick={() => setUnitToggle("cm")}
                              className={`px-3 py-1 text-sm transition-colors ${
                                unitToggle === "cm"
                                  ? "bg-teal-500 text-white"
                                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                              }`}
                            >
                              cm
                            </button>
                            <button
                              onClick={() => setUnitToggle("mm")}
                              className={`px-3 py-1 text-sm transition-colors ${
                                unitToggle === "mm"
                                  ? "bg-teal-500 text-white"
                                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                              }`}
                            >
                              mm
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="length" className="text-sm font-medium">
                              Length ({unitToggle})
                            </Label>
                            <Input
                              id="length"
                              type="number"
                              value={lengthCm}
                              onChange={(e) => setLengthCm(Number(e.target.value))}
                              min="1"
                              className="h-12 text-lg"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="width" className="text-sm font-medium">
                              Width ({unitToggle})
                            </Label>
                            <Input
                              id="width"
                              type="number"
                              value={widthCm}
                              onChange={(e) => setWidthCm(Number(e.target.value))}
                              min="1"
                              className="h-12 text-lg"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="quantity" className="text-sm font-medium">
                              Quantity
                            </Label>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                disabled={quantity <= 1}
                                className="h-12 w-12"
                              >
                                <Minus className="h-4 w-4" />
                              </Button>
                              <Input
                                type="number"
                                value={quantity}
                                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                                min="1"
                                className="h-12 text-lg text-center"
                              />
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={() => setQuantity(quantity + 1)}
                                className="h-12 w-12"
                              >
                                <Plus className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>

                        {/* Single Order Calculation */}
                        <div className="bg-gray-50 p-4 rounded-lg border">
                          <div className="grid grid-cols-2 gap-4 mb-4">
                            <div className="flex justify-between items-center">
                              <span className="font-medium text-gray-700">Area:</span>
                              <span className="text-lg font-semibold">{currentArea.toFixed(4)} m²</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="font-medium text-gray-700">Price:</span>
                              <span className="text-2xl font-bold text-teal-600">€{currentPrice.toFixed(2)}</span>
                            </div>
                          </div>
                          <Button
                            onClick={addSingleOrder}
                            disabled={loading || !material}
                            className="w-full h-12 bg-teal-600 hover:bg-teal-700"
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Add to Order
                          </Button>
                        </div>
                      </TabsContent>

                      {/* Multiple Dimensions Tab */}
                      <TabsContent value="multiple" className="space-y-4">
                        <div className="flex justify-between items-center">
                          <p className="text-sm text-gray-600">Add multiple different sizes at once</p>
                          <Button onClick={addBulkDimension} variant="outline" size="sm">
                            <Plus className="h-4 w-4 mr-2" />
                            Add Size
                          </Button>
                        </div>

                        {bulkDimensions.length > 0 && (
                          <div className="space-y-3 max-h-64 overflow-y-auto border rounded-lg p-4">
                            {bulkDimensions.map((dim) => (
                              <div key={dim.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                <Input
                                  type="number"
                                  value={dim.length_cm}
                                  onChange={(e) => updateBulkDimension(dim.id, "length_cm", Number(e.target.value))}
                                  placeholder="Length"
                                  className="w-20"
                                  min="1"
                                />
                                <span className="text-gray-500">×</span>
                                <Input
                                  type="number"
                                  value={dim.width_cm}
                                  onChange={(e) => updateBulkDimension(dim.id, "width_cm", Number(e.target.value))}
                                  placeholder="Width"
                                  className="w-20"
                                  min="1"
                                />
                                <span className="text-gray-500">cm</span>
                                <Input
                                  type="number"
                                  value={dim.quantity}
                                  onChange={(e) => updateBulkDimension(dim.id, "quantity", Number(e.target.value))}
                                  placeholder="Qty"
                                  className="w-16"
                                  min="1"
                                />
                                <Input
                                  type="text"
                                  value={dim.label || ""}
                                  onChange={(e) => updateBulkDimension(dim.id, "label", e.target.value)}
                                  placeholder="Label (optional)"
                                  className="flex-1"
                                />
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => removeBulkDimension(dim.id)}
                                  className="text-red-600 hover:text-red-700"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}

                        {bulkDimensions.length > 0 && (
                          <div className="bg-gray-50 p-4 rounded-lg border">
                            <div className="grid grid-cols-2 gap-4 mb-4">
                              <div className="flex justify-between items-center">
                                <span className="font-medium text-gray-700">Total Area:</span>
                                <span className="text-lg font-semibold">{bulkArea.toFixed(4)} m²</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="font-medium text-gray-700">Total Price:</span>
                                <span className="text-2xl font-bold text-teal-600">€{bulkPrice.toFixed(2)}</span>
                              </div>
                            </div>
                            <Button
                              onClick={addBulkOrders}
                              disabled={loading || !material || bulkDimensions.length === 0}
                              className="w-full h-12 bg-teal-600 hover:bg-teal-700"
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Add All to Order ({bulkDimensions.length} items)
                            </Button>
                          </div>
                        )}
                      </TabsContent>

                      {/* CSV Import Tab */}
                      <TabsContent value="csv" className="space-y-4">
                        <div className="space-y-4">
                          <div className="flex justify-between items-center">
                            <p className="text-sm text-gray-600">Import dimensions from a CSV file</p>
                            <div className="flex gap-2">
                              <Button onClick={downloadTemplate} variant="outline" size="sm">
                                <Download className="h-4 w-4 mr-2" />
                                Download Template
                              </Button>
                              <Button onClick={() => fileInputRef.current?.click()} variant="outline" size="sm">
                                <Upload className="h-4 w-4 mr-2" />
                                Upload CSV
                              </Button>
                            </div>
                          </div>

                          <input
                            ref={fileInputRef}
                            type="file"
                            accept=".csv"
                            onChange={handleFileUpload}
                            className="hidden"
                          />

                          <div className="space-y-2">
                            <Label htmlFor="csv-text">Or paste CSV data:</Label>
                            <Textarea
                              id="csv-text"
                              value={csvText}
                              onChange={(e) => setCsvText(e.target.value)}
                              placeholder="Length (cm),Width (cm),Quantity,Label&#10;100,60,2,Shelf&#10;80,40,4,Door panel"
                              className="h-32 font-mono text-sm"
                            />
                          </div>

                          {csvError && (
                            <Alert variant="destructive">
                              <AlertDescription>{csvError}</AlertDescription>
                            </Alert>
                          )}

                          <div className="flex gap-2">
                            <Button onClick={importCSV} disabled={!csvText.trim()} variant="outline" className="flex-1">
                              <FileText className="h-4 w-4 mr-2" />
                              Import CSV Data
                            </Button>
                            <Button
                              onClick={() => navigator.clipboard.writeText(CSV_TEMPLATE)}
                              variant="outline"
                              size="sm"
                            >
                              <Copy className="h-4 w-4 mr-2" />
                              Copy Template
                            </Button>
                          </div>

                          <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded">
                            <strong>CSV Format:</strong> Length (cm), Width (cm), Quantity, Label (optional)
                            <br />
                            <strong>Example:</strong> 100,60,2,Shelf
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>
                  </div>
                </div>
              </div>

              {/* Order Summary */}
              {orders.length > 0 && (
                <div className="mt-8 bg-white rounded-lg shadow-sm border">
                  <div className="p-6 border-b">
                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                      <ShoppingCart className="h-5 w-5" />
                      Your Order ({orders.length} items)
                    </h2>
                  </div>
                  <div className="p-6">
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
                                  {order.quantity} piece{order.quantity > 1 ? "s" : ""} • {order.edge_treatment}
                                </div>
                                <div className="text-xs text-gray-500">{order.area_m2.toFixed(4)} m²</div>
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

                    {/* Totals */}
                    <div className="space-y-3 mb-6">
                      <div className="flex justify-between items-center text-lg">
                        <span className="font-semibold">Total Area:</span>
                        <span className="font-bold">{totals.area.toFixed(4)} m²</span>
                      </div>
                      <div className="flex justify-between items-center text-xl">
                        <span className="font-bold">Total Price:</span>
                        <span className="font-bold text-teal-600">€{totals.price.toFixed(2)}</span>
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
                      {!supabaseAvailable || !isUserAuthenticated ? "Sign In to Checkout" : "Choose Purchase Type"}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
