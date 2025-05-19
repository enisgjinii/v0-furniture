"use client"

import { useState, useEffect } from "react"
import { X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { 
  saveConfiguration, 
  isAuthenticated, 
  getSupabaseClient, 
  type SavedConfiguration,
  getConfigurationById
} from "@/utils/supabase-client"
import { useToast } from "@/hooks/use-toast"

interface SaveConfigurationModalProps {
  isOpen: boolean
  onClose: () => void
  currentConfig: Omit<SavedConfiguration, "name">
  onSaveSuccess: (savedConfig: SavedConfiguration) => void
  existingConfigId?: string // Added this param to support editing
}

export function SaveConfigurationModal({ 
  isOpen, 
  onClose, 
  currentConfig, 
  onSaveSuccess,
  existingConfigId 
}: SaveConfigurationModalProps) {
  const [configName, setConfigName] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isUserAuthenticated, setIsUserAuthenticated] = useState(false)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [isEditMode, setIsEditMode] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    const checkAuthentication = async () => {
      try {
        setIsCheckingAuth(true)
        const authenticated = await isAuthenticated()
        console.log("User authentication status:", authenticated)
        setIsUserAuthenticated(authenticated)
      } catch (error) {
        console.error("Error checking authentication:", error)
        setIsUserAuthenticated(false)
      } finally {
        setIsCheckingAuth(false)
      }
    }

    if (isOpen) {
      checkAuthentication()
      
      // Load existing configuration if we're in edit mode
      if (existingConfigId) {
        setIsEditMode(true)
        loadExistingConfig(existingConfigId)
      } else {
        setIsEditMode(false)
        setConfigName("")
      }
    }
  }, [isOpen, existingConfigId])
  
  const loadExistingConfig = async (configId: string) => {
    try {
      setIsLoading(true)
      const config = await getConfigurationById(configId)
      
      if (config) {
        setConfigName(config.name)
      } else {
        toast({
          title: "Configuration not found",
          description: "The design you're trying to edit could not be found.",
          variant: "destructive",
        })
        onClose()
      }
    } catch (error) {
      console.error("Error loading configuration:", error)
      toast({
        title: "Error loading configuration",
        description: "There was a problem loading the configuration data.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  if (!isOpen) return null

  const handleSignIn = async () => {
    try {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/builder`,
        },
      })

      if (error) {
        throw error
      }

      // The page will redirect to Google for authentication
    } catch (error) {
      console.error("Error initiating sign in:", error)
      toast({
        title: "Sign in failed",
        description: "There was a problem initiating the sign in process. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleSave = async () => {
    if (!configName.trim()) {
      toast({
        title: "Name required",
        description: "Please enter a name for your configuration",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSaving(true)

      // Double-check authentication before saving
      const authenticated = await isAuthenticated()
      if (!authenticated) {
        toast({
          title: "Authentication required",
          description: "You need to sign in to save configurations",
          variant: "destructive",
        })
        return
      }

      // Create a configuration object
      const configToSave: SavedConfiguration = {
        ...currentConfig,
        name: configName,
      };
      
      // If editing, include the ID
      if (isEditMode && existingConfigId) {
        configToSave.id = existingConfigId;
      }

      console.log(`${isEditMode ? "Updating" : "Saving"} configuration:`, {
        id: configToSave.id,
        name: configToSave.name,
        furniture_type: configToSave.furniture_type,
      });

      try {
        const savedConfig = await saveConfiguration(configToSave)
        console.log("Configuration saved successfully:", {
          id: savedConfig.id,
          name: savedConfig.name
        });

        toast({
          title: isEditMode ? "Configuration updated" : "Configuration saved",
          description: isEditMode 
            ? "Your furniture design has been updated successfully" 
            : "Your furniture design has been saved successfully",
        })

        onSaveSuccess(savedConfig)
        onClose()
      } catch (error: any) {
        // More specific error handling
        console.error("Supabase error saving configuration:", error);
        throw new Error(error?.message || "Failed to save to database");
      }
    } catch (error) {
      console.error("Error saving configuration:", error)

      // More descriptive error message
      toast({
        title: isEditMode ? "Update failed" : "Save failed",
        description:
          error instanceof Error
            ? error.message
            : `There was an error ${isEditMode ? "updating" : "saving"} your configuration. Please check the console for details.`,
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  // If still checking authentication status or loading config, show loading
  if (isCheckingAuth || isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md">
          <div className="text-center py-8">
            <p>{isLoading ? "Loading design..." : "Checking authentication status..."}</p>
          </div>
        </div>
      </div>
    )
  }

  // If not authenticated, show sign in prompt
  if (!isUserAuthenticated) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Authentication Required</h2>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="space-y-4">
            <p className="text-gray-600">You need to sign in to save your furniture configurations.</p>

            <div className="flex justify-center mt-6">
              <Button onClick={handleSignIn}>Sign In with Google</Button>
            </div>

            <div className="flex justify-end mt-6">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // If authenticated, show the save form
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">
            {isEditMode ? "Update Design" : "Save Design"}
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-4">
          <div>
            <Label htmlFor="config-name">Design Name</Label>
            <Input
              id="config-name"
              value={configName}
              onChange={(e) => setConfigName(e.target.value)}
              placeholder="My Custom Bookshelf"
              className="mt-1"
            />
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={onClose} disabled={isSaving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? "Saving..." : isEditMode ? "Update Design" : "Save Design"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
