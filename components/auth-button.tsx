"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { getSupabaseClient } from "@/utils/supabase-client"
import { useToast } from "@/hooks/use-toast"
import { isSupabaseConfigured } from "@/lib/env-check"
import type { User } from "@supabase/supabase-js"

export function AuthButton() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [supabaseAvailable, setSupabaseAvailable] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    let mounted = true

    const checkUser = async () => {
      try {
        setLoading(true)

        // First check if Supabase is configured
        if (!isSupabaseConfigured()) {
          console.log("[AuthButton] Supabase not configured")
          setSupabaseAvailable(false)
          setLoading(false)
          return
        }

        setSupabaseAvailable(true)
        const supabase = getSupabaseClient()

        // Add timeout for auth check
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Auth check timeout")), 3000),
        )

        const authPromise = supabase.auth.getSession()

        const { data } = (await Promise.race([authPromise, timeoutPromise])) as any

        if (mounted && data.session) {
          setUser(data.session.user)
        }
      } catch (error) {
        console.error("Auth check failed:", error)
        // Don't show error to user for auth failures
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    checkUser()

    // Set up auth state listener only if Supabase is available
    let authListener: any = null
    if (isSupabaseConfigured()) {
      try {
        const supabase = getSupabaseClient()
        const { data } = supabase.auth.onAuthStateChange((event, session) => {
          if (!mounted) return

          console.log("Auth state changed:", event, session?.user?.email)
          setUser(session?.user || null)

          if (event === "SIGNED_IN" && session) {
            toast({
              title: "Signed in successfully",
              description: `Welcome, ${session.user.email}`,
            })
          } else if (event === "SIGNED_OUT") {
            toast({
              title: "Signed out",
              description: "You have been signed out successfully",
            })
          }
        })
        authListener = data
      } catch (error) {
        console.error("Failed to set up auth listener:", error)
      }
    }

    return () => {
      mounted = false
      if (authListener?.subscription) {
        authListener.subscription.unsubscribe()
      }
    }
  }, [toast])

  const handleSignIn = async () => {
    if (!supabaseAvailable) {
      toast({
        title: "Authentication unavailable",
        description: "Database connection is not configured.",
        variant: "destructive",
      })
      return
    }

    try {
      setLoading(true)
      const supabase = getSupabaseClient()
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
      })

      if (error) {
        console.error("Sign in error:", error)
        throw error
      }
    } catch (error) {
      console.error("Error signing in:", error)
      toast({
        title: "Sign in failed",
        description: "There was a problem signing in. Please try again.",
        variant: "destructive",
      })
      setLoading(false)
    }
  }

  const handleSignOut = async () => {
    if (!supabaseAvailable) return

    try {
      setLoading(true)
      const supabase = getSupabaseClient()
      const { error } = await supabase.auth.signOut()

      if (error) {
        throw error
      }

      setUser(null)
      toast({
        title: "Signed out",
        description: "You have been successfully signed out.",
      })
    } catch (error) {
      console.error("Error signing out:", error)
      toast({
        title: "Sign out failed",
        description: "There was a problem signing out. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Show different states based on Supabase availability
  if (!supabaseAvailable) {
    return (
      <Button variant="outline" disabled>
        Auth Unavailable
      </Button>
    )
  }

  if (loading) {
    return (
      <Button variant="outline" disabled>
        Loading...
      </Button>
    )
  }

  return user ? (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-gray-500">Signed in as {user.email}</p>
      <Button variant="outline" onClick={handleSignOut}>
        Sign Out
      </Button>
    </div>
  ) : (
    <Button variant="outline" onClick={handleSignIn}>
      Sign In with Google
    </Button>
  )
}
