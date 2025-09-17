"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { getSupabaseClient } from "@/utils/supabase-client"
import {
  Shield,
  Activity,
  DollarSign,
  FileText,
  Users,
  Eye,
  Edit,
  Plus,
  RefreshCw,
  AlertTriangle,
  Database,
} from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
// Import the isAdmin function from admin-utils
import { isAdmin } from "@/utils/admin-utils"

// Create Supabase client
// const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://example.supabase.supabase.co"
// const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "example-key"
// const supabase = createClient(supabaseUrl, supabaseAnonKey)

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

interface TableStatus {
  name: string
  exists: boolean
  error?: string
}

interface PricingRuleFormProps {
  onSubmit: (data: Partial<PricingRule>) => Promise<void>
  initialData?: PricingRule
}

interface UserRoleFormProps {
  onSubmit: (data: Partial<UserRole>) => Promise<void>
  initialData?: UserRole
}

const PricingRuleForm: React.FC<PricingRuleFormProps> = ({ onSubmit, initialData }) => {
  const [name, setName] = useState(initialData?.name || "")
  const [description, setDescription] = useState(initialData?.description || "")
  const [ruleType, setRuleType] = useState<"percentage" | "fixed">(
    (initialData?.rule_type as "percentage" | "fixed") || "percentage",
  )
  const [discountPercentage, setDiscountPercentage] = useState<number>(initialData?.discount_percentage || 0)
  const [discountAmount, setDiscountAmount] = useState<number>(initialData?.discount_amount || 0)
  const [active, setActive] = useState(initialData?.active ?? true)
  const [validFrom, setValidFrom] = useState<string>(initialData?.valid_from || new Date().toISOString().split("T")[0])
  const [validUntil, setValidUntil] = useState<string>(initialData?.valid_until || "")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setIsSubmitting(true)

    try {
      const ruleData: Partial<PricingRule> = {
        name: name.trim(),
        description: description.trim(),
        rule_type: ruleType,
        discount_percentage: ruleType === "percentage" ? discountPercentage : null,
        discount_amount: ruleType === "fixed" ? discountAmount : null,
        active,
        valid_from: validFrom,
        valid_until: validUntil || null,
      }

      await onSubmit(ruleData)

      // Reset form only if this is a create operation (no initialData) and no error occurred
      if (!initialData) {
        setName("")
        setDescription("")
        setRuleType("percentage")
        setDiscountPercentage(0)
        setDiscountAmount(0)
        setActive(true)
        setValidFrom(new Date().toISOString().split("T")[0])
        setValidUntil("")
      }
    } catch (error) {
      console.error("Error submitting form:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
          Rule Name *
        </label>
        <Input
          type="text"
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder="e.g., Early Bird Discount"
          className="w-full"
        />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="Describe when and how this rule applies"
          className="w-full"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Rule Type *</label>
        <Select value={ruleType} onValueChange={(value) => setRuleType(value as "percentage" | "fixed")}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select rule type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="percentage">Percentage Discount</SelectItem>
            <SelectItem value="fixed">Fixed Amount Discount</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {ruleType === "percentage" && (
        <div>
          <label htmlFor="discountPercentage" className="block text-sm font-medium text-gray-700 mb-1">
            Discount Percentage *
          </label>
          <div className="relative">
            <Input
              type="number"
              id="discountPercentage"
              value={discountPercentage}
              onChange={(e) => setDiscountPercentage(Number(e.target.value))}
              min="0"
              max="100"
              step="0.01"
              required
              className="w-full pr-8"
            />
            <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">%</span>
          </div>
        </div>
      )}

      {ruleType === "fixed" && (
        <div>
          <label htmlFor="discountAmount" className="block text-sm font-medium text-gray-700 mb-1">
            Discount Amount *
          </label>
          <div className="relative">
            <Input
              type="number"
              id="discountAmount"
              value={discountAmount}
              onChange={(e) => setDiscountAmount(Number(e.target.value))}
              min="0"
              step="0.01"
              required
              className="w-full pl-8"
            />
            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
          </div>
        </div>
      )}

      <div className="flex items-center space-x-2">
        <input
          type="checkbox"
          id="active"
          checked={active}
          onChange={(e) => setActive(e.target.checked)}
          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
        />
        <label htmlFor="active" className="text-sm font-medium text-gray-700">
          Active (rule is currently enabled)
        </label>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="validFrom" className="block text-sm font-medium text-gray-700 mb-1">
            Valid From *
          </label>
          <Input
            type="date"
            id="validFrom"
            value={validFrom}
            onChange={(e) => setValidFrom(e.target.value)}
            required
            className="w-full"
          />
        </div>
        <div>
          <label htmlFor="validUntil" className="block text-sm font-medium text-gray-700 mb-1">
            Valid Until (optional)
          </label>
          <Input
            type="date"
            id="validUntil"
            value={validUntil}
            onChange={(e) => setValidUntil(e.target.value)}
            className="w-full"
          />
        </div>
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <Button type="submit" disabled={isSubmitting} className="min-w-[100px]">
          {isSubmitting ? (
            <>
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              {initialData ? "Updating..." : "Creating..."}
            </>
          ) : initialData ? (
            "Update Rule"
          ) : (
            "Create Rule"
          )}
        </Button>
      </div>
    </form>
  )
}

const UserRoleForm: React.FC<UserRoleFormProps> = ({ onSubmit, initialData }) => {
  const [name, setName] = useState(initialData?.name || "")
  const [description, setDescription] = useState(initialData?.description || "")
  const [permissions, setPermissions] = useState<Record<string, boolean>>(
    initialData?.permissions || { read: true, write: false, delete: false, admin: false },
  )
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setIsSubmitting(true)

    try {
      const roleData: Partial<UserRole> = {
        name: name.toLowerCase().trim(),
        description: description.trim(),
        permissions,
      }

      await onSubmit(roleData)

      // Reset form only if this is a create operation (no initialData) and no error occurred
      if (!initialData) {
        setName("")
        setDescription("")
        setPermissions({ read: true, write: false, delete: false, admin: false })
      }
    } catch (error) {
      console.error("Error submitting form:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePermissionChange = (permission: string, checked: boolean) => {
    setPermissions((prev) => ({
      ...prev,
      [permission]: checked,
    }))
  }

  const permissionOptions = [
    { key: "read", label: "Read Access", description: "Can view data and configurations" },
    { key: "write", label: "Write Access", description: "Can create and modify data" },
    { key: "delete", label: "Delete Access", description: "Can delete data and configurations" },
    { key: "admin", label: "Admin Access", description: "Full administrative privileges" },
  ]

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
          Role Name *
        </label>
        <Input
          type="text"
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder="e.g., manager, editor, viewer"
          className="w-full"
        />
        <p className="text-xs text-gray-500 mt-1">Role name will be converted to lowercase</p>
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="Describe the purpose and scope of this role"
          className="w-full"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">Permissions</label>
        <div className="space-y-3">
          {permissionOptions.map((option) => (
            <div key={option.key} className="flex items-start space-x-3">
              <input
                type="checkbox"
                id={`permission-${option.key}`}
                checked={permissions[option.key] || false}
                onChange={(e) => handlePermissionChange(option.key, e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded mt-1"
              />
              <div className="flex-1">
                <label htmlFor={`permission-${option.key}`} className="text-sm font-medium text-gray-700">
                  {option.label}
                </label>
                <p className="text-xs text-gray-500">{option.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <Button type="submit" disabled={isSubmitting} className="min-w-[100px]">
          {isSubmitting ? (
            <>
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              {initialData ? "Updating..." : "Creating..."}
            </>
          ) : initialData ? (
            "Update Role"
          ) : (
            "Create Role"
          )}
        </Button>
      </div>
    </form>
  )
}

export default function SystemManagementPage() {
  const [activeTab, setActiveTab] = useState("activity")
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState<Record<string, boolean>>({})
  const [isAdminUser, setIsAdminUser] = useState(false)
  const [adminCheckError, setAdminCheckError] = useState<string | null>(null)
  const [currentUser, setCurrentUser] = useState<{ id: string; email?: string } | null>(null)
  const [tableStatuses, setTableStatuses] = useState<Record<string, TableStatus>>({})
  const { toast } = useToast()

  // Data states
  const [activityLogs, setActivityLogs] = useState<AdminActivityLog[]>([])
  const [pricingRules, setPricingRules] = useState<PricingRule[]>([])
  const [changeLogs, setChangeLogs] = useState<ProductChangeLog[]>([])
  const [userRoles, setUserRoles] = useState<UserRole[]>([])
  const [roleAssignments, setRoleAssignments] = useState<RoleAssignment[]>([])

  const requiredTables = [
    { name: "admin_activity_logs", description: "Admin activity tracking" },
    { name: "pricing_rules", description: "Pricing and discount rules" },
    { name: "product_change_logs", description: "Product change audit trail" },
    { name: "user_roles", description: "User role definitions" },
    { name: "role_assignments", description: "User role assignments" },
  ]

  const [editingPricingRule, setEditingPricingRule] = useState<PricingRule | null>(null)
  const [editingUserRole, setEditingUserRole] = useState<UserRole | null>(null)
  const [showCreatePricingDialog, setShowCreatePricingDialog] = useState(false)
  const [showCreateRoleDialog, setShowCreateRoleDialog] = useState(false)

  useEffect(() => {
    checkAdminAccess()
  }, [])

  useEffect(() => {
    if (isAdminUser) {
      checkTableStatuses()
    }
  }, [isAdminUser])

  useEffect(() => {
    if (isAdminUser && Object.keys(tableStatuses).length > 0) {
      loadData()
    }
  }, [isAdminUser, activeTab, tableStatuses])

  const checkAdminAccess = async () => {
    try {
      setLoading(true)
      setAdminCheckError(null)

      console.log("[SystemPage] Checking admin access...")

      const supabase = getSupabaseClient()

      // Get current user
      const { data: userData, error: userError } = await supabase.auth.getUser()
      if (userError) {
        console.error("Error getting user:", userError)
        setAdminCheckError("Error getting user information. Please try signing in again.")
        setIsAdminUser(false)
        setLoading(false)
        return
      }

      if (!userData.user) {
        console.log("No user found")
        setAdminCheckError("No user found. Please sign in.")
        setIsAdminUser(false)
        setLoading(false)
        return
      }

      setCurrentUser({
        id: userData.user.id,
        email: userData.user.email,
      })

      // Use the proper role checking function
      const adminCheck = await isAdmin()
      console.log("[SystemPage] Admin role check result:", adminCheck)

      // Log the admin access attempt
      if (userData.user.id) {
        try {
          await supabase.from("admin_activity_logs").insert([
            {
              user_id: userData.user.id,
              action_type: adminCheck ? "ADMIN_ACCESS_GRANTED" : "ADMIN_ACCESS_DENIED",
              entity_type: "system_management",
              entity_id: "admin-system-page",
              details: {
                page: "/admin/system",
                email: userData.user.email,
                access_granted: adminCheck,
              },
            },
          ])
        } catch (logError) {
          console.error("Failed to log admin access attempt:", logError)
        }
      }

      setIsAdminUser(adminCheck)

      if (!adminCheck) {
        setAdminCheckError("Admin role not detected. Please ensure you have admin privileges assigned.")
      }
    } catch (error) {
      console.error("Error checking admin access:", error)
      setAdminCheckError("Error checking admin privileges. Please try refreshing the page.")
      setIsAdminUser(false)
    } finally {
      setLoading(false)
    }
  }

  const checkTableStatuses = async () => {
    const statuses: Record<string, TableStatus> = {}

    for (const table of requiredTables) {
      try {
        console.log(`Checking table: ${table.name}`)
        const supabase = getSupabaseClient()
        const { error } = await supabase.from(table.name).select("id").limit(1)

        if (error) {
          console.error(`Table ${table.name} check failed:`, error)
          statuses[table.name] = {
            name: table.name,
            exists: false,
            error: error.message,
          }
        } else {
          console.log(`Table ${table.name} exists`)
          statuses[table.name] = {
            name: table.name,
            exists: true,
          }
        }
      } catch (error) {
        console.error(`Error checking table ${table.name}:`, error)
        statuses[table.name] = {
          name: table.name,
          exists: false,
          error: error instanceof Error ? error.message : "Unknown error",
        }
      }
    }

    setTableStatuses(statuses)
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
      setRefreshing({ ...refreshing, activity: true })
      console.log("Loading activity logs...")

      if (!tableStatuses.admin_activity_logs?.exists) {
        console.log("admin_activity_logs table doesn't exist")
        setActivityLogs([])
        return
      }

      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from("admin_activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100)

      if (error) {
        console.error("Error loading activity logs:", error)
        toast({
          title: "Database Error",
          description: `Failed to load activity logs: ${error.message}`,
          variant: "destructive",
        })
        setActivityLogs([])
        return
      }

      console.log("Activity logs loaded:", data?.length || 0, "records")
      setActivityLogs(data || [])
    } catch (error) {
      console.error("Error in loadActivityLogs:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred while loading activity logs",
        variant: "destructive",
      })
      setActivityLogs([])
    } finally {
      setRefreshing({ ...refreshing, activity: false })
    }
  }

  const loadPricingRules = async () => {
    try {
      setRefreshing({ ...refreshing, pricing: true })

      if (!tableStatuses.pricing_rules?.exists) {
        console.log("pricing_rules table doesn't exist")
        setPricingRules([])
        return
      }

      const supabase = getSupabaseClient()
      const { data, error } = await supabase.from("pricing_rules").select("*").order("created_at", { ascending: false })

      if (error) {
        console.error("Error loading pricing rules:", error)
        toast({
          title: "Database Error",
          description: `Failed to load pricing rules: ${error.message}`,
          variant: "destructive",
        })
        setPricingRules([])
        return
      }

      setPricingRules(data || [])
    } catch (error) {
      console.error("Error in loadPricingRules:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred while loading pricing rules",
        variant: "destructive",
      })
      setPricingRules([])
    } finally {
      setRefreshing({ ...refreshing, pricing: false })
    }
  }

  const loadChangeLogs = async () => {
    try {
      setRefreshing({ ...refreshing, changes: true })
      console.log("Loading change logs...")

      if (!tableStatuses.product_change_logs?.exists) {
        console.log("product_change_logs table doesn't exist")
        setChangeLogs([])
        return
      }

      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from("product_change_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100)

      if (error) {
        console.error("Error loading change logs:", error)
        toast({
          title: "Database Error",
          description: `Failed to load change logs: ${error.message}`,
          variant: "destructive",
        })
        setChangeLogs([])
        return
      }

      console.log("Change logs loaded:", data?.length || 0, "records")
      setChangeLogs(data || [])
    } catch (error) {
      console.error("Error in loadChangeLogs:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred while loading change logs",
        variant: "destructive",
      })
      setChangeLogs([])
    } finally {
      setRefreshing({ ...refreshing, changes: false })
    }
  }

  const loadRolesAndAssignments = async () => {
    try {
      setRefreshing({ ...refreshing, roles: true })

      if (!tableStatuses.user_roles?.exists) {
        console.log("user_roles table doesn't exist")
        setUserRoles([])
        setRoleAssignments([])
        return
      }

      const supabase = getSupabaseClient()
      // Load user roles
      const { data: rolesData, error: rolesError } = await supabase.from("user_roles").select("*").order("name")

      if (rolesError) {
        console.error("Error loading user roles:", rolesError)
        toast({
          title: "Database Error",
          description: `Failed to load user roles: ${rolesError.message}`,
          variant: "destructive",
        })
        setUserRoles([])
        setRoleAssignments([])
        return
      }

      setUserRoles(rolesData || [])

      if (!tableStatuses.role_assignments?.exists) {
        console.log("role_assignments table doesn't exist")
        setRoleAssignments([])
        return
      }

      // Load role assignments with role details
      const { data: assignmentsData, error: assignmentsError } = await supabase
        .from("role_assignments")
        .select(`
          *,
          user_roles (*)
        `)
        .order("assigned_at", { ascending: false })

      if (assignmentsError) {
        console.error("Error loading role assignments:", assignmentsError)
        toast({
          title: "Database Error",
          description: `Failed to load role assignments: ${assignmentsError.message}`,
          variant: "destructive",
        })
        setRoleAssignments([])
        return
      }

      setRoleAssignments(assignmentsData || [])
    } catch (error) {
      console.error("Error in loadRolesAndAssignments:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred while loading roles and assignments",
        variant: "destructive",
      })
      setUserRoles([])
      setRoleAssignments([])
    } finally {
      setRefreshing({ ...refreshing, roles: false })
    }
  }

  const createPricingRule = async (ruleData: Partial<PricingRule>) => {
    try {
      console.log("Creating pricing rule with data:", ruleData)

      if (!tableStatuses.pricing_rules?.exists) {
        toast({
          title: "Table Missing",
          description: "The pricing_rules table doesn't exist. Please create it first.",
          variant: "destructive",
        })
        return
      }

      // Validate required fields
      if (!ruleData.name || !ruleData.rule_type) {
        toast({
          title: "Validation Error",
          description: "Name and rule type are required",
          variant: "destructive",
        })
        return
      }

      // Prepare the data with proper structure
      const insertData = {
        name: ruleData.name,
        description: ruleData.description || "",
        rule_type: ruleData.rule_type,
        conditions: ruleData.conditions || {},
        discount_percentage: ruleData.rule_type === "percentage" ? ruleData.discount_percentage : null,
        discount_amount: ruleData.rule_type === "fixed" ? ruleData.discount_amount : null,
        active: ruleData.active ?? true,
        valid_from: ruleData.valid_from,
        valid_until: ruleData.valid_until || null,
      }

      console.log("Inserting pricing rule:", insertData)

      const supabase = getSupabaseClient()
      const { data, error } = await supabase.from("pricing_rules").insert([insertData]).select()

      if (error) {
        console.error("Supabase error:", error)
        toast({
          title: "Database Error",
          description: `Failed to create pricing rule: ${error.message}`,
          variant: "destructive",
        })
        throw error // Throw error to prevent dialog from closing
      }

      console.log("Pricing rule created successfully:", data)

      // Log the admin activity if the table exists
      if (data && data[0] && currentUser && tableStatuses.admin_activity_logs?.exists) {
        await supabase.from("admin_activity_logs").insert([
          {
            user_id: currentUser.id,
            action_type: "CREATE",
            entity_type: "pricing_rule",
            entity_id: data[0].id,
            details: {
              name: insertData.name,
              rule_type: insertData.rule_type,
              discount: insertData.discount_percentage
                ? `${insertData.discount_percentage}%`
                : insertData.discount_amount
                  ? `$${insertData.discount_amount}`
                  : "N/A",
            },
          },
        ])
      }

      toast({
        title: "Success",
        description: "Pricing rule created successfully",
      })

      // Reload data and close dialog
      await loadPricingRules()
      setShowCreatePricingDialog(false)
    } catch (error) {
      console.error("Error creating pricing rule:", error)
      toast({
        title: "Error",
        description: `Failed to create pricing rule: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      })
      // Don't close dialog on error
    }
  }

  const togglePricingRule = async (ruleId: string, active: boolean) => {
    try {
      if (!tableStatuses.pricing_rules?.exists) {
        toast({
          title: "Table Missing",
          description: "The pricing_rules table doesn't exist.",
          variant: "destructive",
        })
        return
      }

      const supabase = getSupabaseClient()
      const { error } = await supabase.from("pricing_rules").update({ active }).eq("id", ruleId)

      if (error) {
        console.error("Error toggling pricing rule:", error)
        toast({
          title: "Database Error",
          description: `Failed to update pricing rule: ${error.message}`,
          variant: "destructive",
        })
        return
      }

      // Log the admin activity if the table exists
      if (currentUser && tableStatuses.admin_activity_logs?.exists) {
        await supabase.from("admin_activity_logs").insert([
          {
            user_id: currentUser.id,
            action_type: "UPDATE",
            entity_type: "pricing_rule",
            entity_id: ruleId,
            details: {
              action: active ? "activated" : "deactivated",
            },
          },
        ])
      }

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
      console.log("Creating user role with data:", roleData)

      if (!tableStatuses.user_roles?.exists) {
        toast({
          title: "Table Missing",
          description: "The user_roles table doesn't exist. Please create it first.",
          variant: "destructive",
        })
        return
      }

      // Validate required fields
      if (!roleData.name) {
        toast({
          title: "Validation Error",
          description: "Role name is required",
          variant: "destructive",
        })
        return
      }

      // Prepare the data with proper structure
      const insertData = {
        name: roleData.name.toLowerCase().trim(),
        description: roleData.description || "",
        permissions: roleData.permissions || {},
      }

      console.log("Inserting user role:", insertData)

      const supabase = getSupabaseClient()
      const { data, error } = await supabase.from("user_roles").insert([insertData]).select()

      if (error) {
        console.error("Supabase error:", error)

        if (error.code === "23505") {
          toast({
            title: "Duplicate Error",
            description: "A role with this name already exists",
            variant: "destructive",
          })
          throw error // Throw error to prevent dialog from closing
        }

        toast({
          title: "Database Error",
          description: `Failed to create user role: ${error.message}`,
          variant: "destructive",
        })
        throw error // Throw error to prevent dialog from closing
      }

      console.log("User role created successfully:", data)

      // Log the admin activity if the table exists
      if (data && data[0] && currentUser && tableStatuses.admin_activity_logs?.exists) {
        await supabase.from("admin_activity_logs").insert([
          {
            user_id: currentUser.id,
            action_type: "CREATE",
            entity_type: "user_role",
            entity_id: data[0].id,
            details: {
              name: insertData.name,
              description: insertData.description,
            },
          },
        ])
      }

      toast({
        title: "Success",
        description: "User role created successfully",
      })

      // Reload data and close dialog
      await loadRolesAndAssignments()
      setShowCreateRoleDialog(false)
    } catch (error) {
      console.error("Error creating user role:", error)
      toast({
        title: "Error",
        description: `Failed to create user role: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      })
      // Don't close dialog on error
    }
  }

  const updateUserRole = async (roleData: Partial<UserRole>) => {
    if (!editingUserRole) return

    try {
      console.log("Updating user role:", editingUserRole.id, roleData)

      if (!tableStatuses.user_roles?.exists) {
        toast({
          title: "Table Missing",
          description: "The user_roles table doesn't exist.",
          variant: "destructive",
        })
        return
      }

      const supabase = getSupabaseClient()
      const { error } = await supabase.from("user_roles").update(roleData).eq("id", editingUserRole.id)

      if (error) {
        console.error("Error updating user role:", error)

        if (error.code === "23505") {
          toast({
            title: "Duplicate Error",
            description: "A role with this name already exists",
            variant: "destructive",
          })
          return
        }

        toast({
          title: "Database Error",
          description: `Failed to update user role: ${error.message}`,
          variant: "destructive",
        })
        return
      }

      // Log the admin activity
      if (currentUser && tableStatuses.admin_activity_logs?.exists) {
        await supabase.from("admin_activity_logs").insert([
          {
            user_id: currentUser.id,
            action_type: "UPDATE",
            entity_type: "user_role",
            entity_id: editingUserRole.id,
            details: {
              name: roleData.name,
              changes: Object.keys(roleData),
            },
          },
        ])
      }

      toast({
        title: "Success",
        description: "User role updated successfully",
      })

      setEditingUserRole(null)
      loadRolesAndAssignments()
    } catch (error) {
      console.error("Error updating user role:", error)
      toast({
        title: "Error",
        description: "Failed to update user role",
        variant: "destructive",
      })
    }
  }

  const updatePricingRule = async (ruleData: Partial<PricingRule>) => {
    if (!editingPricingRule) return

    try {
      console.log("Updating pricing rule:", editingPricingRule.id, ruleData)

      if (!tableStatuses.pricing_rules?.exists) {
        toast({
          title: "Table Missing",
          description: "The pricing_rules table doesn't exist.",
          variant: "destructive",
        })
        return
      }

      const supabase = getSupabaseClient()
      const { error } = await supabase.from("pricing_rules").update(ruleData).eq("id", editingPricingRule.id)

      if (error) {
        console.error("Error updating pricing rule:", error)
        toast({
          title: "Database Error",
          description: `Failed to update pricing rule: ${error.message}`,
          variant: "destructive",
        })
        return
      }

      // Log the admin activity
      if (currentUser && tableStatuses.admin_activity_logs?.exists) {
        await supabase.from("admin_activity_logs").insert([
          {
            user_id: currentUser.id,
            action_type: "UPDATE",
            entity_type: "pricing_rule",
            entity_id: editingPricingRule.id,
            details: {
              name: ruleData.name,
              changes: Object.keys(ruleData),
            },
          },
        ])
      }

      toast({
        title: "Success",
        description: "Pricing rule updated successfully",
      })

      setEditingPricingRule(null)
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const getMissingTables = () => {
    return requiredTables.filter((table) => !tableStatuses[table.name]?.exists)
  }

  const TableMissingAlert = ({ tableName, description }: { tableName: string; description: string }) => (
    <Alert className="mb-4" variant="destructive">
      <Database className="h-4 w-4" />
      <AlertTitle>Table Missing: {tableName}</AlertTitle>
      <AlertDescription>
        <p className="mb-2">{description} table is required but doesn't exist.</p>
        <details className="mt-2">
          <summary className="cursor-pointer text-sm font-medium">Show SQL to create table</summary>
          <pre className="mt-2 p-2 bg-gray-100 rounded text-xs overflow-x-auto">{getCreateTableSQL(tableName)}</pre>
        </details>
      </AlertDescription>
    </Alert>
  )

  const getCreateTableSQL = (tableName: string) => {
    const sqlTemplates: Record<string, string> = {
      admin_activity_logs: `CREATE TABLE admin_activity_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  action_type VARCHAR(100) NOT NULL,
  entity_type VARCHAR(100) NOT NULL,
  entity_id VARCHAR(255) NOT NULL,
  details JSONB DEFAULT '{}',
  ip_address INET,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE admin_activity_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to admin_activity_logs" ON admin_activity_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);`,

      pricing_rules: `CREATE TABLE pricing_rules (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  rule_type VARCHAR(50) NOT NULL,
  conditions JSONB DEFAULT '{}',
  discount_percentage DECIMAL(5,2),
  discount_amount DECIMAL(10,2),
  active BOOLEAN DEFAULT true,
  valid_from DATE NOT NULL,
  valid_until DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE pricing_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to pricing_rules" ON pricing_rules FOR ALL TO authenticated USING (true) WITH CHECK (true);`,

      product_change_logs: `CREATE TABLE product_change_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  table_name VARCHAR(100) NOT NULL,
  record_id VARCHAR(255) NOT NULL,
  action VARCHAR(20) NOT NULL,
  old_values JSONB,
  new_values JSONB,
  changed_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE product_change_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to product_change_logs" ON product_change_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);`,

      user_roles: `CREATE TABLE user_roles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  permissions JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to user_roles" ON user_roles FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Insert default roles
INSERT INTO user_roles (name, description, permissions)
VALUES 
  ('admin', 'Administrator with full access', '{"all": true}'),
  ('operator', 'System operator with limited access', '{"read": true, "write": true}'),
  ('user', 'Regular user with basic access', '{"read": true}')
ON CONFLICT (name) DO NOTHING;`,

      role_assignments: `CREATE TABLE role_assignments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  role_id UUID NOT NULL REFERENCES user_roles(id),
  assigned_by UUID,
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notes TEXT,
  UNIQUE(user_id, role_id)
);

ALTER TABLE role_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to role_assignments" ON role_assignments FOR ALL TO authenticated USING (true) WITH CHECK (true);`,
    }

    return sqlTemplates[tableName] || `-- SQL template not available for ${tableName}`
  }

  const generateTestLogs = async () => {
    if (!currentUser) return

    try {
      const testLogs = [
        {
          user_id: currentUser.id,
          action_type: "CREATE",
          entity_type: "test_entity",
          entity_id: `test-${Date.now()}-1`,
          details: { action: "Created test entity for demonstration", timestamp: new Date().toISOString() },
        },
        {
          user_id: currentUser.id,
          action_type: "UPDATE",
          entity_type: "test_entity",
          entity_id: `test-${Date.now()}-2`,
          details: { action: "Updated test entity", changes: ["name", "description"] },
        },
        {
          user_id: currentUser.id,
          action_type: "DELETE",
          entity_type: "test_entity",
          entity_id: `test-${Date.now()}-3`,
          details: { action: "Deleted test entity", reason: "cleanup" },
        },
      ]

      const supabase = getSupabaseClient()
      const { error } = await supabase.from("admin_activity_logs").insert(testLogs)

      if (error) {
        console.error("Error generating test logs:", error)
        toast({
          title: "Error",
          description: "Failed to generate test logs",
          variant: "destructive",
        })
      } else {
        toast({
          title: "Success",
          description: "Generated test activity logs",
        })
        loadActivityLogs()
      }
    } catch (error) {
      console.error("Error in generateTestLogs:", error)
      toast({
        title: "Error",
        description: "Failed to generate test logs",
        variant: "destructive",
      })
    }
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

  if (!isAdminUser) {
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

  const missingTables = getMissingTables()

  return (
    <div className="container mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">System Management</h1>
        <p className="text-gray-600 mt-2">Manage system settings, audit logs, and security</p>
      </div>

      {missingTables.length > 0 && (
        <div className="mb-6 space-y-4">
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Database Setup Required</AlertTitle>
            <AlertDescription>
              {missingTables.length} required table{missingTables.length > 1 ? "s are" : " is"} missing. Please create{" "}
              {missingTables.length > 1 ? "them" : "it"} to use all system management features.
            </AlertDescription>
          </Alert>

          {missingTables.map((table) => (
            <TableMissingAlert key={table.name} tableName={table.name} description={table.description} />
          ))}

          <div className="flex gap-2">
            <Button onClick={checkTableStatuses} variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Recheck Tables
            </Button>
          </div>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="activity" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Activity Logs
            {!tableStatuses.admin_activity_logs?.exists && <AlertTriangle className="h-3 w-3 text-red-500" />}
          </TabsTrigger>
          <TabsTrigger value="pricing" className="flex items-center gap-2">
            <DollarSign className="h-4 w-4" />
            Pricing Rules
            {!tableStatuses.pricing_rules?.exists && <AlertTriangle className="h-3 w-3 text-red-500" />}
          </TabsTrigger>
          <TabsTrigger value="changes" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Change Logs
            {!tableStatuses.product_change_logs?.exists && <AlertTriangle className="h-3 w-3 text-red-500" />}
          </TabsTrigger>
          <TabsTrigger value="roles" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            User Roles
            {(!tableStatuses.user_roles?.exists || !tableStatuses.role_assignments?.exists) && (
              <AlertTriangle className="h-3 w-3 text-red-500" />
            )}
          </TabsTrigger>
        </TabsList>

        {/* Activity Logs Tab */}
        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Admin Activity Logs</CardTitle>
                  <CardDescription>Recent administrative actions and system events</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={generateTestLogs}
                    variant="outline"
                    size="sm"
                    disabled={!currentUser || !tableStatuses.admin_activity_logs?.exists}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Generate Test Logs
                  </Button>
                  <Button
                    onClick={loadActivityLogs}
                    variant="outline"
                    size="sm"
                    disabled={refreshing.activity || !tableStatuses.admin_activity_logs?.exists}
                  >
                    {refreshing.activity ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Refreshing...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Refresh
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {!tableStatuses.admin_activity_logs?.exists ? (
                <div className="text-center py-8">
                  <Database className="h-12 w-12 mx-auto mb-4 text-red-500" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Table Missing</h3>
                  <p className="text-gray-600 mb-4">The admin_activity_logs table doesn't exist.</p>
                  <p className="text-sm text-gray-500">
                    Create the table using the SQL provided above to enable activity logging.
                  </p>
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No activity logs found</p>
                  <p className="text-sm">Activity logs will appear here as admin actions are performed</p>
                  <Button
                    onClick={loadActivityLogs}
                    variant="outline"
                    className="mt-4 bg-transparent"
                    disabled={refreshing.activity}
                  >
                    {refreshing.activity ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Refreshing...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Retry Loading
                      </>
                    )}
                  </Button>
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
                        <TableCell className="max-w-xs truncate">
                          {typeof log.details === "object" ? JSON.stringify(log.details) : log.details}
                        </TableCell>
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
              <div className="space-x-2">
                <Button
                  onClick={loadPricingRules}
                  variant="outline"
                  size="sm"
                  disabled={refreshing.pricing || !tableStatuses.pricing_rules?.exists}
                >
                  {refreshing.pricing ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Refreshing...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Refresh
                    </>
                  )}
                </Button>
                <Dialog open={showCreatePricingDialog} onOpenChange={setShowCreatePricingDialog}>
                  <DialogTrigger asChild>
                    <Button disabled={!tableStatuses.pricing_rules?.exists}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Rule
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>Create Pricing Rule</DialogTitle>
                      <DialogDescription>Add a new pricing rule or discount</DialogDescription>
                    </DialogHeader>
                    <PricingRuleForm
                      onSubmit={async (data) => {
                        await createPricingRule(data)
                      }}
                    />
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            <Card>
              <CardContent className="pt-6">
                {!tableStatuses.pricing_rules?.exists ? (
                  <div className="text-center py-8">
                    <Database className="h-12 w-12 mx-auto mb-4 text-red-500" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Table Missing</h3>
                    <p className="text-gray-600 mb-4">The pricing_rules table doesn't exist.</p>
                    <p className="text-sm text-gray-500">
                      Create the table using the SQL provided above to manage pricing rules.
                    </p>
                  </div>
                ) : pricingRules.length === 0 ? (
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
                              <Button variant="outline" size="sm" onClick={() => setEditingPricingRule(rule)}>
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
            {/* Edit Pricing Rule Dialog */}
            <Dialog open={!!editingPricingRule} onOpenChange={() => setEditingPricingRule(null)}>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Edit Pricing Rule</DialogTitle>
                  <DialogDescription>Update the pricing rule details</DialogDescription>
                </DialogHeader>
                {editingPricingRule && (
                  <PricingRuleForm
                    initialData={editingPricingRule}
                    onSubmit={async (data) => {
                      await updatePricingRule(data)
                    }}
                  />
                )}
              </DialogContent>
            </Dialog>
          </div>
        </TabsContent>

        {/* Change Logs Tab */}
        <TabsContent value="changes">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Product Change Logs</CardTitle>
                  <CardDescription>Audit trail of all product and system changes</CardDescription>
                </div>
                <Button
                  onClick={loadChangeLogs}
                  variant="outline"
                  size="sm"
                  disabled={refreshing.changes || !tableStatuses.product_change_logs?.exists}
                >
                  {refreshing.changes ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Refreshing...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Refresh
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {!tableStatuses.product_change_logs?.exists ? (
                <div className="text-center py-8">
                  <Database className="h-12 w-12 mx-auto mb-4 text-red-500" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Table Missing</h3>
                  <p className="text-gray-600 mb-4">The product_change_logs table doesn't exist.</p>
                  <p className="text-sm text-gray-500">
                    Create the table using the SQL provided above to enable change logging.
                  </p>
                </div>
              ) : changeLogs.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No change logs found</p>
                  <p className="text-sm">Change logs will appear here as system modifications are made</p>
                  <Button
                    onClick={loadChangeLogs}
                    variant="outline"
                    className="mt-4 bg-transparent"
                    disabled={refreshing.changes}
                  >
                    {refreshing.changes ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Refreshing...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Retry Loading
                      </>
                    )}
                  </Button>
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
                        <TableCell>{log.changed_by ? `${log.changed_by.slice(0, 8)}...` : "System"}</TableCell>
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
              <div className="space-x-2">
                <Button
                  onClick={loadRolesAndAssignments}
                  variant="outline"
                  size="sm"
                  disabled={refreshing.roles || !tableStatuses.user_roles?.exists}
                >
                  {refreshing.roles ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Refreshing...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Refresh
                    </>
                  )}
                </Button>
                <Dialog open={showCreateRoleDialog} onOpenChange={setShowCreateRoleDialog}>
                  <DialogTrigger asChild>
                    <Button disabled={!tableStatuses.user_roles?.exists}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Role
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>Create User Role</DialogTitle>
                      <DialogDescription>Define a new user role with permissions</DialogDescription>
                    </DialogHeader>
                    <UserRoleForm
                      onSubmit={async (data) => {
                        await createUserRole(data)
                      }}
                    />
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* User Roles */}
              <Card>
                <CardHeader>
                  <CardTitle>Role Definitions</CardTitle>
                  <CardDescription>Available user roles in the system</CardDescription>
                </CardHeader>
                <CardContent>
                  {!tableStatuses.user_roles?.exists ? (
                    <div className="text-center py-8">
                      <Database className="h-12 w-12 mx-auto mb-4 text-red-500" />
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">Table Missing</h3>
                      <p className="text-gray-600 mb-4">The user_roles table doesn't exist.</p>
                      <p className="text-sm text-gray-500">
                        Create the table using the SQL provided above to manage user roles.
                      </p>
                    </div>
                  ) : userRoles.length === 0 ? (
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
                            <Button variant="outline" size="sm" onClick={() => setEditingUserRole(role)}>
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
                  {!tableStatuses.role_assignments?.exists ? (
                    <div className="text-center py-8">
                      <Database className="h-12 w-12 mx-auto mb-4 text-red-500" />
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">Table Missing</h3>
                      <p className="text-gray-600 mb-4">The role_assignments table doesn't exist.</p>
                      <p className="text-sm text-gray-500">Create the table to track role assignments.</p>
                    </div>
                  ) : roleAssignments.length === 0 ? (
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
      {/* Edit User Role Dialog */}
      <Dialog open={!!editingUserRole} onOpenChange={() => setEditingUserRole(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit User Role</DialogTitle>
            <DialogDescription>Update the role details and permissions</DialogDescription>
          </DialogHeader>
          {editingUserRole && (
            <UserRoleForm
              initialData={editingUserRole}
              onSubmit={async (data) => {
                await updateUserRole(data)
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
