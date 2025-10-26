"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle2, XCircle, Loader2, Copy, ExternalLink } from "lucide-react"

export default function MigratePage() {
  const [verifying, setVerifying] = useState(false)
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [copied2, setCopied2] = useState(false)

  const migrationSQL = `-- Add category column to furniture_configurations table
ALTER TABLE furniture_configurations 
ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'living room';

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_furniture_configurations_category 
ON furniture_configurations(category);

-- Create index for active + category queries
CREATE INDEX IF NOT EXISTS idx_furniture_configurations_active_category 
ON furniture_configurations(active, category) WHERE active = true;

-- Update any NULL categories to default
UPDATE furniture_configurations 
SET category = 'living room' 
WHERE category IS NULL;`

  const galleryPolicySQL = `-- Add RLS policy to allow public access to active gallery items
-- This allows the gallery page to display active projects to all users

-- First, check if the policy already exists and drop it if needed
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'furniture_configurations' 
        AND policyname = 'Public can view active gallery items'
    ) THEN
        DROP POLICY "Public can view active gallery items" ON furniture_configurations;
    END IF;
END $$;

-- Create policy to allow anyone (including anonymous users) to view active projects
CREATE POLICY "Public can view active gallery items" 
ON furniture_configurations
FOR SELECT
TO public
USING (active = true);`

  const verifyMigration = async () => {
    setVerifying(true)
    setResult(null)

    try {
      console.log("[v0] Verifying migration from UI...")

      const response = await fetch("/api/verify-migration")
      const data = await response.json()

      console.log("[v0] Verification response:", data)

      setResult({
        success: data.success,
        message: data.message || data.error || "Verification completed",
      })
    } catch (error) {
      console.error("[v0] Verification error:", error)
      setResult({
        success: false,
        message: error instanceof Error ? error.message : "Failed to verify migration",
      })
    } finally {
      setVerifying(false)
    }
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(migrationSQL)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const copyToClipboard2 = () => {
    navigator.clipboard.writeText(galleryPolicySQL)
    setCopied2(true)
    setTimeout(() => setCopied2(false), 2000)
  }

  return (
    <div className="container mx-auto py-8 max-w-3xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Migration 1: Add Category Column</CardTitle>
          <CardDescription>
            Add the category column to store room types (kitchen, bedroom, bathroom, living room)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="font-semibold text-lg">Step 1: Copy the SQL Script</h3>
              <div className="relative">
                <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                  <code>{migrationSQL}</code>
                </pre>
                <Button size="sm" variant="secondary" className="absolute top-2 right-2" onClick={copyToClipboard}>
                  {copied ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 mr-2" />
                      Copy SQL
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold text-lg">Step 2: Open Supabase SQL Editor</h3>
              <p className="text-sm text-muted-foreground">
                Click the button below to open the Supabase SQL Editor in a new tab
              </p>
              <Button
                variant="outline"
                className="w-full bg-transparent"
                onClick={() => window.open("https://supabase.com/dashboard/project/_/sql/new", "_blank")}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Open Supabase SQL Editor
              </Button>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold text-lg">Step 3: Run the Script</h3>
              <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                <li>Paste the copied SQL into the SQL Editor</li>
                <li>Click "Run" to execute the migration</li>
                <li>Wait for the success message</li>
              </ol>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold text-lg">Step 4: Verify Migration</h3>
              <p className="text-sm text-muted-foreground">
                After running the script in Supabase, click the button below to verify it worked
              </p>
              <Button onClick={verifyMigration} disabled={verifying} className="w-full">
                {verifying ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Verify Migration
                  </>
                )}
              </Button>
            </div>
          </div>

          {result && (
            <Alert variant={result.success ? "default" : "destructive"}>
              {result.success ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              <AlertDescription>{result.message}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Card className="border-green-200 bg-green-50/50">
        <CardHeader>
          <CardTitle className="text-green-900">Migration 2: Enable Public Gallery Access (IMPORTANT)</CardTitle>
          <CardDescription className="text-green-800">
            This migration allows all users to view active gallery items. Without this, the gallery will appear empty!
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Alert>
            <AlertDescription className="text-sm">
              <strong>Why this is needed:</strong> Row Level Security (RLS) policies currently block public access to
              furniture configurations. This migration adds a policy that allows anyone to view projects marked as
              "active" in the gallery.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="font-semibold text-lg">Step 1: Copy the Policy SQL</h3>
              <div className="relative">
                <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto max-h-64">
                  <code>{galleryPolicySQL}</code>
                </pre>
                <Button size="sm" variant="secondary" className="absolute top-2 right-2" onClick={copyToClipboard2}>
                  {copied2 ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 mr-2" />
                      Copy SQL
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold text-lg">Step 2: Run in Supabase SQL Editor</h3>
              <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                <li>Open the Supabase SQL Editor (use button above)</li>
                <li>Paste the copied SQL</li>
                <li>Click "Run" to create the policy</li>
                <li>Verify you see the policy listed in the results</li>
              </ol>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold text-lg">Step 3: Test the Gallery</h3>
              <p className="text-sm text-muted-foreground">
                After running this migration, visit the gallery page to see active projects
              </p>
              <Button variant="outline" className="w-full bg-transparent" asChild>
                <a href="/gallery" target="_blank" rel="noreferrer">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open Gallery Page
                </a>
              </Button>
            </div>
          </div>

          <div className="border-t pt-4 space-y-2">
            <h3 className="font-semibold">What this policy does:</h3>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              <li>Allows public (anonymous) users to view furniture configurations where active = true</li>
              <li>Does not affect other RLS policies for creating, updating, or deleting configurations</li>
              <li>Only applies to SELECT queries on active gallery items</li>
              <li>Enables the gallery page to display designs to all visitors</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
