"use client"

import { useState, useEffect } from "react"
import { getSupabaseClient } from "@/utils/supabase-client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, XCircle, AlertCircle } from "lucide-react"

interface DiagnosticResult {
  test: string
  status: "success" | "error" | "warning"
  message: string
  details?: any
}

export default function SupabaseDiagnostic() {
  const [results, setResults] = useState<DiagnosticResult[]>([])
  const [isRunning, setIsRunning] = useState(false)

  const runDiagnostics = async () => {
    setIsRunning(true)
    const diagnostics: DiagnosticResult[] = []

    try {
      // Test 1: Environment variables
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

      diagnostics.push({
        test: "Environment Variables",
        status: supabaseUrl && supabaseKey ? "success" : "error",
        message: supabaseUrl && supabaseKey ? "Environment variables are set" : "Missing environment variables",
        details: {
          SUPABASE_URL: supabaseUrl ? "Set" : "Missing",
          SUPABASE_ANON_KEY: supabaseKey ? "Set" : "Missing",
        },
      })

      // Test 2: Supabase client creation
      try {
        const supabase = getSupabaseClient()
        diagnostics.push({
          test: "Supabase Client",
          status: "success",
          message: "Supabase client created successfully",
        })

        // Test 3: Database connection
        try {
          const { data, error } = await supabase.from("patterns").select("count(*)").limit(1)

          if (error) {
            diagnostics.push({
              test: "Database Connection",
              status: "error",
              message: `Database connection failed: ${error.message}`,
              details: error,
            })
          } else {
            diagnostics.push({
              test: "Database Connection",
              status: "success",
              message: "Successfully connected to database",
              details: data,
            })

            // Test 4: Patterns table query
            try {
              const { data: patterns, error: patternsError } = await supabase.from("patterns").select("*").limit(5)

              if (patternsError) {
                diagnostics.push({
                  test: "Patterns Table Query",
                  status: "error",
                  message: `Failed to query patterns table: ${patternsError.message}`,
                  details: patternsError,
                })
              } else {
                diagnostics.push({
                  test: "Patterns Table Query",
                  status: "success",
                  message: `Found ${patterns?.length || 0} patterns in database`,
                  details: patterns,
                })
              }
            } catch (err) {
              diagnostics.push({
                test: "Patterns Table Query",
                status: "error",
                message: `Exception querying patterns: ${err.message}`,
                details: err,
              })
            }
          }
        } catch (err) {
          diagnostics.push({
            test: "Database Connection",
            status: "error",
            message: `Exception connecting to database: ${err.message}`,
            details: err,
          })
        }
      } catch (err) {
        diagnostics.push({
          test: "Supabase Client",
          status: "error",
          message: `Failed to create Supabase client: ${err.message}`,
          details: err,
        })
      }

      // Test 5: Table structure
      try {
        const supabase = getSupabaseClient()
        const { data: tableInfo, error: tableError } = await supabase
          .rpc("get_table_info", { table_name: "patterns" })
          .single()

        if (tableError) {
          // Try alternative method
          const { data: columns, error: columnsError } = await supabase
            .from("information_schema.columns")
            .select("column_name, data_type, is_nullable")
            .eq("table_name", "patterns")
            .eq("table_schema", "public")

          if (columnsError) {
            diagnostics.push({
              test: "Table Structure",
              status: "warning",
              message: "Could not retrieve table structure information",
              details: columnsError,
            })
          } else {
            diagnostics.push({
              test: "Table Structure",
              status: "success",
              message: `Patterns table has ${columns?.length || 0} columns`,
              details: columns,
            })
          }
        } else {
          diagnostics.push({
            test: "Table Structure",
            status: "success",
            message: "Retrieved table structure",
            details: tableInfo,
          })
        }
      } catch (err) {
        diagnostics.push({
          test: "Table Structure",
          status: "warning",
          message: `Could not check table structure: ${err.message}`,
          details: err,
        })
      }
    } catch (err) {
      diagnostics.push({
        test: "General Error",
        status: "error",
        message: `Unexpected error: ${err.message}`,
        details: err,
      })
    }

    setResults(diagnostics)
    setIsRunning(false)
  }

  useEffect(() => {
    runDiagnostics()
  }, [])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "error":
        return <XCircle className="h-5 w-5 text-red-500" />
      case "warning":
        return <AlertCircle className="h-5 w-5 text-yellow-500" />
      default:
        return <AlertCircle className="h-5 w-5 text-gray-500" />
    }
  }

  const getStatusBadge = (status: string) => {
    const variants = {
      success: "bg-green-100 text-green-800",
      error: "bg-red-100 text-red-800",
      warning: "bg-yellow-100 text-yellow-800",
    }

    return <Badge className={variants[status] || "bg-gray-100 text-gray-800"}>{status.toUpperCase()}</Badge>
  }

  return (
    <Card className="w-full max-w-4xl">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Supabase Connection Diagnostics
          <Button onClick={runDiagnostics} disabled={isRunning}>
            {isRunning ? "Running..." : "Run Diagnostics"}
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {results.map((result, index) => (
            <div key={index} className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  {getStatusIcon(result.status)}
                  <h3 className="font-medium">{result.test}</h3>
                </div>
                {getStatusBadge(result.status)}
              </div>
              <p className="text-sm text-gray-600 mb-2">{result.message}</p>
              {result.details && (
                <details className="text-xs">
                  <summary className="cursor-pointer text-blue-600 hover:text-blue-800">Show Details</summary>
                  <pre className="mt-2 p-2 bg-gray-100 rounded overflow-auto">
                    {JSON.stringify(result.details, null, 2)}
                  </pre>
                </details>
              )}
            </div>
          ))}

          {results.length === 0 && !isRunning && (
            <div className="text-center text-gray-500 py-8">
              No diagnostics run yet. Click "Run Diagnostics" to start.
            </div>
          )}

          {isRunning && <div className="text-center text-gray-500 py-8">Running diagnostics...</div>}
        </div>
      </CardContent>
    </Card>
  )
}
