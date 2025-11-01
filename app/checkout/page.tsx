"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  User,
  Truck,
  Package,
  Plus,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { useCart } from "@/contexts/cart-context"
import { toast } from "@/hooks/use-toast"
import Link from "next/link"
import { getSupabaseClient } from "@/utils/supabase-client"

interface CheckoutForm {
  // Client Type
  clientType: "private" | "business"

  // Business Info (if business)
  companyName: string
  vatNumber: string

  // Contact Details
  firstName: string
  lastName: string
  email: string
  phone: string

  // Shipping Address
  fullName: string
  address: string
  city: string
  postalCode: string
  country: string

  // Billing Address
  billingAddressSame: boolean
  billingFullName: string
  billingAddress: string
  billingCity: string
  billingPostalCode: string
  billingCountry: string

  // Delivery
  deliveryMethod: "pickup" | "delivery"
  deliveryDate: string
  pickupDate: string
  deliveryInstructions: string

  // Payment
  paymentMethod: "payconiq" | "bank_transfer" | "bancontact" | "creditcard" | "paypal" | "business_invoice"

  // Additional
  newsletter: boolean
  terms: boolean
  notes: string
  poReference: string
}

type CheckoutStep = "contact" | "delivery" | "overview" | "payment" | "processing" | "success"

