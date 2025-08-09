"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Trash2, Plus, Minus, ShoppingBag, Palette, Hammer, Package } from "lucide-react"
import { useCart } from "@/contexts/cart-context"
import Link from "next/link"

// Wood Texture Component for material fallback
const WoodTexture = ({ materialName, className, id }: { materialName: string; className?: string; id?: string }) => {
  const name = materialName.toLowerCase()
  const patternId = id || `pattern-${Math.random().toString(36).substr(2, 9)}`

  const getWoodPattern = () => {
    if (name.includes("oak") || name.includes("hrast")) {
      if (name.includes("white") || name.includes("bel")) {
        return (
          <div className={`relative overflow-hidden ${className}`}>
            <div className="absolute inset-0 bg-gradient-to-br from-amber-50 via-amber-100 to-amber-200"></div>
            <svg className="absolute inset-0 w-full h-full opacity-30">
              <defs>
                <pattern id={`oak-grain-${patternId}`} x="0" y="0" width="40" height="20" patternUnits="userSpaceOnUse">
                  <path d="M0,10 Q10,5 20,10 T40,10" stroke="#d97706" strokeWidth="0.5" fill="none" opacity="0.6" />
                  <path d="M0,15 Q15,12 30,15 T40,15" stroke="#b45309" strokeWidth="0.3" fill="none" opacity="0.4" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#oak-grain-${patternId})`} />
            </svg>
          </div>
        )
      } else if (name.includes("brown") || name.includes("rjav")) {
        return (
          <div className={`relative overflow-hidden ${className}`}>
            <div className="absolute inset-0 bg-gradient-to-br from-amber-600 via-amber-700 to-amber-800"></div>
            <svg className="absolute inset-0 w-full h-full opacity-40">
              <defs>
                <pattern
                  id={`oak-brown-grain-${patternId}`}
                  x="0"
                  y="0"
                  width="35"
                  height="18"
                  patternUnits="userSpaceOnUse"
                >
                  <path d="M0,9 Q8,4 17,9 T35,9" stroke="#451a03" strokeWidth="0.8" fill="none" />
                  <path d="M0,14 Q12,11 25,14 T35,14" stroke="#78350f" strokeWidth="0.5" fill="none" opacity="0.7" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#oak-brown-grain-${patternId})`} />
            </svg>
          </div>
        )
      } else {
        return (
          <div className={`relative overflow-hidden ${className}`}>
            <div className="absolute inset-0 bg-gradient-to-br from-amber-200 via-amber-300 to-amber-400"></div>
            <svg className="absolute inset-0 w-full h-full opacity-35">
              <defs>
                <pattern
                  id={`oak-natural-grain-${patternId}`}
                  x="0"
                  y="0"
                  width="38"
                  height="19"
                  patternUnits="userSpaceOnUse"
                >
                  <path d="M0,9.5 Q9,5 19,9.5 T38,9.5" stroke="#92400e" strokeWidth="0.6" fill="none" />
                  <path d="M0,14 Q14,11 28,14 T38,14" stroke="#b45309" strokeWidth="0.4" fill="none" opacity="0.6" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#oak-natural-grain-${patternId})`} />
            </svg>
          </div>
        )
      }
    } else if (name.includes("ash") || name.includes("jesen")) {
      return (
        <div className={`relative overflow-hidden ${className}`}>
          <div className="absolute inset-0 bg-gradient-to-br from-stone-100 via-stone-200 to-stone-300"></div>
          <svg className="absolute inset-0 w-full h-full opacity-25">
            <defs>
              <pattern id={`ash-grain-${patternId}`} x="0" y="0" width="45" height="22" patternUnits="userSpaceOnUse">
                <path d="M0,11 Q11,7 22,11 T45,11" stroke="#78716c" strokeWidth="0.4" fill="none" />
                <path d="M0,16 Q18,13 36,16 T45,16" stroke="#a8a29e" strokeWidth="0.3" fill="none" opacity="0.8" />
                <path d="M0,6 Q7,3 15,6 T45,6" stroke="#57534e" strokeWidth="0.2" fill="none" opacity="0.6" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#ash-grain-${patternId})`} />
          </svg>
        </div>
      )
    }

    // Default wood texture
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <div className="absolute inset-0 bg-gradient-to-br from-amber-100 via-amber-200 to-amber-300"></div>
        <svg className="absolute inset-0 w-full h-full opacity-30">
          <defs>
            <pattern id={`default-grain-${patternId}`} x="0" y="0" width="40" height="20" patternUnits="userSpaceOnUse">
              <path d="M0,10 Q10,6 20,10 T40,10" stroke="#b45309" strokeWidth="0.5" fill="none" />
              <path d="M0,15 Q15,12 30,15 T40,15" stroke="#d97706" strokeWidth="0.3" fill="none" opacity="0.7" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#default-grain-${patternId})`} />
        </svg>
      </div>
    )
  }

  return getWoodPattern()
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
    <div className={`relative overflow-hidden rounded-lg border border-gray-200 ${className}`}>
      {imageUrl && !imageError ? (
        <>
          {imageLoading && (
            <div className="absolute inset-0">
              <WoodTexture
                materialName={material?.name || "Wood"}
                className="w-full h-full"
                id={`cart-material-${material?.id}`}
              />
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
        <WoodTexture
          materialName={material?.name || "Wood"}
          className="w-full h-full"
          id={`cart-material-fallback-${material?.id}`}
        />
      )}
    </div>
  )
}

