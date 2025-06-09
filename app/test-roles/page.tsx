"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Loader2, CheckCircle, XCircle, User, Shield, Wrench } from "lucide-react"
import { hasRole, hasAnyRole, getUserRoles, getUsersWithRoles } from "@/utils/role-utils"
import { getSupabaseClient } from "@/utils/supabase-client"

export default function TestRoles() {
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<any>({})
  const [userSession, setUserSession] = useState<any>(null)

  useEffect(() => {
    // Get current user session
    const getSession = async () => {
      const supabase = getSupabaseClient()
      const {
        data: { session },
      } = await supabase.auth.getSession()
      setUserSession(session)
    }
    getSession()
  }, [])

  const runTests = async () => {
    setLoading(true)
    const testResults: any = {}

    try {
      console.log("Starting role tests...")

      // Test 1: Check if user has admin role
      console.log("Test 1: Checking admin role...")
      testResults.hasAdminRole = await hasRole("admin")

      // Test 2: Check if user has operator role
      console.log("Test 2: Checking operator role...")
      testResults.hasOperatorRole = await hasRole("operator")

      // Test 3: Check if user has any role
      console.log("Test 3: Checking any role...")
      testResults.hasAnyRole = await hasAnyRole(["admin", "operator", "user"])

      // Test 4: Get all user roles
      console.log("Test 4: Getting user roles...")
      testResults.userRoles = await getUserRoles()

      // Test 5: Get users with roles (admin only)
      console.log("Test 5: Getting users with roles...")
      try {
        testResults.usersWithRoles = await getUsersWithRoles()
      } catch (error) {
        testResults.usersWithRolesError = error.message
      }

      // Test 6: Direct RPC call
      console.log("Test 6: Direct RPC call...")
      const supabase = getSupabaseClient()
      if (userSession?.user?.id) {
        const { data: rpcResult, error: rpcError } = await supabase.rpc("user_has_role_simple", {
          check_user_id: userSession.user.id,
          role_name: "admin",
        })
        testResults.rpcResult = rpcResult
        testResults.rpcError = rpcError
      }

      console.log("All tests completed:", testResults)
    } catch (error) {
      console.error("Test error:", error)
      testResults.error = error.message
    }

    setResults(testResults)
    setLoading(false)
  }

  const getRoleIcon = (roleName: string) => {
    switch (roleName) {
      case "admin":
        return <Shield className="h-4 w-4 mr-1 text-red-600" />
      case "operator":
        return <Wrench className="h-4 w-4 mr-1 text-blue-600" />
      default:
        return <User className="h-4 w-4 mr-1 text-gray-600" />
    }
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Role System Test</h1>
        <p className="text-gray-600">Test the role checking functionality to ensure infinite recursion is fixed</p>
      </div>

      {/* User Session Info */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Current User Session</CardTitle>
        </CardHeader>
        <CardContent>
          {userSession ? (
            <div className="space-y-2">
              <p>
                <strong>User ID:</strong> {userSession.user.id}
              </p>
              <p>
                <strong>Email:</strong> {userSession.user.email}
              </p>
              <p>
                <strong>App Metadata:</strong> {JSON.stringify(userSession.user.app_metadata, null, 2)}
              </p>
            </div>
          ) : (
            <p>No user session found</p>
          )}
        </CardContent>
      </Card>

      {/* Test Button */}
      <div className="mb-6">
        <Button onClick={runTests} disabled={loading} size="lg">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Running Tests...
            </>
          ) : (
            "Run Role Tests"
          )}
        </Button>
      </div>

      {/* Test Results */}
      {Object.keys(results).length > 0 && (
        <div className="grid gap-4">
          {/* Basic Role Checks */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Role Checks</CardTitle>
              <CardDescription>Testing individual role checking functions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span>Has Admin Role:</span>
                <div className="flex items-center">
                  {results.hasAdminRole ? (
                    <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600 mr-2" />
                  )}
                  <Badge variant={results.hasAdminRole ? "default" : "outline"}>
                    {results.hasAdminRole ? "Yes" : "No"}
                  </Badge>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span>Has Operator Role:</span>
                <div className="flex items-center">
                  {results.hasOperatorRole ? (
                    <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600 mr-2" />
                  )}
                  <Badge variant={results.hasOperatorRole ? "default" : "outline"}>
                    {results.hasOperatorRole ? "Yes" : "No"}
                  </Badge>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span>Has Any Role:</span>
                <div className="flex items-center">
                  {results.hasAnyRole ? (
                    <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600 mr-2" />
                  )}
                  <Badge variant={results.hasAnyRole ? "default" : "outline"}>
                    {results.hasAnyRole ? "Yes" : "No"}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* User Roles */}
          <Card>
            <CardHeader>
              <CardTitle>User Roles</CardTitle>
              <CardDescription>All roles assigned to the current user</CardDescription>
            </CardHeader>
            <CardContent>
              {results.userRoles && results.userRoles.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {results.userRoles.map((role: any, index: number) => (
                    <Badge key={index} variant="outline" className="flex items-center">
                      {getRoleIcon(role.name)}
                      {role.name} ({role.description})
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No roles found</p>
              )}
            </CardContent>
          </Card>

          {/* RPC Test */}
          <Card>
            <CardHeader>
              <CardTitle>Direct RPC Test</CardTitle>
              <CardDescription>Testing direct database function call</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span>RPC Result:</span>
                  <Badge variant={results.rpcResult ? "default" : "outline"}>
                    {results.rpcResult ? "True" : "False"}
                  </Badge>
                </div>
                {results.rpcError && (
                  <div className="text-red-600 text-sm">
                    <strong>RPC Error:</strong> {JSON.stringify(results.rpcError)}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Users with Roles (Admin only) */}
          {results.usersWithRoles && (
            <Card>
              <CardHeader>
                <CardTitle>All Users with Roles</CardTitle>
                <CardDescription>Admin-only view of all users and their roles</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {results.usersWithRoles.map((user: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-2 border rounded">
                      <div>
                        <p className="font-medium">{user.full_name || "No name"}</p>
                        <p className="text-sm text-gray-500">{user.id.substring(0, 8)}...</p>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {user.roles.length > 0 ? (
                          user.roles.map((role: any, roleIndex: number) => (
                            <Badge key={roleIndex} variant="outline" className="text-xs">
                              {getRoleIcon(role.name)}
                              {role.name}
                            </Badge>
                          ))
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            No roles
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {results.usersWithRolesError && (
            <Card>
              <CardHeader>
                <CardTitle>Users with Roles Error</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-red-600">{results.usersWithRolesError}</p>
              </CardContent>
            </Card>
          )}

          {/* Error Display */}
          {results.error && (
            <Card>
              <CardHeader>
                <CardTitle className="text-red-600">Test Error</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-red-600">{results.error}</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
