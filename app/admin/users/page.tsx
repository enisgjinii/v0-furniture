"use client"

import { Suspense, useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Loading from "./loading"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/use-toast"
import { AlertCircle, Trash2, Users, UserCheck, UserX, Shield } from "lucide-react"
import { isAdmin } from "@/utils/admin-utils"
import { getUsersWithRoles, addRoleToUser, removeRoleFromUser } from "@/utils/role-utils"

interface User {
  id: string
  email: string
  roles: string[]
}

const UsersContent = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  // Load users
  const loadUsers = async () => {
    try {
      setLoading(true)
      console.log("UsersPage: Loading users...")

      const userData = await getUsersWithRoles()
      console.log("UsersPage: Loaded users:", userData)

      setUsers(userData)
    } catch (error: any) {
      console.error("UsersPage: Error loading users:", error)
      toast({
        title: "Loading Failed",
        description: error.message || "Failed to load users",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Check admin access
  useEffect(() => {
    async function checkAccess() {
      const adminCheck = await isAdmin()
      setIsAuthorized(adminCheck)
      if (adminCheck) {
        loadUsers()
      } else {
        setLoading(false)
      }
    }

    checkAccess()
  }, [])

  // Add role to user
  const handleAddRole = async (userId: string, roleName: string) => {
    try {
      setActionLoading(userId)
      console.log(`UsersPage: Adding role ${roleName} to user ${userId}`)

      const success = await addRoleToUser(userId, roleName)

      if (success) {
        toast({
          title: "Role Added",
          description: `${roleName} role added successfully`,
          variant: "default",
        })
        await loadUsers() // Reload data
      } else {
        throw new Error("Failed to add role")
      }
    } catch (err: any) {
      console.error("UsersPage: Error adding role:", err)
      toast({
        title: "Add Role Failed",
        description: err.message || "Failed to add role to user",
        variant: "destructive",
      })
    } finally {
      setActionLoading(null)
    }
  }

  // Remove role from user
  const handleRemoveRole = async (userId: string, roleName: string) => {
    if (!confirm(`Are you sure you want to remove the "${roleName}" role from this user?`)) {
      return
    }

    try {
      setActionLoading(userId)
      console.log(`UsersPage: Removing role ${roleName} from user ${userId}`)

      const success = await removeRoleFromUser(userId, roleName)

      if (success) {
        toast({
          title: "Role Removed",
          description: `${roleName} role removed successfully`,
          variant: "default",
        })
        await loadUsers() // Reload data
      } else {
        throw new Error("Failed to remove role")
      }
    } catch (err: any) {
      console.error("UsersPage: Error removing role:", err)
      toast({
        title: "Remove Role Failed",
        description: err.message || "Failed to remove role from user",
        variant: "destructive",
      })
    } finally {
      setActionLoading(null)
    }
  }

  // Handle filter changes
  const handleFilterChange = (filter: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (filter === "all") {
      params.delete("filter")
    } else {
      params.set("filter", filter)
    }
    router.push(`/admin/users?${params.toString()}`)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    )
  }

  if (!isAuthorized) {
    return (
      <div className="bg-red-50 border-l-4 border-red-500 p-4 my-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <AlertCircle className="h-5 w-5 text-red-500" />
          </div>
          <div className="ml-3">
            <p className="text-sm text-red-700">You do not have permission to access this page.</p>
          </div>
        </div>
      </div>
    )
  }

  // Filter logic using searchParams
  const filter = searchParams.get("filter") || "all"
  const filteredUsers =
    filter === "all"
      ? users
      : filter === "admin"
        ? users.filter((user) => user.roles?.includes("admin"))
        : filter === "operator"
          ? users.filter((user) => user.roles?.includes("operator"))
          : users.filter((user) => !user.roles || user.roles.length === 0)

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">User Management</h1>
          <p className="text-gray-600 mt-2">Manage user roles and permissions</p>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Admins</CardTitle>
            <Shield className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {users.filter((u) => u.roles?.includes("admin")).length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Operators</CardTitle>
            <UserCheck className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {users.filter((u) => u.roles?.includes("operator")).length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">No Roles</CardTitle>
            <UserX className="h-4 w-4 text-gray-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-600">
              {users.filter((u) => !u.roles || u.roles.length === 0).length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-4 mb-6">
        <Button variant={filter === "all" ? "default" : "outline"} onClick={() => handleFilterChange("all")}>
          All Users ({users.length})
        </Button>
        <Button variant={filter === "admin" ? "default" : "outline"} onClick={() => handleFilterChange("admin")}>
          Admins ({users.filter((u) => u.roles?.includes("admin")).length})
        </Button>
        <Button variant={filter === "operator" ? "default" : "outline"} onClick={() => handleFilterChange("operator")}>
          Operators ({users.filter((u) => u.roles?.includes("operator")).length})
        </Button>
        <Button variant={filter === "noroles" ? "default" : "outline"} onClick={() => handleFilterChange("noroles")}>
          No Roles ({users.filter((u) => !u.roles || u.roles.length === 0).length})
        </Button>
      </div>

      {/* Users Grid */}
      {filteredUsers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">
              {filter === "all" ? "No Users Found" : `No ${filter} Users Found`}
            </h3>
            <p className="text-gray-500 text-center mb-4">
              {filter === "all"
                ? "No users are currently registered in the system."
                : `There are no users with ${filter} roles at the moment.`}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredUsers.map((user) => (
            <Card key={user.id} className="relative">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{user.email || "Unknown User"}</CardTitle>
                    <CardDescription>User ID: {user.id ? user.id.substring(0, 8) + "..." : "N/A"}</CardDescription>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Current Roles */}
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Current Roles:</h4>
                  <div className="flex flex-wrap gap-2">
                    {user.roles && user.roles.length > 0 ? (
                      user.roles.map((role) => (
                        <Badge
                          key={role}
                          variant={role === "admin" ? "destructive" : role === "operator" ? "default" : "secondary"}
                          className="cursor-pointer"
                          onClick={() => handleRemoveRole(user.id, role)}
                        >
                          {role}
                          <Trash2 className="h-3 w-3 ml-1" />
                        </Badge>
                      ))
                    ) : (
                      <span className="text-sm text-gray-500">No roles assigned</span>
                    )}
                  </div>
                </div>

                {/* Add Role Actions */}
                <div className="flex gap-2 pt-2">
                  {!user.roles?.includes("admin") && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-red-600 hover:text-red-700 hover:bg-red-50 bg-transparent"
                      onClick={() => handleAddRole(user.id, "admin")}
                      disabled={actionLoading === user.id}
                    >
                      <Shield className="h-3 w-3 mr-1" />
                      Add Admin
                    </Button>
                  )}

                  {!user.roles?.includes("operator") && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-blue-600 hover:text-blue-700 hover:bg-blue-50 bg-transparent"
                      onClick={() => handleAddRole(user.id, "operator")}
                      disabled={actionLoading === user.id}
                    >
                      <UserCheck className="h-3 w-3 mr-1" />
                      Add Operator
                    </Button>
                  )}
                </div>

                {actionLoading === user.id && (
                  <div className="text-center text-sm text-gray-500">Updating roles...</div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

const AdminUsers = () => {
  return (
    <Suspense fallback={<Loading />}>
      <UsersContent />
    </Suspense>
  )
}

export default AdminUsers
