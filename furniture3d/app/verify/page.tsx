"use client"

import { useEffect, useState, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { getSupabaseClient } from "@/utils/supabase-client"
import { Loader2, CheckCircle, XCircle } from "lucide-react"

function VerifyContent() {
  const [verifying, setVerifying] = useState(true)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const verifyEmail = async () => {
      try {
        // Check if there's a token in the URL or hash
        const token = searchParams.get('token')
        const hash = window.location.hash
        console.log("Verification params:", { token, hash })
        
        // The token should be in the hash fragment, which Supabase SDK handles automatically
        // We just need to check if we're logged in afterward
        const supabase = getSupabaseClient()
        
        // First check if we already have a session (user might have logged in)
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
        
        if (sessionError) {
          throw sessionError
        }
        
        if (sessionData.session) {
          console.log("User already has a session:", sessionData.session)
          setSuccess(true)
          setVerifying(false)
          return
        }
        
        // If we don't have a session and there's a token/hash, 
        // we need to process the email verification
        if (hash || token) {
          console.log("Processing verification...")
          // Wait for a moment to let Supabase SDK handle the token
          await new Promise(resolve => setTimeout(resolve, 1000))
          
          // Check if we have a session after processing
          const { data, error } = await supabase.auth.getSession()
          
          if (error) {
            throw error
          }
          
          if (data.session) {
            setSuccess(true)
          } else {
            setError("Email verification failed or expired. Please try signing up again.")
          }
        } else {
          setError("No verification token found. Please use the link from your email.")
        }
      } catch (error) {
        console.error("Verification error:", error)
        setError("An error occurred during verification. Please try again.")
      } finally {
        setVerifying(false)
      }
    }
    
    verifyEmail()
  }, [searchParams])
  
  const handleContinue = () => {
    // Redirect to builder or home page
    router.push(success ? "/builder" : "/")
  }
  
  return (
    <div className="container mx-auto py-20 max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>Email Verification</CardTitle>
          <CardDescription>
            {verifying ? "Verifying your email address..." : 
             success ? "Your email has been verified" : 
             "Verification failed"}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          {verifying && (
            <div className="flex flex-col items-center gap-4 py-6">
              <Loader2 className="h-12 w-12 text-blue-500 animate-spin" />
              <p>Verifying your email address...</p>
            </div>
          )}
          
          {!verifying && success && (
            <div className="space-y-4 py-6">
              <div className="flex justify-center">
                <div className="h-16 w-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-8 w-8" />
                </div>
              </div>
              <h3 className="text-lg font-medium">Email Verified Successfully!</h3>
              <p className="text-sm text-muted-foreground">
                Your email has been verified. You can now use all features of the application.
              </p>
              <Button onClick={handleContinue} className="mt-4">
                Continue to App
              </Button>
            </div>
          )}
          
          {!verifying && error && (
            <div className="space-y-4 py-6">
              <div className="flex justify-center">
                <div className="h-16 w-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
                  <XCircle className="h-8 w-8" />
                </div>
              </div>
              <h3 className="text-lg font-medium">Verification Failed</h3>
              <p className="text-sm text-muted-foreground">{error}</p>
              <Button onClick={handleContinue} className="mt-4">
                Return to Home
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function VerifyPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto py-20 max-w-md">
        <Card>
          <CardHeader>
            <CardTitle>Email Verification</CardTitle>
            <CardDescription>Loading verification page...</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <div className="flex flex-col items-center gap-4 py-6">
              <Loader2 className="h-12 w-12 text-blue-500 animate-spin" />
              <p>Loading verification...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    }>
      <VerifyContent />
    </Suspense>
  )
}
