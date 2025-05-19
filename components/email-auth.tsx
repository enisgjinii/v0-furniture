"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getSupabaseClient } from "@/utils/supabase-client"
import { useToast } from "@/components/ui/use-toast"
import { AlertCircle, CheckCircle2, Mail, Eye, EyeOff } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

interface EmailAuthProps {
  onSuccess?: () => void
}

export function EmailAuth({ onSuccess }: EmailAuthProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [fullName, setFullName] = useState("")
  const [website, setWebsite] = useState("")
  const [isSignUp, setIsSignUp] = useState(false)
  const [loading, setLoading] = useState(false)
  const [signUpSuccess, setSignUpSuccess] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const { toast } = useToast()

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setErrorMessage(null)

    try {
      console.log(`Attempting to ${isSignUp ? 'sign up' : 'sign in'} with email: ${email}`)
      const supabase = getSupabaseClient()
      
      if (isSignUp) {
        // Sign up
        console.log("Starting sign up process...")
        try {
          // Prepare user metadata for profile
          const userData = {
            full_name: fullName,
            // Only include website if it's not empty
            ...(website && { website }),
          }
          
          console.log("Signing up with user data:", userData)
          
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              emailRedirectTo: `${window.location.origin}/verify`,
              data: userData,
            },
          })

          console.log("Sign up response:", data, error)
          
          if (error) throw error

          // The profile is created automatically by a database trigger,
          // so we don't need to create it manually

          // Show success message but don't close modal yet
          setSignUpSuccess(true)
          toast({
            title: "Check your email",
            description: "We've sent you a confirmation link to complete your sign up.",
          })
        } catch (error: any) {
          console.error("Sign up error details:", error)
          throw error
        }
      } else {
        // Sign in
        console.log("Starting sign in process...")
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        console.log("Sign in response:", data, error)
        
        if (error) throw error

        toast({
          title: "Signed in successfully",
          description: `Welcome back, ${email}`,
        })
        
        // Call the onSuccess callback if provided (only for sign in)
        if (onSuccess) {
          onSuccess()
        }
        
        // Refresh the page to update auth state
        setTimeout(() => {
          window.location.reload()
        }, 500)
      }
    } catch (error: any) {
      console.error("Authentication error:", error)
      
      // Provide a more helpful error message for database errors
      if (error.message && error.message.includes("Database error saving new user")) {
        setErrorMessage(
          "Account creation failed. This email might already be registered or there's a database issue. Please try again with a different email or contact support."
        )
      } else {
        setErrorMessage(error.message || "An error occurred during authentication")
      }
      
      toast({
        title: isSignUp ? "Sign up failed" : "Sign in failed",
        description: error.message || "An error occurred during authentication",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Show success message after signup
  if (signUpSuccess) {
    return (
      <div className="space-y-6 py-4">
        <Alert variant="default" className="bg-green-50 border-green-200">
          <CheckCircle2 className="h-4 w-4 text-green-600" />
          <AlertTitle className="text-green-800">Check your email</AlertTitle>
          <AlertDescription className="text-green-700">
            We&apos;ve sent a confirmation link to <strong>{email}</strong>.<br />
            Please check your inbox and spam folder.
          </AlertDescription>
        </Alert>
        <div className="flex justify-center">
          <Button 
            variant="outline"
            onClick={() => {
              setSignUpSuccess(false)
              setIsSignUp(false)
              setEmail("")
              setPassword("")
              setFullName("")
              setWebsite("")
            }}
          >
            Back to sign in
          </Button>
        </div>
      </div>
    )
  }

  // Show error message if there is one
  const errorAlert = errorMessage ? (
    <Alert variant="destructive" className="mt-4">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Error</AlertTitle>
      <AlertDescription>{errorMessage}</AlertDescription>
    </Alert>
  ) : null

  return (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <h3 className="text-lg font-medium">{isSignUp ? "Create an account" : "Sign in"}</h3>
        <p className="text-sm text-gray-500">
          {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
          <button 
            type="button" 
            className="text-blue-600 hover:underline" 
            onClick={() => {
              setIsSignUp(!isSignUp)
              setErrorMessage(null)
              
              // Clear additional fields when toggling
              if (!isSignUp) {
                setFullName("")
                setWebsite("")
              }
            }}
          >
            {isSignUp ? "Sign in" : "Sign up"}
          </button>
        </p>
      </div>

      <form onSubmit={handleEmailAuth} className="space-y-4">
        {isSignUp && (
          <div>
            <Label htmlFor="fullName">Full Name</Label>
            <Input 
              id="fullName" 
              type="text" 
              value={fullName} 
              onChange={(e) => setFullName(e.target.value)} 
              placeholder="Your name"
            />
          </div>
        )}
        
        <div>
          <Label htmlFor="email">Email</Label>
          <Input 
            id="email" 
            type="email" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            required 
          />
        </div>
        
        <div>
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="pr-10"
            />
            <button 
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
              onClick={() => setShowPassword(!showPassword)}
              tabIndex={-1}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
              <span className="sr-only">
                {showPassword ? "Hide password" : "Show password"}
              </span>
            </button>
          </div>
          {isSignUp && (
            <p className="text-xs text-muted-foreground mt-1">
              Password must be at least 6 characters long
            </p>
          )}
        </div>
        
        {isSignUp && (
          <div>
            <Label htmlFor="website">Website (optional)</Label>
            <Input 
              id="website" 
              type="url" 
              value={website} 
              onChange={(e) => setWebsite(e.target.value)} 
              placeholder="https://example.com"
            />
          </div>
        )}
        
        {errorAlert}
        <Button 
          type="submit" 
          className="w-full" 
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="mr-2">
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </span>
              Processing...
            </>
          ) : (
            isSignUp ? "Sign Up" : "Sign In"
          )}
        </Button>
      </form>
    </div>
  )
}
