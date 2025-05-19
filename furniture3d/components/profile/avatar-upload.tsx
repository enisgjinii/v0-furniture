"use client"

import { useState, useEffect } from "react"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { getSupabaseClient } from "@/utils/supabase-client"
import { useToast } from "@/components/ui/use-toast"
import { Upload, X } from "lucide-react"

interface AvatarUploadProps {
  userId: string
  avatarUrl: string | null
}

export default function AvatarUpload({ userId, avatarUrl }: AvatarUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState<string | null>(avatarUrl)
  const [previewUrl, setPreviewUrl] = useState<string | null>(avatarUrl)
  const [userName, setUserName] = useState<string>("")
  const { toast } = useToast()

  // Update the preview when the avatarUrl changes
  useEffect(() => {
    if (avatarUrl) {
      setCurrentAvatarUrl(avatarUrl)
      setPreviewUrl(avatarUrl)
    }
  }, [avatarUrl])

  // Fetch user name for avatar fallback
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const supabase = getSupabaseClient()
        
        // Get user data for initials
        const { data: userData } = await supabase.auth.getUser()
        if (userData?.user) {
          const name = userData.user.user_metadata?.full_name || 
                      userData.user.email?.split('@')[0] || 
                      'User'
          setUserName(name)
        }
      } catch (error) {
        console.error("Error fetching user data:", error)
      }
    }

    fetchUserData()
  }, [userId])

  const uploadAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true)
      console.log("Starting avatar upload process...")

      if (!event.target.files || event.target.files.length === 0) {
        throw new Error("You must select an image to upload.")
      }

      const file = event.target.files[0]
      console.log("Selected file:", file.name, "Size:", Math.round(file.size / 1024), "KB")
      
      // Check file size (max 1MB)
      if (file.size > 1024 * 1024) {
        throw new Error("File size must be less than 1MB")
      }

      const fileExt = file.name.split(".").pop()
      const fileName = `${userId}-${Math.random().toString(36).substring(2)}.${fileExt}`
      const filePath = `${fileName}`
      const supabase = getSupabaseClient()

      // Create a preview URL for immediate visual feedback
      const objectUrl = URL.createObjectURL(file)
      setPreviewUrl(objectUrl)

      // Check if the avatars bucket exists
      console.log("Checking avatars bucket...")
      try {
        const { data: bucketData, error: bucketError } = await supabase.storage.getBucket('avatars')
        
        if (bucketError && bucketError.message.includes('not found')) {
          console.log("Creating avatars bucket...")
          await supabase.storage.createBucket('avatars', {
            public: true,
            fileSizeLimit: 1024 * 1024 // 1MB
          })
        }
      } catch (bucketError) {
        console.error("Bucket check/create error:", bucketError)
      }

      // Upload the file to Supabase Storage
      console.log("Uploading to path:", filePath)
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, {
          upsert: true,
          cacheControl: '3600'
        })

      if (uploadError) {
        console.error("Upload error:", uploadError)
        throw uploadError
      }

      console.log("Upload successful:", uploadData)

      // Get the public URL
      const { data } = supabase.storage.from("avatars").getPublicUrl(filePath)
      const publicUrl = data.publicUrl
      console.log("Public URL:", publicUrl)

      // Update profile in auth metadata
      const { error: metadataError } = await supabase.auth.updateUser({
        data: { avatar_url: publicUrl }
      })
      
      if (metadataError) {
        console.warn("Metadata update error:", metadataError)
      }

      // Update the profile with the new avatar URL
      const { error: updateError } = await supabase
        .from("profiles")
        .upsert({
          id: userId,
          avatar_url: publicUrl,
          updated_at: new Date().toISOString()
        })

      if (updateError) {
        console.error("Profile update error:", updateError)
        throw updateError
      }

      // Update state
      setCurrentAvatarUrl(publicUrl)
      
      toast({
        title: "Avatar updated",
        description: "Your profile picture has been updated successfully."
      })
    } catch (error: any) {
      console.error("Error uploading avatar:", error)
      toast({
        title: "Upload failed",
        description: error.message || "There was a problem uploading your avatar.",
        variant: "destructive"
      })
      // Revert preview to current avatar
      setPreviewUrl(currentAvatarUrl)
    } finally {
      setUploading(false)
    }
  }

  const removeAvatar = async () => {
    try {
      setUploading(true)
      console.log("Starting avatar removal process...")

      if (!currentAvatarUrl) return
      const supabase = getSupabaseClient()

      // Extract the file path from the URL
      const urlParts = currentAvatarUrl.split('/')
      const fileName = urlParts[urlParts.length - 1]
      
      console.log("Removing file:", fileName)

      // Remove from storage
      const { error: removeError } = await supabase.storage
        .from("avatars")
        .remove([fileName])
        
      if (removeError) {
        console.warn("Storage removal error:", removeError)
      }

      // Update auth metadata
      const { error: metadataError } = await supabase.auth.updateUser({
        data: { avatar_url: null }
      })
      
      if (metadataError) {
        console.warn("Metadata update error:", metadataError)
      }

      // Update profile
      const { error: updateError } = await supabase
        .from("profiles")
        .upsert({
          id: userId,
          avatar_url: null,
          updated_at: new Date().toISOString()
        })

      if (updateError) {
        console.error("Profile update error:", updateError)
        throw updateError
      }

      // Update state
      setCurrentAvatarUrl(null)
      setPreviewUrl(null)
      
      toast({
        title: "Avatar removed",
        description: "Your profile picture has been removed."
      })
    } catch (error: any) {
      console.error("Error removing avatar:", error)
      toast({
        title: "Removal failed",
        description: error.message || "There was a problem removing your avatar.",
        variant: "destructive"
      })
    } finally {
      setUploading(false)
    }
  }

  const getInitials = () => {
    // Get user initials for avatar fallback
    if (!userName || userName === 'User') return 'U'
    
    return userName
      .split(' ')
      .map((part: string) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase()
  }

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <Avatar className="h-24 w-24">
        {previewUrl ? (
          <AvatarImage src={previewUrl} alt="Profile" />
        ) : (
          <AvatarFallback className="text-2xl">{getInitials()}</AvatarFallback>
        )}
      </Avatar>
      
      <div className="flex flex-col gap-2">
        <Label htmlFor="avatar" className="cursor-pointer">
          <div className="flex items-center gap-2">
            <Button variant="outline" type="button" disabled={uploading}>
              <Upload className="h-4 w-4 mr-2" />
              {uploading ? "Uploading..." : "Upload Avatar"}
            </Button>
          </div>
          <input
            id="avatar"
            type="file"
            accept="image/*"
            onChange={uploadAvatar}
            disabled={uploading}
            className="sr-only"
          />
        </Label>
        
        {currentAvatarUrl && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={removeAvatar}
            disabled={uploading}
            className="text-destructive"
          >
            <X className="h-4 w-4 mr-2" />
            Remove Avatar
          </Button>
        )}
        
        <p className="text-sm text-muted-foreground">
          JPG, GIF or PNG. Max size 1MB.
        </p>
      </div>
    </div>
  )
} 