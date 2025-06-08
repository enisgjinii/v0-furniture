"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, XCircle, AlertCircle, RefreshCw } from "lucide-react"
import { getAllWoodMaterials } from "@/utils/wood-materials-service"
import { hasRole } from "@/utils/role-utils"
import { getSupabaseClient } from "@/utils/supabase-client"

export default function MaterialsStatusCheck() {
  const [status, setStatus] = useState({
    supabaseConnection: "checking",
    adminAccess: "checking",
    patternsTable: "checking",
    materialsCount: 0,
    lastCheck: new Date(),
  })
  const [isChecking, setIsChecking] = useState(false)

  const runStatusCheck = async () => {
    setIsChecking(true)
    const newStatus = {
      supabaseConnection: "checking",
      adminAccess: "checking",
      patternsTable: "checking",
      materialsCount: 0,
      lastCheck: new Date(),
    }

    try {
      // Test Supabase connection
      const supabase = getSupabaseClient()
      const { data: testData, error: testError } = await supabase.from("patterns").select("count(*)").limit(1)

      if (testError) {
        newStatus.supabaseConnection = "error"
        newStatus.patternsTable = "error"
      } else {
        newStatus.supabaseConnection = "success"
        newStatus.patternsTable = "success"
      }

      // Test admin access
      try {
        const isAdmin = await hasRole("admin")
        newStatus.adminAccess = isAdmin ? "success" : "warning"
      } catch (error) {
        newStatus.adminAccess = "error"
      }

      // Get materials count
      try {
        const materials = await getAllWoodMaterials(true)
        newStatus.materialsCount = materials.length
      } catch (error) {
        console.error("Error getting materials count:", error)
      }
    } catch (error) {
      console.error("Status check error:", error)
      newStatus.supabaseConnection = "error"
    }

    setStatus(newStatus)
    setIsChecking(false)
  }

  useEffect(() => {
    runStatusCheck()
  }, [])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "warning":
        return <AlertCircle className="h-4 w-4 text-yellow-500" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return <RefreshCw className="h-4 w-4 text-gray-500 animate-spin" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return <Badge className="bg-green-100 text-green-800">OK</Badge>
      case "warning":
        return <Badge className="bg-yellow-100 text-yellow-800">Warning</Badge>
      case "error":
        return <Badge className="bg-red-100 text-red-800">Error</Badge>
      default:
        return <Badge className="bg-gray-100 text-gray-800">Checking...</Badge>
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">System Status</CardTitle>
        <Button variant="outline" size="sm" onClick={runStatusCheck} disabled={isChecking}>
          <RefreshCw className={`h-4 w-4 mr-2 ${isChecking ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {getStatusIcon(status.supabaseConnection)}
            <span className="text-sm">Supabase Connection</span>
          </div>
          {getStatusBadge(status.supabaseConnection)}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {getStatusIcon(status.patternsTable)}
            <span className="text-sm">Patterns Table</span>
          </div>
          {getStatusBadge(status.patternsTable)}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {getStatusIcon(status.adminAccess)}
            <span className="text-sm">Admin Access</span>
          </div>
          {getStatusBadge(status.adminAccess)}
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm">Materials Count</span>
          <Badge variant="outline">{status.materialsCount}</Badge>
        </div>

        <div className="text-xs text-gray-500 pt-2 border-t">Last checked: {status.lastCheck.toLocaleTimeString()}</div>
      </CardContent>
    </Card>
  )
}
