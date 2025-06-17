"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import {
  Loader2,
  UserCheck,
  UserX,
  ChevronLeft,
  Check,
  X,
  Search,
  User,
  Wrench,
  Plus,
  Minus,
  RefreshCw,
} from "lucide-react"
import { isAdmin } from "@/utils/admin-utils"
import { getSupabaseClient } from "@/utils/supabase-client"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { addRoleToUser, removeRoleFromUser, getUsersWithRoles, migrateToMultiRoleSystem } from "@/utils/role-utils"
import { toast } from "@/components/ui/use-toast"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

interface UserWithRoles {
  id: string
  email: string
  full_name?: string
  confirmed_at?: string
  is_admin?: boolean
  roles: { id: string; name: string }[]
}

export default function AdminUsers() {
  const [users, setUsers] = useState<UserWithRoles[]>([])
  const [filteredUsers, setFilteredUsers] = useState<UserWithRoles[]>([])
  const [loading, setLoading] = useState(true)
  const [isAdminUser, setIsAdminUser] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [processingUser, setProcessingUser] = useState<string | null>(null)
  const [migrationInProgress, setMigrationInProgress] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const checkAdminAndLoadUsers = async () => {
      setLoading(true)
      try {
        // Check if user is admin using the role system
        const adminCheck = await isAdmin()
        console.log("Admin check result:", adminCheck)
        setIsAdminUser(adminCheck)

        if (!adminCheck) {
          console.log("User is not admin, redirecting to home")
          router.push("/")
          return
        }

        // Load users
        await loadUsers()
      } catch (error) {
        console.error("Error in admin check:", error)
        setIsAdminUser(false)
        router.push("/")
      } finally {
        setLoading(false)
      }
    }

    checkAdminAndLoadUsers()
  }, [router])

  // Filter users when search query changes
  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredUsers(users)
    } else {
      const query = searchQuery.toLowerCase()
      const filtered = users.filter(
        (user) =>
          (user.email && user.email.toLowerCase().includes(query)) ||
          (user.full_name && user.full_name.toLowerCase().includes(query)) ||
          user.id.toLowerCase().includes(query) ||
          user.roles.some((role) => role.name.toLowerCase().includes(query)),
      )
      setFilteredUsers(filtered)
    }
  }, [searchQuery, users])

  const loadUsers = async () => {
    try {
      // Get users with their roles using our new utility function
      const usersWithRoles = await getUsersWithRoles()
      console.log("Loaded users with roles:", usersWithRoles)

      const supabase = getSupabaseClient()

      // Get current user info
      const {
        data: { user: currentUser },
        error: currentUserError,
      } = await supabase.auth.getUser()

      if (currentUserError) {
        console.error("Error getting current user:", currentUserError)
      }

      // Build the user list with better role checking
      const usersList: UserWithRoles[] = usersWithRoles.map((user) => {
        const isCurrentUser = user.id === currentUser?.id
        const hasAdminRole = user.roles?.some((role) => role.name === "admin") || false

        return {
          id: user.id,
          // For email, we can only see our own for security
          email: isCurrentUser && currentUser ? currentUser.email || "" : "(protected)",
          full_name: user.full_name || "",
          // Use role-based admin check instead of metadata
          is_admin: hasAdminRole,
          roles: user.roles || [],
        }
      })

      console.log("Final user list:", usersList)
      setUsers(usersList)
      setFilteredUsers(usersList)
    } catch (error) {
      console.error("Error in loadUsers:", error)
      toast({
        title: "Error",
        description: "Failed to load users. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleToggleAdmin = async (userId: string, isCurrentlyAdmin: boolean) => {
    try {
      setProcessingUser(userId)

      if (isCurrentlyAdmin) {
        // Remove admin role
        const success = await removeRoleFromUser(userId, "admin")
        if (success) {
          await loadUsers()
          toast({
            title: "Success",
            description: "Admin role successfully removed",
            variant: "default",
          })
        }
      } else {
        // Add admin role
        const success = await addRoleToUser(userId, "admin")
        if (success) {
          await loadUsers()
          toast({
            title: "Success",
            description: "Admin role successfully granted",
            variant: "default",
          })
        }
      }
    } catch (error) {
      console.error("Error updating admin status:", error)
      toast({
        title: "Error",
        description: "An error occurred while updating admin status",
        variant: "destructive",
      })
    } finally {
      setProcessingUser(null)
    }
  }

  const handleAddRole = async (userId: string, roleName: string) => {
    try {
      setProcessingUser(userId)
      const success = await addRoleToUser(userId, roleName)

      if (success) {
        // Refresh user list
        await loadUsers()
        toast({
          title: "Success",
          description: `${roleName} role successfully added`,
          variant: "default",
        })
      } else {
        toast({
          title: "Note",
          description: `User already has the ${roleName} role`,
          variant: "default",
        })
      }
    } catch (error) {
      console.error(`Error adding ${roleName} role:`, error)
      toast({
        title: "Error",
        description: `An error occurred while adding ${roleName} role`,
        variant: "destructive",
      })
    } finally {
      setProcessingUser(null)
    }
  }

  const handleRemoveRole = async (userId: string, roleName: string) => {
    try {
      setProcessingUser(userId)
      const success = await removeRoleFromUser(userId, roleName)

      if (success) {
        // Refresh user list
        await loadUsers()
        toast({
          title: "Success",
          description: `${roleName} role successfully removed`,
          variant: "default",
        })
      } else {
        toast({
          title: "Note",
          description: `User doesn't have the ${roleName} role`,
          variant: "default",
        })
      }
    } catch (error) {
      console.error(`Error removing ${roleName} role:`, error)
      toast({
        title: "Error",
        description: `An error occurred while removing ${roleName} role`,
        variant: "destructive",
      })
    } finally {
      setProcessingUser(null)
    }
  }

  const handleMigrateToMultiRole = async () => {
    try {
      setMigrationInProgress(true)

      // Run the migration
      const migratedCount = await migrateToMultiRoleSystem()

      // Refresh the user list
      await loadUsers()

      toast({
        title: "Migration Complete",
        description: `Successfully migrated ${migratedCount} users to the multi-role system`,
        variant: "default",
      })
    } catch (error) {
      console.error("Error during migration:", error)
      toast({
        title: "Migration Failed",
        description: "An error occurred during the migration process",
        variant: "destructive",
      })
    } finally {
      setMigrationInProgress(false)
    }
  }

  // Helper to get role badge styling
  const getRoleBadgeStyle = (roleName: string) => {
    switch (roleName) {
      case "admin":
        return "bg-red-100 text-red-800 hover:bg-red-200"
      case "operator":
        return "bg-blue-100 text-blue-800 hover:bg-blue-200"
      default:
        return "bg-gray-100 text-gray-800 hover:bg-gray-200"
    }
  }

  // Helper to get role icon
  const getRoleIcon = (roleName: string) => {
    switch (roleName) {
      case "admin":
        return <UserCheck className="h-3 w-3 mr-1" />
      case "operator":
        return <Wrench className="h-3 w-3 mr-1" />
      default:
        return <User className="h-3 w-3 mr-1" />
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4 sm:p-6 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-500" />
          <p>Loading users...</p>
        </div>
      </div>
    )
  }

  if (!isAdminUser) {
    return (
      <div className="container mx-auto p-4 sm:p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <X className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
          <p className="mb-4">You do not have permission to access the admin area.</p>
          <Button onClick={() => router.push("/")}>Return to Home</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 sm:p-6">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center">
          <Button variant="outline" onClick={() => router.push("/admin")} className="mr-4">
            <ChevronLeft className="h-4 w-4 mr-2" />
            Back to Admin
          </Button>
          <h1 className="text-2xl font-bold">User Management</h1>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={loadUsers} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" disabled={migrationInProgress}>
                {migrationInProgress ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Migrate to Multi-Role
                  </>
                )}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Migrate Role System</AlertDialogTitle>
                <AlertDialogDescription>
                  This will migrate all users from the single-role to the multi-role system. Any existing roles in user
                  profiles will be preserved and added to the role_assignments table. This action is safe and won't
                  affect existing functionality.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleMigrateToMultiRole}>Proceed with Migration</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
          <CardDescription>Manage user roles and permissions. Users can have multiple roles assigned.</CardDescription>

          {/* Search bar */}
          <div className="relative mt-4">
            <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by name, email, ID or role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full"
                onClick={() => setSearchQuery("")}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User ID</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Assigned Roles</TableHead>
                <TableHead>Admin Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.length > 0 ? (
                filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-mono text-xs">{user.id.substring(0, 8)}...</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{user.full_name || "N/A"}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {user.roles.length > 0 ? (
                          user.roles.map((role) => (
                            <Badge key={role.id} variant="outline" className={getRoleBadgeStyle(role.name)}>
                              {getRoleIcon(role.name)}
                              {role.name.charAt(0).toUpperCase() + role.name.slice(1)}
                            </Badge>
                          ))
                        ) : (
                          <Badge variant="outline" className="bg-gray-100 text-gray-800">
                            <User className="h-3 w-3 mr-1" /> User
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.is_admin ? "default" : "outline"}>
                        {user.is_admin ? (
                          <>
                            <UserCheck className="h-3 w-3 mr-1" /> Admin
                          </>
                        ) : (
                          <>
                            <UserX className="h-3 w-3 mr-1" /> Regular
                          </>
                        )}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col sm:flex-row gap-2">
                        {/* Add role dropdown */}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm" disabled={processingUser === user.id}>
                              <Plus className="h-4 w-4 mr-1" /> Add Role
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Add Role to User</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive font-medium"
                              onClick={() => handleAddRole(user.id, "admin")}
                              disabled={processingUser === user.id || user.roles.some((r) => r.name === "admin")}
                            >
                              <UserCheck className="h-4 w-4 mr-2" />
                              Admin Role
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-blue-600 font-medium hover:bg-blue-50"
                              onClick={() => handleAddRole(user.id, "operator")}
                              disabled={processingUser === user.id || user.roles.some((r) => r.name === "operator")}
                            >
                              <Wrench className="h-4 w-4 mr-2 text-blue-600" />
                              Operator Role
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleAddRole(user.id, "user")}
                              disabled={processingUser === user.id || user.roles.some((r) => r.name === "user")}
                            >
                              <User className="h-4 w-4 mr-2" />
                              User Role
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>

                        {/* Remove role dropdown */}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={processingUser === user.id || user.roles.length === 0}
                            >
                              <Minus className="h-4 w-4 mr-1" /> Remove Role
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Remove Role from User</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {user.roles.map((role) => (
                              <DropdownMenuItem
                                key={role.id}
                                className={role.name === "admin" ? "text-destructive font-medium" : ""}
                                onClick={() => handleRemoveRole(user.id, role.name)}
                                disabled={processingUser === user.id}
                              >
                                {getRoleIcon(role.name)}
                                {role.name.charAt(0).toUpperCase() + role.name.slice(1)} Role
                              </DropdownMenuItem>
                            ))}
                            {user.roles.length === 0 && (
                              <DropdownMenuItem disabled>No roles to remove</DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>

                        {/* Legacy admin toggle button */}
                        <Button
                          variant={user.is_admin ? "destructive" : "default"}
                          size="sm"
                          onClick={() => handleToggleAdmin(user.id, !!user.is_admin)}
                          disabled={processingUser === user.id}
                        >
                          {processingUser === user.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : user.is_admin ? (
                            <>
                              <X className="h-4 w-4 mr-1" /> Remove Admin
                            </>
                          ) : (
                            <>
                              <Check className="h-4 w-4 mr-1" /> Make Admin
                            </>
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    <div className="flex flex-col items-center">
                      <p className="text-gray-500">
                        {searchQuery ? `No users matching "${searchQuery}"` : "No users found"}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
