"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, User, Shield, Database } from "lucide-react"
import { getSupabaseClient } from "@/utils/supabase-client"

interface AuthDebugInfo {
  user: any
  session: any
  isAdmin: boolean
  roles: string[]
  error?: string
}

export default function AuthDebug() {
  const [debugInfo, setDebugInfo] = useState<AuthDebugInfo | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const getCurrentUser = async () => {
    const supabase = getSupabaseClient()
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error) {
      console.error("Error getting current user:", error)
      return null
    }

    return user
  }

  const getCurrentSession = async () => {
    const supabase = getSupabaseClient()
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (error) {
      console.error("Error getting current session:", error)
      return null
    }

    return session
  }

  const checkIsAdmin = async () => {
    try {
      const supabase = getSupabaseClient()
      const user = await getCurrentUser()

      if (!user) {
        return false
      }

      const { data, error } = await supabase.rpc("is_admin", {
        check_user_id: user.id,
      })

      if (error) {
        console.error("Error checking admin status:", error)
        return false
      }

      return data || false
    } catch (error) {
      console.error("Error in checkIsAdmin:", error)
      return false
    }
  }

  const checkAuthStatus = async () => {
    setIsLoading(true)
    try {
      console.log("[v0] AuthDebug: Starting auth check...")

      const user = await getCurrentUser()
      const session = await getCurrentSession()
      const adminStatus = await checkIsAdmin()

      console.log("[v0] AuthDebug: User:", user)
      console.log("[v0] AuthDebug: Session:", session)
      console.log("[v0] AuthDebug: Is Admin:", adminStatus)

      let roles: string[] = []
      try {
        const supabase = getSupabaseClient()
        if (user) {
          const { data: roleData, error: roleError } = await supabase
            .from("role_assignments")
            .select(`
              user_roles!inner (
                name
              )
            `)
            .eq("user_id", user.id)

          if (roleError) {
            console.error("[v0] AuthDebug: Error fetching roles:", roleError)
          } else {
            roles = roleData?.map((item: any) => item.user_roles?.name).filter(Boolean) || []
            console.log("[v0] AuthDebug: Fetched roles:", roles)
          }
        }
      } catch (roleError) {
        console.error("[v0] AuthDebug: Role fetch error:", roleError)
      }

      setDebugInfo({
        user,
        session,
        isAdmin: adminStatus,
        roles,
      })
    } catch (error) {
      console.error("AuthDebug: Error checking auth status:", error)
      setDebugInfo({
        user: null,
        session: null,
        isAdmin: false,
        roles: [],
        error: error instanceof Error ? error.message : "Unknown error",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const signInWithEmail = async () => {
    try {
      const email = prompt("Enter your email address:")
      if (!email) return

      const supabase = getSupabaseClient()
      const { error } = await supabase.auth.signInWithOtp({
        email: email,
        options: {
          shouldCreateUser: true,
        },
      })

      if (error) {
        console.error("Sign in error:", error)
        alert("Sign in error: " + error.message)
      } else {
        alert("Check your email for the magic link!")
      }
    } catch (error) {
      console.error("Sign in error:", error)
      alert("Sign in error: " + (error instanceof Error ? error.message : "Unknown error"))
    }
  }

  const testEdgeOptionCreation = async () => {
    try {
      const supabase = getSupabaseClient()

      // Test direct insert
      const { data, error } = await supabase
        .from("edge_options")
        .insert({
          name: "Test Edge Option - " + Date.now(),
          description: "Test description",
          price_per_meter: 5.99,
          compatible_materials: ["Wood", "MDF"],
          active: true,
        })
        .select()
        .single()

      if (error) {
        console.error("Test insert error:", error)
        alert("Test insert failed: " + error.message)
      } else {
        console.log("Test insert success:", data)
        alert("Test insert successful!")

        // Clean up
        await supabase.from("edge_options").delete().eq("id", data.id)
      }
    } catch (error) {
      console.error("Test insert error:", error)
      alert("Test insert error: " + (error instanceof Error ? error.message : "Unknown error"))
    }
  }

  useEffect(() => {
    checkAuthStatus()
  }, [])

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Authentication Debug Panel
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button onClick={checkAuthStatus} disabled={isLoading}>
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Refresh Auth Status
            </Button>
            <Button onClick={signInWithEmail} variant="outline">
              Sign In with Magic Link
            </Button>
            <Button onClick={testEdgeOptionCreation} variant="secondary">
              Test Edge Creation
            </Button>
          </div>

          {debugInfo?.error && (
            <Alert variant="destructive">
              <AlertDescription>{debugInfo.error}</AlertDescription>
            </Alert>
          )}

          {debugInfo && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <User className="h-4 w-4" />
                    User Info
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm">
                  <div className="space-y-2">
                    <div>
                      <strong>ID:</strong> {debugInfo.user?.id || "Not authenticated"}
                    </div>
                    <div>
                      <strong>Email:</strong> {debugInfo.user?.email || "Not available"}
                    </div>
                    <div>
                      <strong>Email Confirmed:</strong> {debugInfo.user?.email_confirmed_at ? "Yes" : "No"}
                    </div>
                    <div>
                      <strong>Created:</strong>{" "}
                      {debugInfo.user?.created_at
                        ? new Date(debugInfo.user.created_at).toLocaleString()
                        : "Not available"}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Roles & Permissions
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm">
                  <div className="space-y-2">
                    <div>
                      <strong>Is Admin:</strong>{" "}
                      <span className={debugInfo.isAdmin ? "text-green-600" : "text-red-600"}>
                        {debugInfo.isAdmin ? "Yes" : "No"}
                      </span>
                    </div>
                    <div>
                      <strong>Roles:</strong> {debugInfo.roles.length > 0 ? debugInfo.roles.join(", ") : "None"}
                    </div>
                    <div>
                      <strong>Session Valid:</strong>{" "}
                      <span className={debugInfo.session ? "text-green-600" : "text-red-600"}>
                        {debugInfo.session ? "Yes" : "No"}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {debugInfo?.session && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Database className="h-4 w-4" />
                  Session Details
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm">
                <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
                  {JSON.stringify(
                    {
                      access_token: debugInfo.session.access_token ? "Present" : "Missing",
                      refresh_token: debugInfo.session.refresh_token ? "Present" : "Missing",
                      expires_at: debugInfo.session.expires_at,
                      expires_in: debugInfo.session.expires_in,
                    },
                    null,
                    2,
                  )}
                </pre>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
