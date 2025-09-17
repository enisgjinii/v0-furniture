"use client"

import { useState, useRef } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { ShoppingCart, FileText, Download, Loader2, ArrowRight, CreditCard } from "lucide-react"
import { generateCutList } from "@/utils/cut-list-generator"
import { generatePDF, savePDF } from "@/utils/pdf-generator"
import { useToast } from "@/components/ui/use-toast"
import type { Dimensions } from "@/types/furniture-types"
import PaymentForm from "@/components/payment-form"

interface OrderModalProps {
  furnitureType: string
  dimensions: Dimensions
  hasDoors: boolean
  hasDrawers: boolean
  shelfCount: number
  columnCount: number
  material: string
  materialColor: string
  drawerConfig?: any
  doorConfig?: any
  baseConfig?: any
  backPanelConfig?: any
  canvasRef?: React.RefObject<HTMLDivElement>
  price: number
}

// Order steps
type OrderStep = "information" | "payment" | "confirmation"

export function OrderModal({
  furnitureType,
  dimensions,
  hasDoors,
  hasDrawers,
  shelfCount,
  columnCount,
  material,
  materialColor,
  drawerConfig,
  doorConfig,
  baseConfig,
  backPanelConfig,
  canvasRef,
  price
}: OrderModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [currentStep, setCurrentStep] = useState<OrderStep>("information")
  const [orderNumber, setOrderNumber] = useState("")
  const { toast } = useToast()
  
  // Blob to store the generated PDF
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null)

  // Customer information
  const [customerInfo, setCustomerInfo] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    notes: "",
    acceptTerms: false
  })

  // Handle customer info change
  const handleInfoChange = (field: string, value: any) => {
    setCustomerInfo(prev => ({ ...prev, [field]: value }))
  }

  // Handle modal open/close
  const handleOpenChange = (open: boolean) => {
    setIsOpen(open)
    if (!open) {
      // Reset form if closing
      if (currentStep !== "confirmation") {
        setCurrentStep("information")
        setCustomerInfo({
          name: "",
          email: "",
          phone: "",
          address: "",
          notes: "",
          acceptTerms: false
        })
        setPdfBlob(null)
      }
    } else {
      // Generate a random order number when opening
      const random = Math.floor(100000 + Math.random() * 900000)
      setOrderNumber(`ORD-${random}`)
    }
  }

  // Handle information form submission
  const handleInfoSubmit = async () => {
    // Validate form
    if (!customerInfo.name || !customerInfo.email || !customerInfo.address) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive"
      })
      return
    }

    if (!customerInfo.acceptTerms) {
      toast({
        title: "Terms not accepted",
        description: "Please accept the terms and conditions",
        variant: "destructive"
      })
      return
    }

    setIsLoading(true)

    try {
      // Generate cut list
      const cutList = generateCutList(
        furnitureType,
        dimensions,
        hasDoors,
        shelfCount,
        columnCount,
        material,
        doorConfig?.material || material,
        backPanelConfig?.material || material,
        drawerConfig,
        baseConfig,
        backPanelConfig
      )

      // Additional order info
      const additionalInfo = {
        "Order Total": `$${price.toFixed(2)}`,
        "Payment Status": "Pending",
        "Estimated Delivery": new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toLocaleDateString(),
        "Special Instructions": customerInfo.notes || "None"
      }

      // Get canvas element for screenshot
      const canvasElement = canvasRef?.current?.querySelector("canvas") || null

      // Generate PDF but don't save yet
      const blob = await generatePDF(
        cutList,
        customerInfo.name,
        orderNumber,
        canvasElement as HTMLCanvasElement,
        additionalInfo
      )
      
      // Store the blob for later
      setPdfBlob(blob)
      
      // Move to payment step
      setCurrentStep("payment")
      setIsLoading(false)
    } catch (error) {
      console.error("Error generating PDF:", error)
      toast({
        title: "Error preparing order",
        description: "There was a problem generating your order details. Please try again.",
        variant: "destructive"
      })
      setIsLoading(false)
    }
  }
  
  // Handle payment success
  const handlePaymentSuccess = () => {
    // Save the PDF
    if (pdfBlob) {
      savePDF(pdfBlob, `furniture-order-${orderNumber}.pdf`)
    }
    
    // Submit order to server
    // This would typically be an API call to save the order
    console.log("Order paid and submitted:", {
      orderNumber,
      customerInfo,
      furnitureDetails: {
        type: furnitureType,
        dimensions,
        material,
        materialColor,
        hasDoors,
        hasDrawers,
        shelfCount,
        columnCount,
        price
      }
    })
    
    // Move to confirmation step
    setCurrentStep("confirmation")
    
    toast({
      title: "Payment successful!",
      description: `Your order #${orderNumber} has been placed. A PDF has been downloaded to your device.`,
      variant: "default"
    })
  }
  
  // Handle payment cancellation
  const handlePaymentCancel = () => {
    setCurrentStep("information")
  }

  // Render different content based on the current step
  const renderStepContent = () => {
    switch (currentStep) {
      case "information":
        return (
          <>
            <DialogHeader>
              <DialogTitle className="flex justify-between items-center">
                <span>Complete Your Order</span>
                <span className="text-sm text-gray-500">Order #{orderNumber}</span>
              </DialogTitle>
            </DialogHeader>
            
            <div className="grid gap-6 py-4">
              <div className="bg-gray-50 p-4 rounded-md">
                <h3 className="font-medium mb-2">Order Summary</h3>
                <p className="text-sm">Furniture Type: {furnitureType.charAt(0).toUpperCase() + furnitureType.slice(1)}</p>
                <p className="text-sm">Dimensions: {dimensions.width}W × {dimensions.height}H × {dimensions.depth}D mm</p>
                <p className="text-sm">Material: {material}</p>
                <p className="text-sm">Features: {hasDoors ? 'Doors, ' : ''}{hasDrawers ? 'Drawers, ' : ''}Shelves ({shelfCount}), Columns ({columnCount})</p>
                <div className="mt-2 flex justify-between items-center">
                  <span className="font-medium">Total Price:</span>
                  <span className="text-xl font-bold">${price.toFixed(2)}</span>
                </div>
              </div>
              
              <div className="grid gap-4">
                <h3 className="font-medium">Your Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name *</Label>
                    <Input 
                      id="name" 
                      placeholder="John Doe" 
                      value={customerInfo.name}
                      onChange={e => handleInfoChange('name', e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email *</Label>
                    <Input 
                      id="email" 
                      type="email" 
                      placeholder="john.doe@example.com" 
                      value={customerInfo.email}
                      onChange={e => handleInfoChange('email', e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input 
                      id="phone" 
                      placeholder="(123) 456-7890" 
                      value={customerInfo.phone}
                      onChange={e => handleInfoChange('phone', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address">Delivery Address *</Label>
                    <Input 
                      id="address" 
                      placeholder="123 Main St, City, State, ZIP" 
                      value={customerInfo.address}
                      onChange={e => handleInfoChange('address', e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Special Instructions</Label>
                  <Textarea 
                    id="notes" 
                    placeholder="Any special requirements or notes for your order..." 
                    value={customerInfo.notes}
                    onChange={e => handleInfoChange('notes', e.target.value)}
                  />
                </div>
                <div className="flex items-center space-x-2 pt-2">
                  <Checkbox 
                    id="terms" 
                    checked={customerInfo.acceptTerms}
                    onCheckedChange={checked => handleInfoChange('acceptTerms', checked)}
                  />
                  <Label htmlFor="terms" className="text-sm">
                    I accept the terms and conditions, including the privacy policy and cancellation policy.
                  </Label>
                </div>
              </div>
            </div>
            
            <DialogFooter className="flex flex-col sm:flex-row gap-2">
              <Button 
                variant="outline" 
                onClick={() => setIsOpen(false)}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleInfoSubmit}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <ArrowRight className="h-4 w-4 mr-2" />
                    Continue to Payment
                  </>
                )}
              </Button>
            </DialogFooter>
          </>
        );
        
      case "payment":
        return (
          <>
            <DialogHeader>
              <DialogTitle className="flex justify-between items-center">
                <span>Payment</span>
                <span className="text-sm text-gray-500">Order #{orderNumber}</span>
              </DialogTitle>
            </DialogHeader>
            
            <div className="py-4">
              <PaymentForm 
                amount={price} 
                onSuccess={handlePaymentSuccess} 
                onCancel={handlePaymentCancel}
              />
            </div>
          </>
        );
        
      case "confirmation":
        return (
          <div className="py-8 text-center space-y-4">
            <div className="mx-auto bg-green-100 text-green-800 rounded-full w-16 h-16 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-xl font-bold">Order Successfully Placed!</h2>
            <p>Your order number is <span className="font-bold">{orderNumber}</span></p>
            <p className="text-sm text-gray-500">A confirmation PDF has been downloaded to your device.</p>
            <p className="text-sm text-gray-500">You will receive an email confirmation shortly.</p>
            <Button className="mt-4" onClick={() => setIsOpen(false)}>Close</Button>
          </div>
        );
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="w-full flex items-center justify-center gap-2 bg-black text-white hover:bg-black/90">
          <ShoppingCart className="h-4 w-4" />
          <span>Order Now</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        {renderStepContent()}
      </DialogContent>
    </Dialog>
  )
}
