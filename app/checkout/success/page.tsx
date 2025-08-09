"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Check, Download, ArrowLeft, Calendar, MapPin, Package } from "lucide-react"
import Link from "next/link"
import { User } from "lucide-react" // Import User component

interface OrderItem {
  id: string
  material?: {
    name?: string
    dimensions?: string
    texture_url?: string
    thumbnail_url?: string
  }
  thickness?: number
  summary?: {
    totalPlates?: number
    totalPrice?: number
  }
  plates?: Array<{
    id?: string
    quantity?: number
    length?: number
    width?: number
  }>
}

interface Order {
  id: string
  items: OrderItem[]
  customer: {
    clientType?: string
    companyName?: string
    vatNumber?: string
    fullName?: string
    email?: string
    phone?: string
    address?: string
    city?: string
    postalCode?: string
    country?: string
    deliveryMethod?: string
    deliveryDate?: string
    pickupDate?: string
    paymentMethod?: string
  }
  totals: {
    subtotal: number
    tax: number
    total: number
    bankTransferDiscount?: number
  }
  status: string
  createdAt: string
  payment?: {
    method?: string
    status?: string
  }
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

export default function CheckoutSuccessPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const orderId = searchParams.get("orderId")
  const [order, setOrder] = useState<Order | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (orderId) {
      // Load order from localStorage
      const existingOrders = JSON.parse(localStorage.getItem("furniture_orders") || "[]")
      const foundOrder = existingOrders.find((o: Order) => o.id === orderId)

      if (foundOrder) {
        setOrder(foundOrder)
      }
    }
    setIsLoading(false)
  }, [orderId])

  const formatPrice = (amount: number): string => {
    return new Intl.NumberFormat("de-DE", {
      style: "currency",
      currency: "EUR",
    }).format(amount)
  }

  const getPaymentMethodName = (method?: string): string => {
    const methods: Record<string, string> = {
      bank_transfer: "Bank Transfer",
      creditcard: "Credit Card",
      paypal: "PayPal",
      partial_payment: "Partial Payment",
      payconiq: "Payconiq",
      bancontact: "Bancontact",
      business_invoice: "Business Invoice",
    }
    return methods[method || ""] || method || "Unknown"
  }

  const getStatusBadge = (status?: string) => {
    const statusConfig: Record<
      string,
      { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
    > = {
      confirmed: { label: "Confirmed", variant: "default" },
      processing: { label: "Processing", variant: "secondary" },
      shipped: { label: "Shipped", variant: "outline" },
      delivered: { label: "Delivered", variant: "default" },
    }

    const config = statusConfig[status || ""] || { label: status || "Unknown", variant: "outline" as const }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const downloadInvoice = () => {
    // Simulate invoice download
    const element = document.createElement("a")
    const file = new Blob([`Invoice for Order ${order?.id || "Unknown"}`], { type: "text/plain" })
    element.href = URL.createObjectURL(file)
    element.download = `invoice-${order?.id || "order"}.txt`
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading...</div>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="py-12 text-center">
            <h2 className="text-2xl font-bold mb-4">Order Not Found</h2>
            <p className="text-gray-600 mb-6">We couldn't find the order you're looking for.</p>
            <Link href="/">
              <Button>Return to Home</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <Link href="/">
          <Button variant="outline" size="sm" className="mb-4 bg-transparent">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
        </Link>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-green-600 mb-2">Order Confirmed!</h1>
            <p className="text-gray-600">Thank you for your order. We'll send you updates via email.</p>
          </div>
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <Check className="w-8 h-8 text-green-600" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Order Details</span>
                {getStatusBadge(order.status)}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Order Number:</span>
                  <div className="font-medium">{order.id}</div>
                </div>
                <div>
                  <span className="text-gray-500">Order Date:</span>
                  <div className="font-medium">
                    {new Date(order.createdAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </div>
                </div>
                <div>
                  <span className="text-gray-500">Payment Method:</span>
                  <div className="font-medium">{getPaymentMethodName(order.customer.paymentMethod)}</div>
                </div>
                <div>
                  <span className="text-gray-500">Total Amount:</span>
                  <div className="font-medium">{formatPrice(order.totals.total)}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Customer Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Customer Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Contact Details */}
                <div>
                  <h4 className="font-medium mb-2">Contact Details</h4>
                  <div className="text-sm text-gray-600 space-y-1">
                    <div>{order.customer.fullName || "N/A"}</div>
                    <div>{order.customer.email || "N/A"}</div>
                    <div>{order.customer.phone || "N/A"}</div>
                  </div>
                </div>

                {/* Shipping Address */}
                <div>
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    Shipping Address
                  </h4>
                  <div className="text-sm text-gray-600 space-y-1">
                    <div>{order.customer.address || "N/A"}</div>
                    <div>
                      {order.customer.postalCode || ""} {order.customer.city || ""}
                    </div>
                    <div>{order.customer.country || "N/A"}</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Delivery Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                {order.customer.deliveryMethod === "pickup" ? "Pickup" : "Delivery"} Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">Method:</span>
                  <span className="font-medium">
                    {order.customer.deliveryMethod === "pickup" ? "Pick-up from Manufacturer" : "Delivery to location"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Date:</span>
                  <span className="font-medium">
                    {order.customer.deliveryMethod === "pickup" && order.customer.pickupDate
                      ? new Date(order.customer.pickupDate).toLocaleDateString("en-US", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                        })
                      : order.customer.deliveryMethod === "delivery" && order.customer.deliveryDate
                        ? new Date(order.customer.deliveryDate).toLocaleDateString("en-US", {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                          })
                        : "Not specified"}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Order Items */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5" />
                Order Items
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {order.items.map((item, index) => (
                  <div key={item.id || index} className="flex gap-4 p-4 border rounded-lg">
                    <MaterialImage material={item.material} className="w-16 h-16 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="font-medium">
                        {item.summary?.totalPlates || 1}x {item.material?.name || "Custom Wood"}
                      </div>
                      <div className="text-sm text-gray-500">
                        {item.thickness || 18}mm • {item.summary?.totalPlates || 1} plates
                      </div>
                      <div className="text-sm text-gray-500">{item.material?.dimensions || "240,0 x 118,0 cm"}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{formatPrice(item.summary?.totalPrice || 0)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Order Summary - Sticky */}
        <div className="lg:col-span-1">
          <div className="sticky top-6">
            <Card>
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Totals */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatPrice(order.totals.subtotal)}</span>
                  </div>

                  {order.totals.bankTransferDiscount && order.totals.bankTransferDiscount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Bank Transfer Discount (2.5%)</span>
                      <span>-{formatPrice(order.totals.bankTransferDiscount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>{order.customer.deliveryMethod === "pickup" ? "Free" : "€49.95"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>VAT (22%)</span>
                    <span>{formatPrice(order.totals.tax)}</span>
                  </div>
                </div>

                <Separator />

                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span>{formatPrice(order.totals.total)}</span>
                </div>

                <Separator />

                {/* Actions */}
                <div className="space-y-3">
                  <Button onClick={downloadInvoice} variant="outline" className="w-full bg-transparent">
                    <Download className="w-4 h-4 mr-2" />
                    Download Invoice
                  </Button>

                  <Link href="/my-projects">
                    <Button variant="outline" className="w-full bg-transparent">
                      View My Orders
                    </Button>
                  </Link>

                  <Link href="/">
                    <Button className="w-full bg-green-600 hover:bg-green-700">Continue Shopping</Button>
                  </Link>
                </div>

                {/* Next Steps */}
                <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                  <h4 className="font-medium text-blue-900 mb-2">What's Next?</h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• You'll receive an email confirmation shortly</li>
                    <li>• We'll notify you when your order is ready</li>
                    <li>• Track your order status in "My Orders"</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