// Calendar Component
const DeliveryCalendar = ({
  selectedDate,
  onDateSelect,
  minWeeksFromNow = 2,
  type = "pickup",
}: {
  selectedDate: string
  onDateSelect: (date: string) => void
  minWeeksFromNow?: number
  type?: "pickup" | "delivery"
}) => {
  const [currentMonth, setCurrentMonth] = useState(new Date())

  const today = new Date()
  const minDate = new Date()
  minDate.setDate(today.getDate() + minWeeksFromNow * 7)

  const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1)
  const endOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0)
  const startOfCalendar = new Date(startOfMonth)
  startOfCalendar.setDate(startOfCalendar.getDate() - startOfCalendar.getDay() + 1) // Start from Monday

  const endOfCalendar = new Date(endOfMonth)
  endOfCalendar.setDate(endOfCalendar.getDate() + (7 - endOfCalendar.getDay()))

  const days = []
  const currentDate = new Date(startOfCalendar)

  while (currentDate <= endOfCalendar) {
    days.push(new Date(currentDate))
    currentDate.setDate(currentDate.getDate() + 1)
  }

  const isDateAvailable = (date: Date) => {
    const dayOfWeek = date.getDay()
    // Only Monday (1) to Friday (5)
    if (dayOfWeek === 0 || dayOfWeek === 6) return false
    // Must be after minimum date
    if (date < minDate) return false
    return true
  }

  const isDateSelected = (date: Date) => {
    return selectedDate === date.toISOString().split("T")[0]
  }

  const isCurrentMonth = (date: Date) => {
    return date.getMonth() === currentMonth.getMonth()
  }

  const formatDateForDisplay = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "long",
    })
  }

  const goToPreviousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
  }

  const goToNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))
  }

  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ]

  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

  return (
    <div className="space-y-4">
      {/* Calendar Header */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          size="sm"
          onClick={goToPreviousMonth}
          disabled={currentMonth <= new Date(today.getFullYear(), today.getMonth(), 1)}
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <h3 className="text-lg font-semibold">
          {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
        </h3>
        <Button variant="outline" size="sm" onClick={goToNextMonth}>
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1">
        {/* Day Headers */}
        {dayNames.map((day) => (
          <div key={day} className="p-2 text-center text-sm font-medium text-gray-500">
            {day}
          </div>
        ))}

        {/* Calendar Days */}
        {days.map((date, index) => {
          const available = isDateAvailable(date)
          const selected = isDateSelected(date)
          const inCurrentMonth = isCurrentMonth(date)

          return (
            <button
              key={index}
              onClick={() => available && onDateSelect(date.toISOString().split("T")[0])}
              disabled={!available}
              className={`
                p-2 text-sm rounded-md transition-colors
                ${!inCurrentMonth ? "text-gray-300" : ""}
                ${
                  available
                    ? selected
                      ? "bg-blue-500 text-white font-semibold"
                      : "hover:bg-blue-100 text-gray-900"
                    : "text-gray-300 cursor-not-allowed"
                }
                ${!available && inCurrentMonth ? "bg-gray-50" : ""}
              `}
            >
              {date.getDate()}
            </button>
          )
        })}
      </div>

      {/* Selected Date Display */}
      {selectedDate && (
        <div className="p-3 bg-blue-50 rounded-lg">
          <p className="text-sm font-medium text-blue-900">Selected: {formatDateForDisplay(new Date(selectedDate))}</p>
        </div>
      )}
    </div>
  )
}

// Properties Modal Component
const PropertiesModal = ({ item, trigger }: { item: any; trigger: React.ReactNode }) => {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">Properties</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <div className="font-medium text-lg mb-3">
              Whole sheet {item.summary?.totalPlates || 1}x {item.material?.dimensions || "240,0 x 118,0 cm"}
            </div>

            <div className="space-y-2">
              {item.plates?.map((plate: any, index: number) => (
                <div key={plate.id || index} className="flex items-center gap-3 text-sm">
                  <span className="font-medium">{plate.quantity}x</span>
                  <span>Rectangle</span>
                  <span>
                    {plate.length},0 x {plate.width},0 cm
                  </span>
                </div>
              )) || (
                // Fallback if no plates data
                <>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="font-medium">1x</span>
                    <span>Rectangle</span>
                    <span>5,0 x 5,0 cm</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="font-medium">1x</span>
                    <span>Rectangle</span>
                    <span>240,0 x 112,5 cm</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="font-medium">1x</span>
                    <span>Rectangle</span>
                    <span>20,0 x 100,0 cm</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Material Image Component
const MaterialImage = ({ material, className }: { material: any; className?: string }) => {
  const [imageError, setImageError] = useState(false)
  const [imageLoading, setImageLoading] = useState(true)

  const handleImageError = () => {
    setImageError(true)
    setImageLoading(false)
  }

  const handleImageLoad = () => {
    setImageLoading(false)
    setImageError(false)
  }

  const imageUrl = material?.texture_url || material?.thumbnail_url

  return (
    <div className={`relative overflow-hidden rounded border border-gray-200 ${className}`}>
      {imageUrl && !imageError ? (
        <>
          {imageLoading && (
            <div className="absolute inset-0 bg-gradient-to-br from-amber-200 to-amber-300 flex items-center justify-center">
              <div className="text-xs text-amber-700 font-medium text-center">
                {material?.name?.substring(0, 8) || "Wood"}
              </div>
            </div>
          )}
          <img
            src={imageUrl || "/placeholder.svg"}
            alt={material?.name || "Material"}
            className={`w-full h-full object-cover transition-opacity ${imageLoading ? "opacity-0" : "opacity-100"}`}
            onError={handleImageError}
            onLoad={handleImageLoad}
            loading="lazy"
          />
        </>
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-amber-200 to-amber-300 flex items-center justify-center">
          <div className="text-xs text-amber-700 font-medium text-center">
            {material?.name?.substring(0, 8) || "Wood"}
          </div>
        </div>
      )}
    </div>
  )
}

export default function CheckoutPage() {
  const { state, clearCart, formatPrice } = useCart()
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState<CheckoutStep>("contact")
  const [isProcessing, setIsProcessing] = useState(false)
  const [showDeliveryInstructions, setShowDeliveryInstructions] = useState(false)

  const mapGrainDirection = (direction: string): number => {
    // Map grain direction strings to integers for database storage
    const grainDirectionMap: { [key: string]: number } = {
      length: 0,
      width: 1,
      none: 2,
      both: 3,
    }
    return grainDirectionMap[direction] ?? 0 // Default to 0 (length) if unknown
  }

  const [form, setForm] = useState<CheckoutForm>({
    clientType: "private",
    companyName: "",
    vatNumber: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    fullName: "",
    address: "",
    city: "",
    postalCode: "",
    country: "Slovenia",
    billingAddressSame: true,
    billingFullName: "",
    billingAddress: "",
    billingCity: "",
    billingPostalCode: "",
    billingCountry: "Slovenia",
    deliveryMethod: "pickup",
    deliveryDate: "",
    pickupDate: "",
    deliveryInstructions: "",
    paymentMethod: "payconiq",
    newsletter: true,
    terms: false,
    notes: "",
    poReference: "",
  })

  // Redirect if cart is empty
  useEffect(() => {
    if (!state.isLoading && state.items.length === 0) {
      router.push("/cart")
    }
  }, [state.isLoading, state.items.length, router])

  const handleInputChange = (field: keyof CheckoutForm, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const validateStep = (step: CheckoutStep): boolean => {
    switch (step) {
      case "contact":
        const contactRequired = ["email", "firstName", "lastName", "address", "city", "postalCode"]
        if (form.clientType === "business") {
          contactRequired.push("companyName", "vatNumber")
        }
        const contactMissing = contactRequired.filter((field) => !form[field as keyof CheckoutForm])

        if (contactMissing.length > 0) {
          toast({
            title: "Missing Information",
            description: `Please fill in: ${contactMissing.join(", ")}`,
            variant: "destructive",
          })
          return false
        }

        return true

      case "delivery":
        if (form.deliveryMethod === "delivery" && !form.deliveryDate) {
          toast({
            title: "Missing Delivery Date",
            description: "Please select a delivery date",
            variant: "destructive",
          })
          return false
        }
        if (form.deliveryMethod === "pickup" && !form.pickupDate) {
          toast({
            title: "Missing Pickup Date",
            description: "Please select a pickup date",
            variant: "destructive",
          })
          return false
        }
        return true

      case "overview":
        return true

      default:
        return true
    }
  }

  const nextStep = () => {
    if (!validateStep(currentStep)) return

    const steps: CheckoutStep[] = ["contact", "delivery", "overview", "payment", "processing", "success"]
    const currentIndex = steps.indexOf(currentStep)
    if (currentIndex < steps.length - 1) {
      setCurrentStep(steps[currentIndex + 1])
    }
  }

  const prevStep = () => {
    const steps: CheckoutStep[] = ["contact", "delivery", "overview", "payment", "processing", "success"]
    const currentIndex = steps.indexOf(currentStep)
    if (currentIndex > 0) {
      setCurrentStep(steps[currentIndex - 1])
    }
  }

  const handleSubmit = async () => {
    console.log("[v0] Starting order submission process")
    setCurrentStep("processing")
    setIsProcessing(true)

    try {
      const supabase = getSupabaseClient()
      const {
        data: { session },
      } = await supabase.auth.getSession()

      console.log("[v0] Session check:", { hasSession: !!session, userId: session?.user?.id })

      let userId = null
      let userEmail = form.email

      if (session) {
        // Authenticated user
        userId = session.user.id
        userEmail = session.user.email || form.email
        console.log("[v0] Processing as authenticated user:", userId)
      } else {
        // Guest checkout
        console.log("[v0] Processing as guest checkout with email:", userEmail)
      }

      // Simulate payment processing
      await new Promise((resolve) => setTimeout(resolve, 3000))

      // Calculate totals with bank transfer discount
      const subtotal = state.totalPrice
      const bankTransferDiscount = form.paymentMethod === "bank_transfer" ? subtotal * 0.025 : 0
      const discountedSubtotal = subtotal - bankTransferDiscount
      const shippingCost = form.deliveryMethod === "pickup" ? 0 : 49.95
      const tax = discountedSubtotal * 0.22 // 22% VAT for Slovenia
      const total = discountedSubtotal + tax + shippingCost

      console.log("[v0] Order totals calculated:", { subtotal, discountedSubtotal, tax, shippingCost, total })

      const fullName = form.fullName || `${form.firstName} ${form.lastName}`
      const billingFullName = form.billingAddressSame
        ? fullName
        : form.billingFullName || `${form.firstName} ${form.lastName}`

      const cuttingListData = {
        line_items: state.items.flatMap((item) => {
          console.log("[v0] Processing cart item:", item)
          console.log("[v0] Item type:", item.type)
          console.log("[v0] Item plates:", item.plates)

          if (item.type === "plate-order" && item.plates) {
            return item.plates.map((plate, plateIndex) => {
              console.log("[v0] Processing plate:", plate)
              console.log("[v0] Plate keys:", Object.keys(plate))

              const length = typeof plate.length === "number" ? plate.length : 0
              const width = typeof plate.width === "number" ? plate.width : 0

              console.log("[v0] Extracted dimensions:", {
                length,
                width,
                lengthType: typeof length,
                widthType: typeof width,
              })

              const grainDirectionString = "length" // Default grain direction
              const grainDirectionInt = mapGrainDirection(grainDirectionString)

              // lengthEdges: bit 1 = front/top edge, bit 2 = back/bottom edge
              // widthEdges: bit 1 = left edge, bit 2 = right edge
              const frontEdgeSelected = !!(plate.lengthEdges & 1)
              const backEdgeSelected = !!(plate.lengthEdges & 2)
              const leftEdgeSelected = !!(plate.widthEdges & 1)
              const rightEdgeSelected = !!(plate.widthEdges & 2)

              const processedItem = {
                material_name: item.material?.name || "Unknown Material",
                plate_number: plateIndex + 1,
                plate_notes: plate.notes || null,
                quantity: plate.quantity || 1,
                length_mm: Math.max(0, Math.round(length)),
                width_mm: Math.max(0, Math.round(width)),
                grain_direction: grainDirectionInt,
                front_edge_selected: frontEdgeSelected,
                front_edge_name: frontEdgeSelected ? item.edgeOption?.name || null : null,
                back_edge_selected: backEdgeSelected,
                back_edge_name: backEdgeSelected ? item.edgeOption?.name || null : null,
                left_edge_selected: leftEdgeSelected,
                left_edge_name: leftEdgeSelected ? item.edgeOption?.name || null : null,
                right_edge_selected: rightEdgeSelected,
                right_edge_name: rightEdgeSelected ? item.edgeOption?.name || null : null,
              }

              console.log("[v0] Processed cutting list item:", processedItem)
              console.log(
                "[v0] Edge selections - front:",
                frontEdgeSelected,
                "back:",
                backEdgeSelected,
                "left:",
                leftEdgeSelected,
                "right:",
                rightEdgeSelected,
              )
              console.log("[v0] Final length_mm:", processedItem.length_mm, "type:", typeof processedItem.length_mm)

              return processedItem
            })
          }
          return []
        }),
      }

      // Create order data
      const orderData = {
        user_id: userId,
        customer_email: userEmail,
        customer_name: `${form.firstName} ${form.lastName}`,
        customer_phone: form.phone,

        // Client information
        client_type: form.clientType,
        company_name: form.clientType === "business" ? form.companyName : null,
        vat_number: form.clientType === "business" ? form.vatNumber : null,

        // Shipping address
        shipping_address: {
          fullName: fullName,
          address: form.address,
          city: form.city,
          postalCode: form.postalCode,
          country: form.country,
        },

        // Billing address
        billing_address: form.billingAddressSame
          ? {
              fullName: fullName,
              address: form.address,
              city: form.city,
              postalCode: form.postalCode,
              country: form.country,
            }
          : {
              fullName: billingFullName,
              address: form.billingAddress,
              city: form.billingCity,
              postalCode: form.billingPostalCode,
              country: form.billingCountry,
            },

        // Order details
        delivery_method: form.deliveryMethod,
        delivery_date: form.deliveryMethod === "delivery" ? form.deliveryDate : null,
        pickup_date: form.deliveryMethod === "pickup" ? form.pickupDate : null,
        delivery_instructions: form.deliveryInstructions,
        payment_method: form.paymentMethod,

        // Pricing
        subtotal: subtotal,
        discount_amount: bankTransferDiscount,
        tax_amount: tax,
        shipping_cost: shippingCost,
        total: total,

        // Additional info
        notes: form.notes,
        po_reference: form.poReference,
        newsletter_signup: form.newsletter,

        // Cutting list data
        cutting_list_data: cuttingListData,

        // Status
        status: "pending",
        payment_status: "pending",
      }

      console.log("[v0] Creating order with data:", orderData)

      // Create the order
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to create order")
      }

      const { order } = await response.json()
      console.log("[v0] Order created successfully:", order.id)

      // Clear cart
      clearCart()

      // Redirect to success page
      router.push(`/checkout/success?orderId=${order.id}`)
    } catch (error: any) {
      console.error("[v0] Payment error:", error.message)
      setCurrentStep("payment")
      setIsProcessing(false)
      toast({
        title: "Order failed",
        description: error.message || "There was an error processing your order. Please try again.",
        variant: "destructive",
      })
    }
  }

  if (state.isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading...</div>
        </div>
      </div>
    )
  }

  if (state.items.length === 0) {
    return null
  }

  // Calculate totals with bank transfer discount
  const subtotal = state.totalPrice
  const bankTransferDiscount = form.paymentMethod === "bank_transfer" ? subtotal * 0.025 : 0
  const discountedSubtotal = subtotal - bankTransferDiscount
  const shippingCost = form.deliveryMethod === "pickup" ? 0 : 49.95
  const tax = discountedSubtotal * 0.22 // 22% VAT for Slovenia
  const total = discountedSubtotal + tax + shippingCost

  // Progress Steps
  const steps = [
    { key: "contact", label: "Contact details", icon: User },
    { key: "delivery", label: "Delivery and collection", icon: Truck },
    { key: "overview", label: "Overview", icon: Package },
    { key: "payment", label: "Payment", icon: CreditCard },
  ]

  const currentStepIndex = steps.findIndex((step) => step.key === currentStep)

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <Link href="/cart">
          <Button variant="outline" size="sm" className="mb-4 bg-transparent">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Cart
          </Button>
        </Link>
        <h1 className="text-3xl font-bold">Checkout</h1>
      </div>

      {/* Progress Steps */}
      {!["processing", "success"].includes(currentStep) && (
        <div className="mb-8">
          <div className="flex items-center justify-center">
            {steps.map((step, index) => {
              const StepIcon = step.icon
              const isActive = step.key === currentStep
              const isCompleted = index < currentStepIndex

              return (
                <div key={step.key} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                        isCompleted
                          ? "bg-green-500 border-green-500 text-white"
                          : isActive
                            ? "bg-blue-500 border-blue-500 text-white"
                            : "bg-gray-100 border-gray-300 text-gray-400"
                      }`}
                    >
                      {isCompleted ? <Check className="w-5 h-5" /> : <StepIcon className="w-5 h-5" />}
                    </div>
                    <span className={`text-sm mt-2 ${isActive ? "text-blue-600 font-medium" : "text-gray-500"}`}>
                      {step.label}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`w-24 h-0.5 mx-4 ${index < currentStepIndex ? "bg-green-500" : "bg-gray-300"}`} />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2">
          {/* Contact Details Step */}
          {currentStep === "contact" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Contact details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Client Type */}
                <div>
                  <h3 className="text-lg font-semibold mb-3">Client</h3>
                  <div className="flex gap-2">
                    <Button
                      variant={form.clientType === "private" ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleInputChange("clientType", "private")}
                      className={form.clientType === "private" ? "bg-blue-600 hover:bg-blue-700" : ""}
                    >
                      Private
                    </Button>
                    <Button
                      variant={form.clientType === "business" ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleInputChange("clientType", "business")}
                      className={form.clientType === "business" ? "bg-blue-600 hover:bg-blue-700" : ""}
                    >
                      Business
                    </Button>
                  </div>
                </div>

                {/* Business Fields */}
                {form.clientType === "business" && (
                  <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                    <div>
                      <Label htmlFor="companyName">Company name</Label>
                      <Input
                        id="companyName"
                        value={form.companyName}
                        onChange={(e) => handleInputChange("companyName", e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="vatNumber">VAT number</Label>
                      <div className="flex">
                        <div className="flex items-center px-3 bg-gray-100 border border-r-0 rounded-l-md">
                          <span className="text-sm font-medium">🇸🇮 SI</span>
                        </div>
                        <Input
                          id="vatNumber"
                          value={form.vatNumber}
                          onChange={(e) => handleInputChange("vatNumber", e.target.value)}
                          className="rounded-l-none"
                          required
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Contact Details */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Contact details</h3>
                  <div>
                    <Label htmlFor="firstName">First name</Label>
                    <Input
                      id="firstName"
                      value={form.firstName}
                      onChange={(e) => handleInputChange("firstName", e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="lastName">Last name</Label>
                    <Input
                      id="lastName"
                      value={form.lastName}
                      onChange={(e) => handleInputChange("lastName", e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <div>
                      <Label htmlFor="email">E-mail address</Label>
                      <Input
                        id="email"
                        type="email"
                        value={form.email}
                        onChange={(e) => handleInputChange("email", e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="phone">Phone number</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={form.phone}
                        onChange={(e) => handleInputChange("phone", e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Shipping Address */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Shipping address</h3>
                  <div>
                    <Label htmlFor="address">Address</Label>
                    <Input
                      id="address"
                      value={form.address}
                      onChange={(e) => handleInputChange("address", e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                    <div>
                      <Label htmlFor="city">City</Label>
                      <Input
                        id="city"
                        value={form.city}
                        onChange={(e) => handleInputChange("city", e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="postalCode">Postal Code</Label>
                      <Input
                        id="postalCode"
                        value={form.postalCode}
                        onChange={(e) => handleInputChange("postalCode", e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="country">Country</Label>
                      <Input
                        id="country"
                        value={form.country}
                        onChange={(e) => handleInputChange("country", e.target.value)}
                        disabled
                      />
                    </div>
                  </div>
                </div>

                {/* Billing Address */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Billing address</h3>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="billingAddressSame"
                      checked={form.billingAddressSame}
                      onCheckedChange={(checked) => handleInputChange("billingAddressSame", !!checked)}
                    />
                    <Label htmlFor="billingAddressSame">Invoice address is the same as delivery address</Label>
                  </div>

                  {/* Billing Address Fields (Conditional) */}
                  {!form.billingAddressSame && (
                    <div className="space-y-4 p-4 bg-gray-50 rounded-lg mt-4">
                      <div>
                        <Label htmlFor="billingFullName">Full name</Label>
                        <Input
                          id="billingFullName"
                          value={form.billingFullName}
                          onChange={(e) => handleInputChange("billingFullName", e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="billingAddress">Address</Label>
                        <Input
                          id="billingAddress"
                          value={form.billingAddress}
                          onChange={(e) => handleInputChange("billingAddress", e.target.value)}
                          required
                        />
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <div>
                          <Label htmlFor="billingCity">City</Label>
                          <Input
                            id="billingCity"
                            value={form.billingCity}
                            onChange={(e) => handleInputChange("billingCity", e.target.value)}
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="billingPostalCode">Postal Code</Label>
                          <Input
                            id="billingPostalCode"
                            value={form.billingPostalCode}
                            onChange={(e) => handleInputChange("billingPostalCode", e.target.value)}
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="billingCountry">Country</Label>
                          <Input
                            id="billingCountry"
                            value={form.billingCountry}
                            onChange={(e) => handleInputChange("billingCountry", e.target.value)}
                            disabled
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <Button onClick={nextStep} className="w-full bg-green-600 hover:bg-green-700" size="lg">
                  Continue
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Delivery Step */}
          {currentStep === "delivery" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="w-5 h-5" />
                  Delivery and collection
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Delivery Method Selection */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Pickup Option */}
                  <div
                    className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                      form.deliveryMethod === "pickup"
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                    onClick={() => handleInputChange("deliveryMethod", "pickup")}
                  >
                    <div className="flex justify-between items-center mb-2">
                      <div>
                        <h4 className="font-medium">Pick-up from Manufacturer</h4>
                        <p className="text-sm text-gray-600">Available from 2 weeks</p>
                      </div>
                      <Badge variant="secondary" className="bg-green-100 text-green-700">
                        Free
                      </Badge>
                    </div>
                  </div>

                  {/* Delivery Option */}
                  <div
                    className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                      form.deliveryMethod === "delivery"
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                    onClick={() => handleInputChange("deliveryMethod", "delivery")}
                  >
                    <div className="flex justify-between items-center mb-2">
                      <div>
                        <h4 className="font-medium">Delivery to location</h4>
                        <p className="text-sm text-gray-600">Available from 3 weeks</p>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">€49.95</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Calendar for Selected Method */}
                {form.deliveryMethod === "pickup" && (
                  <div>
                    <h4 className="font-medium mb-4">Select pickup date</h4>
                    <DeliveryCalendar
                      selectedDate={form.pickupDate}
                      onDateSelect={(date) => handleInputChange("pickupDate", date)}
                      minWeeksFromNow={2}
                      type="pickup"
                    />
                  </div>
                )}

                {form.deliveryMethod === "delivery" && (
                  <div>
                    <h4 className="font-medium mb-4">Select delivery date</h4>
                    <DeliveryCalendar
                      selectedDate={form.deliveryDate}
                      onDateSelect={(date) => handleInputChange("deliveryDate", date)}
                      minWeeksFromNow={3}
                      type="delivery"
                    />

                    {/* Delivery Instructions */}
                    <div className="mt-6">
                      <h5 className="font-medium mb-2">Delivery instructions for the courier</h5>
                      {!showDeliveryInstructions ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-blue-600 bg-transparent"
                          onClick={(e) => {
                            e.stopPropagation()
                            setShowDeliveryInstructions(true)
                          }}
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Add short instruction
                        </Button>
                      ) : (
                        <div className="space-y-2">
                          <textarea
                            className="w-full p-3 border border-gray-300 rounded-md resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            rows={3}
                            placeholder="Enter delivery instructions for the courier..."
                            value={form.deliveryInstructions}
                            onChange={(e) => handleInputChange("deliveryInstructions", e.target.value)}
                            maxLength={200}
                          />
                          <div className="flex justify-between items-center text-sm text-gray-500">
                            <span>{form.deliveryInstructions.length}/200 characters</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setShowDeliveryInstructions(false)
                                handleInputChange("deliveryInstructions", "")
                              }}
                            >
                              Remove
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex gap-4">
                  <Button variant="outline" onClick={prevStep}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                  <Button onClick={nextStep} className="flex-1 bg-green-600 hover:bg-green-700" size="lg">
                    Continue
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Overview Step */}
          {currentStep === "overview" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Summary Sections */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Shipping Address */}
                  <div>
                    <h4 className="font-medium mb-2">Shipping address</h4>
                    <div className="text-sm text-gray-600 space-y-1">
                      <div>{form.fullName}</div>
                      <div>{form.address}</div>
                      <div>
                        {form.postalCode} {form.city}
                      </div>
                      <div>{form.country}</div>
                    </div>
                  </div>

                  {/* Billing Address */}
                  <div>
                    <h4 className="font-medium mb-2">Billing address</h4>
                    <div className="text-sm text-gray-600 space-y-1">
                      {form.billingAddressSame ? (
                        <>
                          <div>{form.fullName}</div>
                          <div>{form.address}</div>
                          <div>
                            {form.postalCode} {form.city}
                          </div>
                          <div>{form.country}</div>
                        </>
                      ) : (
                        <>
                          <div>{form.billingFullName}</div>
                          <div>{form.billingAddress}</div>
                          <div>
                            {form.billingPostalCode} {form.billingCity}
                          </div>
                          <div>{form.billingCountry}</div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Contact Details */}
                  <div>
                    <h4 className="font-medium mb-2">Contact details</h4>
                    <div className="text-sm text-gray-600 space-y-1">
                      <div>{form.email}</div>
                      <div>{form.phone}</div>
                    </div>
                  </div>
                </div>

                {/* Delivery */}
                <div>
                  <h4 className="font-medium mb-2">{form.deliveryMethod === "pickup" ? "Pickup" : "Delivery"}</h4>
                  <div className="text-sm text-gray-600 space-y-1">
                    <div>{form.deliveryMethod === "pickup" ? "Pick-up from Manufacturer" : "Delivery to location"}</div>
                    <div>
                      {form.deliveryMethod === "pickup" && form.pickupDate
                        ? new Date(form.pickupDate).toLocaleDateString("en-US", {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                          })
                        : form.deliveryMethod === "delivery" && form.deliveryDate
                          ? new Date(form.deliveryDate).toLocaleDateString("en-US", {
                              weekday: "long",
                              day: "numeric",
                              month: "long",
                            })
                          : "No date selected"}
                    </div>
                  </div>
                </div>

                {/* Payment Method */}
                <div>
                  <h4 className="font-medium mb-4">Payment method</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { id: "bank_transfer", name: "Bank transfer", icon: "🏦", discount: "2.5% discount" },
                      { id: "creditcard", name: "Creditcard", icon: "💳" },
                      { id: "paypal", name: "PayPal", icon: "🅿️" },
                      { id: "partial_payment", name: "40% down payment - rest after delivery", icon: "💰" },
                    ].map((method) => (
                      <div
                        key={method.id}
                        className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                          form.paymentMethod === method.id
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                        onClick={() => handleInputChange("paymentMethod", method.id)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-2xl">{method.icon}</span>
                            <span className="font-medium">{method.name}</span>
                          </div>
                          {method.discount && (
                            <Badge variant="secondary" className="bg-green-100 text-green-700">
                              {method.discount}
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Terms */}
                <div className="text-sm text-gray-600">
                  By clicking on 'Confirm order and pay', I agree to the{" "}
                  <Link href="/terms-and-conditions" className="text-blue-600 hover:underline">
                    terms and conditions
                  </Link>{" "}
                  and confirm that I have checked my order and details.
                </div>

                <div className="flex gap-4">
                  <Button variant="outline" onClick={prevStep}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                  <Button onClick={handleSubmit} className="flex-1 bg-green-600 hover:bg-green-700" size="lg">
                    <CreditCard className="w-4 h-4 mr-2" />
                    Confirm order and pay
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Payment Step */}
          {currentStep === "payment" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  Payment - {form.paymentMethod}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="text-center py-8">
                  <div className="text-lg mb-4">You will be redirected to complete your payment</div>
                  <Button onClick={handleSubmit} size="lg" className="bg-green-600 hover:bg-green-700">
                    Continue to Payment
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Processing Step */}
          {currentStep === "processing" && (
            <Card>
              <CardContent className="py-12 text-center">
                <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                <h2 className="text-2xl font-bold mb-2">Processing your order...</h2>
                <p className="text-gray-600">Please wait while we confirm your payment</p>
              </CardContent>
            </Card>
          )}

          {/* Success Step */}
          {currentStep === "success" && (
            <Card>
              <CardContent className="py-12 text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Check className="w-8 h-8 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold text-green-600 mb-2">Order Confirmed!</h2>
                <p className="text-gray-600 mb-4">
                  Thank you for your order. You will receive a confirmation email shortly.
                </p>
                <p className="text-sm text-gray-500">Redirecting to order details...</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Shopping Cart Summary - Sticky */}
        <div className="lg:col-span-1">
          <div className="sticky top-6">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle>Shopping cart</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Cart Items */}
                <div className="space-y-4">
                  {state.items.map((item) => (
                    <div key={item.id} className="flex gap-3">
                      <MaterialImage material={item.material} className="w-16 h-16 flex-shrink-0" />
                      <div className="flex-1">
                        <div className="font-medium text-sm">
                          {item.summary?.totalPlates || 1}x {item.material?.name || "Custom Wood"}
                        </div>
                        <div className="text-xs text-gray-500">
                          {item.thickness}mm • {item.summary?.totalPlates || 1} plates
                        </div>
                        <PropertiesModal
                          item={item}
                          trigger={
                            <div className="text-xs text-blue-600 cursor-pointer hover:underline">Show more</div>
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="text-sm text-gray-500">Leftover pieces are not included</div>

                <Separator />

                {/* Totals */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>

                  {bankTransferDiscount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Bank Transfer Discount (2.5%)</span>
                      <span>-{formatPrice(bankTransferDiscount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>{form.deliveryMethod === "pickup" ? "Free" : "€49.95"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>VAT (22%)</span>
                    <span>{formatPrice(tax)}</span>
                  </div>
                </div>

                <Separator />

                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
