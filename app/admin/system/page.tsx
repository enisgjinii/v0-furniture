"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { createClient } from "@supabase/supabase-js"
import { Shield, Activity, DollarSign, FileText, Users, Eye, Edit, Plus } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { hasRole } from "@/utils/role-utils"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

interface AdminActivityLog {
  id: string
  user_id: string
  action_type: string
  entity_type: string
  entity_id: string
  details: any
  ip_address?: string
  created_at: string
}

interface PricingRule {
  id: string
  name: string
  description: string
  rule_type: string
  conditions: any
  discount_percentage?: number
  discount_amount?: number
  active: boolean
  valid_from: string
  valid_until?: string
  created_at: string
}

interface ProductChangeLog {
  id: string
  table_name: string
  record_id: string
  action: string
  old_values?: any
  new_values?: any
  changed_by?: string
  created_at: string
}

interface UserRole {
  id: string
  name: string
  description: string
  permissions: any
  created_at: string
}

interface RoleAssignment {
  id: string
  user_id: string
  role_id: string
  assigned_by: string
  assigned_at: string
  user_roles: UserRole
}

export default function SystemManagementPage() {
  const [activeTab, setActiveTab] = useState("activity")
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminCheckError, setAdminCheckError] = useState<string | null>(null)
  const { toast } = useToast()

  // Data states
  const [activityLogs, setActivityLogs] = useState<AdminActivityLog[]>([])
  const [pricingRules, setPricingRules] = useState<PricingRule[]>([])
  const [changeLogs, setChangeLogs] = useState<ProductChangeLog[]>([])
  const [userRoles, setUserRoles] = useState<UserRole[]>([])
  const [roleAssignments, setRoleAssignments] = useState<RoleAssignment[]>([])

  useEffect(() => {
    checkAdminAccess()
  }, [])

  useEffect(() => {
    if (isAdmin) {
      loadData()
    }
  }, [isAdmin, activeTab])

  const checkAdminAccess = async () => {
    try {
      setLoading(true)
      setAdminCheckError(null)

      console.log("[SystemPage] Checking admin access...")

      // Use the proper role checking function
      const adminRole = await hasRole("admin")
      console.log("[SystemPage] Admin role check result:", adminRole)

      setIsAdmin(adminRole)

      if (!adminRole) {
        setAdminCheckError("Admin role not detected. Please ensure you have admin privileges assigned.")
      }
    } catch (error) {
      console.error("Error checking admin access:", error)
      setAdminCheckError("Error checking admin privileges. Please try refreshing the page.")
      setIsAdmin(false)
    } finally {
      setLoading(false)
    }
  }

  const loadData = async () => {
    try {
      setLoading(true)

      switch (activeTab) {
        case "activity":
          await loadActivityLogs()
          break
        case "pricing":
          await loadPricingRules()
          break
        case "changes":
          await loadChangeLogs()
          break
        case "roles":
          await loadRolesAndAssignments()
          break
      }
    } catch (error) {
      console.error("Error loading data:", error)
      toast({
        title: "Error",
        description: "Failed to load system data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const loadActivityLogs = async () => {
    try {
      const { data, error } = await supabase
        .from("admin_activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100)

      if (error) throw error
      setActivityLogs(data || [])
    } catch (error) {
      console.error("Error loading activity logs:", error)
      // Set empty array if table doesn't exist yet
      setActivityLogs([])
    }
  }

  const loadPricingRules = async () => {
    try {
      const { data, error } = await supabase.from("pricing_rules").select("*").order("created_at", { ascending: false })

      if (error) throw error
      setPricingRules(data || [])
    } catch (error) {
      console.error("Error loading pricing rules:", error)
      // Set empty array if table doesn't exist yet
      setPricingRules([])
    }
  }

  const loadChangeLogs = async () => {
    try {
      const { data, error } = await supabase
        .from("product_change_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100)

      if (error) throw error
      setChangeLogs(data || [])
    } catch (error) {
      console.error("Error loading change logs:", error)
      // Set empty array if table doesn't exist yet
      setChangeLogs([])
    }
  }

  const loadRolesAndAssignments = async () => {
    try {
      // Load user roles
      const { data: rolesData, error: rolesError } = await supabase.from("user_roles").select("*").order("name")

      if (rolesError) throw rolesError
      setUserRoles(rolesData || [])

      // Load role assignments with role details
      const { data: assignmentsData, error: assignmentsError } = await supabase
        .from("role_assignments")
        .select(`
          *,
          user_roles (*)
        `)
        .order("assigned_at", { ascending: false })

      if (assignmentsError) throw assignmentsError
      setRoleAssignments(assignmentsData || [])
    } catch (error) {
      console.error("Error loading roles and assignments:", error)
      // Set empty arrays if tables don't exist yet
      setUserRoles([])
      setRoleAssignments([])
    }
  }

  const createPricingRule = async (ruleData: Partial<PricingRule>) => {
    try {
      const { error } = await supabase.from("pricing_rules").insert([ruleData])

      if (error) throw error

      toast({
        title: "Success",
        description: "Pricing rule created successfully",
      })

      loadPricingRules()
    } catch (error) {
      console.error("Error creating pricing rule:", error)
      toast({
        title: "Error",
        description: "Failed to create pricing rule",
        variant: "destructive",
      })
    }
  }

  const togglePricingRule = async (ruleId: string, active: boolean) => {
    try {
      const { error } = await supabase.from("pricing_rules").update({ active }).eq("id", ruleId)

      if (error) throw error

      toast({
        title: "Success",
        description: `Pricing rule ${active ? "activated" : "deactivated"}`,
      })

      loadPricingRules()
    } catch (error) {
      console.error("Error updating pricing rule:", error)
      toast({
        title: "Error",
        description: "Failed to update pricing rule",
        variant: "destructive",
      })
    }
  }

  const createUserRole = async (roleData: Partial<UserRole>) => {
    try {
      const { error } = await supabase.from("user_roles").insert([roleData])

      if (error) throw error

      toast({
        title: "Success",
        description: "User role created successfully",
      })

      loadRolesAndAssignments()
    } catch (error) {
      console.error("Error creating user role:", error)
      toast({
        title: "Error",
        description: "Failed to create user role",
        variant: "destructive",
      })
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <Shield className="h-16 w-16 mx-auto text-gray-400 mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Restricted</h2>
          <p className="text-gray-600 mb-4">You need admin privileges to access system management.</p>
          {adminCheckError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4 max-w-md mx-auto">
              <p className="text-red-800 text-sm">{adminCheckError}</p>
            </div>
          )}
          <div className="space-y-2">
            <Button onClick={checkAdminAccess} variant="outline">
              Retry Admin Check
            </Button>
            <div className="text-sm text-gray-500">
              <p>If you believe you should have access:</p>
              <p>1. Check that you have admin role assigned</p>
              <p>2. Try signing out and signing back in</p>
              <p>3. Contact your system administrator</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">System Management</h1>
        <p className="text-gray-600 mt-2">Manage system settings, audit logs, and security</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="activity" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Activity Logs
          </TabsTrigger>
          <TabsTrigger value="pricing" className="flex items-center gap-2">
            <DollarSign className="h-4 w-4" />
            Pricing Rules
          </TabsTrigger>
          <TabsTrigger value="changes" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Change Logs
          </TabsTrigger>
          <TabsTrigger value="roles" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            User Roles
          </TabsTrigger>
        </TabsList>

        {/* Activity Logs Tab */}
        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle>Admin Activity Logs</CardTitle>
              <CardDescription>Recent administrative actions and system events</CardDescription>
            </CardHeader>
            <CardContent>
              {activityLogs.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No activity logs found</p>
                  <p className="text-sm">Activity logs will appear here as admin actions are performed</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Entity</TableHead>
                      <TableHead>Details</TableHead>
                      <TableHead>IP Address</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activityLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell>{formatDate(log.created_at)}</TableCell>
                        <TableCell className="font-mono text-sm">{log.user_id.slice(0, 8)}...</TableCell>
                        <TableCell>
                          <Badge variant="outline">{log.action_type}</Badge>
                        </TableCell>
                        <TableCell>{log.entity_type}</TableCell>
                        <TableCell className="max-w-xs truncate">{JSON.stringify(log.details)}</TableCell>
                        <TableCell>{log.ip_address || "N/A"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Pricing Rules Tab */}
        <TabsContent value="pricing">
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Pricing Rules</h2>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Rule
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Pricing Rule</DialogTitle>
                    <DialogDescription>Add a new pricing rule or discount</DialogDescription>
                  </DialogHeader>
                  <PricingRuleForm onSubmit={createPricingRule} />
                </DialogContent>
              </Dialog>
            </div>

            <Card>
              <CardContent className="pt-6">
                {pricingRules.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <DollarSign className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No pricing rules found</p>
                    <p className="text-sm">Create pricing rules to manage discounts and special offers</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Discount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Valid Period</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pricingRules.map((rule) => (
                        <TableRow key={rule.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{rule.name}</div>
                              <div className="text-sm text-gray-500">{rule.description}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{rule.rule_type}</Badge>
                          </TableCell>
                          <TableCell>
                            {rule.discount_percentage
                              ? `${rule.discount_percentage}%`
                              : rule.discount_amount
                                ? `$${rule.discount_amount}`
                                : "N/A"}
                          </TableCell>
                          <TableCell>
                            <Badge
                              className={rule.active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}
                            >
                              {rule.active ? "Active" : "Inactive"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <div>From: {new Date(rule.valid_from).toLocaleDateString()}</div>
                              {rule.valid_until && <div>Until: {new Date(rule.valid_until).toLocaleDateString()}</div>}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => togglePricingRule(rule.id, !rule.active)}
                              >
                                {rule.active ? "Deactivate" : "Activate"}
                              </Button>
                              <Button variant="outline" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Change Logs Tab */}
        <TabsContent value="changes">
          <Card>
            <CardHeader>
              <CardTitle>Product Change Logs</CardTitle>
              <CardDescription>Audit trail of all product and system changes</CardDescription>
            </CardHeader>
            <CardContent>
              {changeLogs.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No change logs found</p>
                  <p className="text-sm">Change logs will appear here as system modifications are made</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>Table</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Record ID</TableHead>
                      <TableHead>Changed By</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {changeLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell>{formatDate(log.created_at)}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{log.table_name}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={
                              log.action === "INSERT"
                                ? "bg-green-100 text-green-800"
                                : log.action === "UPDATE"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-red-100 text-red-800"
                            }
                          >
                            {log.action}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-sm">{log.record_id.slice(0, 8)}...</TableCell>
                        <TableCell>{log.changed_by || "System"}</TableCell>
                        <TableCell>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm">
                                <Eye className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                              <DialogHeader>
                                <DialogTitle>Change Details</DialogTitle>
                                <DialogDescription>
                                  {log.table_name} - {log.action}
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                {log.old_values && (
                                  <div>
                                    <h4 className="font-semibold">Old Values:</h4>
                                    <pre className="bg-gray-100 p-2 rounded text-sm overflow-auto">
                                      {JSON.stringify(log.old_values, null, 2)}
                                    </pre>
                                  </div>
                                )}
                                {log.new_values && (
                                  <div>
                                    <h4 className="font-semibold">New Values:</h4>
                                    <pre className="bg-gray-100 p-2 rounded text-sm overflow-auto">
                                      {JSON.stringify(log.new_values, null, 2)}
                                    </pre>
                                  </div>
                                )}
                              </div>
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* User Roles Tab */}
        <TabsContent value="roles">
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">User Roles & Assignments</h2>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Role
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create User Role</DialogTitle>
                    <DialogDescription>Define a new user role with permissions</DialogDescription>
                  </DialogHeader>
                  <UserRoleForm onSubmit={createUserRole} />
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* User Roles */}
              <Card>
                <CardHeader>
                  <CardTitle>Role Definitions</CardTitle>
                  <CardDescription>Available user roles in the system</CardDescription>
                </CardHeader>
                <CardContent>
                  {userRoles.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No user roles found</p>
                      <p className="text-sm">Create roles to manage user permissions</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {userRoles.map((role) => (
                        <div key={role.id} className="border rounded-lg p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-semibold">{role.name}</h4>
                              <p className="text-sm text-gray-600">{role.description}</p>
                            </div>
                            <Button variant="outline" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Role Assignments */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Assignments</CardTitle>
                  <CardDescription>Latest role assignments to users</CardDescription>
                </CardHeader>
                <CardContent>
                  {roleAssignments.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Shield className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No role assignments found</p>
                      <p className="text-sm">Role assignments will appear here</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {roleAssignments.slice(0, 10).map((assignment) => (
                        <div key={assignment.id} className="flex justify-between items-center border-b pb-2">
                          <div>
                            <div className="font-mono text-sm">{assignment.user_id.slice(0, 8)}...</div>
                            <Badge variant="outline">{assignment.user_roles.name}</Badge>
                          </div>
                          <div className="text-sm text-gray-500">{formatDate(assignment.assigned_at)}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

// Pricing Rule Form Component
function PricingRuleForm({ onSubmit }: { onSubmit: (data: Partial<PricingRule>) => void }) {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    rule_type: "percentage",
    discount_percentage: 0,
    discount_amount: 0,
    valid_from: new Date().toISOString().split("T")[0],
    valid_until: "",
    active: true,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Name</label>
        <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Description</label>
        <Textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Rule Type</label>
        <Select value={formData.rule_type} onValueChange={(value) => setFormData({ ...formData, rule_type: value })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="percentage">Percentage Discount</SelectItem>
            <SelectItem value="fixed">Fixed Amount Discount</SelectItem>
            <SelectItem value="bulk">Bulk Pricing</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {formData.rule_type === "percentage" && (
        <div>
          <label className="block text-sm font-medium mb-1">Discount Percentage</label>
          <Input
            type="number"
            min="0"
            max="100"
            value={formData.discount_percentage}
            onChange={(e) => setFormData({ ...formData, discount_percentage: Number(e.target.value) })}
          />
        </div>
      )}
      {formData.rule_type === "fixed" && (
        <div>
          <label className="block text-sm font-medium mb-1">Discount Amount ($)</label>
          <Input
            type="number"
            min="0"
            value={formData.discount_amount}
            onChange={(e) => setFormData({ ...formData, discount_amount: Number(e.target.value) })}
          />
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Valid From</label>
          <Input
            type="date"
            value={formData.valid_from}
            onChange={(e) => setFormData({ ...formData, valid_from: e.target.value })}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Valid Until (Optional)</label>
          <Input
            type="date"
            value={formData.valid_until}
            onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })}
          />
        </div>
      </div>
      <Button type="submit" className="w-full">
        Create Pricing Rule
      </Button>
    </form>
  )
}

// User Role Form Component
function UserRoleForm({ onSubmit }: { onSubmit: (data: Partial<UserRole>) => void }) {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    permissions: {},
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Role Name</label>
        <Input
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="e.g., manager, supervisor"
          required
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Description</label>
        <Textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Describe the role and its responsibilities"
        />
      </div>
      <Button type="submit" className="w-full">
        Create Role
      </Button>
    </form>
  )
}
