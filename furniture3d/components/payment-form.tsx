"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CreditCard, AlertCircle, CheckCircle, Lock, DollarSign } from "lucide-react"

// This component will be replaced with Stripe Elements in the next step
export default function PaymentForm({ 
  amount, 
  onSuccess, 
  onCancel 
}: { 
  amount: number; 
  onSuccess: () => void; 
  onCancel: () => void; 
}) {
  const [paymentMethod, setPaymentMethod] = useState("card")
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState("")
  
  // Mock form data - this will be replaced with Stripe Elements
  const [cardData, setCardData] = useState({
    cardNumber: "",
    cardholderName: "",
    expiryDate: "",
    cvv: ""
  })
  
  const handleChange = (field: string, value: string) => {
    setCardData({
      ...cardData,
      [field]: value
    })
    
    // Clear any previous errors
    if (error) setError("")
  }
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Basic validation
    if (!cardData.cardNumber || !cardData.cardholderName || !cardData.expiryDate || !cardData.cvv) {
      setError("Please fill in all required fields")
      return
    }
    
    // Simulate payment processing
    setIsProcessing(true)
    
    try {
      // This is where we would integrate with Stripe
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      // Simulate success
      setIsProcessing(false)
      onSuccess()
    } catch (err) {
      setIsProcessing(false)
      setError("Payment failed. Please try again.")
      console.error("Payment error:", err)
    }
  }
  
  return (
    <Card className="w-full max-w-lg mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center">
          <Lock className="h-5 w-5 mr-2" />
          Secure Payment
        </CardTitle>
        <CardDescription>
          Your payment information is secure with our payment provider
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={paymentMethod} onValueChange={setPaymentMethod}>
          <TabsList className="grid grid-cols-2 mb-4">
            <TabsTrigger value="card">
              <CreditCard className="h-4 w-4 mr-2" />
              Credit Card
            </TabsTrigger>
            <TabsTrigger value="bank" disabled>
              <DollarSign className="h-4 w-4 mr-2" />
              Bank Transfer
            </TabsTrigger>
          </TabsList>
          <TabsContent value="card">
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="cardNumber">Card Number</Label>
                  <Input
                    id="cardNumber"
                    placeholder="1234 5678 9012 3456"
                    value={cardData.cardNumber}
                    onChange={(e) => handleChange("cardNumber", e.target.value)}
                    maxLength={19}
                    autoComplete="cc-number"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="cardholderName">Cardholder Name</Label>
                  <Input
                    id="cardholderName"
                    placeholder="John Doe"
                    value={cardData.cardholderName}
                    onChange={(e) => handleChange("cardholderName", e.target.value)}
                    autoComplete="cc-name"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="expiryDate">Expiry Date</Label>
                    <Input
                      id="expiryDate"
                      placeholder="MM/YY"
                      value={cardData.expiryDate}
                      onChange={(e) => handleChange("expiryDate", e.target.value)}
                      maxLength={5}
                      autoComplete="cc-exp"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cvv">CVV</Label>
                    <Input
                      id="cvv"
                      placeholder="123"
                      value={cardData.cvv}
                      onChange={(e) => handleChange("cvv", e.target.value)}
                      maxLength={4}
                      autoComplete="cc-csc"
                      type="password"
                    />
                  </div>
                </div>
                
                {error && (
                  <div className="bg-red-50 p-3 rounded-md flex items-start">
                    <AlertCircle className="h-5 w-5 text-red-500 mr-2 mt-0.5" />
                    <p className="text-red-700 text-sm">{error}</p>
                  </div>
                )}
                
                <div className="mt-2 p-3 bg-gray-50 rounded-md flex items-center justify-between">
                  <span className="text-sm font-medium">Total Amount:</span>
                  <span className="text-lg font-bold">${amount.toFixed(2)}</span>
                </div>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button variant="outline" onClick={onCancel} disabled={isProcessing}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} disabled={isProcessing}>
          {isProcessing ? (
            <>
              <div className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent"></div>
              Processing...
            </>
          ) : (
            <>
              <Lock className="h-4 w-4 mr-2" />
              Pay ${amount.toFixed(2)}
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  )
}
