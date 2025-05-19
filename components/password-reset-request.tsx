"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getSupabaseClient } from "@/utils/supabase-client"
import { useToast } from "@/components/ui/use-toast"

interface PasswordResetRequestProps {
  onSuccess?: () => void
}

export function PasswordResetRequest({ onSuccess }: PasswordResetRequestProps) {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const { toast } = useToast()

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      setLoading(true)
      const supabase = getSupabaseClient()
      
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      
      if (error) throw error
      
      setSent(true)
      toast({
        title: "Reset link sent",
        description: "Check your email for a password reset link.",
      })

      // Call onSuccess if provided
      if (onSuccess) {
        onSuccess()
      }
    } catch (error) {
      console.error("Error requesting password reset:", error)
      toast({
        title: "Request failed",
        description: "There was a problem sending the reset link.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }
  
  if (sent) {
    return (
      <div className="text-center py-4">
        <h3 className="text-lg font-medium mb-2">Check your email</h3>
        <p className="text-sm text-muted-foreground">
          We've sent a password reset link to <strong>{email}</strong>
        </p>
        <p className="text-sm text-muted-foreground mt-2">
          Don't see it? Check your spam folder or{" "}
          <button 
            className="text-blue-600 hover:underline" 
            onClick={() => setSent(false)}
          >
            try again
          </button>
        </p>
      </div>
    )
  }
  
  return (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <h3 className="text-lg font-medium">Reset your password</h3>
        <p className="text-sm text-muted-foreground">
          Enter your email address and we'll send you a link to reset your password.
        </p>
      </div>
      
      <form onSubmit={handleResetRequest} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="reset-email">Email</Label>
          <Input
            id="reset-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.com"
            required
          />
        </div>
        
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Sending..." : "Send Reset Link"}
        </Button>
      </form>
    </div>
  )
} 