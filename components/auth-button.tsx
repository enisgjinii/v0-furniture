"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
import { useToast } from "@/hooks/use-toast"
import type { User } from "@supabase/supabase-js"

export function AuthButton() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    let mounted = true
    const timeoutId = setTimeout(() => {
      if (mounted && loading) {
        console.error("[v0] Auth check timed out after 5 seconds")
        setLoading(false)
      }
    }, 5000)

    const checkUser = async () => {
      try {
        console.log("[v0] Starting auth check...")
        setLoading(true)
        const supabase = createClient()

        const {
          data: { session },
          error,
        } = await supabase.auth.getSession()

        console.log("[v0] Auth session result:", { hasSession: !!session, error })

        if (error) {
          console.error("[v0] Auth session error:", error)
          if (mounted) {
            setLoading(false)
          }
          return
        }

        if (mounted) {
          setUser(session?.user || null)
          setLoading(false)
          clearTimeout(timeoutId)
        }
      } catch (error) {
        console.error("[v0] Auth check failed:", error)
        if (mounted) {
          setLoading(false)
          clearTimeout(timeoutId)
        }
      }
    }

    checkUser()

    const supabase = createClient()
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return

      console.log("[v0] Auth state changed:", event, session?.user?.email)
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

    return () => {
      mounted = false
      clearTimeout(timeoutId)
      subscription.unsubscribe()
    }
  }, [toast])

  const handleSignIn = async () => {
    try {
      setLoading(true)
      const supabase = createClient()

      const email = prompt("Enter your email:")
      const password = prompt("Enter your password:")

      if (!email || !password) {
        setLoading(false)
        return
      }

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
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
    try {
      setLoading(true)
      const supabase = createClient()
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
      Sign In
    </Button>
  )
}
