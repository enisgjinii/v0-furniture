"use client"

import { useState, useEffect } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmailAuth } from "@/components/email-auth"
import { PasswordResetRequest } from "@/components/password-reset-request"
import { getSupabaseClient } from "@/utils/supabase-client"
import { useToast } from "@/components/ui/use-toast"

interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const [loading, setLoading] = useState(false)
  const [view, setView] = useState<"login" | "reset">("login")
  const { toast } = useToast()

  // Reset view when modal is reopened
  useEffect(() => {
    if (isOpen) {
      setView("login")
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true)
      const supabase = getSupabaseClient();
      console.log("Starting Google OAuth login...")
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/builder`,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      })

      console.log("Google OAuth response:", data)
      
      if (error) throw error
      
      // Google OAuth will redirect to the provided redirectTo URL
    } catch (error: any) {
      console.error("Google sign in error:", error)
      toast({
        title: "Sign in failed",
        description: error.message || "There was a problem signing in with Google",
        variant: "destructive",
      })
      setLoading(false)
    }
  }

  // Handle successful sign-in
  const handleSignInSuccess = () => {
    console.log("Sign in success handled in modal")
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">
            {view === "login" ? "Sign In" : "Reset Password"}
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {view === "login" ? (
          <div className="space-y-6">
            <Button variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={loading}>
              {loading ? "Processing..." : "Continue with Google"}
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-gray-500">Or continue with</span>
              </div>
            </div>

            <EmailAuth onSuccess={handleSignInSuccess} />
            
            <div className="text-center">
              <button 
                type="button" 
                className="text-sm text-blue-600 hover:underline" 
                onClick={() => setView("reset")}
              >
                Forgot your password?
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <PasswordResetRequest onSuccess={() => setView("login")} />
            
            <div className="text-center">
              <button 
                type="button" 
                className="text-sm text-blue-600 hover:underline" 
                onClick={() => setView("login")}
              >
                Back to login
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