export default function CartPage() {
  const { state, removeItem, updateQuantity, clearCart, formatPrice } = useCart()
  const router = useRouter()
  const [isProcessing, setIsProcessing] = useState(false)

  const handleQuantityChange = (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) return
    updateQuantity(itemId, newQuantity)
  }

  const handleCheckout = () => {
    if (state.items.length === 0) return
    router.push("/checkout")
  }

  if (state.isLoading) {
    return (
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading cart...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Shopping Cart</h1>
        <p className="text-gray-600">
          {state.totalItems} item{state.totalItems !== 1 ? "s" : ""} in your cart
        </p>
      </div>

      {state.items.length === 0 ? (
        /* Empty Cart with 3 Options */
        <div className="text-center py-12">
          <Card className="max-w-4xl mx-auto">
            <CardContent className="p-12">
              <ShoppingBag className="w-20 h-20 mx-auto text-gray-400 mb-6" />
              <h2 className="text-3xl font-bold mb-4">Your cart is empty</h2>
              <p className="text-gray-600 mb-8 text-lg">Ready to start creating? Choose how you'd like to begin:</p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                {/* Shop in Catalogue */}
                <Card className="group hover:shadow-lg transition-all duration-200 cursor-pointer border-2 hover:border-blue-200">
                  <Link href="/gallery">
                    <CardContent className="p-8 text-center">
                      <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                        <Package className="w-8 h-8 text-blue-600" />
                      </div>
                      <h3 className="text-xl font-semibold mb-3">Shop Catalogue</h3>
                      <p className="text-gray-600 mb-4">Browse our collection of pre-designed furniture pieces</p>
                      <Button className="w-full bg-transparent" variant="outline">
                        Browse Gallery
                      </Button>
                    </CardContent>
                  </Link>
                </Card>

                {/* Design Your Own */}
                <Card className="group hover:shadow-lg transition-all duration-200 cursor-pointer border-2 hover:border-green-200">
                  <Link href="/builder">
                    <CardContent className="p-8 text-center">
                      <div className="w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center group-hover:bg-green-200 transition-colors">
                        <Hammer className="w-8 h-8 text-green-600" />
                      </div>
                      <h3 className="text-xl font-semibold mb-3">Design Your Own</h3>
                      <p className="text-gray-600 mb-4">Create custom furniture with our 3D builder tool</p>
                      <Button className="w-full bg-transparent" variant="outline">
                        Start Building
                      </Button>
                    </CardContent>
                  </Link>
                </Card>

                {/* Order Plates */}
                <Card className="group hover:shadow-lg transition-all duration-200 cursor-pointer border-2 hover:border-purple-200">
                  <Link href="/order-plates">
                    <CardContent className="p-8 text-center">
                      <div className="w-16 h-16 mx-auto mb-4 bg-purple-100 rounded-full flex items-center justify-center group-hover:bg-purple-200 transition-colors">
                        <Palette className="w-8 h-8 text-purple-600" />
                      </div>
                      <h3 className="text-xl font-semibold mb-3">Order Plates</h3>
                      <p className="text-gray-600 mb-4">Order custom cut wood plates for your projects</p>
                      <Button className="w-full bg-transparent" variant="outline">
                        Order Plates
                      </Button>
                    </CardContent>
                  </Link>
                </Card>
              </div>

              <div className="mt-8 pt-6 border-t border-gray-200">
                <p className="text-sm text-gray-500">
                  Need help deciding?{" "}
                  <Link href="/help" className="text-blue-600 hover:underline">
                    Contact our support team
                  </Link>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
          {/* Cart Items - Takes up 3 columns */}
          <div className="xl:col-span-3 space-y-6">
            {state.items.map((item) => (
              <Card key={item.id} className="overflow-hidden">
                <CardContent className="p-0">
                  <div className="flex">
                    {/* Material Image - Left side */}
                    <div className="w-32 h-32 flex-shrink-0">
                      <MaterialImage material={item.material} className="w-full h-full" />
                    </div>

                    {/* Content - Right side */}
                    <div className="flex-1 p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="secondary">
                              {item.type === "plate-order" ? "Plate Order" : "Furniture"}
                            </Badge>
                            <span className="text-sm text-gray-500">
                              Added {new Date(item.addedAt).toLocaleDateString()}
                            </span>
                          </div>

                          {item.type === "plate-order" && (
                            <div className="space-y-3">
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                <div>
                                  <span className="text-gray-500">Material:</span>
                                  <div className="font-medium">{item.material?.name}</div>
                                </div>
                                <div>
                                  <span className="text-gray-500">Edge:</span>
                                  <div className="font-medium">{item.edgeOption?.name}</div>
                                </div>
                                <div>
                                  <span className="text-gray-500">Thickness:</span>
                                  <div className="font-medium">{item.thickness}mm</div>
                                </div>
                                <div>
                                  <span className="text-gray-500">Plates:</span>
                                  <div className="font-medium">{item.summary.totalPlates}</div>
                                </div>
                              </div>

                              {item.plates && item.plates.length > 0 && (
                                <div className="mt-4">
                                  <details className="group">
                                    <summary className="cursor-pointer text-sm font-medium text-blue-600 hover:text-blue-800">
                                      View Plate Details ({item.plates.length} plates)
                                    </summary>
                                    <div className="mt-2 space-y-2 pl-4 border-l-2 border-gray-200">
                                      {item.plates.map((plate) => (
                                        <div key={plate.id} className="text-sm text-gray-600">
                                          <span className="font-medium">Plate {plate.position}:</span> {plate.length}mm
                                          × {plate.width}mm × {plate.quantity} pcs
                                          {plate.notes && <span className="text-gray-500"> - {plate.notes}</span>}
                                        </div>
                                      ))}
                                    </div>
                                  </details>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => removeItem(item.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 ml-4"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>

                      <Separator className="my-4" />

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-gray-500">Quantity:</span>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleQuantityChange(item.id, (item.summary.totalPlates || 1) - 1)}
                              disabled={(item.summary.totalPlates || 1) <= 1}
                              className="h-8 w-8 p-0"
                            >
                              <Minus className="w-3 h-3" />
                            </Button>
                            <Input
                              type="number"
                              min="1"
                              value={item.summary.totalPlates || 1}
                              onChange={(e) => {
                                const newQuantity = Number.parseInt(e.target.value) || 1
                                if (newQuantity >= 1) {
                                  handleQuantityChange(item.id, newQuantity)
                                }
                              }}
                              className="h-8 w-20 text-center"
                            />
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleQuantityChange(item.id, (item.summary.totalPlates || 1) + 1)}
                              className="h-8 w-8 p-0"
                            >
                              <Plus className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-xl font-bold">{formatPrice(item.summary.totalPrice)}</div>
                          {item.summary.totalArea && (
                            <div className="text-sm text-gray-500">{item.summary.totalArea.toFixed(2)} m²</div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {/* Clear Cart Button */}
            <div className="flex justify-center pt-4">
              <Button
                variant="outline"
                onClick={clearCart}
                className="text-red-600 hover:text-red-700 hover:bg-red-50 bg-transparent"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Clear Cart
              </Button>
            </div>
          </div>

          {/* Order Summary - Takes up 1 column, sticky */}
          <div className="xl:col-span-1">
            <div className="sticky top-6">
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle>Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span>Items ({state.totalItems})</span>
                      <span>{formatPrice(state.totalPrice)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Shipping</span>
                      <span className="text-green-600">Free</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Tax (22%)</span>
                      <span>{formatPrice(state.totalPrice * 0.22)}</span>
                    </div>
                  </div>

                  <Separator />

                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span>{formatPrice(state.totalPrice * 1.22)}</span>
                  </div>

                  <Button
                    onClick={handleCheckout}
                    disabled={state.items.length === 0 || isProcessing}
                    className="w-full"
                    size="lg"
                  >
                    {isProcessing ? "Processing..." : "Proceed to Checkout"}
                  </Button>

                  <div className="text-xs text-gray-500 text-center">Secure checkout powered by Stripe</div>

                  {/* Additional cart info */}
                  <div className="pt-4 border-t border-gray-200 space-y-2">
                    <div className="text-xs text-gray-600">
                      <div className="flex justify-between">
                        <span>Total Area:</span>
                        <span>
                          {state.items.reduce((total, item) => total + (item.summary.totalArea || 0), 0).toFixed(2)} m²
                        </span>
                      </div>
                    </div>
                    <div className="text-xs text-gray-600">
                      <div className="flex justify-between">
                        <span>Total Plates:</span>
                        <span>{state.totalItems}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
