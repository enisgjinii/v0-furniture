"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useToast } from "@/components/ui/use-toast"
import { getSupabaseClient } from "@/utils/supabase-client"
import PasswordResetRequest from "@/components/password-reset-request"

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const { toast } = useToast()

  // Check if we have a hash parameter (Supabase adds this to the reset URL)
  useEffect(() => {
    const hash = window.location.hash
    if (!hash) {
      setError("Invalid or expired password reset link")
    }
  }, [])

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()

    if (password !== confirmPassword) {
      setError("Passwords don't match")
      return
    }

    try {
      setLoading(true)
      setError(null)
      const supabase = getSupabaseClient()

      // Update the user's password
      const { error } = await supabase.auth.updateUser({ password })

      if (error) throw error

      toast({
        title: "Password updated",
        description: "Your password has been updated successfully.",
      })

      // Redirect to home page or login
      router.push("/")
    } catch (error) {
      console.error("Error resetting password:", error)
      setError("There was a problem resetting your password. Try again or request a new reset link.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-center h-screen bg-gray-100">
      {error ? (
        <div className="p-4 mb-4 text-sm text-red-700 bg-red-100 rounded-lg">{error}</div>
      ) : (
        <PasswordResetRequest />
      )}
    </div>
  )
}
